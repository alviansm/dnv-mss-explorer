import { create } from 'zustand';
import sampleData from '../data/dnv-st-0033.sample.json';
import { storage } from '../lib/storage';
import type {
  AuditStatus,
  ItemAuditRecord,
  ProjectAuditFile,
  SimulatorClass,
  StandardDocument,
  ViewMode,
} from '../types/dnv';

export type ThemeMode = 'dark' | 'light';
export type NodePositionMap = Record<string, { x: number; y: number }>;

interface HistorySnapshot {
  auditRecords: Record<string, ItemAuditRecord>;
  nodePositions: NodePositionMap;
}

const MAX_HISTORY = 50;
const THEME_STORAGE_KEY = 'dnv_theme_mode';

function getInitialTheme(): ThemeMode {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  }
  return 'dark';
}

interface ComplianceState {
  standard: StandardDocument;
  projectName: string;
  theme: ThemeMode;
  viewMode: ViewMode;
  targetClass: SimulatorClass | 'ALL';
  diffClasses: [SimulatorClass, SimulatorClass];
  diffOnly: boolean;
  searchQuery: string;
  activeNodeId: string | null;
  focusedSectionId: string | null;
  auditRecords: Record<string, ItemAuditRecord>;
  nodePositions: NodePositionMap;
  showCanvasGrid: boolean;
  isHydrated: boolean;

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setStandard: (standard: StandardDocument) => void;
  setViewMode: (mode: ViewMode) => void;
  setTargetClass: (targetClass: SimulatorClass | 'ALL') => void;
  setDiffClasses: (classes: [SimulatorClass, SimulatorClass]) => void;
  setDiffOnly: (diffOnly: boolean) => void;
  setSearchQuery: (query: string) => void;
  setActiveNodeId: (id: string | null) => void;
  setFocusedSectionId: (id: string | null) => void;
  toggleCanvasGrid: () => void;
  commitNodePositions: (nextPositions: NodePositionMap) => void;
  resetLayoutPositions: () => void;
  updateAuditRecord: (
    itemId: string,
    patch: Partial<Omit<ItemAuditRecord, 'itemId' | 'updatedAt'>>
  ) => void;
  undo: () => void;
  redo: () => void;
  loadFromStorage: () => Promise<void>;
  importAuditFile: (file: ProjectAuditFile) => void;
  exportAuditFile: () => ProjectAuditFile;
  resetAudit: () => void;
}

const DEFAULT_PROJECT_NAME = 'DNV-ST-0033 Simulator Audit';

const buildDefaultRecord = (itemId: string): ItemAuditRecord => ({
  itemId,
  status: 'Not Started',
  notes: '',
  evidencePath: '',
  updatedAt: new Date().toISOString(),
});

const persistState = (
  projectName: string,
  targetClass: SimulatorClass | 'ALL',
  records: Record<string, ItemAuditRecord>
): void => {
  const effectiveClass: SimulatorClass = targetClass === 'ALL' ? 'A' : targetClass;
  void storage.saveProject({
    projectName,
    targetClass: effectiveClass,
    lastModified: new Date().toISOString(),
    records,
  });
};

