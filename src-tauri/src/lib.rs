use base64::{engine::general_purpose::STANDARD, Engine as _};
use encoding_rs::GB18030;
use serde::Serialize;
use std::{
    fs::{self, File},
    io::Read,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};
use tauri_plugin_opener::OpenerExt;

const MAX_TEXT_BYTES: usize = 512 * 1024;
const MAX_IMAGE_BYTES: u64 = 24 * 1024 * 1024;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemLocation {
    name: String,
    path: String,
    icon: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemLocations {
    quick_access: Vec<SystemLocation>,
    drives: Vec<SystemLocation>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct FileEntry {
    name: String,
    path: String,
    is_dir: bool,
    is_symlink: bool,
    is_hidden: bool,
    size: u64,
    modified: Option<u64>,
    extension: Option<String>,
    has_children: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct FilePreview {
    kind: String,
    name: String,
    path: String,
    size: u64,
    modified: Option<u64>,
    extension: Option<String>,
    content: Option<String>,
    data_url: Option<String>,
    mime_type: Option<String>,
    truncated: bool,
    message: Option<String>,
}

fn modified_millis(time: Option<SystemTime>) -> Option<u64> {
    time.and_then(|value| value.duration_since(UNIX_EPOCH).ok())
        .map(|duration| duration.as_millis() as u64)
}

fn path_string(path: &Path) -> String {
    path.to_string_lossy().into_owned()
}

fn path_identity(path: &Path) -> String {
    let value = path_string(path);
    #[cfg(target_os = "windows")]
    {
        value.replace('/', "\\").to_lowercase()
    }
    #[cfg(not(target_os = "windows"))]
    {
        value
    }
}

fn extension_of(path: &Path) -> Option<String> {
    path.extension()
        .and_then(|value| value.to_str())
        .map(|value| value.to_ascii_lowercase())
}

#[cfg(target_os = "windows")]
fn entry_is_hidden(metadata: Option<&fs::Metadata>, _name: &str) -> bool {
    use std::os::windows::fs::MetadataExt;

    const FILE_ATTRIBUTE_HIDDEN: u32 = 0x2;
    const FILE_ATTRIBUTE_SYSTEM: u32 = 0x4;
    metadata
        .map(|value| value.file_attributes() & (FILE_ATTRIBUTE_HIDDEN | FILE_ATTRIBUTE_SYSTEM) != 0)
        .unwrap_or(false)
}

#[cfg(not(target_os = "windows"))]
fn entry_is_hidden(_metadata: Option<&fs::Metadata>, name: &str) -> bool {
    name.starts_with('.')
}

fn directory_has_children(path: &Path) -> bool {
    fs::read_dir(path)
        .map(|entries| entries.flatten().next().is_some())
        .unwrap_or(false)
}

fn entry_from_path(path: PathBuf, name: String, include_children: bool) -> FileEntry {
    let link_metadata = fs::symlink_metadata(&path).ok();
    let is_symlink = link_metadata
        .as_ref()
        .map(|metadata| metadata.file_type().is_symlink())
        .unwrap_or(false);
    let metadata = fs::metadata(&path).ok().or(link_metadata);
    let is_dir = metadata
        .as_ref()
        .map(|value| value.is_dir())
        .unwrap_or(false);
    let is_hidden = entry_is_hidden(metadata.as_ref(), &name);
    let size = metadata
        .as_ref()
        .filter(|_| !is_dir)
        .map(|value| value.len())
        .unwrap_or(0);
    let modified = modified_millis(metadata.as_ref().and_then(|value| value.modified().ok()));
    let extension = if is_dir {
        None
    } else {
        path.extension()
            .and_then(|value| value.to_str())
            .map(|value| value.to_ascii_lowercase())
    };
    let has_children = include_children && is_dir && directory_has_children(&path);

    FileEntry {
        name,
        path: path_string(&path),
        is_dir,
        is_symlink,
        is_hidden,
        size,
        modified,
        extension,
        has_children,
    }
}

fn read_entries(
    path: &Path,
    directories_only: bool,
    include_children: bool,
) -> Result<Vec<FileEntry>, String> {
    let metadata = fs::metadata(path)
        .map_err(|error| format!("无法访问“{}”：{}", path.display(), error))?;
    if !metadata.is_dir() {
        return Err(format!("“{}”不是文件夹", path.display()));
    }

    let mut entries = Vec::new();
    let iterator = fs::read_dir(path)
        .map_err(|error| format!("无法读取“{}”：{}", path.display(), error))?;

    for item in iterator.flatten() {
        let entry_path = item.path();
        let name = item.file_name().to_string_lossy().into_owned();
        let entry = entry_from_path(entry_path, name, include_children);
        if directories_only && !entry.is_dir {
            continue;
        }
        entries.push(entry);
    }

    entries.sort_by(|left, right| {
        right
            .is_dir
            .cmp(&left.is_dir)
            .then_with(|| left.name.to_lowercase().cmp(&right.name.to_lowercase()))
            .then_with(|| left.name.cmp(&right.name))
    });

    Ok(entries)
}

fn home_directory() -> Option<PathBuf> {
    ["USERPROFILE", "HOME"]
        .iter()
        .filter_map(|key| std::env::var_os(key))
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
        .find(|path| path.is_dir())
}

fn push_quick_location(
    locations: &mut Vec<SystemLocation>,
    known_paths: &mut Vec<String>,
    name: &str,
    icon: &str,
    path: PathBuf,
) {
    if !path.is_dir() {
        return;
    }

    let normalized = path_identity(&path);
    if known_paths.iter().any(|item| item == &normalized) {
        return;
    }

    known_paths.push(normalized);
    locations.push(SystemLocation {
        name: name.to_string(),
        path: path_string(&path),
        icon: icon.to_string(),
    });
}

#[cfg(target_os = "linux")]
fn xdg_user_directory(home: &Path, key: &str) -> Option<PathBuf> {
    if let Some(path) = std::env::var_os(key)
        .map(PathBuf::from)
        .filter(|value| value.is_absolute())
    {
        return Some(path);
    }

    let config_home = std::env::var_os("XDG_CONFIG_HOME")
        .map(PathBuf::from)
        .filter(|value| value.is_absolute())
        .unwrap_or_else(|| home.join(".config"));
    let contents = fs::read_to_string(config_home.join("user-dirs.dirs")).ok()?;

    for line in contents.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((entry_key, raw_value)) = line.split_once('=') else {
            continue;
        };
        if entry_key.trim() != key {
            continue;
        }
        return parse_xdg_user_directory(raw_value.trim(), home);
    }

    None
}

#[cfg(target_os = "linux")]
fn parse_xdg_user_directory(raw_value: &str, home: &Path) -> Option<PathBuf> {
    let value = raw_value
        .strip_prefix('"')
        .and_then(|inner| inner.strip_suffix('"'))
        .unwrap_or(raw_value);
    let mut unescaped = String::with_capacity(value.len());
    let mut characters = value.chars();
    while let Some(character) = characters.next() {
        if character != '\\' {
            unescaped.push(character);
            continue;
        }
        match characters.next() {
            Some('\\') => unescaped.push('\\'),
            Some('"') => unescaped.push('"'),
            Some('$') => unescaped.push('$'),
            Some(other) => {
                unescaped.push('\\');
                unescaped.push(other);
            }
            None => unescaped.push('\\'),
        }
    }

    let expanded = if unescaped == "$HOME" || unescaped == "${HOME}" {
        Some(home.to_path_buf())
    } else {
        unescaped
            .strip_prefix("$HOME/")
            .or_else(|| unescaped.strip_prefix("${HOME}/"))
            .map(|relative| home.join(relative))
    };
    let path = expanded.unwrap_or_else(|| PathBuf::from(unescaped));
    path.is_absolute().then_some(path)
}

fn collect_quick_access() -> Vec<SystemLocation> {
    let mut locations = Vec::new();
    let mut known_paths = Vec::new();

    let Some(home) = home_directory() else {
        return locations;
    };

    push_quick_location(
        &mut locations,
        &mut known_paths,
        "主文件夹",
        "home",
        home.clone(),
    );

    #[cfg(target_os = "windows")]
    let bases = {
        let mut values = vec![home.clone()];
        if let Some(one_drive) = std::env::var_os("OneDrive")
            .filter(|value| !value.is_empty())
            .map(PathBuf::from)
        {
            if one_drive.is_dir() {
                values.push(one_drive);
            }
        }
        values
    };
    #[cfg(not(target_os = "windows"))]
    let bases = vec![home.clone()];

    let shortcuts = [
        ("桌面", "Desktop", "desktop", "XDG_DESKTOP_DIR"),
        ("文档", "Documents", "documents", "XDG_DOCUMENTS_DIR"),
        ("下载", "Downloads", "downloads", "XDG_DOWNLOAD_DIR"),
        ("图片", "Pictures", "pictures", "XDG_PICTURES_DIR"),
        ("音乐", "Music", "music", "XDG_MUSIC_DIR"),
        ("视频", "Videos", "videos", "XDG_VIDEOS_DIR"),
    ];

    for (label, directory, icon, xdg_key) in shortcuts {
        #[cfg(target_os = "linux")]
        if let Some(candidate) = xdg_user_directory(&home, xdg_key).filter(|path| path.is_dir()) {
            push_quick_location(&mut locations, &mut known_paths, label, icon, candidate);
            continue;
        }
        #[cfg(not(target_os = "linux"))]
        let _ = xdg_key;

        for base in &bases {
            let candidate = base.join(directory);
            if candidate.is_dir() {
                push_quick_location(
                    &mut locations,
                    &mut known_paths,
                    label,
                    icon,
                    candidate,
                );
                break;
            }
        }
    }

    locations
}

#[cfg(target_os = "windows")]
fn collect_drives() -> Vec<SystemLocation> {
    let mut drives = Vec::new();
    for letter in b'A'..=b'Z' {
        let drive_letter = letter as char;
        let root = format!("{drive_letter}:\\");
        if Path::new(&root).exists() {
            drives.push(SystemLocation {
                name: format!("本地磁盘 ({drive_letter}:)"),
                path: root,
                icon: "drive".to_string(),
            });
        }
    }
    drives
}

#[cfg(target_os = "linux")]
fn unescape_mount_path(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut output = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        let is_octal_escape = bytes[index] == b'\\'
            && index + 3 < bytes.len()
            && bytes[index + 1..=index + 3]
                .iter()
                .all(|value| (b'0'..=b'7').contains(value));
        if is_octal_escape {
            let value = ((bytes[index + 1] - b'0') << 6)
                | ((bytes[index + 2] - b'0') << 3)
                | (bytes[index + 3] - b'0');
            output.push(value);
            index += 4;
        } else {
            output.push(bytes[index]);
            index += 1;
        }
    }
    String::from_utf8_lossy(&output).into_owned()
}

#[cfg(target_os = "linux")]
fn is_pseudo_filesystem(fs_type: &str) -> bool {
    fs_type.starts_with("cgroup")
        || matches!(
            fs_type,
            "proc"
                | "sysfs"
                | "devtmpfs"
                | "devpts"
                | "tmpfs"
                | "pstore"
                | "securityfs"
                | "debugfs"
                | "tracefs"
                | "configfs"
                | "fusectl"
                | "mqueue"
                | "hugetlbfs"
                | "autofs"
                | "efivarfs"
                | "binfmt_misc"
                | "ramfs"
                | "rpc_pipefs"
                | "nsfs"
                | "fuse.portal"
                | "fuse.gvfsd-fuse"
        )
}

#[cfg(target_os = "linux")]
fn is_user_visible_mount(path: &Path) -> bool {
    !path.starts_with("/mnt/wsl")
        && !path.starts_with("/mnt/wslg")
        && ["/media", "/mnt", "/run/media"]
            .iter()
            .any(|base| path == Path::new(*base) || path.starts_with(*base))
}

#[cfg(target_os = "linux")]
fn mount_display_name(path: &Path) -> String {
    let label = path
        .file_name()
        .map(|value| value.to_string_lossy().into_owned())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| path_string(path));
    format!("挂载点 ({label})")
}

