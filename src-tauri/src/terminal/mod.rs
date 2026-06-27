pub mod pty;

use parking_lot::Mutex;
use std::collections::HashMap;
use std::sync::Arc;
use tauri::{AppHandle, Emitter};
use tokio::sync::mpsc;

/// A terminal session managed by the backend.
pub struct TerminalSession {
    pub _id: String,
    pub pty: pty::PtySession,
    pub stdin_tx: mpsc::UnboundedSender<Vec<u8>>,
}

/// Global terminal manager holding all active sessions.
pub struct TerminalManager {
    sessions: Mutex<HashMap<String, Arc<TerminalSession>>>,
}

impl TerminalManager {
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(HashMap::new()),
        }
    }

    /// Create a new terminal session and return its ID.
    pub fn create_session(
        &self,
        app: AppHandle,
        cols: u16,
        rows: u16,
    ) -> Result<String, String> {
        let id = uuid::Uuid::new_v4().to_string();
        let (pty, stdin_tx, mut stdout_rx) =
            pty::PtySession::new(cols, rows).map_err(|e| e.to_string())?;

        let session = Arc::new(TerminalSession {
            _id: id.clone(),
            pty,
            stdin_tx: stdin_tx.clone(),
        });

        self.sessions.lock().insert(id.clone(), session);

        // Spawn a thread to forward PTY stdout to the frontend.
        let session_id = id.clone();
        std::thread::spawn(move || {
            while let Some(data) = stdout_rx.blocking_recv() {
                let encoded = base64_encode(&data);
                let _ = app.emit(
                    "terminal-output",
                    serde_json::json!({
                        "id": session_id,
                        "data": encoded,
                    }),
                );
            }
            // PTY exited.
            let _ = app.emit(
                "terminal-exit",
                serde_json::json!({
                    "id": session_id,
                }),
            );
        });

        log::info!("Created terminal session: {}", id);
        Ok(id)
    }

    /// Write data to a terminal session's stdin.
    pub fn write(&self, id: &str, data: &[u8]) -> Result<(), String> {
        let sessions = self.sessions.lock();
        let session = sessions.get(id).ok_or("Session not found")?;
        session
            .stdin_tx
            .send(data.to_vec())
            .map_err(|_| "Failed to send to stdin".to_string())
    }

    /// Resize a terminal session.
    pub fn resize(&self, id: &str, cols: u16, rows: u16) -> Result<(), String> {
        let sessions = self.sessions.lock();
        let session = sessions.get(id).ok_or("Session not found")?;
        session.pty.resize(cols, rows).map_err(|e| e.to_string())
    }

    /// Close a terminal session.
    pub fn close(&self, id: &str) -> Result<(), String> {
        let mut sessions = self.sessions.lock();
        if let Some(session) = sessions.remove(id) {
            session.pty.close();
            log::info!("Closed terminal session: {}", id);
        }
        Ok(())
    }
}

/// Simple base64 encoder (no external crate dependency).
fn base64_encode(data: &[u8]) -> String {
    const CHARS: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut output = Vec::with_capacity((data.len() + 2) / 3 * 4);
    for chunk in data.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;
        output.push(CHARS[((triple >> 18) & 0x3F) as usize]);
        output.push(CHARS[((triple >> 12) & 0x3F) as usize]);
        if chunk.len() > 1 {
            output.push(CHARS[((triple >> 6) & 0x3F) as usize]);
        } else {
            output.push(b'=');
        }
        if chunk.len() > 2 {
            output.push(CHARS[(triple & 0x3F) as usize]);
        } else {
            output.push(b'=');
        }
    }
    String::from_utf8(output).unwrap_or_default()
}
