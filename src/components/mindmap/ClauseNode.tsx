import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react';
import type { RequirementLevel, SimulatorClass } from '../../types/dnv';
import type {
  ClauseNodeData,
  RootNodeData,
  SectionNodeData,
} from './layoutEngine';

const CLASSES: SimulatorClass[] = ['A', 'B', 'C', 'D', 'S'];

const LEVEL_PILL: Record<RequirementLevel, string> = {
  Full: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/40',
  Limited:
    'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40',
  Basic:
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  'Task-Specific':
    'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/40',
  'N/A':
    'bg-transparent text-slate-400 border-dashed border-slate-300 dark:text-zinc-500 dark:border-zinc-700',
};

const STATUS_DOT: Record<string, string> = {
  Compliant: 'bg-emerald-500',
  'Partial / Deviation': 'bg-amber-500',
  'In Progress': 'bg-sky-500',
  'Not Started': 'bg-slate-400 dark:bg-zinc-500',
  'Not Applicable': 'bg-slate-300 dark:bg-zinc-700',
};

export function RootRuleNode({ data }: NodeProps) {
  const d = data as RootNodeData;
  return (
    <div className="w-[260px] rounded-2xl border border-blue-500/60 bg-gradient-to-br from-blue-600 to-indigo-700 px-5 py-4 text-white shadow-xl dark:border-blue-500/50 dark:from-zinc-900 dark:to-blue-950/90">
      <Handle
        id="left"
        type="source"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-white !bg-blue-400 dark:!border-zinc-950"
      />
      <Handle
        id="right"
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-white !bg-blue-400 dark:!border-zinc-950"
      />
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-blue-50 uppercase dark:bg-blue-500/20 dark:text-blue-200">
          <BookOpen className="h-3 w-3" />
          {d.isFocusedSection ? 'Focused Node' : 'Central Rule'}
        </span>
        <span className="max-w-[110px] truncate rounded bg-emerald-400/20 px-2 py-0.5 text-[11px] font-medium text-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-300">
          {d.edition}
        </span>
      </div>
      <div className="line-clamp-2 text-base font-bold tracking-tight">
        {d.standardCode}
      </div>
      <div className="mt-1 text-xs text-blue-100/90 dark:text-zinc-400">
        {d.sectionCount > 0 ? `${d.sectionCount} sub-sections · ` : ''}
        {d.clauseCount} clauses
      </div>
    </div>
  );
}

export function SectionNoteNode({ data }: NodeProps) {
  const d = data as SectionNodeData;
  const targetPos = d.side === 'right' ? Position.Left : Position.Right;
  const sourcePos = d.side === 'right' ? Position.Right : Position.Left;

  return (
    <div
      onClick={() => d.onFocusSection(d.section.id)}
      className="w-[230px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-md transition-all hover:border-blue-400 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900/95 dark:hover:border-blue-500/60"
    >
      <Handle
        type="target"
        position={targetPos}
        className="!h-2.5 !w-2.5 !border !border-white !bg-slate-400 dark:!border-zinc-900 dark:!bg-zinc-500"
      />
      <Handle
        type="source"
        position={sourcePos}
        className="!h-2.5 !w-2.5 !border !border-white !bg-slate-400 dark:!border-zinc-900 dark:!bg-zinc-500"
      />
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
          <Layers className="h-3 w-3 text-blue-600 dark:text-blue-400" />
          Sec {d.section.id}
        </span>
        {d.drillDownRequired ? (
          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
            Open
            <ArrowUpRight className="h-3 w-3" />
          </span>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              d.onToggleCollapse(d.section.id);
            }}
            title={d.collapsed ? 'Expand clauses' : 'Collapse clauses'}
            className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            {d.collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
      <div className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {d.section.title}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
        <span>{d.section.simulatorType ?? 'General'}</span>
        <span>
          {d.childSectionCount > 0
            ? `${d.childSectionCount} tables · ${d.totalClauseCount} notes`
            : `${d.totalClauseCount} notes`}
        </span>
      </div>
    </div>
  );
}

export function ClauseNode({ data }: NodeProps) {
  const d = data as ClauseNodeData;
  const targetPos = d.side === 'right' ? Position.Left : Position.Right;
  const isDimmed =
    d.targetClass !== 'ALL' && d.item.classes[d.targetClass].level === 'N/A';

  return (
    <div
      className={`w-[270px] cursor-pointer rounded-xl border px-3.5 py-2.5 shadow-sm transition-all hover:shadow-md ${
        d.isSelected
          ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/30 dark:border-blue-500 dark:bg-zinc-900 dark:ring-blue-500/30'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900/95 dark:hover:border-zinc-700'
      } ${isDimmed ? 'opacity-40' : 'opacity-100'}`}
    >
      <Handle
        type="target"
        position={targetPos}
        className="!h-2 !w-2 !border !border-white !bg-slate-400 dark:!border-zinc-900 dark:!bg-zinc-500"
      />
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              STATUS_DOT[d.auditStatus] ?? 'bg-slate-400'
            }`}
            title={`Audit status: ${d.auditStatus}`}
          />
          <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-zinc-400">
            {d.item.id}
          </span>
        </div>
        <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
          {d.item.category}
        </span>
      </div>

      <div className="line-clamp-2 text-xs font-semibold text-slate-900 dark:text-zinc-100">
        {d.item.title}
      </div>

      <div className="mt-2 flex items-center gap-1">
        {CLASSES.map((cls) => {
          const level = d.item.classes[cls].level;
          const isTarget = d.targetClass === cls;
          return (
            <span
              key={cls}
              title={`Class ${cls}: ${level}`}
              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                LEVEL_PILL[level]
              } ${
                isTarget
                  ? 'ring-1 ring-blue-600 dark:ring-blue-400'
                  : ''
              }`}
            >
              {cls}
            </span>
          );
        })}
      </div>
    </div>
  );
}
