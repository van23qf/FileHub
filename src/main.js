const tauriCore = window.__TAURI__?.core;
const invoke = tauriCore?.invoke ? tauriCore.invoke.bind(tauriCore) : null;
const currentWindow = window.__TAURI__?.window?.getCurrentWindow?.() ?? null;
const platformName = navigator.userAgentData?.platform || navigator.platform || "";
const isWindows = /^Win/i.test(platformName);
const isMacOS = /^Mac/i.test(platformName);
const fileManagerName = isWindows ? "Windows 资源管理器" : isMacOS ? "访达" : "文件管理器";
const computerLabel = isWindows ? "此电脑" : "计算机";

const THEME_STORAGE_KEY = "filehub.theme";
const VIEW_STORAGE_KEY = "filehub.view";

const ICONS = {
  folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4.1c.7 0 1.3.3 1.8.8l1.1 1.2h6A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9Z" fill="currentColor" fill-opacity=".14"/><path d="M3 11h18"/>',
  folderOpen: '<path d="M3 8V7a2 2 0 0 1 2-2h4.3c.6 0 1.1.2 1.5.6L12 7h4a2 2 0 0 1 2 2v2"/><path d="M4.2 10h16.4a1.5 1.5 0 0 1 1.4 2l-1.8 5.5a2 2 0 0 1-1.9 1.4H5.2a2 2 0 0 1-2-2.2l.8-5.5A1.5 1.5 0 0 1 4.2 10Z" fill="currentColor" fill-opacity=".14"/>',
  drive: '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="currentColor" fill-opacity=".08"/><path d="M3 12.5h18"/><path d="M7 16h.01"/><path d="M10 16h.01"/>',
  home: '<path d="m3.5 11 8.5-7 8.5 7"/><path d="M5.5 9.5V19h13V9.5"/><path d="M9.5 19v-5h5v5"/>',
  desktop: '<rect x="3" y="4.5" width="18" height="12.5" rx="1.8"/><path d="M8.5 20h7M12 17v3"/>',
  documents: '<path d="M7 3.5h6l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 6 19V5a1.5 1.5 0 0 1 1-1.5Z"/><path d="M13 3.5v4h4M9 12h6M9 15.5h6"/>',
  downloads: '<path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M5 19.5h14"/>',
  pictures: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 4.5-4 3.3 3 2.4-2 5.8 4.5"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  videos: '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor" fill-opacity=".2"/>',
  file: '<path d="M6.5 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5v4h4"/>',
  fileText: '<path d="M6.5 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5v4h4M8.5 12h7M8.5 15.5h5"/>',
  fileCode: '<path d="M6.5 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5v4h4"/><path d="m10 11.5-2.2 2.3 2.2 2.3M14 11.5l2.2 2.3L14 16.1"/>',
  fileUnknown: '<path d="M6.5 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1.5-1.5Z"/><path d="M13.5 3.5v4h4"/><path d="M9.7 10.4a2.3 2.3 0 1 1 3.6 1.9c-.8.5-1.3 1-1.3 1.9M12 16.8h.01"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2" fill="currentColor" fill-opacity=".08"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 17 4.5-4 3.3 3 2.4-2 5.8 4.5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.2 6.1"/><path d="M20 5v6h-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  moon: '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  minimize: '<path d="M5 12h14"/>',
  maximize: '<rect x="5" y="5" width="14" height="14" rx="1.2"/>',
  restore: '<rect x="4.5" y="8" width="11.2" height="11.2" rx="1.2"/><path d="M8.2 8V5.8A1.3 1.3 0 0 1 9.5 4.5h8.2a1.3 1.3 0 0 1 1.3 1.3v8.2a1.3 1.3 0 0 1-1.3 1.3h-2.3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.2 4.2"/>',
  list: '<path d="M8.5 6H20M8.5 12H20M8.5 18H20"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',
  external: '<path d="M14 4h6v6M20 4l-9.5 9.5"/><path d="M18 13v5.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H11"/>',
  locate: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.8"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10.5V17M12 7h.01" stroke-width="2"/>',
  warning: '<path d="M10.3 4.3 2.7 17.5A2 2 0 0 0 4.4 20.5h15.2a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4.5M12 17h.01" stroke-width="2"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7 5.5-5.7"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1.8"/><path d="M15.5 8.5v-3A1.5 1.5 0 0 0 14 4H5.8A1.8 1.8 0 0 0 4 5.8V14a1.5 1.5 0 0 0 1.5 1.5h3"/>',
  shield: '<path d="M12 3 5 5.5v5.3c0 4.4 2.7 8.4 7 9.7 4.3-1.3 7-5.3 7-9.7V5.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 17v3"/><path d="M6.5 8h5M6.5 11h8"/>',
  searchEmpty: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5M8 10.5h5"/>',
};