#[cfg(target_os = "linux")]
fn collect_drives() -> Vec<SystemLocation> {
    let mut drives = vec![SystemLocation {
        name: "根目录".to_string(),
        path: "/".to_string(),
        icon: "drive".to_string(),
    }];
    let mut known_paths = vec!["/".to_string()];

    let Ok(mounts) = fs::read_to_string("/proc/self/mounts") else {
        return drives;
    };

    for line in mounts.lines() {
        let mut fields = line.split_whitespace();
        let _device = fields.next();
        let Some(raw_mount_point) = fields.next() else {
            continue;
        };
        let Some(fs_type) = fields.next() else {
            continue;
        };
        if is_pseudo_filesystem(fs_type) {
            continue;
        }

        let mount_point = unescape_mount_path(raw_mount_point);
        let path = PathBuf::from(&mount_point);
        if !is_user_visible_mount(&path) || !path.is_dir() {
            continue;
        }
        if known_paths.iter().any(|item| item == &mount_point) {
            continue;
        }

        known_paths.push(mount_point.clone());
        drives.push(SystemLocation {
            name: mount_display_name(&path),
            path: mount_point,
            icon: "drive".to_string(),
        });
    }

    drives[1..].sort_by(|left, right| left.path.cmp(&right.path));
    drives
}

