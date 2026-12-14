import { useMemo } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowLeftRight, X } from 'lucide-react';
import {
  getAuditStatus,
  useComplianceStore,
} from '../../store/useComplianceStore';
import type {
  AuditStatus,
  RequirementItem,
  SimulatorClass,
} from '../../types/dnv';
import { ClassDiffBadge } from './ClassDiffBadge';

interface FlatRow {
  item: RequirementItem;
  sectionTitle: string;
  simulatorType: string;
}

const CLASSES: SimulatorClass[] = ['A', 'B', 'C', 'D', 'S'];
const AUDIT_STATUSES: AuditStatus[] = [
  'Not Started',
  'In Progress',
  'Compliant',
  'Partial / Deviation',
  'Not Applicable',
];

const columnHelper = createColumnHelper<FlatRow>();

export function MatrixView() {
  const {
    standard,
    targetClass,
    diffClasses,
    diffOnly,
    searchQuery,
    activeNodeId,
    focusedSectionId,
    auditRecords,
    setDiffClasses,
    setDiffOnly,
    setActiveNodeId,
    setFocusedSectionId,
    updateAuditRecord,
  } = useComplianceStore();

  const data = useMemo<FlatRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows: FlatRow[] = [];

    let allowedSectionIds: Set<string> | null = null;
    if (focusedSectionId) {
      allowedSectionIds = new Set<string>([focusedSectionId]);
      let added = true;
      while (added) {
        added = false;
        for (const s of standard.sections) {
          if (
            s.parentId &&
            allowedSectionIds.has(s.parentId) &&
            !allowedSectionIds.has(s.id)
          ) {
            allowedSectionIds.add(s.id);
            added = true;
          }
        }
      }
    }

    for (const section of standard.sections) {
      if (allowedSectionIds && !allowedSectionIds.has(section.id)) continue;
      for (const item of section.items) {
        if (diffOnly) {
          const [c1, c2] = diffClasses;
          const r1 = item.classes[c1];
          const r2 = item.classes[c2];
          if (r1.level === r2.level && r1.criteria === r2.criteria) {
            continue;
          }
        }
        if (q) {
          const matches =
            item.id.toLowerCase().includes(q) ||
            item.title.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            section.title.toLowerCase().includes(q);
          if (!matches) continue;
        }
        rows.push({
          item,
          sectionTitle: section.title,
          simulatorType: section.simulatorType ?? 'General',
        });
      }
    }
    return rows;
  }, [standard, focusedSectionId, diffOnly, diffClasses, searchQuery]);

  const columns = useMemo(
    () => [
      columnHelper.accessor((row) => row.item.id, {
        id: 'id',
        header: 'Clause',
        cell: (info) => (
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-zinc-300">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.simulatorType, {
        id: 'domain',
        header: 'Domain',
        cell: (info) => (
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor((row) => row.item.title, {
        id: 'title',
        header: 'Requirement',
        cell: (info) => (
          <div className="max-w-xs">
            <div className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
              {info.getValue()}
            </div>
            <div className="truncate text-[11px] text-slate-500 dark:text-zinc-400">
              {info.row.original.item.description}
            </div>
          </div>
        ),
      }),
      ...CLASSES.map((cls) =>
        columnHelper.display({
          id: `class-${cls}`,
          header: `Class ${cls}`,
          cell: (info) => (
            <ClassDiffBadge
              level={info.row.original.item.classes[cls].level}
              highlighted={targetClass === cls}
            />
          ),
        })
      ),
      columnHelper.display({
        id: 'status',
        header: 'Audit Status',
        cell: (info) => {
          const itemId = info.row.original.item.id;
          const status = getAuditStatus(auditRecords, itemId);
          return (
            <select
              value={status}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) =>
                updateAuditRecord(itemId, {
                  status: e.target.value as AuditStatus,
                })
              }
              className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {AUDIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          );
        },
      }),
    ],
    [auditRecords, targetClass, updateAuditRecord]
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="flex h-full flex-col bg-white dark:bg-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
          <span className="font-semibold text-slate-800 dark:text-zinc-200">
            {data.length} clauses
          </span>
          {focusedSectionId && (
            <button
              type="button"
              onClick={() => setFocusedSectionId(null)}
              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
            >
              Sec {focusedSectionId}
              <X className="h-3 w-3" />
            </button>
          )}
          <span>&middot;</span>
          <ArrowLeftRight className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Compare:</span>
          <select
            value={diffClasses[0]}
            onChange={(e) =>
              setDiffClasses([e.target.value as SimulatorClass, diffClasses[1]])
            }
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <span>vs</span>
          <select
            value={diffClasses[1]}
            onChange={(e) =>
              setDiffClasses([diffClasses[0], e.target.value as SimulatorClass])
            }
            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={diffOnly}
            onChange={(e) => setDiffOnly(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 dark:border-zinc-600 dark:bg-zinc-800"
          />
          Show differences only
        </label>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold tracking-wide text-slate-600 uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-3 py-2.5 whitespace-nowrap">
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
            {table.getRowModel().rows.map((row) => {
              const isSelected = activeNodeId === row.original.item.id;
              return (
                <tr
                  key={row.id}
                  onClick={() => setActiveNodeId(row.original.item.id)}
                  className={`cursor-pointer transition-colors hover:bg-blue-50/50 dark:hover:bg-zinc-900 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/30'
                      : 'bg-white dark:bg-zinc-950'
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2.5 align-middle">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