function icon(name, extraClass = "") {
  const content = ICONS[name] || ICONS.file;
  return `<svg class="ui-icon ${extraClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function messageOf(error) {
  if (typeof error === "string") return error;
  if (error && typeof error.message === "string") return error.message;
  return String(error ?? "发生未知错误");
}

const TEXT_EXTENSIONS = new Set([
  "txt", "text", "md", "markdown", "log", "json", "jsonc", "json5", "yaml", "yml", "toml",
  "ini", "cfg", "conf", "properties", "env", "csv", "tsv", "xml", "html", "htm", "xhtml",
  "css", "scss", "sass", "less", "sql", "graphql", "gql", "tex", "diff", "patch", "srt",
  "vtt", "lock", "gitignore", "dockerignore", "editorconfig", "npmrc",
]);

const CODE_EXTENSIONS = new Set([
  "js", "mjs", "cjs", "jsx", "ts", "mts", "cts", "tsx", "rs", "py", "pyw", "java", "kt",
  "kts", "c", "h", "cc", "cpp", "cxx", "hpp", "cs", "go", "php", "rb", "swift", "dart",
  "lua", "r", "sh", "bash", "zsh", "fish", "bat", "cmd", "ps1", "psm1", "vue", "svelte",
  "astro",
]);

const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "jfif", "gif", "webp", "bmp", "ico", "svg", "avif"]);
const DATE_FORMATTER = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const els = {
  treeRoot: document.querySelector("#tree-root"),
  locationCount: document.querySelector("#location-count"),
  sidebarFooterIcon: document.querySelector("#sidebar-footer-icon"),
  topbarLocation: document.querySelector("#topbar-location"),
  refreshButton: document.querySelector("#refresh-button"),
  themeButton: document.querySelector("#theme-button"),
  windowMinimize: document.querySelector("#window-minimize"),
  windowMaximize: document.querySelector("#window-maximize"),
  windowClose: document.querySelector("#window-close"),
  backButton: document.querySelector("#back-button"),
  forwardButton: document.querySelector("#forward-button"),
  upButton: document.querySelector("#up-button"),
  addressIcon: document.querySelector("#address-icon"),
  breadcrumb: document.querySelector("#breadcrumb"),
  filterInput: document.querySelector("#filter-input"),
  filterIcon: document.querySelector("#filter-icon"),
  folderTitle: document.querySelector("#folder-title"),
  folderSummary: document.querySelector("#folder-summary"),
  fileArea: document.querySelector("#file-area"),
  selectionStatus: document.querySelector("#selection-status"),
  filterStatus: document.querySelector("#filter-status"),
  listViewButton: document.querySelector("#list-view-button"),
  gridViewButton: document.querySelector("#grid-view-button"),
  previewName: document.querySelector("#preview-name"),
  previewBody: document.querySelector("#preview-body"),
  openButton: document.querySelector("#open-button"),
  revealButton: document.querySelector("#reveal-button"),
  loadingBar: document.querySelector("#loading-bar"),
  toastRegion: document.querySelector("#toast-region"),
};

const state = {
  locations: { quickAccess: [], drives: [] },
  treeNodes: new Map(),
  pcNode: null,
  currentFolder: null,
  entries: [],
  selected: null,
  filter: "",
  view: "list",
  previewText: "",
  previewToken: 0,
  navToken: 0,
  history: [],
  historyIndex: -1,
  breadcrumbs: [],
};

function normalizePath(input) {
  const value = String(input ?? "");
  if (!value) return "";
  if (value === "/") return "/";
  if (/^[A-Za-z]:[\\/]*$/.test(value)) return `${value.slice(0, 2)}\\`;
  if (!isWindowsStyle(value)) return value.replace(/\/+$/, "") || "/";
  const trimmed = value.replace(/[\\/]+$/, "");
  if (/^[A-Za-z]:$/.test(trimmed)) return `${trimmed}\\`;
  return trimmed || value;
}

function isWindowsStyle(input) {
  const value = String(input ?? "");
  return /^[A-Za-z]:(?:[\\/]|$)/.test(value) || value.startsWith("\\\\");
}

function pathKey(input) {
  const value = normalizePath(input);
  return isWindowsStyle(value) ? value.replaceAll("/", "\\").toLowerCase() : value;
}

function samePath(left, right) {
  return Boolean(left && right) && pathKey(left) === pathKey(right);
}

function isPathInside(child, parent) {
  const childKey = pathKey(child);
  const parentKey = pathKey(parent);
  if (childKey === parentKey) return true;
  if (isWindowsStyle(parent)) {
    const prefix = parentKey.endsWith("\\") ? parentKey : `${parentKey}\\`;
    return childKey.startsWith(prefix);
  }
  const prefix = parentKey.endsWith("/") ? parentKey : `${parentKey}/`;
  return childKey.startsWith(prefix);
}

function joinFsPath(base, name) {
  if (isWindowsStyle(base)) {
    return `${base.replace(/[\\/]+$/, "")}\\${name}`;
  }
  return `${base.replace(/\/+$/, "")}/${name}`;
}

function getParentPath(input) {
  const normalized = normalizePath(input);
  if (normalized === "/" || /^[A-Za-z]:\\$/.test(normalized)) return null;
  const windowsStyle = isWindowsStyle(normalized);
  const trimmed = windowsStyle
    ? normalized.replace(/[\\/]+$/, "")
    : normalized.replace(/\/+$/, "");
  const separatorIndex = windowsStyle
    ? Math.max(trimmed.lastIndexOf("\\"), trimmed.lastIndexOf("/"))
    : trimmed.lastIndexOf("/");
  if (separatorIndex < 0) return null;
  const parent = trimmed.slice(0, separatorIndex);
  if (/^[A-Za-z]:$/.test(parent)) return `${parent}\\`;
  if (separatorIndex === 0) return "/";
  return parent;
}

function getBaseName(input) {
  const normalized = normalizePath(input);
  if (normalized === "/" || /^[A-Za-z]:\\$/.test(normalized)) return normalized;
  const parts = normalized.split(isWindowsStyle(normalized) ? /[\\/]/ : "/").filter(Boolean);
  return parts.at(-1) || normalized;
}

function folderDisplayName(input) {
  const normalized = normalizePath(input);
  if (/^[A-Za-z]:\\$/.test(normalized)) return `本地磁盘 (${normalized.slice(0, 2)})`;
  if (normalized === "/") return "根目录";
  return getBaseName(normalized);
}

function formatSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let current = value / 1024;
  let unitIndex = 0;
  while (current >= 1024 && unitIndex < units.length - 1) {
    current /= 1024;
    unitIndex += 1;
  }
  return `${current >= 100 ? current.toFixed(0) : current.toFixed(1)} ${units[unitIndex]}`;
}

function formatDate(timestamp) {
  if (!timestamp) return "时间未知";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "时间未知";
  return DATE_FORMATTER.format(date).replaceAll("/", "-");
}

function visualForEntry(entry) {
  if (entry.isDir) {
    return { icon: "folder", tone: "folder", label: entry.isSymlink ? "文件夹链接" : "文件夹" };
  }
  const extension = (entry.extension || "").toLowerCase();
  if (IMAGE_EXTENSIONS.has(extension)) {
    return { icon: "image", tone: "image", label: `${extension.toUpperCase()} 图片` };
  }
  if (CODE_EXTENSIONS.has(extension)) {
    return { icon: "fileCode", tone: "code", label: `${extension.toUpperCase()} 代码` };
  }
  if (TEXT_EXTENSIONS.has(extension)) {
    return { icon: "fileText", tone: "text", label: `${extension.toUpperCase()} 文本` };
  }
  return {
    icon: "file",
    tone: "generic",
    label: extension ? `${extension.toUpperCase()} 文件` : "文件",
  };
}

function setNavigationLoading(active) {
  els.loadingBar.classList.toggle("is-active", active);
}

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast is-${type}`;
  const iconName = type === "error" ? "warning" : type === "success" ? "check" : "info";
  toast.innerHTML = `${icon(iconName)}<span></span>`;
  toast.querySelector("span").textContent = message;
  els.toastRegion.append(toast);
  while (els.toastRegion.children.length > 3) {
    els.toastRegion.firstElementChild.remove();
  }

  const dismiss = () => {
    if (!toast.isConnected || toast.classList.contains("is-leaving")) return;
    toast.classList.add("is-leaving");
    window.setTimeout(() => toast.remove(), 180);
  };
  const timer = window.setTimeout(dismiss, type === "error" ? 5200 : 3200);
  toast.addEventListener("click", () => {
    window.clearTimeout(timer);
    dismiss();
  });
}

let themeSwitchVersion = 0;

function applyTheme(theme, { animate = true } = {}) {
  const root = document.documentElement;
  const resolved = theme === "dark" ? "dark" : "light";
  const changed = root.dataset.theme !== resolved;
  const switchVersion = ++themeSwitchVersion;

  if (changed && animate) {
    root.classList.add("theme-switching");
  }
  root.dataset.theme = resolved;
  els.themeButton.innerHTML = icon(resolved === "dark" ? "sun" : "moon");
  els.themeButton.title = resolved === "dark" ? "切换为浅色主题" : "切换为深色主题";
  els.themeButton.setAttribute("aria-label", els.themeButton.title);

  if (!changed || !animate) {
    root.classList.remove("theme-switching");
    return;
  }

  void root.offsetWidth;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (switchVersion === themeSwitchVersion) {
        root.classList.remove("theme-switching");
      }
    });
  });
}

