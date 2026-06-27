mod terminal;
mod agent;
mod git;

use std::sync::OnceLock;
use terminal::TerminalManager;
use agent::AgentBridge;

static TERMINAL_MANAGER: OnceLock<TerminalManager> = OnceLock::new();
static AGENT_BRIDGE: OnceLock<AgentBridge> = OnceLock::new();

fn terminal() -> &'static TerminalManager {
    TERMINAL_MANAGER.get_or_init(TerminalManager::new)
}

fn agent_bridge() -> &'static AgentBridge {
    AGENT_BRIDGE.get_or_init(AgentBridge::new)
}

// ── Tauri Commands ──────────────────────────────────────────────

#[tauri::command]
fn create_terminal(app: tauri::AppHandle, cols: u16, rows: u16) -> Result<String, String> {
    terminal().create_session(app, cols, rows)
}

#[tauri::command]
fn write_terminal(id: String, data: String) -> Result<(), String> {
    // Convert string to bytes, handling escape sequences properly.
    let bytes = data.into_bytes();
    log::debug!("write_terminal: session={}, bytes={}", id, bytes.len());
    terminal().write(&id, &bytes)
}

#[tauri::command]
fn resize_terminal(id: String, cols: u16, rows: u16) -> Result<(), String> {
    terminal().resize(&id, cols, rows)
}

#[tauri::command]
fn close_terminal(id: String) -> Result<(), String> {
    terminal().close(&id)
}

#[tauri::command]
fn get_shell() -> String {
    terminal::pty::get_shell_executable()
}

// ── App Entry ───────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(log::LevelFilter::Info)
                .build(),
        )
        .setup(|app| {
            log::info!("Glint starting up on {}", std::env::consts::OS);

            // Start the agent bridge for AI agent communication.
            let bridge = agent_bridge();
            bridge.start(app.handle().clone());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            create_terminal,
            write_terminal,
            resize_terminal,
            close_terminal,
            get_shell,
            git::git_status,
            git::git_branch,
            git::git_is_repo,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
