import { create } from 'zustand';
import { GLINT_DARK, type GlintTheme } from '../theme/GlintTheme';

// ── Types ────────────────────────────────────────────────────────

interface SplitNodeLeaf {
  type: 'leaf';
  paneId: string;
}

interface SplitNodeSplit {
  type: 'split';
  direction: 'horizontal' | 'vertical';
  ratio: number;
  a: SplitNode;
  b: SplitNode;
}

export type SplitNode = SplitNodeLeaf | SplitNodeSplit;

export interface WorkspaceTab {
  id: string;
  name: string | null;
  root: SplitNode;
  focusedPaneId: string;
}

export interface Workspace {
  id: string;
  name: string;
  tabs: WorkspaceTab[];
  selectedTabId: string;
  source: { type: 'local'; path?: string };
}

interface Store {
  // State
  workspaces: Workspace[];
  selectedWorkspaceId: string | null;
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  themeBrowserOpen: boolean;
  currentTheme: GlintTheme;

  // Actions
  createWorkspace: () => void;
  selectWorkspace: (id: string) => void;
  deleteWorkspace: (id: string) => void;
  renameWorkspace: (id: string, newName: string) => void;
  createTab: () => void;
  selectTab: (tabId: string) => void;
  closeTab: (tabId: string) => void;
  splitPane: (direction: 'horizontal' | 'vertical') => void;
  closePane: (paneId: string) => void;
  focusPane: (paneId: string) => void;
  toggleSidebar: () => void;
  toggleCommandPalette: () => void;
  toggleThemeBrowser: () => void;
  setTheme: (theme: GlintTheme) => void;
}

// ── Helpers ──────────────────────────────────────────────────────

function generateId(): string {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

function createDefaultTab(): WorkspaceTab {
  const paneId = generateId();
  return {
    id: generateId(),
    name: null,
    root: { type: 'leaf', paneId },
    focusedPaneId: paneId,
  };
}

function createDefaultWorkspace(): Workspace {
  const tab = createDefaultTab();
  return {
    id: generateId(),
    name: `Workspace`,
    tabs: [tab],
    selectedTabId: tab.id,
    source: { type: 'local' },
  };
}

// ── Store ────────────────────────────────────────────────────────

export const useStore = create<Store>((set) => {
  const initialWorkspace = createDefaultWorkspace();

  return {
    // State
    workspaces: [initialWorkspace],
    selectedWorkspaceId: initialWorkspace.id,
    sidebarCollapsed: false,
    commandPaletteOpen: false,
    themeBrowserOpen: false,
    currentTheme: GLINT_DARK,

    // ── Workspace actions ────────────────────────────────────────

    createWorkspace: () => {
      const ws = createDefaultWorkspace();
      set((state) => ({
        workspaces: [...state.workspaces, ws],
        selectedWorkspaceId: ws.id,
      }));
    },

    selectWorkspace: (id) => {
      set({ selectedWorkspaceId: id });
    },

    deleteWorkspace: (id) => {
      set((state) => {
        const filtered = state.workspaces.filter((w) => w.id !== id);
        if (filtered.length === 0) {
          const ws = createDefaultWorkspace();
          return { workspaces: [ws], selectedWorkspaceId: ws.id };
        }
        const newSelected =
          state.selectedWorkspaceId === id ? filtered[0].id : state.selectedWorkspaceId;
        return { workspaces: filtered, selectedWorkspaceId: newSelected };
      });
    },

    renameWorkspace: (id, newName) => {
      set((state) => ({
        workspaces: state.workspaces.map((w) =>
          w.id === id ? { ...w, name: newName } : w
        ),
      }));
    },

    // ── Tab actions ──────────────────────────────────────────────

    createTab: () => {
      const tab = createDefaultTab();
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const updated = {
          ...ws,
          tabs: [...ws.tabs, tab],
          selectedTabId: tab.id,
        };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updated : w)),
        };
      });
    },

    selectTab: (tabId) => {
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const updated = { ...ws, selectedTabId: tabId };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updated : w)),
        };
      });
    },

    closeTab: (tabId) => {
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const filtered = ws.tabs.filter((t) => t.id !== tabId);
        if (filtered.length === 0) {
          const tab = createDefaultTab();
          const updated = { ...ws, tabs: [tab], selectedTabId: tab.id };
          return {
            workspaces: state.workspaces.map((w) => (w.id === ws.id ? updated : w)),
          };
        }
        const newSelected = ws.selectedTabId === tabId ? filtered[0].id : ws.selectedTabId;
        const updated = { ...ws, tabs: filtered, selectedTabId: newSelected };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updated : w)),
        };
      });
    },

    // ── Pane actions ─────────────────────────────────────────────

    splitPane: (direction) => {
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const tab = ws.tabs.find((t) => t.id === ws.selectedTabId);
        if (!tab) return state;

        const newPaneId = generateId();
        const newRoot = splitNodeAtLeaf(tab.root, tab.focusedPaneId, direction, newPaneId);
        const updatedTab = { ...tab, root: newRoot, focusedPaneId: newPaneId };
        const updatedWs = {
          ...ws,
          tabs: ws.tabs.map((t) => (t.id === tab.id ? updatedTab : t)),
        };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updatedWs : w)),
        };
      });
    },

    closePane: (paneId) => {
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const tab = ws.tabs.find((t) => t.id === ws.selectedTabId);
        if (!tab) return state;

        const newRoot = removeLeafFromTree(tab.root, paneId);
        if (!newRoot) {
          // Last pane removed, close tab.
          const filtered = ws.tabs.filter((t) => t.id !== tab.id);
          if (filtered.length === 0) {
            const defaultTab = createDefaultTab();
            const updatedWs = { ...ws, tabs: [defaultTab], selectedTabId: defaultTab.id };
            return {
              workspaces: state.workspaces.map((w) => (w.id === ws.id ? updatedWs : w)),
            };
          }
          const updatedWs = {
            ...ws,
            tabs: filtered,
            selectedTabId: ws.selectedTabId === tab.id ? filtered[0].id : ws.selectedTabId,
          };
          return {
            workspaces: state.workspaces.map((w) => (w.id === ws.id ? updatedWs : w)),
          };
        }

        const firstLeaf = findFirstLeaf(newRoot);
        const updatedTab = { ...tab, root: newRoot, focusedPaneId: firstLeaf?.paneId ?? '' };
        const updatedWs = {
          ...ws,
          tabs: ws.tabs.map((t) => (t.id === tab.id ? updatedTab : t)),
        };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updatedWs : w)),
        };
      });
    },

    focusPane: (paneId) => {
      set((state) => {
        const ws = state.workspaces.find((w) => w.id === state.selectedWorkspaceId);
        if (!ws) return state;
        const tab = ws.tabs.find((t) => t.id === ws.selectedTabId);
        if (!tab) return state;
        const updatedTab = { ...tab, focusedPaneId: paneId };
        const updatedWs = {
          ...ws,
          tabs: ws.tabs.map((t) => (t.id === tab.id ? updatedTab : t)),
        };
        return {
          workspaces: state.workspaces.map((w) => (w.id === ws.id ? updatedWs : w)),
        };
      });
    },

    // ── UI actions ───────────────────────────────────────────────

    toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
    toggleThemeBrowser: () => set((s) => ({ themeBrowserOpen: !s.themeBrowserOpen })),
    setTheme: (theme) => set({ currentTheme: theme }),
  };
});