function initializeTheme() {
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved === "light" || saved === "dark" ? saved : prefersDark ? "dark" : "light", {
    animate: false,
  });
}

function initializeView() {
  const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
  state.view = saved === "grid" ? "grid" : "list";
  updateViewButtons();
}

function updateViewButtons() {
  const isList = state.view === "list";
  els.fileArea.classList.toggle("is-grid", !isList);
  els.listViewButton.classList.toggle("is-active", isList);
  els.gridViewButton.classList.toggle("is-active", !isList);
  els.listViewButton.setAttribute("aria-pressed", String(isList));
  els.gridViewButton.setAttribute("aria-pressed", String(!isList));
}

function setWindowMaximized(maximized) {
  const isMaximized = Boolean(maximized);
  document.documentElement.classList.toggle("is-maximized", isMaximized);
  els.windowMaximize.innerHTML = icon(isMaximized ? "restore" : "maximize");
  els.windowMaximize.title = isMaximized ? "还原" : "最大化";
  els.windowMaximize.setAttribute("aria-label", isMaximized ? "还原窗口" : "最大化窗口");
}

async function syncWindowMaximized() {
  if (!currentWindow) return;
  try {
    setWindowMaximized(await currentWindow.isMaximized());
  } catch {}
}

async function handleWindowAction(action) {
  if (!currentWindow) {
    showToast("窗口控制仅在 Tauri 桌面环境中可用", "info");
    return;
  }

  try {
    if (action === "minimize") {
      await currentWindow.minimize();
      return;
    }
    if (action === "toggle-maximize") {
      await currentWindow.toggleMaximize();
      window.setTimeout(syncWindowMaximized, 40);
      return;
    }
    if (action === "close") {
      await currentWindow.close();
    }
  } catch (error) {
    showToast(messageOf(error), "error");
  }
}

function initializeWindowControls() {
  setWindowMaximized(false);
  els.windowMinimize.addEventListener("click", () => handleWindowAction("minimize"));
  els.windowMaximize.addEventListener("click", () => handleWindowAction("toggle-maximize"));
  els.windowClose.addEventListener("click", () => handleWindowAction("close"));

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(syncWindowMaximized, 80);
  }, { passive: true });
  syncWindowMaximized();
}

function hydrateStaticIcons() {
  els.sidebarFooterIcon.innerHTML = icon("shield");
  els.refreshButton.innerHTML = icon("refresh");
  els.windowMinimize.innerHTML = icon("minimize");
  els.windowMaximize.innerHTML = icon("maximize");
  els.windowClose.innerHTML = icon("close");
  els.backButton.innerHTML = icon("arrowLeft");
  els.forwardButton.innerHTML = icon("arrowRight");
  els.upButton.innerHTML = icon("arrowUp");
  els.addressIcon.innerHTML = icon("monitor");
  els.filterIcon.innerHTML = icon("search");
  els.listViewButton.innerHTML = icon("list");
  els.gridViewButton.innerHTML = icon("grid");
}

function createTreeNode({ path, key, name, iconName, tone, hasChildren, kind = "dir", isHidden = false }) {
  const nodeKey = key || pathKey(path);
  const wrapper = document.createElement("div");
  wrapper.className = `tree-node${isHidden ? " is-hidden-entry" : ""}`;
  wrapper.dataset.treeNode = nodeKey;
  wrapper.setAttribute("role", "treeitem");

  const row = document.createElement("div");
  row.className = "tree-row";

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = `tree-toggle${hasChildren ? "" : " no-children"}`;
  toggle.dataset.treeToggle = nodeKey;
  toggle.setAttribute("aria-label", `展开 ${name}`);
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = icon("chevronRight");

  const label = document.createElement("button");
  label.type = "button";
  label.className = "tree-label";
  label.dataset.treeNavigate = nodeKey;
  label.title = path;
  label.innerHTML = `<span class="tree-icon tone-${tone}">${icon(iconName)}</span><span class="tree-label-text"></span>`;
  label.querySelector(".tree-label-text").textContent = name;

  row.append(toggle, label);
  const children = document.createElement("div");
  children.className = "tree-children";
  children.setAttribute("role", "group");
  children.hidden = true;
  wrapper.append(row, children);

  const node = {
    key: nodeKey,
    path,
    name,
    kind,
    hasChildren: Boolean(hasChildren),
    expanded: false,
    loaded: false,
    loading: false,
    wrapper,
    row,
    toggle,
    label,
    children,
  };
  state.treeNodes.set(nodeKey, node);
  return node;
}

function setNodeExpanded(node, expanded) {
  node.expanded = Boolean(expanded) && node.hasChildren;
  node.children.hidden = !node.expanded;
  node.toggle.setAttribute("aria-expanded", String(node.expanded));
  node.wrapper.setAttribute("aria-expanded", String(node.expanded));
}

function renderTree() {
  state.treeNodes.clear();
  state.pcNode = null;
  els.treeRoot.innerHTML = "";

  const { quickAccess, drives } = state.locations;
  if (quickAccess.length) {
    const heading = document.createElement("div");
    heading.className = "tree-section-label";
    heading.textContent = "快速访问";
    els.treeRoot.append(heading);

    for (const location of quickAccess) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quick-item";
      button.dataset.quickKey = pathKey(location.path);
      button.title = location.path;
      button.innerHTML = `<span class="tree-icon tone-${location.icon}">${icon(location.icon)}</span><span class="tree-label-text"></span>`;
      button.querySelector(".tree-label-text").textContent = location.name;
      els.treeRoot.append(button);
    }
  }

  const systemHeading = document.createElement("div");
  systemHeading.className = "tree-section-label";
  systemHeading.textContent = "系统位置";
  els.treeRoot.append(systemHeading);

  const pcNode = createTreeNode({
    path: "__computer__",
    key: "__computer__",
    name: computerLabel,
    iconName: "monitor",
    tone: "drive",
    hasChildren: drives.length > 0,
    kind: "computer",
  });
  state.pcNode = pcNode;
  els.treeRoot.append(pcNode.wrapper);

  for (const drive of drives) {
    const driveNode = createTreeNode({
      path: drive.path,
      name: drive.name,
      iconName: "drive",
      tone: "drive",
      hasChildren: true,
      kind: "drive",
    });
    pcNode.children.append(driveNode.wrapper);
  }
  pcNode.loaded = true;
  setNodeExpanded(pcNode, true);

  els.locationCount.textContent = String(quickAccess.length + drives.length);
  updateSidebarSelection();
}

