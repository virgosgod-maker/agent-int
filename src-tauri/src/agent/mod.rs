use std::io;
use std::sync::Arc;
use parking_lot::Mutex;
use tauri::{AppHandle, Emitter};

/// Agent bridge using Windows Named Pipes.
/// Listens on `\\.\pipe\glint-agent` for JSON hook events from CLI agents.
pub struct AgentBridge {
    pipe_path: String,
    running: Arc<Mutex<bool>>,
}

/// Hook event received from an agent.
#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct AgentHookEvent {
    pub pane: String,
    pub hook: String,
    #[serde(default)]
    pub agent: Option<String>,
    #[serde(default, rename = "session_b64")]
    pub session_b64: Option<String>,
}

impl AgentBridge {
    pub fn new() -> Self {
        Self {
            pipe_path: r"\\.\pipe\glint-agent".to_string(),
            running: Arc::new(Mutex::new(false)),
        }
    }

    /// Start listening for agent connections on the named pipe.
    pub fn start(&self, app: AppHandle) {
        let running = self.running.clone();
        let pipe_path = self.pipe_path.clone();

        // Mark as running.
        *running.lock() = true;

        std::thread::spawn(move || {
            log::info!("Agent bridge starting on {}", pipe_path);

            loop {
                if !*running.lock() {
                    break;
                }

                // Create a named pipe instance.
                match create_named_pipe(&pipe_path) {
                    Ok(pipe_handle) => {
                        // Wait for a client to connect.
                        if let Err(e) = connect_named_pipe(pipe_handle) {
                            log::warn!("Failed to connect pipe: {:?}", e);
                            close_handle(pipe_handle);
                            continue;
                        }

                        // Handle the connection.
                        let app_clone = app.clone();
                        let running_clone = running.clone();
                        std::thread::spawn(move || {
                            handle_pipe_connection(pipe_handle, app_clone, running_clone);
                        });
                    }
                    Err(e) => {
                        log::error!("Failed to create named pipe: {:?}", e);
                        // Wait before retrying.
                        std::thread::sleep(std::time::Duration::from_secs(1));
                    }
                }
            }

            log::info!("Agent bridge stopped");
        });
    }

    /// Stop the agent bridge.
    pub fn stop(&self) {
        *self.running.lock() = false;
    }
}

/// Create a Windows named pipe.
fn create_named_pipe(path: &str) -> io::Result<isize> {
    use windows::Win32::Foundation::*;
    use windows::Win32::Storage::FileSystem::*;
    use windows::Win32::System::Pipes::*;

    unsafe {
        let path_wide: Vec<u16> = path.encode_utf16().chain(std::iter::once(0)).collect();

        let handle = CreateNamedPipeW(
            windows::core::PCWSTR(path_wide.as_ptr()),
            PIPE_ACCESS_DUPLEX,
            PIPE_TYPE_MESSAGE | PIPE_READMODE_MESSAGE | PIPE_WAIT,
            1, // Max instances
            4096, // Out buffer
            4096, // In buffer
            0, // Default timeout
            None, // Security attributes
        );

        if handle == INVALID_HANDLE_VALUE {
            return Err(io::Error::last_os_error());
        }

        Ok(handle.0 as isize)
    }
}

/// Wait for a client to connect to the named pipe.
fn connect_named_pipe(handle: isize) -> io::Result<()> {
    use windows::Win32::Foundation::*;
    use windows::Win32::System::Pipes::*;

    unsafe {
        let h = HANDLE(handle as *mut _);
        if ConnectNamedPipe(h, None).is_ok() {
            Ok(())
        } else {
            let err = GetLastError();
            // ERROR_PIPE_CONNECTED means client connected before we called ConnectNamedPipe.
            if err == ERROR_PIPE_CONNECTED {
                Ok(())
            } else {
                Err(io::Error::from_raw_os_error(err.0 as i32))
            }
        }
    }
}

/// Handle a pipe connection - read JSON messages and emit events.
fn handle_pipe_connection(handle: isize, app: AppHandle, running: Arc<Mutex<bool>>) {
    use windows::Win32::Foundation::*;
    use windows::Win32::Storage::FileSystem::*;

    let h = HANDLE(handle as *mut _);

    let mut buf = vec![0u8; 4096];
    let mut accumulated = Vec::new();

    loop {
        if !*running.lock() {
            break;
        }

        let mut bytes_read: u32 = 0;
        let result = unsafe {
            ReadFile(h, Some(&mut buf), Some(&mut bytes_read), None)
        };

        if result.is_err() || bytes_read == 0 {
            break;
        }

        accumulated.extend_from_slice(&buf[..bytes_read as usize]);

        // Process complete lines (JSON messages separated by newlines).
        while let Some(newline_pos) = accumulated.iter().position(|&b| b == b'\n') {
            let line = accumulated[..newline_pos].to_vec();
            accumulated.drain(..=newline_pos);

            if line.is_empty() {
                continue;
            }

            // Parse the JSON message.
            match serde_json::from_slice::<AgentHookEvent>(&line) {
                Ok(event) => {
                    log::debug!("Agent hook: {:?}", event);
                    let _ = app.emit("agent-hook", &event);
                }
                Err(e) => {
                    log::warn!("Failed to parse agent hook: {} (line: {:?})", e, String::from_utf8_lossy(&line));
                }
            }
        }

        // Prevent buffer overflow.
        if accumulated.len() > 1024 * 1024 {
            log::warn!("Agent buffer overflow, clearing");
            accumulated.clear();
        }
    }

    unsafe {
        use windows::Win32::System::Pipes::*;
        let _ = DisconnectNamedPipe(h);
        let _ = CloseHandle(h);
    }
}

fn close_handle(handle: isize) {
    use windows::Win32::Foundation::*;
    unsafe {
        let _ = CloseHandle(HANDLE(handle as *mut _));
    }
}