// ── Tree manipulation helpers ────────────────────────────────────

function splitNodeAtLeaf(
  node: SplitNode,
  targetPaneId: string,
  direction: 'horizontal' | 'vertical',
  newPaneId: string
): SplitNode {
  if (node.type === 'leaf') {
    if (node.paneId === targetPaneId) {
      return {
        type: 'split',
        direction,
        ratio: 0.5,
        a: { ...node },
        b: { type: 'leaf', paneId: newPaneId },
      };
    }
    return node;
  }
  return {
    ...node,
    a: splitNodeAtLeaf(node.a, targetPaneId, direction, newPaneId),
    b: splitNodeAtLeaf(node.b, targetPaneId, direction, newPaneId),
  };
}

function removeLeafFromTree(node: SplitNode, targetPaneId: string): SplitNode | null {
  if (node.type === 'leaf') {
    return node.paneId === targetPaneId ? null : node;
  }
  const a = removeLeafFromTree(node.a, targetPaneId);
  const b = removeLeafFromTree(node.b, targetPaneId);
  if (a === null) return b;
  if (b === null) return a;
  return { ...node, a, b };
}

function findFirstLeaf(node: SplitNode): { paneId: string } | null {
  if (node.type === 'leaf') return node;
  return findFirstLeaf(node.a) ?? findFirstLeaf(node.b);
}

// ── Derived state hooks ───────────────────────────────────────

/** Compute the selected workspace from reactive store state. */
export function useSelectedWorkspace(): Workspace | null {
  const workspaces = useStore((s) => s.workspaces);
  const selectedId = useStore((s) => s.selectedWorkspaceId);
  return workspaces.find((w) => w.id === selectedId) ?? null;
}

/** Compute the selected tab from reactive store state. */
export function useSelectedTab(): WorkspaceTab | null {
  const ws = useSelectedWorkspace();
  return ws?.tabs.find((t) => t.id === ws.selectedTabId) ?? null;
}