async function loadTreeNode(node, silent = false) {
  if (node.loading || node.loaded || (node.kind !== "dir" && node.kind !== "drive")) return;
  node.loading = true;
  node.wrapper.classList.add("is-loading");
  node.toggle.setAttribute("aria-busy", "true");

  try {
    const children = await invoke("list_tree_children", { path: node.path });
    node.children.querySelectorAll(":scope > .tree-node, :scope > .tree-empty").forEach((item) => item.remove());
    node.loaded = true;

    if (!children.length) {
      node.hasChildren = false;
      node.toggle.classList.add("no-children");
      const empty = document.createElement("div");
      empty.className = "tree-empty";
      empty.textContent = "没有子文件夹";
      node.children.append(empty);
      setNodeExpanded(node, true);
      return;
    }

    node.hasChildren = true;
    node.toggle.classList.remove("no-children");
    const fragment = document.createDocumentFragment();
    for (const child of children) {
      const childNode = createTreeNode({
        path: child.path,
        name: child.name,
        iconName: "folder",
        tone: "folder",
        hasChildren: child.hasChildren,
        kind: "dir",
        isHidden: child.isHidden,
      });
      fragment.append(childNode.wrapper);
    }
    node.children.append(fragment);
    setNodeExpanded(node, true);
  } catch (error) {
    node.loaded = false;
    setNodeExpanded(node, false);
    if (!silent) showToast(messageOf(error), "error");
  } finally {
    node.loading = false;
    node.wrapper.classList.remove("is-loading");
    node.toggle.removeAttribute("aria-busy");
  }
}

async function ensureNodeExpanded(node, silent = false) {
  if (!node || !node.hasChildren) return;
  if (!node.loaded && (node.kind === "dir" || node.kind === "drive")) {
    setNodeExpanded(node, true);
    await loadTreeNode(node, silent);
    return;
  }
  setNodeExpanded(node, true);
}

async function toggleTreeNode(nodeKey) {
  const node = state.treeNodes.get(nodeKey);
  if (!node) return;
  if (node.expanded) {
    setNodeExpanded(node, false);
    return;
  }
  await ensureNodeExpanded(node);
}

function toggleComputerNode() {
  if (!state.pcNode) return;
  setNodeExpanded(state.pcNode, !state.pcNode.expanded);
}

function updateSidebarSelection() {
  els.treeRoot.querySelectorAll(".selected").forEach((item) => item.classList.remove("selected"));
  if (!state.currentFolder) return;

  els.treeRoot.querySelectorAll(".quick-item").forEach((item) => {
    const location = state.locations.quickAccess.find((entry) => pathKey(entry.path) === item.dataset.quickKey);
    if (location && samePath(location.path, state.currentFolder)) {
      item.classList.add("selected");
    }
  });

  for (const node of state.treeNodes.values()) {
    if (node.kind !== "computer" && samePath(node.path, state.currentFolder)) {
      node.row.classList.add("selected");
      node.row.scrollIntoView({ block: "nearest" });
    }
  }
}

function getRelativeSegments(targetPath, rootPath) {
  const root = normalizePath(rootPath);
  const target = normalizePath(targetPath);
  if (isWindowsStyle(root)) {
    const relative = target.replaceAll("/", "\\").slice(root.replaceAll("/", "\\").length).replace(/^\\+/, "");
    return relative ? relative.split("\\").filter(Boolean) : [];
  }
  const relative = target.slice(root.length).replace(/^\/+/, "");
  return relative ? relative.split("/").filter(Boolean) : [];
}

async function revealPathInTree(targetPath) {
  const quickMatch = state.locations.quickAccess.some((location) => samePath(location.path, targetPath));
  if (quickMatch) {
    updateSidebarSelection();
    return;
  }

  const driveNodes = [...state.treeNodes.values()].filter((node) => node.kind === "drive");
  const rootNode = driveNodes
    .filter((node) => isPathInside(targetPath, node.path))
    .sort((left, right) => pathKey(right.path).length - pathKey(left.path).length)[0];
  if (!rootNode) {
    updateSidebarSelection();
    return;
  }

  if (state.pcNode && !state.pcNode.expanded) setNodeExpanded(state.pcNode, true);

  const relativeSegments = getRelativeSegments(targetPath, rootNode.path);
  if (relativeSegments.length && rootNode.hasChildren) {
    await ensureNodeExpanded(rootNode, true);
    let current = rootNode;
    for (let index = 0; index < relativeSegments.length && current.expanded; index += 1) {
      const expectedKey = pathKey(joinFsPath(current.path, relativeSegments[index]));
      const child = [...state.treeNodes.values()].find(
        (node) => node.kind === "dir" && node.key === expectedKey,
      );
      if (!child) break;
      current = child;
      if (index < relativeSegments.length - 1) {
        await ensureNodeExpanded(child, true);
      }
    }
  }
  updateSidebarSelection();
}

function getBreadcrumbSegments(input) {
  const normalized = normalizePath(input);
  if (/^[A-Za-z]:\\$/.test(normalized)) {
    return [{ label: normalized.slice(0, 2), path: normalized }];
  }
  if (/^[A-Za-z]:/.test(normalized)) {
    const driveRoot = `${normalized.slice(0, 2)}\\`;
    const segments = [{ label: normalized.slice(0, 2), path: driveRoot }];
    const rest = normalized.slice(3).split(/[\\/]+/).filter(Boolean);
    let accumulated = driveRoot;
    for (const part of rest) {
      accumulated = joinFsPath(accumulated, part);
      segments.push({ label: part, path: accumulated });
    }
    return segments;
  }
  if (normalized === "/") return [{ label: "/", path: "/" }];
  const segments = [{ label: "/", path: "/" }];
  let accumulated = "/";
  for (const part of normalized.split("/").filter(Boolean)) {
    accumulated = joinFsPath(accumulated, part);
    segments.push({ label: part, path: accumulated });
  }
  return segments;
}

function renderBreadcrumb() {
  state.breadcrumbs = state.currentFolder ? getBreadcrumbSegments(state.currentFolder) : [];
  els.breadcrumb.innerHTML = state.breadcrumbs.map((segment, index) => {
    const separator = index > 0
      ? `<span class="breadcrumb-separator" aria-hidden="true">${icon("chevronRight")}</span>`
      : "";
    const currentClass = index === state.breadcrumbs.length - 1 ? " is-current" : "";
    return `${separator}<span class="breadcrumb-segment"><button type="button" class="breadcrumb-button${currentClass}" data-breadcrumb-index="${index}" title="${escapeHtml(segment.path)}">${escapeHtml(segment.label)}</button></span>`;
  }).join("");
  els.breadcrumb.scrollLeft = els.breadcrumb.scrollWidth;
}

function updateNavigationControls() {
  els.backButton.disabled = state.historyIndex <= 0;
  els.forwardButton.disabled = state.historyIndex < 0 || state.historyIndex >= state.history.length - 1;
  els.upButton.disabled = !state.currentFolder || !getParentPath(state.currentFolder);
}

function getVisibleEntries() {
  const query = state.filter.trim().toLowerCase();
  if (!query) return state.entries.map((entry, index) => ({ entry, index }));
  return state.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => {
      const haystack = `${entry.name} ${entry.extension || ""}`.toLowerCase();
      return haystack.includes(query);
    });
}

function emptyFileListMarkup(isFiltered) {
  if (isFiltered) {
    return `
      <div class="empty-state file-empty">
        <div class="empty-illustration">${icon("searchEmpty")}</div>
        <h3>没有匹配的文件</h3>
        <p>当前文件夹中没有名称包含“${escapeHtml(state.filter.trim())}”的项目。</p>
        <div class="empty-hint-row">
          <button type="button" class="secondary-button" data-action="clear-filter">清除筛选</button>
        </div>
      </div>`;
  }
  return `
    <div class="empty-state file-empty">
      <div class="empty-illustration">${icon("folder")}</div>
      <h3>此文件夹为空</h3>
      <p>这里暂时没有文件或子文件夹，可以从左侧目录树浏览其他位置。</p>
    </div>`;
}

