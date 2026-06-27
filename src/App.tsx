import { useEffect } from 'react';
import { useStore, useSelectedWorkspace, useSelectedTab } from './stores/useStore';
import { applyTheme } from './theme/GlintTheme';
import { SidebarView } from './components/Sidebar/SidebarView';
import { ToolbarHeader } from './components/Header/ToolbarHeader';
import { PaneTreeView } from './components/Terminal/PaneTreeView';
import { CommandPalette } from './components/CommandPalette/CommandPalette';
import { ThemeBrowser } from './components/Settings/ThemeBrowser';
import './styles/globals.css';

export default function App() {
  const store = useStore();
  const ws = useSelectedWorkspace();
  const tab = useSelectedTab();

  // Apply theme CSS variables whenever theme changes.
  useEffect(() => {
    applyTheme(store.currentTheme);
  }, [store.currentTheme]);

  // Disable right-click context menu globally.
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  // Global keyboard shortcuts.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+Shift+P → Command Palette
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        store.toggleCommandPalette();
      }
      // Ctrl+/ → Toggle Sidebar
      if (e.ctrlKey && !e.shiftKey && e.key === '/') {
        e.preventDefault();
        store.toggleSidebar();
      }
      // Ctrl+N → New Workspace
      if (e.ctrlKey && !e.shiftKey && e.key === 'n') {
        e.preventDefault();
        store.createWorkspace();
      }
      // Ctrl+T → New Tab
      if (e.ctrlKey && !e.shiftKey && e.key === 't') {
        e.preventDefault();
        store.createTab();
      }
      // Ctrl+D → Split Right
      if (e.ctrlKey && !e.shiftKey && e.key === 'd') {
        e.preventDefault();
        store.splitPane('horizontal');
      }
      // Ctrl+Shift+D → Split Down
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        store.splitPane('vertical');
      }
      // Ctrl+W → Close Pane
      if (e.ctrlKey && !e.shiftKey && e.key === 'w') {
        e.preventDefault();
        if (tab) {
          store.closePane(tab.focusedPaneId);
        }
      }
      // Ctrl+Shift+T → Theme Browser
      if (e.ctrlKey && e.shiftKey && e.key === 'T') {
        e.preventDefault();
        store.toggleThemeBrowser();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tab]);

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        background: 'var(--bg-window)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}
    >
      {/* Sidebar */}
      {!store.sidebarCollapsed && (
        <div
          className="glass-sidebar"
          style={{
            width: 'var(--sidebar-width)',
            minWidth: 'var(--sidebar-width)',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid var(--divider)',
            position: 'relative',
            zIndex: 10,
          }}
        >
          <SidebarView />
        </div>
      )}

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Toolbar header */}
        <ToolbarHeader />

        {/* Terminal pane tree */}
        <div
          style={{
            flex: 1,
            background: 'var(--bg-pane)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {tab && ws && (
            <PaneTreeView node={tab.root} workspaceId={ws.id} />
          )}
        </div>
      </div>

      {/* Command Palette overlay */}
      {store.commandPaletteOpen && (
        <>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.32)',
              zIndex: 100,
            }}
            onClick={() => store.toggleCommandPalette()}
          />
          <CommandPalette />
        </>
      )}

      {/* Theme Browser overlay */}
      {store.themeBrowserOpen && (
        <>
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 100,
            }}
            onClick={() => store.toggleThemeBrowser()}
          />
          <div
            style={{
              position: 'fixed',
              top: '5%',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '80%',
              maxWidth: 800,
              height: '85%',
              zIndex: 101,
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
            }}
          >
            <ThemeBrowser />
          </div>
        </>
      )}
    </div>
  );
}