#[cfg(not(any(target_os = "windows", target_os = "linux")))]
fn collect_drives() -> Vec<SystemLocation> {
    vec![SystemLocation {
        name: "根目录".to_string(),
        path: "/".to_string(),
        icon: "drive".to_string(),
    }]
}

#[tauri::command]
async fn get_system_locations() -> SystemLocations {
    SystemLocations {
        quick_access: collect_quick_access(),
        drives: collect_drives(),
    }
}

#[tauri::command]
async fn list_directory(path: String) -> Result<Vec<FileEntry>, String> {
    read_entries(Path::new(&path), false, false)
}

#[tauri::command]
async fn list_tree_children(path: String) -> Result<Vec<FileEntry>, String> {
    read_entries(Path::new(&path), true, true)
}

fn image_mime(extension: &str) -> Option<&'static str> {
    match extension {
        "png" => Some("image/png"),
        "jpg" | "jpeg" | "jfif" => Some("image/jpeg"),
        "gif" => Some("image/gif"),
        "webp" => Some("image/webp"),
        "bmp" => Some("image/bmp"),
        "ico" => Some("image/x-icon"),
        "svg" => Some("image/svg+xml"),
        "avif" => Some("image/avif"),
        _ => None,
    }
}

fn is_text_extension(extension: &str) -> bool {
    matches!(
        extension,
        "txt"
            | "text"
            | "md"
            | "markdown"
            | "log"
            | "json"
            | "jsonc"
            | "json5"
            | "js"
            | "mjs"
            | "cjs"
            | "jsx"
            | "ts"
            | "mts"
            | "cts"
            | "tsx"
            | "html"
            | "htm"
            | "xhtml"
            | "css"
            | "scss"
            | "sass"
            | "less"
            | "xml"
            | "yaml"
            | "yml"
            | "toml"
            | "ini"
            | "cfg"
            | "conf"
            | "properties"
            | "env"
            | "csv"
            | "tsv"
            | "rs"
            | "py"
            | "pyw"
            | "java"
            | "kt"
            | "kts"
            | "c"
            | "h"
            | "cc"
            | "cpp"
            | "cxx"
            | "hpp"
            | "cs"
            | "go"
            | "php"
            | "rb"
            | "swift"
            | "dart"
            | "lua"
            | "r"
            | "sh"
            | "bash"
            | "zsh"
            | "fish"
            | "bat"
            | "cmd"
            | "ps1"
            | "psm1"
            | "sql"
            | "graphql"
            | "gql"
            | "vue"
            | "svelte"
            | "astro"
            | "tex"
            | "diff"
            | "patch"
            | "srt"
            | "vtt"
            | "lock"
            | "gitignore"
            | "dockerignore"
            | "editorconfig"
            | "npmrc"
    )
}