function renderFileList() {
  const visible = getVisibleEntries();
  updateViewButtons();
  els.fileArea.setAttribute("aria-label", state.currentFolder ? `${folderDisplayName(state.currentFolder)} 的文件列表` : "文件夹内容");

  if (!visible.length) {
    els.fileArea.innerHTML = emptyFileListMarkup(Boolean(state.filter.trim()));
  } else {
    els.fileArea.innerHTML = visible.map(({ entry, index }) => {
      const visual = visualForEntry(entry);
      const selectedClass = state.selected && samePath(state.selected.path, entry.path) ? " selected" : "";
      const hiddenClass = entry.isHidden ? " is-hidden-entry" : "";
      const commonClass = `file-item${selectedClass}${hiddenClass}`;
      const title = `${entry.name}\n${entry.path}`;

      if (state.view === "grid") {
        const meta = entry.isDir ? visual.label : formatSize(entry.size);
        return `
          <button type="button" class="${commonClass} file-card" data-index="${index}" role="option" aria-selected="${Boolean(selectedClass)}" title="${escapeHtml(title)}">
            <span class="file-icon tone-${visual.tone}">${icon(visual.icon)}</span>
            <span class="file-name">${escapeHtml(entry.name)}</span>
            <span class="file-kind">${escapeHtml(meta)}</span>
          </button>`;
      }

      const kindText = entry.isDir ? visual.label : `${visual.label} · ${formatDate(entry.modified)}`;
      return `
        <button type="button" class="${commonClass} file-row" data-index="${index}" role="option" aria-selected="${Boolean(selectedClass)}" title="${escapeHtml(title)}">
          <span class="file-icon tone-${visual.tone}">${icon(visual.icon)}</span>
          <span class="file-copy">
            <span class="file-name">${escapeHtml(entry.name)}</span>
            <span class="file-kind">${escapeHtml(kindText)}</span>
          </span>
          <span class="file-size">${entry.isDir ? "" : escapeHtml(formatSize(entry.size))}</span>
        </button>`;
    }).join("");
  }

  const total = state.entries.length;
  els.filterStatus.textContent = state.filter.trim() ? `筛选 ${visible.length} / ${total}` : "";
  updateSelectionStatus();
}

function renderFolderHeading() {
  if (!state.currentFolder) return;
  const folderCount = state.entries.filter((entry) => entry.isDir).length;
  const fileCount = state.entries.length - folderCount;
  els.folderTitle.textContent = folderDisplayName(state.currentFolder);
  els.folderTitle.title = state.currentFolder;
  els.folderSummary.textContent = `${folderCount} 个文件夹 · ${fileCount} 个文件`;
  els.topbarLocation.textContent = state.currentFolder;
  els.topbarLocation.title = state.currentFolder;
}

function updateSelectionStatus() {
  if (!state.currentFolder) {
    els.selectionStatus.textContent = "未打开文件夹";
    els.selectionStatus.removeAttribute("title");
    return;
  }
  const visibleCount = getVisibleEntries().length;
  if (!state.selected) {
    els.selectionStatus.textContent = `${visibleCount} 个项目`;
    return;
  }
  const selected = state.selected;
  const detail = selected.isDir ? "文件夹" : formatSize(selected.size);
  els.selectionStatus.textContent = `已选择：${selected.name} · ${detail}`;
  els.selectionStatus.title = selected.path;
}

function updateSelectedStyles() {
  els.fileArea.querySelectorAll(".file-item").forEach((element) => {
    const entry = state.entries[Number(element.dataset.index)];
    const selected = Boolean(entry && state.selected && samePath(entry.path, state.selected.path));
    element.classList.toggle("selected", selected);
    element.setAttribute("aria-selected", String(selected));
  });
}

function findFileElement(entry) {
  if (!entry) return null;
  return [...els.fileArea.querySelectorAll(".file-item")].find((element) => {
    const candidate = state.entries[Number(element.dataset.index)];
    return candidate && samePath(candidate.path, entry.path);
  }) || null;
}

function updatePreviewHeader(name, path = "") {
  els.previewName.textContent = name;
  els.previewName.title = path || name;
}

function updatePreviewActions() {
  const entry = state.selected;
  els.openButton.disabled = !entry;
  els.revealButton.disabled = !entry;

  if (entry?.isDir) {
    els.openButton.innerHTML = `${icon("folderOpen")}<span>打开文件夹</span>`;
    els.openButton.title = "进入此文件夹";
    els.openButton.setAttribute("aria-label", "打开文件夹");
  } else {
    els.openButton.innerHTML = `${icon("external")}<span>默认应用打开</span>`;
    els.openButton.title = "使用系统默认应用打开";
    els.openButton.setAttribute("aria-label", "使用系统默认应用打开");
  }
  els.revealButton.innerHTML = `${icon("locate")}<span>定位</span>`;
  els.revealButton.title = `在${fileManagerName}中显示`;
  els.revealButton.setAttribute("aria-label", `在${fileManagerName}中显示`);
}

function previewMetaBar(items) {
  const pieces = items.map((item) => {
    const className = item.path ? "meta-item path-item" : "meta-item";
    const iconPart = item.icon ? icon(item.icon) : "";
    return `<span class="${className}">${iconPart}<span>${escapeHtml(item.text)}</span></span>`;
  });
  return `<div class="preview-meta-bar">${pieces.join("")}</div>`;
}

function renderPreviewEmpty() {
  state.previewToken += 1;
  state.previewText = "";
  els.previewBody.innerHTML = `
    <div class="empty-state">
      <div class="empty-illustration">${icon("image")}</div>
      <h3>选择文件以查看预览</h3>
      <p>支持常见文本与图片，其他文件可交给系统默认应用打开。</p>
    </div>`;
}

function renderPreviewLoading(entry) {
  const visual = visualForEntry(entry);
  return `
    <div class="loading-preview">
      <div class="preview-animation">${icon(visual.icon)}</div>
      <p>正在读取“${escapeHtml(entry.name)}”…</p>
    </div>`;
}

function renderDirectoryPreview(entry, token) {
  const isCurrent = samePath(entry.path, state.currentFolder);
  const subfolderCount = isCurrent ? state.entries.filter((item) => item.isDir).length : null;
  const summary = subfolderCount === null
    ? "这是一个文件夹，可在文件列表中双击进入，或从左侧目录树继续展开。"
    : `此文件夹的第一层包含 ${subfolderCount} 个子文件夹，可在列表中继续浏览。`;
  els.previewBody.innerHTML = `
    <div class="directory-preview">
      <div class="hero-icon tone-folder">${icon("folderOpen")}</div>
      <span class="extension-chip">文件夹</span>
      <h3>${escapeHtml(entry.name)}</h3>
      <p>${summary}</p>
      <div class="state-actions">
        <button type="button" class="primary-button" data-action="preview-open">${icon("folderOpen")}<span>打开文件夹</span></button>
        <button type="button" class="secondary-button" data-action="preview-reveal">${icon("locate")}<span>在${fileManagerName}中显示</span></button>
      </div>
      <p class="state-note">${escapeHtml(entry.path)}</p>
    </div>`;
  if (token !== state.previewToken) return;
}

