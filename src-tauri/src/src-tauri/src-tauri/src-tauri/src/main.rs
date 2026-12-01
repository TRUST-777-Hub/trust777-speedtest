// Hides the black console window when the finished app runs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// Opens one window and shows our website inside it. That's the whole app.
fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("TRUST777 could not start");
}