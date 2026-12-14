import type { RequirementLevel } from '../../types/dnv';

const LEVEL_STYLES: Record<RequirementLevel, string> = {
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

interface ClassDiffBadgeProps {
  level: RequirementLevel;
  highlighted?: boolean;
}

export function ClassDiffBadge({ level, highlighted }: ClassDiffBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${
        LEVEL_STYLES[level]
      } ${highlighted ? 'ring-1 ring-blue-500 dark:ring-blue-400' : ''}`}
    >
      {level}
    </span>
  );
}