function renderTextPreview(preview) {
  const content = preview.content ?? "";
  const lineCount = content.length ? content.split(/\r\n|\r|\n/).length : 0;
  const extLabel = preview.extension ? preview.extension.toUpperCase() : "TXT";
  const banner = preview.truncated
    ? `<div class="text-banner">${icon("warning")}<span>${escapeHtml(preview.message || "文件较大，仅显示部分内容。")}</span></div>`
    : "";
  const body = content.length
    ? `<pre><code>${escapeHtml(content)}</code></pre>`
    : '<div class="text-empty-note">此文本文件为空</div>';

  els.previewBody.innerHTML = `
    <div class="text-preview">
      <div class="text-toolbar">
        <div class="text-facts">
          <span class="fact-pill">${lineCount} 行</span>
          <span class="fact-pill">${escapeHtml(extLabel)} 文本</span>
          <span class="fact-pill">${escapeHtml(formatSize(preview.size))}</span>
        </div>
        <button type="button" class="mini-button" data-action="copy-text" title="复制全部可见文本">${icon("copy")}<span>复制</span></button>
      </div>
      ${banner}
      <div class="text-scroll" tabindex="0">${body}</div>
      ${previewMetaBar([
        { icon: "fileText", text: "文本预览" },
        { text: `修改于 ${formatDate(preview.modified)}` },
        { icon: "folder", text: preview.path, path: true },
      ])}
    </div>`;
}

function renderImagePreview(preview, token) {
  const transparentTypes = new Set(["png", "webp", "gif", "ico"]);
  const checkerClass = transparentTypes.has(preview.extension || "") ? " is-checker" : "";
  els.previewBody.innerHTML = `
    <div class="image-preview">
      <div class="image-stage${checkerClass}">
        <img id="preview-image" src="${preview.dataUrl}" alt="${escapeHtml(preview.name)} 的图片预览" draggable="false" />
      </div>
      ${previewMetaBar([
        { icon: "image", text: preview.mimeType || "图片" },
        { text: "__dimensions__", icon: "grid" },
        { text: formatSize(preview.size) },
        { text: `修改于 ${formatDate(preview.modified)}` },
      ])}
    </div>`;

  const image = els.previewBody.querySelector("#preview-image");
  const dimensionItem = [...els.previewBody.querySelectorAll(".meta-item")].find(
    (item) => item.textContent === "__dimensions__",
  );
  const setDimensions = (text) => {
    if (dimensionItem) dimensionItem.querySelector("span:last-child").textContent = text;
  };
  image.addEventListener("load", () => {
    if (token !== state.previewToken) return;
    setDimensions(image.naturalWidth > 0 ? `${image.naturalWidth} × ${image.naturalHeight} 像素` : "矢量图");
  });
  image.addEventListener("error", () => {
    if (token !== state.previewToken) return;
    renderPreviewError(
      { ...preview, message: "当前系统 WebView 无法解码这张图片，可尝试使用默认应用打开。" },
      false,
    );
  });
  if (image.complete) {
    setDimensions(image.naturalWidth > 0 ? `${image.naturalWidth} × ${image.naturalHeight} 像素` : "矢量图");
  }
}

function renderUnsupportedPreview(preview, isSizeLimit = false) {
  const ext = preview.extension ? preview.extension.toUpperCase() : "未知类型";
  const iconName = isSizeLimit ? "warning" : preview.kind === "image" ? "image" : "fileUnknown";
  const tone = isSizeLimit ? "warning" : "generic";
  const title = isSizeLimit ? "文件过大，未生成预览" : "暂不支持预览此类型";
  const message = preview.message || "可使用系统默认应用打开此文件。";
  els.previewBody.innerHTML = `
    <div class="unsupported-state">
      <div class="hero-icon tone-${tone}">${icon(iconName)}</div>
      <span class="extension-chip">${escapeHtml(ext)}</span>
      <h3>${title}</h3>
      <p>${escapeHtml(message)}</p>
      <div class="state-actions">
        <button type="button" class="primary-button" data-action="preview-open">${icon("external")}<span>使用默认应用打开</span></button>
        <button type="button" class="secondary-button" data-action="preview-reveal">${icon("locate")}<span>在${fileManagerName}中显示</span></button>
      </div>
      <p class="state-note">${escapeHtml(formatSize(preview.size))} · 修改于 ${escapeHtml(formatDate(preview.modified))}</p>
    </div>`;
}

function renderPreviewError(payload, canRetry = true) {
  const message = payload.message || "读取此文件时发生错误。";
  const actions = [
    `<button type="button" class="primary-button" data-action="preview-open">${icon("external")}<span>使用默认应用打开</span></button>`,
    `<button type="button" class="secondary-button" data-action="preview-reveal">${icon("locate")}<span>在${fileManagerName}中显示</span></button>`,
  ];
  if (canRetry) {
    actions.unshift(
      `<button type="button" class="secondary-button" data-action="retry-preview">${icon("refresh")}<span>重试</span></button>`,
    );
  }
  els.previewBody.innerHTML = `
    <div class="error-state">
      <div class="hero-icon">${icon("warning")}</div>
      <span class="extension-chip">预览失败</span>
      <h3>无法显示文件内容</h3>
      <p>${escapeHtml(message)}</p>
      <div class="state-actions">${actions.join("")}</div>
      ${payload.path ? `<p class="state-note">${escapeHtml(payload.path)}</p>` : ""}
    </div>`;
}

function renderPreviewResult(preview, token) {
  if (preview.kind === "text") {
    state.previewText = preview.content ?? "";
    renderTextPreview(preview);
    return;
  }
  state.previewText = "";
  if (preview.kind === "image") {
    renderImagePreview(preview, token);
    return;
  }
  if (preview.kind === "too_large") {
    renderUnsupportedPreview(preview, true);
    return;
  }
  if (preview.kind === "error") {
    renderPreviewError(preview, true);
    return;
  }
  renderUnsupportedPreview(preview, false);
}

async function renderPreview(entry) {
  const token = ++state.previewToken;
  state.previewText = "";
  if (!entry) {
    renderPreviewEmpty();
    return;
  }

  updatePreviewHeader(entry.name, entry.path);
  els.previewBody.innerHTML = renderPreviewLoading(entry);

  if (entry.isDir) {
    renderDirectoryPreview(entry, token);
    return;
  }

  try {
    const preview = await invoke("get_file_preview", { path: entry.path });
    if (token !== state.previewToken) return;
    updatePreviewHeader(preview.name, preview.path);
    renderPreviewResult(preview, token);
  } catch (error) {
    if (token !== state.previewToken) return;
    renderPreviewError({
      name: entry.name,
      path: entry.path,
      size: entry.size,
      modified: entry.modified,
      extension: entry.extension,
      message: messageOf(error),
    });
  }
}

