import { useState, useEffect, useRef } from 'react';
import { useStore, useSelectedTab } from '../../stores/useStore';

interface Command {
  id: string;
  label: string;
  shortcut?: string;
  action: () => void;
}

export function CommandPalette() {
  const store = useStore();
  const tab = useSelectedTab();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    { id: 'new-workspace', label: '新建工作区', shortcut: 'Ctrl+N', action: () => { store.createWorkspace(); store.toggleCommandPalette(); } },
    { id: 'new-tab', label: '新建标签页', shortcut: 'Ctrl+T', action: () => { store.createTab(); store.toggleCommandPalette(); } },
    { id: 'split-right', label: '向右分屏', shortcut: 'Ctrl+D', action: () => { store.splitPane('horizontal'); store.toggleCommandPalette(); } },
    { id: 'split-down', label: '向下分屏', shortcut: 'Ctrl+Shift+D', action: () => { store.splitPane('vertical'); store.toggleCommandPalette(); } },
    { id: 'close-pane', label: '关闭面板', shortcut: 'Ctrl+W', action: () => { if (tab) store.closePane(tab.focusedPaneId); store.toggleCommandPalette(); } },
    { id: 'toggle-sidebar', label: '切换侧边栏', shortcut: 'Ctrl+/', action: () => { store.toggleSidebar(); store.toggleCommandPalette(); } },
    { id: 'theme-browser', label: '主题浏览器', shortcut: 'Ctrl+Shift+T', action: () => { store.toggleThemeBrowser(); store.toggleCommandPalette(); } },
  ];

  const filtered = commands.filter((cmd) =>
    cmd.label.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        store.toggleCommandPalette();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        top: '20%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 480,
        maxHeight: 400,
        zIndex: 101,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        background: 'var(--bg-window)',
        border: '1px solid var(--border)',
        boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
      }}
    >
      {/* Search input */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px',
          borderBottom: '1px solid var(--divider)',
        }}
      >
        <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
          <circle cx="8.5" cy="8.5" r="6" stroke="var(--text-3)" strokeWidth="2" />
          <line x1="13" y1="13" x2="18" y2="18" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入命令..."
          style={{
            flex: 1,
            background: 'none',
            border: 'none',
            outline: 'none',
            color: 'var(--text-1)',
            font: 'var(--font-ui)',
            fontSize: 14,
          }}
        />
      </div>

      {/* Command list */}
      <div style={{ overflow: 'auto', padding: '6px' }}>
        {filtered.map((cmd) => (
          <button
            key={cmd.id}
            onClick={cmd.action}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '8px 10px',
              background: 'none',
              border: 'none',
              borderRadius: 7,
              cursor: 'pointer',
              color: 'var(--text-2)',
              font: 'var(--font-ui)',
              textAlign: 'left',
              transition: 'background 0.12s ease-out',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
          >
            <span>{cmd.label}</span>
            {cmd.shortcut && (
              <span
                style={{
                  font: 'var(--font-status)',
                  fontSize: 10,
                  color: 'var(--text-4)',
                  background: 'rgba(255,255,255,0.05)',
                  padding: '2px 5px',
                  borderRadius: 3,
                }}
              >
                {cmd.shortcut}
              </span>
            )}
          </button>
        ))}
        {filtered.length === 0 && (
          <div
            style={{
              padding: '20px',
              textAlign: 'center',
              color: 'var(--text-4)',
              font: 'var(--font-ui-small)',
            }}
          >
            没有匹配的命令
          </div>
        )}
      </div>
    </div>
  );
}
