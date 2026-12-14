import { useRef, useState } from 'react';
import {
  Columns2,
  Compass,
  Download,
  FolderOpen,
  Moon,
  Network,
  Redo2,
  Search,
  Sun,
  Table2,
  Undo2,
} from 'lucide-react';
import {
  exportStandardToCsv,
  exportStandardToXlsx,
  parseRuleFile,
} from '../../lib/ruleLoader';
import { useComplianceStore } from '../../store/useComplianceStore';
import type { SimulatorClass, ViewMode } from '../../types/dnv';

const CLASSES: Array<SimulatorClass | 'ALL'> = ['A', 'B', 'C', 'D', 'S', 'ALL'];

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: typeof Network }> = [
  { id: 'mindmap', label: 'Spatial Map', icon: Network },
  { id: 'matrix', label: 'Grid View', icon: Table2 },
  { id: 'split', label: 'Split', icon: Columns2 },
];

export function TopNavbar() {
  const {
    standard,
    theme,
    viewMode,
    targetClass,
    searchQuery,
    past,
    future,
    toggleTheme,
    setStandard,
    setViewMode,
    setTargetClass,
    setSearchQuery,
    undo,
    redo,
  } = useComplianceStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const totalItems = standard.sections.reduce(
    (sum, s) => sum + s.items.length,
    0
  );

  const handleOpenRuleFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const parsed = await parseRuleFile(file);
      setStandard(parsed);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Failed to parse rule file.'
      );
    }
  };

  const handleDownloadXlsx = () => {
    const bytes = exportStandardToXlsx(standard);
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${standard.standardCode.toLowerCase()}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const csvText = exportStandardToCsv(standard);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${standard.standardCode.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="border-b border-slate-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-900 dark:text-zinc-100">
                {standard.standardCode}
              </h1>
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                {standard.edition}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              {standard.sections.length} domains &middot; {totalItems} clauses
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter clauses or ID..."
              className="w-44 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:placeholder:text-zinc-500 dark:focus:bg-zinc-900"
            />
          </div>

          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-zinc-800">
            {VIEW_MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === id
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-zinc-950 dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-zinc-800">
            {CLASSES.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setTargetClass(cls)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  targetClass === cls
                    ? 'bg-white text-blue-700 shadow-xs dark:bg-zinc-950 dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {cls === 'ALL' ? 'All' : cls}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-950">
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              title="Undo (Ctrl+Z)"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.yaml,.yml,.json"
            onChange={(e) => void handleOpenRuleFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Open .xlsx, .csv, .yaml, or .json rule file"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <FolderOpen className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            Open Rule
          </button>

          <button
            type="button"
            onClick={handleDownloadXlsx}
            title="Export current rules as Excel (.xlsx)"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            XLSX
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            title="Export current rules as CSV (.csv)"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
            CSV
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-700" />
            )}
          </button>
        </div>
      </div>

      {loadError && (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-300">
          <span>Rule parse error: {loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}
    </header>
  );
}