function selectEntry(entry, { scroll = true, focus = false } = {}) {
  if (!entry) return;
  state.selected = entry;
  updateSelectedStyles();
  updateSelectionStatus();
  updatePreviewHeader(entry.name, entry.path);
  updatePreviewActions();
  renderPreview(entry);

  if (scroll || focus) {
    const element = findFileElement(entry);
    if (element) {
      if (scroll) element.scrollIntoView({ block: "nearest" });
      if (focus) element.focus({ preventScroll: true });
    }
  }
}

function clearSelection() {
  state.selected = null;
  updateSelectedStyles();
  updateSelectionStatus();
  updatePreviewHeader("未选择文件");
  updatePreviewActions();
  renderPreviewEmpty();
}

function clearFilter({ focus = false } = {}) {
  state.filter = "";
  els.filterInput.value = "";
  renderFileList();
  updateSelectedStyles();
  if (focus) els.filterInput.focus();
}

function setFilterAvailability(enabled) {
  els.filterInput.disabled = !enabled;
  els.filterInput.placeholder = enabled ? "筛选当前文件夹" : "请先选择文件夹";
  els.filterInput.closest(".filter-box").classList.toggle("is-disabled", !enabled);
}

async function navigateFolder(rawPath, options = {}) {
  const target = normalizePath(rawPath);
  const {
    historyMode: requestedHistoryMode = "push",
    selectPath = null,
    silent = false,
  } = options;
  const historyMode = requestedHistoryMode === "push" && samePath(target, state.currentFolder)
    ? "replace"
    : requestedHistoryMode;
  const token = ++state.navToken;
  setNavigationLoading(true);

  try {
    const entries = await invoke("list_directory", { path: target });
    if (token !== state.navToken) return false;

    if (historyMode === "push") {
      state.history = state.history.slice(0, state.historyIndex + 1);
      state.history.push(target);
      state.historyIndex = state.history.length - 1;
    } else if (historyMode === "replace") {
      if (state.historyIndex >= 0) {
        state.history[state.historyIndex] = target;
      } else {
        state.history = [target];
        state.historyIndex = 0;
      }
    }

    state.currentFolder = target;
    state.entries = entries;
    state.filter = "";
    els.filterInput.value = "";
    setFilterAvailability(true);
    renderBreadcrumb();
    renderFolderHeading();
    renderFileList();
    updateSidebarSelection();
    updateNavigationControls();
    revealPathInTree(target);

    const retained = selectPath ? entries.find((entry) => samePath(entry.path, selectPath)) : null;
    if (retained) {
      selectEntry(retained, { scroll: true });
    } else {
      clearSelection();
    }
    return true;
  } catch (error) {
    if (token !== state.navToken) return false;
    const message = messageOf(error);
    if (!silent) showToast(message, "error");
    if (!state.currentFolder) renderInitialLoadError(message);
    return false;
  } finally {
    if (token === state.navToken) setNavigationLoading(false);
  }
}

async function goBack() {
  if (state.historyIndex <= 0) return;
  const previousIndex = state.historyIndex;
  const targetIndex = state.historyIndex - 1;
  state.historyIndex = targetIndex;
  updateNavigationControls();
  const target = state.history[state.historyIndex];
  const success = await navigateFolder(target, { historyMode: "none" });
  if (!success && state.historyIndex === targetIndex) {
    state.historyIndex = previousIndex;
    updateNavigationControls();
  }
}

async function goForward() {
  if (state.historyIndex < 0 || state.historyIndex >= state.history.length - 1) return;
  const previousIndex = state.historyIndex;
  const targetIndex = state.historyIndex + 1;
  state.historyIndex = targetIndex;
  updateNavigationControls();
  const target = state.history[state.historyIndex];
  const success = await navigateFolder(target, { historyMode: "none" });
  if (!success && state.historyIndex === targetIndex) {
    state.historyIndex = previousIndex;
    updateNavigationControls();
  }
}

async function goUp() {
  if (!state.currentFolder) return;
  const parent = getParentPath(state.currentFolder);
  if (parent) await navigateFolder(parent, { historyMode: "push" });
}

async function refreshCurrentFolder() {
  if (!state.currentFolder) {
    await initializeLocations();
    return;
  }
  await navigateFolder(state.currentFolder, {
    historyMode: "replace",
    selectPath: state.selected?.path || null,
    silent: true,
  });
}

async function openEntry(path) {
  try {
    await invoke("open_with_default", { path });
    showToast("已交给系统默认应用打开", "success");
  } catch (error) {
    showToast(messageOf(error), "error");
  }
}

async function handlePrimaryAction() {
  const entry = state.selected;
  if (!entry) return;
  if (entry.isDir) {
    await navigateFolder(entry.path, { historyMode: "push" });
  } else {
    await openEntry(entry.path);
  }
}

async function revealSelected() {
  const entry = state.selected;
  if (!entry) return;
  try {
    await invoke("reveal_in_explorer", { path: entry.path });
  } catch (error) {
    showToast(messageOf(error), "error");
  }
}

async function copyPreviewText() {
  if (!state.previewText) {
    showToast("当前没有可复制的文本", "info");
    return;
  }
  try {
    await navigator.clipboard.writeText(state.previewText);
  } catch {
    const temporary = document.createElement("textarea");
    temporary.value = state.previewText;
    temporary.style.position = "fixed";
    temporary.style.opacity = "0";
    document.body.append(temporary);
    temporary.select();
    document.execCommand("copy");
    temporary.remove();
  }
  showToast("已复制文本内容", "success");
}

function renderInitialLoadError(message) {
  state.navToken += 1;
  setNavigationLoading(false);
  state.currentFolder = null;
  state.entries = [];
  state.selected = null;
  state.breadcrumbs = [];
  setFilterAvailability(false);
  els.topbarLocation.textContent = "未连接文件系统";
  els.breadcrumb.innerHTML = "";
  els.folderTitle.textContent = "无法加载文件夹";
  els.folderSummary.textContent = "请检查访问权限或重新尝试";
  els.filterStatus.textContent = "";
  els.selectionStatus.textContent = "未能读取项目";
  els.fileArea.innerHTML = `
    <div class="empty-state file-empty">
      <div class="empty-illustration">${icon("warning")}</div>
      <h3>无法访问文件系统</h3>
      <p>${escapeHtml(message)}</p>
      <div class="empty-hint-row">
        <button type="button" class="secondary-button" data-action="retry-init">${icon("refresh")}<span>重新加载</span></button>
      </div>
    </div>`;
  updateNavigationControls();
  updatePreviewHeader("未选择文件");
  updatePreviewActions();
  renderPreviewEmpty();
}

function renderEmptyWorkspace() {
  state.navToken += 1;
  setNavigationLoading(false);
  state.currentFolder = null;
  state.entries = [];
  state.selected = null;
  state.filter = "";
  state.breadcrumbs = [];
  state.history = [];
  state.historyIndex = -1;
  els.filterInput.value = "";
  setFilterAvailability(false);
  renderBreadcrumb();
  els.topbarLocation.textContent = "未打开文件夹";
  els.topbarLocation.removeAttribute("title");
  els.folderTitle.textContent = "未打开文件夹";
  els.folderTitle.removeAttribute("title");
  els.folderSummary.textContent = "从左侧目录树选择位置开始浏览";
  els.filterStatus.textContent = "";
  els.fileArea.innerHTML = `
    <div class="empty-state file-empty">
      <div class="empty-illustration">${icon("folderOpen")}</div>
      <h3>选择文件夹开始浏览</h3>
      <p>从左侧目录树选择磁盘、挂载点或文件夹，内容会显示在这里。</p>
    </div>`;
  updateViewButtons();
  updateSidebarSelection();
  updateNavigationControls();
  updateSelectionStatus();
  updatePreviewHeader("未选择文件");
  updatePreviewActions();
  renderPreviewEmpty();
}

