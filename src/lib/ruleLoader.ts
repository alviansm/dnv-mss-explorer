import { dump, load } from 'js-yaml';
import * as XLSX from 'xlsx';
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

function normalizeLevel(raw: unknown): RequirementLevel {
  if (typeof raw !== 'string') return 'N/A';
  const trimmed = raw.trim();
  return VALID_LEVELS.has(trimmed as RequirementLevel)
    ? (trimmed as RequirementLevel)
    : 'N/A';
}

function normalizeClassRequirement(raw: unknown): ClassRequirement {
  if (typeof raw === 'string') {
    const level = normalizeLevel(raw);
    return { level, criteria: level === 'N/A' ? 'Not applicable.' : level };
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    const level = normalizeLevel(obj.level);
    return {
      level,
      criteria: typeof obj.criteria === 'string' ? obj.criteria : '',
      hardwareNotes:
        typeof obj.hardwareNotes === 'string' ? obj.hardwareNotes : undefined,
    };
  }
  return { level: 'N/A', criteria: 'Not specified.' };
}

function normalizeItem(
  raw: unknown,
  sectionId: string,
  index: number
): RequirementItem {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Invalid item at section "${sectionId}" index ${index}`);
  }
  const obj = raw as Record<string, unknown>;
  const id =
    typeof obj.id === 'string' || typeof obj.id === 'number'
      ? String(obj.id).trim() || `${sectionId}.${index + 1}`
      : `${sectionId}.${index + 1}`;
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim()
      : `Clause ${id}`;
  const description =
    typeof obj.description === 'string' ? obj.description : '';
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
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim()
      : `Section ${id}`;
  const parentId =
    typeof obj.parentId === 'string' || typeof obj.parentId === 'number'
      ? String(obj.parentId)
      : null;
  const simulatorType =
    typeof obj.simulatorType === 'string' ? obj.simulatorType : undefined;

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

export function parseRuleDocument(
  content: string,
  fileName?: string
): StandardDocument {
  const lower = fileName?.toLowerCase() ?? '';
  let parsed: unknown;

  if (lower.endsWith('.json')) {
    parsed = JSON.parse(content);
  } else if (lower.endsWith('.yaml') || lower.endsWith('.yml')) {
    parsed = load(content);
  } else {
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = load(content);
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error(
      'Rule file must parse to an object with standardCode, edition, and sections.'
    );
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

function strCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

export function parseSpreadsheetWorkbook(
  data: ArrayBuffer | string,
  isCsv = false
): StandardDocument {
  const workbook = isCsv
    ? XLSX.read(data, { type: 'string' })
    : XLSX.read(data, { type: 'array' });

  const clausesSheetName =
    workbook.SheetNames.find((n) => n.toLowerCase() === 'clauses') ??
    workbook.SheetNames[0];

  if (!clausesSheetName) {
    throw new Error('Spreadsheet contains no sheets.');
  }

  const clauseRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[clausesSheetName],
    { defval: '' }
  );

  const sectionsSheetName = workbook.SheetNames.find(
    (n) => n.toLowerCase() === 'sections'
  );
  const sectionRows = sectionsSheetName
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(
        workbook.Sheets[sectionsSheetName],
        { defval: '' }
      )
    : [];

  if (clauseRows.length === 0 && sectionRows.length === 0) {
    throw new Error('Spreadsheet has no clause or section rows.');
  }

  const sectionMap = new Map<string, StandardSection>();

  for (const row of sectionRows) {
    const id = strCell(row.sectionId ?? row.id);
    if (!id) continue;
    const parentRaw = strCell(row.parentId ?? row.sectionParentId);
    sectionMap.set(id, {
      id,
      parentId: parentRaw || null,
      title: strCell(row.title ?? row.sectionTitle) || `Section ${id}`,
      simulatorType: strCell(row.simulatorType) || undefined,
      items: [],
    });
  }

  let standardCode = 'DNV-ST-0033';
  let edition = 'April 2025';

  clauseRows.forEach((row, idx) => {
    const rowStd = strCell(row.standardCode);
    const rowEd = strCell(row.edition);
    if (idx === 0 && rowStd) standardCode = rowStd;
    if (idx === 0 && rowEd) edition = rowEd;

    const sectionId = strCell(row.sectionId) || '1';
    const sectionParentId = strCell(row.sectionParentId ?? row.parentId);
    const sectionTitle = strCell(row.sectionTitle);
    const simulatorType = strCell(row.simulatorType);

    if (!sectionMap.has(sectionId)) {
      sectionMap.set(sectionId, {
        id: sectionId,
        parentId: sectionParentId || null,
        title: sectionTitle || `Section ${sectionId}`,
        simulatorType: simulatorType || undefined,
        items: [],
      });
    } else {
      const existing = sectionMap.get(sectionId)!;
      if (sectionTitle && existing.title === `Section ${sectionId}`) {
        existing.title = sectionTitle;
      }
      if (simulatorType && !existing.simulatorType) {
        existing.simulatorType = simulatorType;
      }
    }

    const clauseId = strCell(row.clauseId ?? row.id) || `${sectionId}.${idx + 1}`;
    const title = strCell(row.title) || `Clause ${clauseId}`;
    const description = strCell(row.description);
    const category =
      (strCell(row.category) as RequirementItem['category']) || 'General';

    const classes = {} as Record<SimulatorClass, ClassRequirement>;
    for (const cls of CLASSES) {
      const level = normalizeLevel(row[`${cls}_level`]);
      const criteria = strCell(row[`${cls}_criteria`]);
      const hardwareNotes = strCell(row[`${cls}_hardwareNotes`]);
      classes[cls] = {
        level,
        criteria: criteria || (level === 'N/A' ? 'Not applicable.' : level),
        ...(hardwareNotes ? { hardwareNotes } : {}),
      };
    }

    sectionMap.get(sectionId)!.items.push({
      id: clauseId,
      sectionId,
      title,
      description,
      category,
      classes,
    });
  });

  const sections = Array.from(sectionMap.values());
  if (sections.length === 0) {
    throw new Error('No valid sections found in spreadsheet.');
  }

  return { standardCode, edition, sections };
}

export async function parseRuleFile(file: File): Promise<StandardDocument> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    return parseSpreadsheetWorkbook(buffer, false);
  }
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    return parseSpreadsheetWorkbook(text, true);
  }
  const text = await file.text();
  return parseRuleDocument(text, file.name);
}

function buildClauseSheetRows(
  doc: StandardDocument
): Array<Record<string, string>> {
  const rows: Array<Record<string, string>> = [];
  for (const section of doc.sections) {
    for (const item of section.items) {
      const row: Record<string, string> = {
        standardCode: doc.standardCode,
        edition: doc.edition,
        sectionId: section.id,
        sectionParentId: section.parentId ?? '',
        sectionTitle: section.title,
        simulatorType: section.simulatorType ?? '',
        clauseId: item.id,
        title: item.title,
        description: item.description,
        category: item.category,
      };
      for (const cls of CLASSES) {
        const req = item.classes[cls];
        row[`${cls}_level`] = req.level;
        row[`${cls}_criteria`] = req.criteria;
        row[`${cls}_hardwareNotes`] = req.hardwareNotes ?? '';
      }
      rows.push(row);
    }
  }
  return rows;
}

export function exportStandardToXlsx(doc: StandardDocument): Uint8Array {
  const wb = XLSX.utils.book_new();
  const clauseRows = buildClauseSheetRows(doc);
  const wsClauses = XLSX.utils.json_to_sheet(clauseRows);
  XLSX.utils.book_append_sheet(wb, wsClauses, 'Clauses');

  const sectionRows = doc.sections.map((s) => ({
    sectionId: s.id,
    parentId: s.parentId ?? '',
    title: s.title,
    simulatorType: s.simulatorType ?? '',
  }));
  const wsSections = XLSX.utils.json_to_sheet(sectionRows);
  XLSX.utils.book_append_sheet(wb, wsSections, 'Sections');

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(out);
}

export function exportStandardToCsv(doc: StandardDocument): string {
  const ws = XLSX.utils.json_to_sheet(buildClauseSheetRows(doc));
  return XLSX.utils.sheet_to_csv(ws);
}

export function serializeStandardToYaml(doc: StandardDocument): string {
  return dump(doc, {
    indent: 2,
    lineWidth: 110,
    noRefs: true,
  });
}
