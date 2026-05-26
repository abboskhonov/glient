mod pty;

use pty::SessionManager;
use serde::Serialize;
use tauri::Manager;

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

/* ── PTY commands ── */

#[tauri::command]
async fn create_session(
    state: tauri::State<'_, SessionManager>,
    name: String,
    project_path: Option<String>,
    workspace_id: Option<String>,
    cols: u16,
    rows: u16,
) -> Result<String, String> {
    let manager = state.inner().clone();
    tokio::task::spawn_blocking(move || {
        manager.create_session(name, project_path, workspace_id, cols, rows)
    })
    .await
    .map_err(|e| format!("Task panicked: {}", e))?
}

#[tauri::command]
fn write_to_session(
    state: tauri::State<'_, SessionManager>,
    session_id: String,
    data: String,
) -> Result<(), String> {
    state.write_to_session(&session_id, &data)
}

#[tauri::command]
fn resize_session(
    state: tauri::State<'_, SessionManager>,
    session_id: String,
    cols: u16,
    rows: u16,
) -> Result<(), String> {
    state.resize_session(&session_id, cols, rows)
}

#[tauri::command]
fn list_sessions(
    state: tauri::State<'_, SessionManager>,
) -> Vec<(String, String, Option<String>, Option<String>)> {
    state.list_sessions()
}

#[tauri::command]
fn kill_session(
    state: tauri::State<'_, SessionManager>,
    session_id: String,
) -> Result<(), String> {
    state.kill_session(&session_id)
}

#[tauri::command]
fn rename_session(
    state: tauri::State<'_, SessionManager>,
    session_id: String,
    name: String,
) -> Result<(), String> {
    state.rename_session(&session_id, &name)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let session_manager = SessionManager::new();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(session_manager)
        .setup(|app| {
            let handle = app.handle().clone();
            let manager = app.state::<SessionManager>();
            manager.set_app_handle(handle);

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
            create_session,
            write_to_session,
            resize_session,
            list_sessions,
            kill_session,
            rename_session,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
