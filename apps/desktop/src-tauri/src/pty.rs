use portable_pty::{native_pty_system, CommandBuilder, MasterPty, PtySize};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};

pub struct Session {
    pub id: String,
    pub name: String,
    pub project_path: Option<String>,
    pub workspace_id: Option<String>,
    writer: Arc<Mutex<Box<dyn Write + Send>>>,
    master: Arc<Mutex<Box<dyn MasterPty + Send>>>,
}

#[derive(Clone)]
pub struct SessionManager {
    sessions: Arc<Mutex<HashMap<String, Session>>>,
    app_handle: Arc<Mutex<Option<AppHandle>>>,
}

impl SessionManager {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(Mutex::new(HashMap::new())),
            app_handle: Arc::new(Mutex::new(None)),
        }
    }

    pub fn set_app_handle(&self, handle: AppHandle) {
        let mut guard = self.app_handle.lock().unwrap();
        *guard = Some(handle);
    }

    /// Blocking PTY creation — must be called inside tokio::task::spawn_blocking.
    pub fn create_session(
        &self,
        name: String,
        project_path: Option<String>,
        workspace_id: Option<String>,
        cols: u16,
        rows: u16,
    ) -> Result<String, String> {
        let pty_system = native_pty_system();
        let pair = pty_system
            .openpty(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| e.to_string())?;

        let cmd = if cfg!(target_os = "windows") {
            let mut cmd = CommandBuilder::new("powershell.exe");
            cmd.cwd(std::env::current_dir().unwrap_or_default());
            cmd
        } else {
            let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/sh".to_string());
            let mut cmd = CommandBuilder::new(&shell);
            if let Some(ref path) = project_path {
                cmd.cwd(path);
            } else {
                cmd.cwd(std::env::current_dir().unwrap_or_default());
            }
            cmd
        };

        let mut child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;

        let master = pair.master;
        let reader = master.try_clone_reader().map_err(|e| e.to_string())?;
        let writer = master.take_writer().map_err(|e| e.to_string())?;

        let id = format!("{}", uuid::Uuid::new_v4());
        let session = Session {
            id: id.clone(),
            name: name.clone(),
            project_path: project_path.clone(),
            workspace_id: workspace_id.clone(),
            writer: Arc::new(Mutex::new(writer)),
            master: Arc::new(Mutex::new(master)),
        };

        {
            let mut sessions = self.sessions.lock().unwrap();
            sessions.insert(id.clone(), session);
        }

        // Spawn read loop thread
        let sessions = self.sessions.clone();
        let app_handle = self.app_handle.clone();
        let session_id = id.clone();
        std::thread::spawn(move || {
            let mut reader = reader;
            let mut buf = [0u8; 4096];
            loop {
                match reader.read(&mut buf) {
                    Ok(0) => {
                        let _ = app_handle.lock().unwrap().as_ref().map(|h| {
                            h.emit("session-closed", session_id.clone())
                        });
                        let mut s = sessions.lock().unwrap();
                        s.remove(&session_id);
                        break;
                    }
                    Ok(n) => {
                        let data = String::from_utf8_lossy(&buf[..n]).to_string();
                        if let Ok(guard) = app_handle.lock() {
                            if let Some(h) = guard.as_ref() {
                                let _ = h.emit("session-output", (session_id.clone(), data));
                            }
                        }
                    }
                    Err(_) => {
                        let mut s = sessions.lock().unwrap();
                        s.remove(&session_id);
                        break;
                    }
                }
            }
            let _ = child.kill();
        });

        Ok(id)
    }

    pub fn write_to_session(&self, session_id: &str, data: &str) -> Result<(), String> {
        let sessions = self.sessions.lock().unwrap();
        let session = sessions
            .get(session_id)
            .ok_or_else(|| "Session not found".to_string())?;
        let mut writer = session.writer.lock().unwrap();
        writer
            .write_all(data.as_bytes())
            .map_err(|e| e.to_string())?;
        writer.flush().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub fn resize_session(
        &self,
        session_id: &str,
        cols: u16,
        rows: u16,
    ) -> Result<(), String> {
        let sessions = self.sessions.lock().unwrap();
        let session = sessions
            .get(session_id)
            .ok_or_else(|| "Session not found".to_string())?;
        let master = session.master.lock().unwrap();
        master
            .resize(PtySize {
                rows,
                cols,
                pixel_width: 0,
                pixel_height: 0,
            })
            .map_err(|e| e.to_string())
    }

    pub fn list_sessions(&self) -> Vec<(String, String, Option<String>, Option<String>)> {
        let sessions = self.sessions.lock().unwrap();
        sessions
            .values()
            .map(|s| (s.id.clone(), s.name.clone(), s.project_path.clone(), s.workspace_id.clone()))
            .collect()
    }

    pub fn kill_session(&self, session_id: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock().unwrap();
        sessions
            .remove(session_id)
            .ok_or_else(|| "Session not found".to_string())?;
        Ok(())
    }

    pub fn rename_session(&self, session_id: &str, name: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock().unwrap();
        let session = sessions
            .get_mut(session_id)
            .ok_or_else(|| "Session not found".to_string())?;
        session.name = name.to_string();
        Ok(())
    }
}
