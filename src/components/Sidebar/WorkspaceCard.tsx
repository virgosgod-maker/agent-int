import { useState, useRef, useEffect } from 'react';
import { useStore, type Workspace, type SplitNode } from '../../stores/useStore';

interface Props {
  workspace: Workspace;
}

export function WorkspaceCard({ workspace }: Props) {
  const store = useStore();
  const [hovered, setHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(workspace.name);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = store.selectedWorkspaceId === workspace.id;

  const tab = workspace.tabs.find((t) => t.id === workspace.selectedTabId);
  const paneCount = tab ? countLeaves(tab.root) : 0;
  const tabCount = workspace.tabs.length;

  // Focus input when editing starts.
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // Close context menu on click outside.
  useEffect(() => {
    if (!contextMenu) return;
    const handleClick = () => setContextMenu(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, [contextMenu]);

  const handleRename = () => {
    setIsEditing(true);
    setDraftName(workspace.name);
    setContextMenu(null);
  };

  const handleRenameSubmit = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== workspace.name) {
      store.renameWorkspace(workspace.id, trimmed);
    }
    setIsEditing(false);
  };

  const handleRenameCancel = () => {
    setDraftName(workspace.name);
    setIsEditing(false);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    store.selectWorkspace(workspace.id);
    setContextMenu({ x: e.clientX, y: e.clientY });
  };

  const handleDelete = () => {
    store.deleteWorkspace(workspace.id);
    setContextMenu(null);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => {
          if (!isEditing) store.selectWorkspace(workspace.id);
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onContextMenu={handleContextMenu}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          width: '100%',
          padding: 8,
          background: active
            ? 'rgba(140,140,255,0.10)'
            : hovered
            ? 'rgba(255,255,255,0.04)'
            : 'transparent',
          border: 'none',
          borderRadius: 'var(--radius-md)',
          cursor: isEditing ? 'text' : 'pointer',
          textAlign: 'left',
          position: 'relative',
          transition: 'background 0.18s ease-out, transform 0.16s ease-out',
          transform: hovered && !isEditing ? 'scale(1.005)' : 'scale(1)',
        }}
      >
        {/* Active indicator bar */}
        {active && (
          <div
            style={{
              position: 'absolute',
              left: 2,
              top: 6,
              bottom: 6,
              width: 3,
              borderRadius: 1.5,
              background: 'var(--accent)',
            }}
          />
        )}

        {/* Icon */}
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            background: active ? 'var(--accent)' : 'rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 14,
            fontWeight: 600,
            color: active ? '#fff' : 'var(--text-2)',
            flexShrink: 0,
          }}
        >
          {workspace.name.charAt(0).toUpperCase()}
        </div>

        {/* Name and metadata */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameSubmit();
                if (e.key === 'Escape') handleRenameCancel();
              }}
              onBlur={handleRenameSubmit}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.10)',
                border: '1px solid var(--accent)',
                borderRadius: 4,
                padding: '2px 6px',
                color: 'var(--text-1)',
                font: 'var(--font-ui)',
                outline: 'none',
              }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <>
              <div
                style={{
                  font: 'var(--font-ui)',
                  fontWeight: active ? 600 : 500,
                  color: active ? 'var(--text-1)' : 'var(--text-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {workspace.name}
              </div>
              <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
                {tabCount > 1 && (
                  <span
                    style={{
                      font: 'var(--font-status)',
                      fontSize: 9.5,
                      color: active ? 'var(--accent)' : 'var(--text-3)',
                      background: active ? 'rgba(140,140,255,0.14)' : 'rgba(255,255,255,0.05)',
                      padding: '2px 5px',
                      borderRadius: '999px',
                    }}
                  >
                    {tabCount} tabs
                  </span>
                )}
                <span
                  style={{
                    font: 'var(--font-status)',
                    fontSize: 9.5,
                    color: active ? 'var(--accent)' : 'var(--text-3)',
                    background: active ? 'rgba(140,140,255,0.14)' : 'rgba(255,255,255,0.05)',
                    padding: '2px 5px',
                    borderRadius: '999px',
                  }}
                >
                  {paneCount} {paneCount === 1 ? 'pane' : 'panes'}
                </span>
              </div>
            </>
          )}
        </div>
      </button>

      {/* Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            zIndex: 1000,
            background: 'var(--bg-window)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '4px',
            minWidth: 160,
            boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
          }}
        >
          <ContextMenuItem label="重命名" onClick={handleRename} />
          <ContextMenuItem label="新建工作区" onClick={() => { store.createWorkspace(); setContextMenu(null); }} />
          <div style={{ height: 1, background: 'var(--divider)', margin: '4px 0' }} />
          <ContextMenuItem label="关闭工作区" onClick={handleDelete} danger />
        </div>
      )}
    </div>
  );
}

function ContextMenuItem({ label, onClick, danger }: { label: string; onClick: () => void; danger?: boolean }) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'block',
        width: '100%',
        padding: '6px 12px',
        background: hovered ? (danger ? 'rgba(255,50,50,0.15)' : 'rgba(255,255,255,0.08)') : 'transparent',
        border: 'none',
        borderRadius: 6,
        cursor: 'pointer',
        color: danger ? '#ff6b6b' : 'var(--text-2)',
        font: 'var(--font-ui-small)',
        textAlign: 'left',
        transition: 'background 0.12s ease-out',
      }}
    >
      {label}
    </button>
  );
}

function countLeaves(node: SplitNode): number {
  if (node.type === 'leaf') return 1;
  return countLeaves(node.a) + countLeaves(node.b);
}
