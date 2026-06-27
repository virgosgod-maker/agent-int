import { useState } from 'react';
import { useStore, useSelectedWorkspace, type WorkspaceTab } from '../../stores/useStore';

export function TabBar() {
  const ws = useSelectedWorkspace();
  if (!ws || ws.tabs.length < 2) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {ws.tabs.map((tab) => (
        <TabChip key={tab.id} tab={tab} isActive={tab.id === ws.selectedTabId} />
      ))}
      <NewTabButton />
    </div>
  );
}

interface TabChipProps {
  tab: WorkspaceTab;
  isActive: boolean;
}

function TabChip({ tab, isActive }: TabChipProps) {
  const store = useStore();
  const [hovered, setHovered] = useState(false);

  const displayName = tab.name ?? 'Shell';

  return (
    <button
      onClick={() => store.selectTab(tab.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        height: 30,
        padding: '0 5px 0 4px',
        background: isActive
          ? 'rgba(255,255,255,0.08)'
          : hovered
          ? 'rgba(255,255,255,0.04)'
          : 'transparent',
        border: 'none',
        borderRadius: 8,
        cursor: 'pointer',
        color: isActive ? 'var(--text-1)' : 'var(--text-3)',
        font: 'var(--font-ui-small)',
        position: 'relative',
        transition: 'all 0.12s ease-out',
      }}
    >
      {/* Tab icon */}
      <span style={{ fontSize: 14, opacity: isActive ? 1 : 0.7 }}>⌨</span>

      {/* Tab name */}
      <span
        style={{
          maxWidth: 150,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {displayName}
      </span>

      {/* Close button on hover, status dot otherwise */}
      <span style={{ width: 15, height: 15, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {hovered ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              store.closeTab(tab.id);
            }}
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: isActive ? 'var(--text-2)' : 'var(--text-3)',
              cursor: 'pointer',
            }}
          >
            ✕
          </span>
        ) : (
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: 'var(--text-4)',
              opacity: 0.4,
            }}
          />
        )}
      </span>

      {/* Active underline */}
      {isActive && (
        <div
          style={{
            position: 'absolute',
            bottom: 1.5,
            left: 4,
            right: 4,
            height: 2,
            borderRadius: 1,
            background: 'var(--accent)',
            opacity: 0.9,
          }}
        />
      )}
    </button>
  );
}

function NewTabButton() {
  const store = useStore();
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={() => store.createTab()}
      title="New Tab (Ctrl+T)"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: 26,
        height: 26,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: hovered ? 'rgba(255,255,255,0.08)' : 'transparent',
        border: 'none',
        borderRadius: '50%',
        cursor: 'pointer',
        color: 'var(--text-3)',
        fontSize: 12,
        fontWeight: 500,
        transition: 'background 0.12s ease-out',
      }}
    >
      +
    </button>
  );
}
