# FileHub

FileHub 是一个基于 Tauri 2 和原生 HTML / CSS / JavaScript 开发的跨平台桌面文件资源管理器，支持 Windows 与 Linux。界面采用 Fluent Design / UWP 风格，使用左右双栏布局：左侧浏览系统目录树，右侧查看当前文件夹并预览所选文件。

## 主要功能

- **系统目录树**：展示“快速访问”和本机磁盘 / Linux 挂载点，文件夹节点按需懒加载，支持展开、折叠与当前路径高亮。
- **Linux 系统集成**：读取 XDG 用户目录（兼容本地化目录名，如“桌面”“下载”），并识别 `/media`、`/mnt`、`/run/media` 下的挂载点。
- **空白启动状态**：启动时只加载系统位置，不自动打开文件夹、不自动选择或预览文件；由用户主动开始浏览。
- **文件浏览**：文件夹内容支持列表和网格两种视图，可按名称实时筛选，支持后退、前进、返回上一级与面包屑导航。
- **文本预览**：内置预览常见文本、配置、Markdown 和代码文件，单次最多读取 512 KB；支持 UTF-8、UTF-16 与 GB18030 编码。
- **图片预览**：支持 PNG、JPEG、GIF、WebP、BMP、ICO、SVG、AVIF，单张图片上限 24 MB，同时展示 MIME 类型、像素尺寸和文件大小。
- **系统默认应用**：PDF、压缩包、可执行文件等暂不支持内置预览的类型，可一键交给系统默认应用打开，也可在系统文件管理器中定位。
- **自绘标题栏**：关闭系统原生窗口装饰，标题栏由应用自行绘制，支持拖动、双击最大化/还原以及最小化、最大化、关闭按钮。
- **Fluent / UWP 界面**：浅色与深色主题、半透明亚克力面板、圆角控件、焦点状态、空状态和消息提示。

## 快捷操作

| 操作 | 说明 |
| --- | --- |
| `Ctrl + F` | 聚焦当前文件夹的筛选框 |
| `F5` | 刷新当前文件夹 |
| `Alt + ←` / `Alt + →` | 后退 / 前进 |
| `Alt + ↑` | 返回上一级 |
| `↑` / `↓` / `Home` / `End` | 在文件列表中移动选择 |
| `Enter` | 打开所选文件夹或文件 |
| 双击文件夹 | 进入文件夹 |
| 双击文件 | 使用系统默认应用打开 |
| 拖动标题栏 | 移动应用窗口 |
| 双击标题栏 | 最大化或还原窗口 |

## 项目结构

```text
.
├─ src/
│  ├─ index.html       # 应用界面骨架
│  ├─ styles.css       # UWP / Fluent 风格与明暗主题
│  └─ main.js          # 目录树、导航、文件列表与预览交互
└─ src-tauri/
   ├─ src/lib.rs             # 文件系统读取、预览与系统集成命令
   ├─ tauri.conf.json        # 窗口与打包配置
   ├─ tauri.linux.conf.json  # Linux deb / AppImage 打包配置
   └─ Cargo.toml             # Rust 依赖
```

前端为纯静态资源，不需要 Node.js 构建步骤；Tauri 会直接加载 `src` 目录。

## 开发与构建

环境要求：

- Windows 10 / 11 与 WebView2 Runtime，或 Linux（WebKitGTK 4.1、GTK 3、`patchelf`）
- Rust 1.85 或更高版本（项目使用 Rust 2024 edition）
- Tauri CLI 2.x

安装 Tauri CLI 并启动开发版本：

```bash
cargo install tauri-cli --version "^2"
cargo tauri dev
```

Ubuntu / Debian 构建 Linux 版本前，安装系统依赖：

```bash
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
```

生成发布版本：

```bash
cargo tauri build
```

Linux 平台会通过 `src-tauri/tauri.linux.conf.json` 生成 `.deb` 和 `.AppImage`：

```text
src-tauri/target/release/bundle/deb/FileHub_0.1.0_amd64.deb
src-tauri/target/release/bundle/appimage/FileHub_0.1.0_amd64.AppImage
```

也可以单独打包：

```bash
cargo tauri build --bundles deb
cargo tauri build --bundles appimage
```

如果系统缺少 FUSE 2 运行库，可用 `./FileHub_0.1.0_amd64.AppImage --appimage-extract-and-run` 启动 AppImage。

## GitHub Actions 自动化构建

仓库内置两条 GitHub Actions 工作流：

- `.github/workflows/ci.yml`：在推送到 `master` / `main`、创建 Pull Request 或手动触发时，于 Windows 与 Linux 双平台执行前端语法检查、配置校验、Rust 格式检查、Clippy 与测试。
- `.github/workflows/release.yml`：推送 `v*` 标签或手动触发时，构建 Windows x64（MSI、NSIS 安装程序）与 Linux x64（deb、AppImage），生成 `SHA256SUMS.txt`，并创建或更新对应的 GitHub Release。

### 一键发布

在 `master` 或 `main` 分支且工作区干净时执行：

```powershell
.\scripts\release.ps1 0.1.2
```

Linux / macOS 使用 PowerShell 7：

```bash
pwsh ./scripts/release.ps1 0.1.2
```

脚本会自动同步 `src-tauri/Cargo.toml`、`src-tauri/tauri.conf.json` 和 `src-tauri/Cargo.lock` 中的版本号，提交并推送分支，创建并推送 `v0.1.2` 标签，从而触发 `Release` 工作流构建安装包。

如果某个版本此前推送过标签但构建失败，需要重新发布同一版本，可显式覆盖标签：

```powershell
.\scripts\release.ps1 0.1.1 -MoveTag
```

脚本默认拒绝脏工作区和已存在的远端标签，避免误覆盖已发布版本。执行前请先提交脚本及当前代码修改。

也可以在 Actions 的 `Release` 工作流中点击 **Run workflow**，填写已有标签后重新构建并发布。

当前未配置代码签名，Windows 安装包首次运行时可能触发 SmartScreen 提示；Linux 安装包请根据发行版要求授予可执行权限。

## 后端命令

| 命令 | 作用 |
| --- | --- |
| `get_system_locations` | 获取快速访问目录和本机磁盘 / 挂载点列表 |
| `list_directory` | 读取文件夹内容及元数据 |
| `list_tree_children` | 读取目录树所需的子文件夹 |
| `get_file_preview` | 识别文件类型并返回文本或图片预览数据 |
| `open_with_default` | 使用系统默认应用打开文件或文件夹 |
| `reveal_in_explorer` | 在系统文件管理器中定位目标 |
