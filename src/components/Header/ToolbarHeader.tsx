import { useState } from 'react';
import { useStore, useSelectedWorkspace } from '../../stores/useStore';
import { TabBar } from './TabBar';
import { WindowControls } from './WindowControls';

export function ToolbarHeader() {
  const store = useStore();
  const ws = useSelectedWorkspace();

  return (
    <div
      data-tauri-drag-region
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        height: 'var(--header-height)',
        padding: '0 14px 0 12px',
        background: 'var(--toolbar-tint)',
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        flexShrink: 0,
        position: 'relative',
        zIndex: 5,
      }}
    >
      {/* Leading cluster: sidebar toggle + brand */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          borderRadius: 19,
          padding: '0 4px',
          height: 38,
        }}
      >
        <ToolbarIconButton
          symbol={store.sidebarCollapsed ? '◧' : '◨'}
          help={store.sidebarCollapsed ? '显示侧边栏' : '隐藏侧边栏'}
          onClick={() => store.toggleSidebar()}
        />
        <AgintBrandMark />
      </div>

      {/* Tabs (centered) */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', minWidth: 0 }}>
        {ws && ws.tabs.length >= 2 && <TabBar />}
      </div>

      {/* Trailing cluster */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          borderRadius: 19,
          padding: '0 4px',
          height: 38,
        }}
      >
        <ToolbarIconButton
          help="命令面板 (Ctrl+Shift+P)"
          onClick={() => store.toggleCommandPalette()}
          isSettings
        />
      </div>

      {/* Window controls (minimize, maximize, close) */}
      <WindowControls />
    </div>
  );
}

function AgintBrandMark() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '0 0 0 2px' }}>
      {/* Spark icon */}
      <div
        style={{
          width: 26,
          height: 26,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
          <defs>
            <linearGradient id="sparkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff4da6" />
              <stop offset="100%" stopColor="#8c8cff" />
            </linearGradient>
            <filter id="sparkGlow">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M13 2 Q14 10 18 13 Q14 16 13 24 Q12 16 8 13 Q12 10 13 2Z"
            fill="url(#sparkGrad)"
            filter="url(#sparkGlow)"
          />
        </svg>
      </div>
      <span
        style={{
          font: '600 14px/1 Inter, system-ui, sans-serif',
          color: 'var(--text-1)',
          letterSpacing: -0.2,
        }}
      >
        Agint
      </span>
    </div>
  );
}

interface ToolbarIconProps {
  symbol?: string;
  help: string;
  onClick: () => void;
  isSettings?: boolean;
}

function ToolbarIconButton({ symbol, help, onClick, isSettings }: ToolbarIconProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      title={help}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: 38,
        height: 38,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: hovered ? 'rgba(255,255,255,0.08)' : 'transparent',
        border: 'none',
        borderRadius: '50%',
        cursor: 'pointer',
        color: 'var(--text-3)',
        fontSize: 15,
        fontWeight: 500,
        transition: 'background 0.12s ease-out',
      }}
    >
      {isSettings ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      ) : (
        symbol
      )}
    </button>
  );
}
