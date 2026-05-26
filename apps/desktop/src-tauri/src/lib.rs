use serde::Serialize;

#[derive(Serialize)]
struct DirEntry {
    name: String,
    path: String,
    is_dir: bool,
}

#[tauri::command]
fn read_dir(path: String) -> Result<Vec<DirEntry>, String> {
    let entries = std::fs::read_dir(&path).map_err(|e| e.to_string())?;
    let mut result = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        let path = entry.path().to_string_lossy().to_string();
        let is_dir = entry.file_type().map_err(|e| e.to_string())?.is_dir();
        result.push(DirEntry { name, path, is_dir });
    }
    result.sort_by(|a, b| {
        match (a.is_dir, b.is_dir) {
            (true, false) => std::cmp::Ordering::Less,
            (false, true) => std::cmp::Ordering::Greater,
            _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        }
    });
    Ok(result)
}

#[tauri::command]
fn home_dir() -> Result<String, String> {
    dirs::home_dir()
        .map(|p| p.to_string_lossy().to_string())
        .ok_or_else(|| "Could not determine home directory".to_string())
}

#[tauri::command]
async fn pick_folder_portal() -> Result<Option<String>, String> {
    let request = ashpd::desktop::file_chooser::OpenFileRequest::default()
        .directory(true)
        .modal(true);

    let response = request.send().await.map_err(|e| e.to_string())?;
    let files = response.response().map_err(|e| e.to_string())?;
    let uris = files.uris();

    if uris.is_empty() {
        return Ok(None);
    }

    let uri = uris[0].to_string();
    let path = uri.strip_prefix("file://").unwrap_or(&uri);
    Ok(Some(path.to_string()))
}

#[tauri::command]
fn get_user_shell() -> String {
    if let Ok(shell) = std::env::var("SHELL") {
        if !shell.is_empty() && std::path::Path::new(&shell).exists() {
            return shell;
        }
    }
    let candidates = [
        "/usr/bin/fish",
        "/bin/fish",
        "/usr/local/bin/fish",
        "/usr/bin/zsh",
        "/bin/zsh",
        "/usr/local/bin/zsh",
        "/usr/bin/bash",
        "/bin/bash",
        "/bin/sh",
    ];
    for path in &candidates {
        if std::path::Path::new(path).exists() {
            return path.to_string();
        }
    }
    "/bin/sh".to_string()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_pty::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_dir,
            home_dir,
            pick_folder_portal,
            get_user_shell,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
