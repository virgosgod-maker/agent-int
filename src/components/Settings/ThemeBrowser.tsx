import { useState } from 'react';
import { useStore } from '../../stores/useStore';
import { THEME_CATALOG, getDarkThemes, getLightThemes } from '../../theme/themeCatalog';
import type { GlintTheme } from '../../theme/GlintTheme';

export function ThemeBrowser() {
  const store = useStore();
  const [filter, setFilter] = useState<'all' | 'dark' | 'light'>('all');
  const [search, setSearch] = useState('');

  const themes = filter === 'dark'
    ? getDarkThemes()
    : filter === 'light'
    ? getLightThemes()
    : THEME_CATALOG;

  const filtered = search
    ? themes.filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
    : themes;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      background: 'var(--bg-window)',
      borderRadius: 'var(--radius-lg)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--divider)',
      }}>
        <h2 style={{
          font: '600 16px/1.2 Inter, system-ui, sans-serif',
          color: 'var(--text-1)',
          margin: 0,
          marginBottom: 12,
        }}>
          Theme Browser
        </h2>

        {/* Search */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 10px',
          height: 32,
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid var(--border)',
          marginBottom: 12,
        }}>
          <svg width="12" height="12" viewBox="0 0 20 20" fill="none">
            <circle cx="8.5" cy="8.5" r="6" stroke="var(--text-3)" strokeWidth="2" />
            <line x1="13" y1="13" x2="18" y2="18" stroke="var(--text-3)" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search themes..."
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              outline: 'none',
              color: 'var(--text-1)',
              font: 'var(--font-ui-small)',
            }}
          />
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 4 }}>
          {(['all', 'dark', 'light'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '4px 12px',
                borderRadius: 6,
                border: 'none',
                background: filter === f ? 'var(--accent)' : 'rgba(255,255,255,0.05)',
                color: filter === f ? '#fff' : 'var(--text-3)',
                font: '500 11px/1.4 Inter, system-ui, sans-serif',
                cursor: 'pointer',
                transition: 'all 0.12s ease-out',
                textTransform: 'capitalize',
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Theme grid */}
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '12px 20px',
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 12,
        }}>
          {filtered.map(theme => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              isActive={store.currentTheme.id === theme.id}
              onSelect={() => store.setTheme(theme)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface ThemeCardProps {
  theme: GlintTheme;
  isActive: boolean;
  onSelect: () => void;
}

function ThemeCard({ theme, isActive, onSelect }: ThemeCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: isActive
          ? '2px solid var(--accent)'
          : hovered
          ? '2px solid var(--border)'
          : '2px solid transparent',
        background: 'transparent',
        cursor: 'pointer',
        transition: 'all 0.12s ease-out',
        transform: hovered ? 'scale(1.02)' : 'scale(1)',
      }}
    >
      {/* Color preview */}
      <div style={{
        height: 48,
        background: theme.background,
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        gap: 4,
      }}>
        {/* ANSI color preview */}
        {theme.palette.slice(0, 8).map((color, i) => (
          <div
            key={i}
            style={{
              width: 16,
              height: 16,
              borderRadius: 4,
              background: color,
              border: '1px solid rgba(0,0,0,0.2)',
            }}
          />
        ))}
      </div>

      {/* Theme info */}
      <div style={{
        padding: '8px 10px',
        background: theme.background,
        borderTop: `1px solid ${theme.foreground}22`,
      }}>
        <div style={{
          font: '500 11px/1.4 Inter, system-ui, sans-serif',
          color: theme.foreground,
          textAlign: 'left',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {theme.name}
        </div>
        <div style={{
          font: '400 9px/1.4 Inter, system-ui, sans-serif',
          color: theme.foreground,
          opacity: 0.6,
          textAlign: 'left',
        }}>
          {theme.isDark ? 'Dark' : 'Light'}
        </div>
      </div>
    </button>
  );
}
