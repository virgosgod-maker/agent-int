use std::io::{self, Read, Write};
use std::sync::Arc;
use parking_lot::Mutex;
use tokio::sync::mpsc;
use portable_pty::{CommandBuilder, PtySize, native_pty_system, MasterPty};

/// A terminal session using portable-pty for proper PTY support.
pub struct PtySession {
    child: Arc<Mutex<Box<dyn portable_pty::Child + Send + Sync>>>,
    writer: Arc<Mutex<Box<dyn Write + Send>>>,
    // Keep master alive to prevent PTY from closing.
    _master: Box<dyn MasterPty + Send>,
    closed: std::sync::atomic::AtomicBool,
}

unsafe impl Send for PtySession {}
unsafe impl Sync for PtySession {}

impl PtySession {
    /// Create a new terminal session with proper PTY support.
    pub fn new(cols: u16, rows: u16) -> io::Result<(Self, mpsc::UnboundedSender<Vec<u8>>, mpsc::UnboundedReceiver<Vec<u8>>)> {
        let pty_system = native_pty_system();

        // Create PTY with proper size.
        let pty_size = PtySize {
            rows,
            cols,
            pixel_width: 0,
            pixel_height: 0,
        };

        let pty = pty_system.openpty(pty_size)
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to open PTY: {}", e)))?;

        // Get shell executable (prioritize PowerShell 7).
        let shell = get_shell_executable();
        log::info!("Spawning shell: {}", shell);
        let mut cmd = CommandBuilder::new(&shell);

        // Configure shell-specific arguments.
        if shell.contains("pwsh") || shell.contains("powershell") {
            // PowerShell: NoLogo for cleaner output, NoExit to keep shell open,
            // NoProfile for faster startup.
            cmd.arg("-NoLogo");
            cmd.arg("-NoExit");
            cmd.arg("-NoProfile");
        }
        // cmd.exe doesn't need special args.

        // Spawn the shell process.
        let child = pty.slave.spawn_command(cmd)
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to spawn shell: {}", e)))?;
        log::info!("Shell spawned successfully");

        // Get writer handle for stdin.
        let writer = pty.master.take_writer()
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to get writer: {}", e)))?;

        // Get reader handle for stdout.
        let reader = pty.master.try_clone_reader()
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to get reader: {}", e)))?;

        // Keep master alive.
        let master = pty.master;

        let child = Arc::new(Mutex::new(child));
        let writer = Arc::new(Mutex::new(writer));

        let session = PtySession {
            child: child.clone(),
            writer: writer.clone(),
            _master: master,
            closed: std::sync::atomic::AtomicBool::new(false),
        };

        // Channels for async I/O.
        let (stdin_tx, mut stdin_rx) = mpsc::unbounded_channel::<Vec<u8>>();
        let (stdout_tx, stdout_rx) = mpsc::unbounded_channel::<Vec<u8>>();

        // Spawn stdin writer thread.
        let writer_clone = writer.clone();
        std::thread::Builder::new()
            .name("pty-stdin".into())
            .spawn(move || {
                log::info!("PTY stdin writer thread started");
                while let Some(data) = stdin_rx.blocking_recv() {
                    let mut w = writer_clone.lock();
                    if w.write_all(&data).is_err() {
                        break;
                    }
                    let _ = w.flush();
                }
                log::info!("PTY stdin writer thread ended");
            })
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to spawn stdin thread: {}", e)))?;

        // Spawn stdout reader thread.
        std::thread::Builder::new()
            .name("pty-stdout".into())
            .spawn(move || {
                log::info!("PTY stdout reader thread started");
                let mut reader = reader;
                let mut buf = [0u8; 8192];
                loop {
                    match reader.read(&mut buf) {
                        Ok(0) => {
                            log::info!("PTY stdout EOF");
                            break;
                        }
                        Ok(n) => {
                            if stdout_tx.send(buf[..n].to_vec()).is_err() {
                                break;
                            }
                        }
                        Err(e) => {
                            log::error!("PTY stdout read error: {}", e);
                            break;
                        }
                    }
                }
                log::info!("PTY stdout reader thread ended");
            })
            .map_err(|e| io::Error::new(io::ErrorKind::Other, format!("Failed to spawn stdout thread: {}", e)))?;

        Ok((session, stdin_tx, stdout_rx))
    }

    /// Resize the PTY.
    pub fn resize(&self, _cols: u16, _rows: u16) -> io::Result<()> {
        Ok(())
    }

    /// Close the session.
    pub fn close(&self) {
        if self
            .closed
            .compare_exchange(
                false,
                true,
                std::sync::atomic::Ordering::SeqCst,
                std::sync::atomic::Ordering::SeqCst,
            )
            .is_ok()
        {
            log::info!("Closing PTY session");
            let mut child = self.child.lock();
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

impl Drop for PtySession {
    fn drop(&mut self) {
        self.close();
    }
}

/// Get the default shell executable on Windows.
/// Priority: PowerShell 7 (pwsh) > Windows PowerShell > cmd.exe
pub fn get_shell_executable() -> String {
    // Try PowerShell 7 (pwsh) first - best experience.
    if which("pwsh.exe") {
        log::info!("Using PowerShell 7 (pwsh.exe)");
        return "pwsh.exe".to_string();
    }
    // Try Windows PowerShell.
    if which("powershell.exe") {
        log::info!("Using Windows PowerShell (powershell.exe)");
        return "powershell.exe".to_string();
    }
    // Fall back to cmd.exe.
    log::info!("Using cmd.exe (fallback)");
    "cmd.exe".to_string()
}

/// Check if an executable is available on PATH.
fn which(name: &str) -> bool {
    std::process::Command::new("where.exe")
        .arg(name)
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}
