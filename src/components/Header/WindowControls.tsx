import { useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';

export function WindowControls() {
  const [hoveredBtn, setHoveredBtn] = useState<string | null>(null);

  const handleMinimize = async () => {
    try {
      const win = getCurrentWindow();
      await win.minimize();
    } catch (e) {
      console.error('Failed to minimize:', e);
    }
  };

  const handleMaximize = async () => {
    try {
      const win = getCurrentWindow();
      const isMaximized = await win.isMaximized();
      if (isMaximized) {
        await win.unmaximize();
      } else {
        await win.maximize();
      }
    } catch (e) {
      console.error('Failed to maximize:', e);
    }
  };

  const handleClose = async () => {
    try {
      const win = getCurrentWindow();
      await win.close();
    } catch (e) {
      console.error('Failed to close:', e);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'stretch',
        height: '100%',
        marginLeft: 8,
        WebkitAppRegion: 'no-drag',
      } as React.CSSProperties}
    >
      {/* Minimize */}
      <button
        onClick={handleMinimize}
        onMouseEnter={() => setHoveredBtn('min')}
        onMouseLeave={() => setHoveredBtn(null)}
        style={{
          width: 46,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: hoveredBtn === 'min' ? 'rgba(255,255,255,0.10)' : 'transparent',
          border: 'none',
          cursor: 'pointer',
          transition: 'background 0.1s ease-out',
        }}
        title="Minimize"
      >
        <svg width="10" height="1" viewBox="0 0 10 1" fill="none">
          <rect width="10" height="1" fill="var(--text-2)" />
        </svg>
      </button>

      {/* Maximize / Restore */}
      <button
        onClick={handleMaximize}
        onMouseEnter={() => setHoveredBtn('max')}
        onMouseLeave={() => setHoveredBtn(null)}
        style={{
          width: 46,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: hoveredBtn === 'max' ? 'rgba(255,255,255,0.10)' : 'transparent',
          border: 'none',
          cursor: 'pointer',
          transition: 'background 0.1s ease-out',
        }}
        title="Maximize"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <rect x="0.5" y="0.5" width="9" height="9" stroke="var(--text-2)" strokeWidth="1" fill="none" />
        </svg>
      </button>

      {/* Close */}
      <button
        onClick={handleClose}
        onMouseEnter={() => setHoveredBtn('close')}
        onMouseLeave={() => setHoveredBtn(null)}
        style={{
          width: 46,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: hoveredBtn === 'close' ? '#e81123' : 'transparent',
          border: 'none',
          cursor: 'pointer',
          transition: 'background 0.1s ease-out',
        }}
        title="Close"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path
            d="M1 1L9 9M9 1L1 9"
            stroke={hoveredBtn === 'close' ? '#fff' : 'var(--text-2)'}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
}
