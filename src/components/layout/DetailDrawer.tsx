import { useState } from 'react';
import { FileText, FolderOpen, X } from 'lucide-react';
import { storage } from '../../lib/storage';
import {
  getAuditStatus,
  useComplianceStore,
} from '../../store/useComplianceStore';
import type { AuditStatus, SimulatorClass } from '../../types/dnv';
import { ClassDiffBadge } from '../matrix/ClassDiffBadge';

const CLASSES: SimulatorClass[] = ['A', 'B', 'C', 'D', 'S'];
const AUDIT_STATUSES: AuditStatus[] = [
  'Not Started',
  'In Progress',
  'Compliant',
  'Partial / Deviation',
  'Not Applicable',
];

export function DetailDrawer() {
  const {
    standard,
    activeNodeId,
    auditRecords,
    setActiveNodeId,
    updateAuditRecord,
  } = useComplianceStore();

  const [tab, setTab] = useState<'specs' | 'audit'>('specs');

  let activeEntry: {
    item: (typeof standard.sections)[number]['items'][number];
    section: (typeof standard.sections)[number];
  } | null = null;

  if (activeNodeId) {
    for (const section of standard.sections) {
      const item = section.items.find((i) => i.id === activeNodeId);
      if (item) {
        activeEntry = { item, section };
        break;
      }
    }
  }

  if (!activeEntry) return null;

  const { item, section } = activeEntry;
  const record = auditRecords[item.id];
  const status = getAuditStatus(auditRecords, item.id);

  const handleBrowseEvidence = async () => {
    const picked = await storage.pickEvidenceFile?.();
    if (picked) {
      updateAuditRecord(item.id, { evidencePath: picked });
    }
  };

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              {item.id}
            </span>
            <span className="text-xs text-slate-500 dark:text-zinc-400">
              {section.title}
            </span>
          </div>
          <h2 className="mt-1 text-sm font-semibold text-slate-900 dark:text-zinc-100">
            {item.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-400">
            {item.description}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveNodeId(null)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex border-b border-slate-200 px-5 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setTab('specs')}
          className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
            tab === 'specs'
              ? 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          Class Breakdown
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
            tab === 'audit'
              ? 'border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          Verification &amp; Audit
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {tab === 'specs' ? (
          <div className="space-y-3">
            {CLASSES.map((cls) => {
              const req = item.classes[cls];
              return (
                <div
                  key={cls}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      Class {cls}
                    </span>
                    <ClassDiffBadge level={req.level} />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                    {req.criteria}
                  </p>
                  {req.hardwareNotes && (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      <span className="font-semibold text-slate-700 dark:text-zinc-200">
                        Hardware:{' '}
                      </span>
                      {req.hardwareNotes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Audit Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  updateAuditRecord(item.id, {
                    status: e.target.value as AuditStatus,
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                {AUDIT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Engineering Notes
              </label>
              <textarea
                rows={5}
                value={record?.notes ?? ''}
                onChange={(e) =>
                  updateAuditRecord(item.id, { notes: e.target.value })
                }
                placeholder="Document compliance observations, test results, or deviations..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Evidence File Path / URL
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <FileText className="absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={record?.evidencePath ?? ''}
                    onChange={(e) =>
                      updateAuditRecord(item.id, {
                        evidencePath: e.target.value,
                      })
                    }
                    placeholder="./sample-evidence/test-report.pdf"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:placeholder:text-zinc-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleBrowseEvidence()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Browse
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
