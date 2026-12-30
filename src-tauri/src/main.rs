// 在 Windows 发布版本中隐藏额外的控制台窗口。
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    filehub_lib::run()
}