fn is_known_text_name(name: &str) -> bool {
    let lowercase = name.to_ascii_lowercase();
    matches!(
        lowercase.as_str(),
        "dockerfile"
            | "makefile"
            | "cmakelists.txt"
            | ".gitignore"
            | ".gitattributes"
            | ".editorconfig"
            | ".env"
            | ".npmrc"
            | ".prettierrc"
            | ".eslintrc"
            | "license"
            | "readme"
            | "changelog"
    ) || lowercase.starts_with("readme.")
}

fn looks_like_text(bytes: &[u8]) -> bool {
    if bytes.starts_with(&[0xFF, 0xFE]) || bytes.starts_with(&[0xFE, 0xFF]) {
        return true;
    }
    if bytes.iter().take(8192).any(|value| *value == 0) {
        return false;
    }

    let sample_length = bytes.len().min(8192);
    let sample = &bytes[..sample_length];
    match std::str::from_utf8(sample) {
        Ok(_) => true,
        Err(error) => error.error_len().is_none(),
    }
}

fn decode_utf16(bytes: &[u8], little_endian: bool) -> String {
    let units = bytes.chunks_exact(2).map(|pair| {
        if little_endian {
            u16::from_le_bytes([pair[0], pair[1]])
        } else {
            u16::from_be_bytes([pair[0], pair[1]])
        }
    });
    char::decode_utf16(units)
        .map(|character| character.unwrap_or(char::REPLACEMENT_CHARACTER))
        .collect()
}

