// ── GlintTheme: Unified theme model (ported from Swift) ──────────
//
// Each theme defines terminal colors (injected into xterm.js) and chrome
// colors (CSS variables for the UI). Featured themes have hand-tuned chrome
// overrides; catalog themes derive chrome from the terminal palette.

interface ChromeOverrides {
  accent?: string;
  bgWindow?: string;
  bgPane?: string;
  bgSidebar?: string;
  text1?: string;
  text2?: string;
  text3?: string;
  text4?: string;
  sidebarTintTop?: string;
  sidebarTintBottom?: string;
  toolbarTint?: string;
  glassTint?: string;
  divider?: string;
  border?: string;
}

export interface GlintTheme {
  id: string;
  name: string;
  isDark: boolean;
  // Terminal layer (injected into xterm.js)
  background: string;
  foreground: string;
  cursor: string;
  selectionBg: string;
  selectionFg: string;
  palette: string[]; // ANSI 0..15, exactly 16
  // Chrome overrides (nil = derived from terminal)
  accentOverride?: string;
  chrome?: ChromeOverrides;
}

// ── Color utilities ──────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.replace('#', ''), 16);
  return [(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff];
}

function rgbToHex(r: number, g: number, b: number): string {
  return `${((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b))
    .toString(16)
    .slice(1)}`;
}

function mixColor(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, amount));
  return `#${rgbToHex(
    ar + (br - ar) * t,
    ag + (bg - ag) * t,
    ab + (bb - ab) * t
  )}`;
}

function darken(hex: string, amount: number): string {
  return mixColor(hex, '#000000', amount);
}

function withOpacity(hex: string, opacity: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${opacity})`;
}

// ── Chrome derivation (ported from Swift) ────────────────────────

function deriveChrome(theme: GlintTheme) {
  const { isDark, background, foreground, palette, accentOverride, chrome } = theme;

  const codexLightChrome = '#fbfbfb';
  const codexLightGlassTint = 'rgba(247,247,248,0.34)';

  const accent =
    accentOverride ??
    chrome?.accent ??
    (palette.length > 4 ? palette[4] : foreground);

  const bgWindow =
    chrome?.bgWindow ??
    (isDark ? darken(background, 0.30) : codexLightChrome);
  const bgPane = chrome?.bgPane ?? background;
  const bgSidebar = chrome?.bgSidebar ?? (isDark ? bgPane : codexLightChrome);

  const text1 = chrome?.text1 ?? foreground;
  const text2 = chrome?.text2 ?? mixColor(foreground, background, isDark ? 0.22 : 0.18);
  const text3 = chrome?.text3 ?? mixColor(foreground, background, isDark ? 0.45 : 0.38);
  const text4 = chrome?.text4 ?? mixColor(foreground, background, isDark ? 0.58 : 0.50);

  const sidebarTintTop = chrome?.sidebarTintTop ?? withOpacity(mixColor(background, accent, 0.06), 0.86);
  const sidebarTintBottom = chrome?.sidebarTintBottom ?? withOpacity(mixColor(background, accent, 0.03), 0.90);
  const toolbarTint = chrome?.toolbarTint ?? withOpacity(mixColor(background, accent, 0.05), 0.86);
  const glassTint =
    chrome?.glassTint ??
    (isDark
      ? withOpacity(mixColor(background, accent, 0.06), 0.50)
      : codexLightGlassTint);

  const divider = chrome?.divider ?? withOpacity(foreground, isDark ? 0.045 : 0.08);
  const border = chrome?.border ?? withOpacity(foreground, isDark ? 0.07 : 0.12);

  return {
    accent,
    bgWindow,
    bgPane,
    bgSidebar,
    text1,
    text2,
    text3,
    text4,
    sidebarTintTop,
    sidebarTintBottom,
    toolbarTint,
    glassTint,
    divider,
    border,
  };
}

// ── Apply theme as CSS variables ─────────────────────────────────

export function applyTheme(theme: GlintTheme) {
  const chrome = deriveChrome(theme);
  const root = document.documentElement;

  root.style.setProperty('--bg-window', chrome.bgWindow);
  root.style.setProperty('--bg-pane', chrome.bgPane);
  root.style.setProperty('--bg-sidebar', chrome.bgSidebar);
  root.style.setProperty('--text-1', chrome.text1);
  root.style.setProperty('--text-2', chrome.text2);
  root.style.setProperty('--text-3', chrome.text3);
  root.style.setProperty('--text-4', chrome.text4);
  root.style.setProperty('--accent', chrome.accent);
  root.style.setProperty('--divider', chrome.divider);
  root.style.setProperty('--border', chrome.border);
  root.style.setProperty('--sidebar-tint-top', chrome.sidebarTintTop);
  root.style.setProperty('--sidebar-tint-bottom', chrome.sidebarTintBottom);
  root.style.setProperty('--toolbar-tint', chrome.toolbarTint);
  root.style.setProperty('--glass-tint', chrome.glassTint);

  // Terminal colors
  root.style.setProperty('--term-bg', theme.background);
  root.style.setProperty('--term-fg', theme.foreground);
  root.style.setProperty('--term-cursor', theme.cursor);
  root.style.setProperty('--term-selection', theme.selectionBg);

  // Color scheme hint for scrollbar etc.
  root.setAttribute('data-theme', theme.isDark ? 'dark' : 'light');
}

// ── Built-in themes ──────────────────────────────────────────────

const ghosttyDefaultPalette = [
  '#1d1f21', '#cc6666', '#b5bd68', '#f0c674',
  '#81a2be', '#b294bb', '#8abeb7', '#c5c8c6',
  '#666666', '#d54e53', '#b9ca4a', '#e7c547',
  '#7aa6da', '#c397d8', '#70c0b1', '#eaeaea',
];

export const GLINT_DARK: GlintTheme = {
  id: 'glint-dark',
  name: 'Glint Dark',
  isDark: true,
  background: '#0b0a14',
  foreground: '#ecedf2',
  cursor: '#8c8cff',
  selectionBg: '#8c8cff',
  selectionFg: '#ecedf2',
  palette: ghosttyDefaultPalette,
  accentOverride: '#8c8cff',
  chrome: {
    bgWindow: '#0a0b10',
    bgPane: '#0b0a14',
    text1: '#ecedf2',
    text2: '#b7b9c8',
    text3: '#7e8290',
    text4: '#757a91',
    sidebarTintTop: 'rgba(19,17,28,0.86)',
    sidebarTintBottom: 'rgba(11,10,22,0.90)',
    toolbarTint: 'rgba(15,13,24,0.86)',
    glassTint: 'rgba(19,17,28,0.50)',
    divider: 'rgba(255,255,255,0.045)',
    border: 'rgba(255,255,255,0.07)',
  },
};