function pushHistory(
  past: HistorySnapshot[],
  snapshot: HistorySnapshot
): HistorySnapshot[] {
  const next = [...past, snapshot];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

export const useComplianceStore = create<ComplianceState>((set, get) => ({
  standard: sampleData as StandardDocument,
  projectName: DEFAULT_PROJECT_NAME,
  theme: getInitialTheme(),
  viewMode: 'mindmap',
  targetClass: 'A',
  diffClasses: ['A', 'B'],
  diffOnly: false,
  searchQuery: '',
  activeNodeId: null,
  focusedSectionId: null,
  auditRecords: {},
  nodePositions: {},
  showCanvasGrid: true,
  isHydrated: false,
  past: [],
  future: [],

  setTheme: (theme) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
    set({ theme });
  },

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  setStandard: (standard) =>
    set({
      standard,
      activeNodeId: null,
      focusedSectionId: null,
      nodePositions: {},
      past: [],
      future: [],
    }),

  setViewMode: (viewMode) => set({ viewMode }),

  setTargetClass: (targetClass) => {
    set({ targetClass });
    const { projectName, auditRecords } = get();
    persistState(projectName, targetClass, auditRecords);
  },

  setDiffClasses: (diffClasses) => set({ diffClasses }),

  setDiffOnly: (diffOnly) => set({ diffOnly }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setActiveNodeId: (activeNodeId) => set({ activeNodeId }),

  setFocusedSectionId: (focusedSectionId) => set({ focusedSectionId }),

  toggleCanvasGrid: () => set((s) => ({ showCanvasGrid: !s.showCanvasGrid })),

  commitNodePositions: (nextPositions) => {
    const { auditRecords, nodePositions, past } = get();
    const changed = Object.keys(nextPositions).some((id) => {
      const prev = nodePositions[id];
      const next = nextPositions[id];
      return !prev || prev.x !== next.x || prev.y !== next.y;
    });
    if (!changed) return;

    set({
      nodePositions: { ...nodePositions, ...nextPositions },
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: [],
    });
  },

  resetLayoutPositions: () => {
    const { auditRecords, nodePositions, past } = get();
    if (Object.keys(nodePositions).length === 0) return;
    set({
      nodePositions: {},
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: [],
    });
  },

  updateAuditRecord: (itemId, patch) => {
    const { auditRecords, nodePositions, past, projectName, targetClass } = get();
    const existing = auditRecords[itemId] ?? buildDefaultRecord(itemId);
    const nextRecord: ItemAuditRecord = {
      ...existing,
      ...patch,
      itemId,
      updatedAt: new Date().toISOString(),
    };
    const nextRecords = { ...auditRecords, [itemId]: nextRecord };
    set({
      auditRecords: nextRecords,
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: [],
    });
    persistState(projectName, targetClass, nextRecords);
  },

  undo: () => {
    const { past, future, auditRecords, nodePositions, projectName, targetClass } =
      get();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const nextPast = past.slice(0, -1);
    set({
      auditRecords: previous.auditRecords,
      nodePositions: previous.nodePositions,
      past: nextPast,
      future: [{ auditRecords, nodePositions }, ...future],
    });
    persistState(projectName, targetClass, previous.auditRecords);
  },

  redo: () => {
    const { past, future, auditRecords, nodePositions, projectName, targetClass } =
      get();
    if (future.length === 0) return;
    const next = future[0];
    const nextFuture = future.slice(1);
    set({
      auditRecords: next.auditRecords,
      nodePositions: next.nodePositions,
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: nextFuture,
    });
    persistState(projectName, targetClass, next.auditRecords);
  },

  loadFromStorage: async () => {
    const loaded = await storage.loadProject();
    if (loaded) {
      set({
        projectName: loaded.projectName || DEFAULT_PROJECT_NAME,
        targetClass: loaded.targetClass ?? 'A',
        auditRecords: loaded.records ?? {},
        isHydrated: true,
      });
    } else {
      set({ isHydrated: true });
    }
  },

  importAuditFile: (file) => {
    const { auditRecords, nodePositions, past } = get();
    set({
      projectName: file.projectName || DEFAULT_PROJECT_NAME,
      targetClass: file.targetClass ?? 'A',
      auditRecords: file.records ?? {},
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: [],
    });
    persistState(
      file.projectName || DEFAULT_PROJECT_NAME,
      file.targetClass ?? 'A',
      file.records ?? {}
    );
  },

  exportAuditFile: () => {
    const { projectName, targetClass, auditRecords } = get();
    return {
      projectName,
      targetClass: targetClass === 'ALL' ? 'A' : targetClass,
      lastModified: new Date().toISOString(),
      records: auditRecords,
    };
  },

  resetAudit: () => {
    const { auditRecords, nodePositions, past, projectName, targetClass } = get();
    set({
      auditRecords: {},
      past: pushHistory(past, { auditRecords, nodePositions }),
      future: [],
    });
    persistState(projectName, targetClass, {});
  },
}));

export const getAuditStatus = (
  records: Record<string, ItemAuditRecord>,
  itemId: string
): AuditStatus => records[itemId]?.status ?? 'Not Started';