fn decode_text(bytes: &[u8], allow_legacy_encoding: bool) -> String {
    if let Some(rest) = bytes.strip_prefix(&[0xEF, 0xBB, 0xBF]) {
        return String::from_utf8_lossy(rest).into_owned();
    }
    if let Some(rest) = bytes.strip_prefix(&[0xFF, 0xFE]) {
        return decode_utf16(rest, true);
    }
    if let Some(rest) = bytes.strip_prefix(&[0xFE, 0xFF]) {
        return decode_utf16(rest, false);
    }
    if let Ok(text) = std::str::from_utf8(bytes) {
        return text.to_string();
    }
    if allow_legacy_encoding {
        return GB18030.decode(bytes).0.into_owned();
    }
    String::from_utf8_lossy(bytes).into_owned()
}

fn preview_shell(
    kind: &str,
    name: String,
    path: &Path,
    metadata: &fs::Metadata,
    extension: Option<String>,
) -> FilePreview {
    FilePreview {
        kind: kind.to_string(),
        name,
        path: path_string(path),
        size: metadata.len(),
        modified: modified_millis(metadata.modified().ok()),
        extension,
        content: None,
        data_url: None,
        mime_type: None,
        truncated: false,
        message: None,
    }
}

#[tauri::command]
async fn get_file_preview(path: String) -> Result<FilePreview, String> {
    let target = PathBuf::from(&path);
    let metadata =
        fs::metadata(&target).map_err(|error| format!("无法读取文件信息：{error}"))?;
    if metadata.is_dir() {
        return Err("文件夹不能使用文件预览".to_string());
    }

    let name = target
        .file_name()
        .map(|value| value.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.clone());
    let extension = extension_of(&target);

    if let Some(mime) = extension.as_deref().and_then(image_mime) {
        let mut preview = preview_shell("image", name, &target, &metadata, extension);
        preview.mime_type = Some(mime.to_string());
        if metadata.len() > MAX_IMAGE_BYTES {
            preview.kind = "too_large".to_string();
            preview.message = Some(format!(
                "图片大小为 {}，超过 24 MB 的内置预览上限。",
                format_size(metadata.len())
            ));
            return Ok(preview);
        }
        if metadata.len() == 0 {
            preview.kind = "error".to_string();
            preview.message = Some("图片文件为空，无法显示。".to_string());
            return Ok(preview);
        }

        let mut bytes = Vec::with_capacity(metadata.len() as usize);
        File::open(&target)
            .and_then(|mut file| file.read_to_end(&mut bytes))
            .map_err(|error| format!("读取图片失败：{error}"))?;
        preview.data_url = Some(format!("data:{mime};base64,{}", STANDARD.encode(bytes)));
        return Ok(preview);
    }

    let known_text = extension
        .as_deref()
        .map(is_text_extension)
        .unwrap_or(false)
        || is_known_text_name(&name);

    let mut buffer = Vec::with_capacity(MAX_TEXT_BYTES.min(metadata.len() as usize) + 1);
    File::open(&target)
        .and_then(|file| {
            file.take(MAX_TEXT_BYTES as u64 + 1)
                .read_to_end(&mut buffer)
        })
        .map_err(|error| format!("读取文件失败：{error}"))?;

    let detected_text = looks_like_text(&buffer);
    if known_text || detected_text {
        let mut preview = preview_shell("text", name, &target, &metadata, extension);
        let truncated = metadata.len() > MAX_TEXT_BYTES as u64;
        if buffer.len() > MAX_TEXT_BYTES {
            buffer.truncate(MAX_TEXT_BYTES);
        }
        preview.content = Some(decode_text(&buffer, known_text));
        preview.truncated = truncated;
        if truncated {
            preview.message = Some("文件较大，仅显示前 512 KB 内容。".to_string());
        }
        return Ok(preview);
    }

    let mut preview = preview_shell("unsupported", name, &target, &metadata, extension);
    preview.message = Some("此文件类型暂不支持内置预览，可使用系统默认应用打开。".to_string());
    Ok(preview)
}

