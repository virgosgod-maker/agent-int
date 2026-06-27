import { useState } from 'react';
import { useStore } from '../../stores/useStore';
import { WorkspaceCard } from './WorkspaceCard';

export function SidebarView() {
  const store = useStore();
  const [searchText, setSearchText] = useState('');

  const filtered = store.workspaces.filter((ws) => {
    if (!searchText.trim()) return true;
    return ws.name.toLowerCase().includes(searchText.toLowerCase());
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Traffic light spacer */}
      <div style={{ height: 38, flexShrink: 0 }} />

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
        {/* Search field */}
        <div style={{ padding: '0 12px 4px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '0 10px',
              height: 28,
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid var(--border)',
            }}
          >
            <svg width="11" height="11" viewBox="0 0 20 20" fill="none" style={{ flexShrink: 0 }}>
              <circle cx="8.5" cy="8.5" r="6" stroke="var(--text-3)" strokeWidth="2" />
              <line x1="13" y1="13" x2="18" y2="18" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search"
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                outline: 'none',
                color: 'var(--text-1)',
                font: 'var(--font-ui-small)',
              }}
            />
            {searchText && (
              <button
                onClick={() => setSearchText('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-4)',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Workspace list */}
        <div style={{ flex: 1, overflow: 'auto', padding: '0 10px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '6px 4px 8px',
            }}
          >
            <span className="font-section" style={{ color: 'var(--text-4)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
              工作区
            </span>
            <span style={{ marginLeft: 'auto', font: 'var(--font-status)', color: 'var(--text-4)' }}>
              {store.workspaces.length}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filtered.map((ws) => (
              <WorkspaceCard key={ws.id} workspace={ws} />
            ))}
          </div>
        </div>

        {/* Bottom section */}
        <div style={{ padding: '10px', borderTop: '1px solid var(--divider)' }}>
          <button
            onClick={() => store.createWorkspace()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: '100%',
              padding: 8,
              background: 'none',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              color: 'var(--text-2)',
              font: 'var(--font-ui-small)',
              transition: 'background 0.16s ease-out',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 28,
                height: 28,
                borderRadius: 7,
                background: 'rgba(140,140,255,0.18)',
                color: 'var(--accent)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              +
            </span>
            新建工作区
          </button>
        </div>
      </div>
    </div>
  );
}