async function initializeLocations() {
  if (!invoke) {
    renderInitialLoadError("未检测到 Tauri 运行环境，请使用 Tauri CLI 启动桌面应用。");
    return;
  }

  els.folderTitle.textContent = "正在加载…";
  els.folderSummary.textContent = "正在读取系统位置";
  els.topbarLocation.textContent = "正在准备文件系统…";
  els.treeRoot.innerHTML = `
    <div class="tree-skeleton" aria-hidden="true">
      <span></span><span></span><span></span><span></span><span></span>
    </div>`;

  try {
    const locations = await invoke("get_system_locations");
    state.locations = {
      quickAccess: Array.isArray(locations?.quickAccess) ? locations.quickAccess : [],
      drives: Array.isArray(locations?.drives) ? locations.drives : [],
    };
    renderTree();

    if (!state.locations.quickAccess.length && !state.locations.drives.length) {
      renderInitialLoadError("未找到可访问的磁盘或用户文件夹。");
      return;
    }
    renderEmptyWorkspace();
  } catch (error) {
    renderInitialLoadError(messageOf(error));
    showToast(messageOf(error), "error");
  }
}

function bindTreeEvents() {
  els.treeRoot.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-tree-toggle]");
    if (toggle) {
      if (toggle.dataset.treeToggle === "__computer__") {
        toggleComputerNode();
      } else {
        toggleTreeNode(toggle.dataset.treeToggle);
      }
      return;
    }

    const quickButton = event.target.closest(".quick-item");
    if (quickButton) {
      const location = state.locations.quickAccess.find((item) => pathKey(item.path) === quickButton.dataset.quickKey);
      if (location) navigateFolder(location.path, { historyMode: "push" });
      return;
    }

    const label = event.target.closest("[data-tree-navigate]");
    if (label) {
      const node = state.treeNodes.get(label.dataset.treeNavigate);
      if (!node) return;
      if (node.kind === "computer") {
        toggleComputerNode();
      } else {
        navigateFolder(node.path, { historyMode: "push" });
      }
    }
  });

  els.treeRoot.addEventListener("dblclick", (event) => {
    const label = event.target.closest("[data-tree-navigate]");
    if (!label) return;
    const node = state.treeNodes.get(label.dataset.treeNavigate);
    if (!node || node.kind === "computer") return;
    toggleTreeNode(node.key);
  });
}

function bindFileEvents() {
  els.fileArea.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      const action = actionButton.dataset.action;
      if (action === "clear-filter") clearFilter({ focus: true });
      if (action === "retry-init") initializeLocations();
      return;
    }

    const item = event.target.closest(".file-item");
    if (!item) return;
    const entry = state.entries[Number(item.dataset.index)];
    if (entry) selectEntry(entry, { scroll: false });
  });

  els.fileArea.addEventListener("dblclick", (event) => {
    const item = event.target.closest(".file-item");
    if (!item) return;
    const entry = state.entries[Number(item.dataset.index)];
    if (!entry) return;
    if (entry.isDir) {
      navigateFolder(entry.path, { historyMode: "push" });
    } else {
      openEntry(entry.path);
    }
  });

  els.fileArea.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Enter"].includes(event.key)) return;
    const visible = getVisibleEntries().map(({ entry }) => entry);
    if (!visible.length) return;

    if (event.key === "Enter") {
      if (state.selected) {
        event.preventDefault();
        handlePrimaryAction();
      }
      return;
    }

    event.preventDefault();
    let currentIndex = state.selected
      ? visible.findIndex((entry) => samePath(entry.path, state.selected.path))
      : -1;
    if (event.key === "ArrowDown") currentIndex = Math.min(visible.length - 1, currentIndex + 1);
    if (event.key === "ArrowUp") currentIndex = Math.max(0, currentIndex < 0 ? 0 : currentIndex - 1);
    if (event.key === "Home") currentIndex = 0;
    if (event.key === "End") currentIndex = visible.length - 1;
    selectEntry(visible[currentIndex], { scroll: true, focus: true });
  });
}

function bindPreviewEvents() {
  els.previewBody.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "preview-open") handlePrimaryAction();
    if (action === "preview-reveal") revealSelected();
    if (action === "copy-text") copyPreviewText();
    if (action === "retry-preview" && state.selected) renderPreview(state.selected);
  });
}

function bindGlobalEvents() {
  els.refreshButton.addEventListener("click", refreshCurrentFolder);
  els.themeButton.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    applyTheme(next);
  });
  els.backButton.addEventListener("click", goBack);
  els.forwardButton.addEventListener("click", goForward);
  els.upButton.addEventListener("click", goUp);
  els.openButton.addEventListener("click", handlePrimaryAction);
  els.revealButton.addEventListener("click", revealSelected);

  els.listViewButton.addEventListener("click", () => {
    state.view = "list";
    window.localStorage.setItem(VIEW_STORAGE_KEY, state.view);
    renderFileList();
    updateSelectedStyles();
  });
  els.gridViewButton.addEventListener("click", () => {
    state.view = "grid";
    window.localStorage.setItem(VIEW_STORAGE_KEY, state.view);
    renderFileList();
    updateSelectedStyles();
  });

  els.filterInput.addEventListener("input", () => {
    state.filter = els.filterInput.value;
    renderFileList();
    updateSelectedStyles();
  });

  els.breadcrumb.addEventListener("click", (event) => {
    const button = event.target.closest("[data-breadcrumb-index]");
    if (!button) return;
    const segment = state.breadcrumbs[Number(button.dataset.breadcrumbIndex)];
    if (segment) navigateFolder(segment.path, { historyMode: "push" });
  });

  window.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {
      event.preventDefault();
      els.filterInput.focus();
      els.filterInput.select();
      return;
    }
    if (event.key === "F5") {
      event.preventDefault();
      refreshCurrentFolder();
      return;
    }
    if (event.altKey && event.key === "ArrowLeft") {
      event.preventDefault();
      goBack();
      return;
    }
    if (event.altKey && event.key === "ArrowRight") {
      event.preventDefault();
      goForward();
      return;
    }
    if (event.altKey && event.key === "ArrowUp") {
      event.preventDefault();
      goUp();
      return;
    }
    if (event.key === "Escape" && document.activeElement === els.filterInput) {
      if (els.filterInput.value) {
        clearFilter();
      } else {
        els.filterInput.blur();
      }
    }
  });
}

function bootstrap() {
  hydrateStaticIcons();
  initializeWindowControls();
  initializeTheme();
  initializeView();
  bindTreeEvents();
  bindFileEvents();
  bindPreviewEvents();
  bindGlobalEvents();
  updatePreviewActions();
  renderPreviewEmpty();
  updateNavigationControls();
  initializeLocations();
}

bootstrap();
