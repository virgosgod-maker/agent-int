import { useEffect, useRef, useCallback, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { useStore } from '../../stores/useStore';
import '@xterm/xterm/css/xterm.css';

interface Props {
  paneId: string;
  workspaceId: string;
}

export function TerminalPane({ paneId, workspaceId: _workspaceId }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const store = useStore();
  const [initialized, setInitialized] = useState(false);

  // Initialize terminal and ConPTY session.
  useEffect(() => {
    if (!containerRef.current) return;

    const terminal = new Terminal({
      theme: {
        background: store.currentTheme.background,
        foreground: store.currentTheme.foreground,
        cursor: store.currentTheme.cursor,
        selectionBackground: store.currentTheme.selectionBg,
        selectionForeground: store.currentTheme.selectionFg,
        // ANSI colors
        black: store.currentTheme.palette[0],
        red: store.currentTheme.palette[1],
        green: store.currentTheme.palette[2],
        yellow: store.currentTheme.palette[3],
        blue: store.currentTheme.palette[4],
        magenta: store.currentTheme.palette[5],
        cyan: store.currentTheme.palette[6],
        white: store.currentTheme.palette[7],
        brightBlack: store.currentTheme.palette[8],
        brightRed: store.currentTheme.palette[9],
        brightGreen: store.currentTheme.palette[10],
        brightYellow: store.currentTheme.palette[11],
        brightBlue: store.currentTheme.palette[12],
        brightMagenta: store.currentTheme.palette[13],
        brightCyan: store.currentTheme.palette[14],
        brightWhite: store.currentTheme.palette[15],
      },
      fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', 'Consolas', monospace",
      fontSize: 14,
      lineHeight: 1.2,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 10000,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);

    // WebGL renderer for performance.
    try {
      const webgl = new WebglAddon();
      terminal.loadAddon(webgl);
    } catch {
      // Fallback to canvas renderer.
      console.warn('WebGL not available, falling back to canvas renderer');
    }

    terminal.open(containerRef.current);
    fitAddon.fit();

    terminalRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Create ConPTY session.
    const cols = terminal.cols;
    const rows = terminal.rows;
    invoke<string>('create_terminal', { cols, rows }).then((sessionId) => {
      sessionIdRef.current = sessionId;
      setInitialized(true);
      console.log(`Terminal session created: ${sessionId}`);
    }).catch((err) => {
      console.error('Failed to create terminal:', err);
      terminal.write('\r\n\x1b[31mFailed to create terminal session\x1b[0m\r\n');
    });

    // Handle user input → send to PTY.
    // onData handles normal keyboard input.
    terminal.onData((data) => {
      if (sessionIdRef.current) {
        invoke('write_terminal', { id: sessionIdRef.current, data }).catch((err) => {
          console.error('Failed to write to terminal:', err);
        });
      }
    });

    // onBinary handles binary data (e.g., paste with special chars).
    terminal.onBinary((data) => {
      if (sessionIdRef.current) {
        invoke('write_terminal', { id: sessionIdRef.current, data }).catch((err) => {
          console.error('Failed to write binary to terminal:', err);
        });
      }
    });

    // Handle resize.
    const resizeObserver = new ResizeObserver(() => {
      if (fitAddonRef.current && sessionIdRef.current) {
        fitAddonRef.current.fit();
        const cols = terminal.cols;
        const rows = terminal.rows;
        invoke('resize_terminal', { id: sessionIdRef.current, cols, rows }).catch((err) => {
          console.error('Failed to resize terminal:', err);
        });
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      if (sessionIdRef.current) {
        invoke('close_terminal', { id: sessionIdRef.current }).catch(() => {});
      }
      terminal.dispose();
    };
  }, [paneId]);

  // Listen for terminal output from the backend.
  useEffect(() => {
    if (!initialized) return;

    const unlisten = listen<{ id: string; data: string }>('terminal-output', (event) => {
      if (event.payload.id === sessionIdRef.current && terminalRef.current) {
        // Decode base64 to binary data properly.
        const binaryStr = atob(event.payload.data);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        // Write binary data to terminal.
        terminalRef.current.write(bytes);
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, [initialized]);

  // Focus pane on click.
  const handleClick = useCallback(() => {
    store.focusPane(paneId);
    terminalRef.current?.focus();
  }, [paneId]);

  return (
    <div
      onClick={handleClick}
      style={{
        width: '100%',
        height: '100%',
        background: store.currentTheme.background,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          padding: '4px 0',
        }}
      />
    </div>
  );
}