fn format_size(bytes: u64) -> String {
    const UNITS: [&str; 5] = ["B", "KB", "MB", "GB", "TB"];
    if bytes < 1024 {
        return format!("{bytes} B");
    }

    let mut value = bytes as f64;
    let mut unit_index = 0;
    while value >= 1024.0 && unit_index < UNITS.len() - 1 {
        value /= 1024.0;
        unit_index += 1;
    }
    format!("{value:.1} {}", UNITS[unit_index])
}

#[tauri::command]
fn open_with_default(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let target = Path::new(&path);
    if !target.exists() {
        return Err("目标文件或文件夹已不存在".to_string());
    }
    app.opener()
        .open_path(path, None::<&str>)
        .map_err(|error| format!("无法使用系统默认应用打开：{error}"))
}

#[tauri::command]
fn reveal_in_explorer(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let target = Path::new(&path);
    if !target.exists() {
        return Err("目标文件或文件夹已不存在".to_string());
    }
    if let Err(error) = app.opener().reveal_item_in_dir(target) {
        #[cfg(target_os = "linux")]
        {
            let folder = if target.is_dir() {
                target
            } else {
                target.parent().unwrap_or(target)
            };
            return app
                .opener()
                .open_path(path_string(folder), None::<&str>)
                .map_err(|fallback_error| {
                    format!("无法在文件管理器中定位：{error}；打开所在文件夹失败：{fallback_error}")
                });
        }
        #[cfg(not(target_os = "linux"))]
        {
            return Err(format!("无法在文件管理器中定位：{error}"));
        }
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_system_locations,
            list_directory,
            list_tree_children,
            get_file_preview,
            open_with_default,
            reveal_in_explorer
        ])
        .run(tauri::generate_context!())
        .expect("启动 FileHub 失败");
}
