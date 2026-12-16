// Hides the black console window when the finished app runs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// TRUST777 for Windows: one real Windows window that shows our speed test.
// On top of the website it adds three "native app" touches:
// 1. It opens at a comfortable size (88% wide, 83% tall) in the middle of your screen
// 2. The title bar and the thin window border are TRUST777 orange (Windows 11)
// 3. The window only appears once the page is drawn, so you never see a white flash
// Links to other websites open in your normal browser (the "opener" plugin).

use std::time::Duration;
use tauri::webview::PageLoadEvent;
use tauri::{Manager, PhysicalSize, WebviewWindow};

const WIDTH_SHARE: f64 = 0.88;
const HEIGHT_SHARE: f64 = 0.83;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                fit_to_screen(&window);
                paint_title_bar(&window);

                // Safety net: if the page takes too long, show the window anyway.
                let late = window.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(Duration::from_millis(2500));
                    let _ = late.show();
                });
            }
            Ok(())
        })
        // The page has finished drawing: now show the window and give it focus.
        .on_page_load(|webview, payload| {
            if payload.event() == PageLoadEvent::Finished {
                let window = webview.window();
                let _ = window.show();
                let _ = window.set_focus();
            }
        })
        .run(tauri::generate_context!())
        .expect("TRUST777 could not start");
}

// Sizes the window to 88% x 83% of the screen it opens on, then centres it.
// You can still resize, maximise, minimise and snap it like any Windows app.
fn fit_to_screen(window: &WebviewWindow) {
    let monitor = window
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| window.primary_monitor().ok().flatten());
    if let Some(monitor) = monitor {
        let screen = monitor.size();
        let width = (screen.width as f64 * WIDTH_SHARE).round() as u32;
        let height = (screen.height as f64 * HEIGHT_SHARE).round() as u32;
        let _ = window.set_size(PhysicalSize::new(width, height));
    }
    let _ = window.center();
}

// Windows 11 lets apps choose their title bar colours. COLORREF colours are
// written backwards (0x00BBGGRR), so orange #FF7900 becomes 0x000079FF.
// On Windows 10 this does nothing and the normal title bar stays.
#[cfg(windows)]
fn paint_title_bar(window: &WebviewWindow) {
    use std::ffi::c_void;
    use windows_sys::Win32::Graphics::Dwm::{
        DwmSetWindowAttribute, DWMWA_BORDER_COLOR, DWMWA_CAPTION_COLOR, DWMWA_TEXT_COLOR,
    };

    let Ok(handle) = window.hwnd() else { return };
    let hwnd = handle.0 as windows_sys::Win32::Foundation::HWND;
    let orange: u32 = 0x0000_79FF;
    let white: u32 = 0x00FF_FFFF;
    let set = |attribute, colour: &u32| unsafe {
        DwmSetWindowAttribute(hwnd, attribute as _, colour as *const u32 as *const c_void, 4);
    };
    set(DWMWA_CAPTION_COLOR, &orange);
    set(DWMWA_BORDER_COLOR, &orange);
    set(DWMWA_TEXT_COLOR, &white);
}

#[cfg(not(windows))]
fn paint_title_bar(_window: &WebviewWindow) {}
