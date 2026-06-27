# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agint is a Tauri v2 desktop terminal application for AI agents. It combines a React frontend (Zustand + xterm.js) with a Rust backend (PTY management + Windows Named Pipe agent bridge).

## Commands

```bash
# Development
npx tauri dev              # Start dev server (Vite + Rust hot-reload)

# Build
npx tauri build            # Production build (NSIS + MSI installers)

# Frontend only
npm run dev                # Vite dev server on localhost:5173
npm run build              # tsc -b && vite build
npm run lint               # oxlint (not ESLint)

# Rust only
cd src-tauri && cargo check
```

## Architecture

### Two communication channels between frontend and backend:

**Tauri Commands** (`invoke`/`listen`):
- Terminal lifecycle: `create_terminal`, `write_terminal`, `resize_terminal`, `close_terminal`, `get_shell`
- Git: `git_status`, `git_branch`, `git_is_repo`
- Backend emits `terminal-output` (base64-encoded) and `terminal-exit` events

**Agent Bridge** (Windows Named Pipe `\\.\pipe\glint-agent`):
- Newline-delimited JSON: `{ pane, hook, agent?, session_b64? }`
- Forwarded to frontend as `agent-hook` Tauri events

### Frontend (`src/`)
- **Single flat Zustand store** (`stores/useStore.ts`) — no slices, no persistence
- **Workspace > Tab > Pane tree** — panes form a recursive binary tree (`SplitNode`)
- Derived state via `useSelectedWorkspace()` / `useSelectedTab()` hooks (not store getters)
- Theme system applies CSS variables to `document.documentElement`

### Rust backend (`src-tauri/src/`)
- Global singletons via `OnceLock`: `TERMINAL_MANAGER`, `AGENT_BRIDGE`
- PTY stdout is base64-encoded (hand-rolled encoder, no crate)
- Shell detection: `pwsh.exe` > `powershell.exe` > `cmd.exe`
- Agent bridge uses raw Win32 Named Pipe API (not tokio)

## TypeScript Conventions

- `verbatimModuleSyntax: true` — type-only imports must use `import type { ... }`
- `erasableSyntaxOnly: true` — no enums, namespaces, or parameter properties
- `noUnusedLocals` / `noUnusedParameters` enforced — unused code causes build failure

## Known Stubs

- `resize_terminal` is a no-op (PTY resize not implemented)
- `SplitContainer` drag-to-resize handler is voided (ratio not persisted)
- No state persistence across app restarts
