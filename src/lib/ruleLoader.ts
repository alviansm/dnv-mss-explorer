import { dump, load } from 'js-yaml';
import type {
  ClassRequirement,
  RequirementItem,
  RequirementLevel,
  SimulatorClass,
  StandardDocument,
  StandardSection,
} from '../types/dnv';

const CLASSES: SimulatorClass[] = ['A', 'B', 'C', 'D', 'S'];
const VALID_LEVELS = new Set<RequirementLevel>([
  'Full',
  'Limited',
  'Basic',
  'Task-Specific',
  'N/A',
]);

function normalizeClassRequirement(raw: unknown): ClassRequirement {
  if (typeof raw === 'string') {
    const level = VALID_LEVELS.has(raw as RequirementLevel)
      ? (raw as RequirementLevel)
      : 'N/A';
    return { level, criteria: level === 'N/A' ? 'Not applicable.' : level };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const levelRaw = typeof obj.level === 'string' ? obj.level : 'N/A';
    const level = VALID_LEVELS.has(levelRaw as RequirementLevel)
      ? (levelRaw as RequirementLevel)
      : 'N/A';
    return {
      level,
      criteria: typeof obj.criteria === 'string' ? obj.criteria : '',
      hardwareNotes:
        typeof obj.hardwareNotes === 'string' ? obj.hardwareNotes : undefined,
    };
  }
  return { level: 'N/A', criteria: 'Not specified.' };
}

function normalizeItem(raw: unknown, sectionId: string, index: number): RequirementItem {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Invalid item at section "${sectionId}" index ${index}`);
  }
  const obj = raw as Record<string, unknown>;
  const id =
    typeof obj.id === 'string' || typeof obj.id === 'number'
      ? String(obj.id).trim() || `${sectionId}.${index + 1}`
      : `${sectionId}.${index + 1}`;
  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `Clause ${id}`;
  const description = typeof obj.description === 'string' ? obj.description : '';
  const category =
    typeof obj.category === 'string'
      ? (obj.category as RequirementItem['category'])
      : 'General';

  const rawClasses =
    obj.classes && typeof obj.classes === 'object'
      ? (obj.classes as Record<string, unknown>)
      : {};

  const classes = {} as Record<SimulatorClass, ClassRequirement>;
  for (const cls of CLASSES) {
    classes[cls] = normalizeClassRequirement(rawClasses[cls]);
  }

  return {
    id,
    sectionId:
      typeof obj.sectionId === 'string' || typeof obj.sectionId === 'number'
        ? String(obj.sectionId)
        : sectionId,
    title,
    description,
    category,
    classes,
  };
}

function normalizeSection(raw: unknown, index: number): StandardSection {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Invalid section at index ${index}`);
  }
  const obj = raw as Record<string, unknown>;
  const id =
    typeof obj.id === 'string' || typeof obj.id === 'number'
      ? String(obj.id).trim() || `${index + 1}`
      : `${index + 1}`;
  const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : `Section ${id}`;
  const parentId =
    typeof obj.parentId === 'string' || typeof obj.parentId === 'number'
      ? String(obj.parentId)
      : null;
  const simulatorType = typeof obj.simulatorType === 'string' ? obj.simulatorType : undefined;

  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems.map((item, idx) => normalizeItem(item, id, idx));

  return {
    id,
    parentId,
    title,
    simulatorType,
    items,
  };
}

export function parseRuleDocument(content: string, fileName?: string): StandardDocument {
  const lower = fileName?.toLowerCase() ?? '';
  let parsed: unknown;

  if (lower.endsWith('.json')) {
    parsed = JSON.parse(content);
  } else if (lower.endsWith('.yaml') || lower.endsWith('.yml')) {
    parsed = load(content);
  } else {
    // Auto-detect JSON first, fallback to YAML
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = load(content);
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Rule file must parse to an object with standardCode, edition, and sections.');
  }

  const doc = parsed as Record<string, unknown>;
  if (!Array.isArray(doc.sections) || doc.sections.length === 0) {
    throw new Error('Rule file must contain a non-empty "sections" array.');
  }

  return {
    standardCode:
      typeof doc.standardCode === 'string' && doc.standardCode.trim()
        ? doc.standardCode.trim()
        : 'DNV-ST-0033',
    edition:
      typeof doc.edition === 'string' && doc.edition.trim()
        ? doc.edition.trim()
        : 'Custom Edition',
    sections: doc.sections.map((sec, idx) => normalizeSection(sec, idx)),
  };
}

export function serializeStandardToYaml(doc: StandardDocument): string {
  return dump(doc, {
    indent: 2,
    lineWidth: 110,
    noRefs: true,
  });
}
