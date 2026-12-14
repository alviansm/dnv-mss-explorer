import type { Edge, Node } from '@xyflow/react';
import { Position } from '@xyflow/react';
import type {
  AuditStatus,
  ItemAuditRecord,
  RequirementItem,
  SimulatorClass,
  StandardDocument,
  StandardSection,
} from '../../types/dnv';

export interface RootNodeData extends Record<string, unknown> {
  standardCode: string;
  edition: string;
  sectionCount: number;
  clauseCount: number;
  isFocusedSection?: boolean;
  focusedSectionId?: string;
}

export interface SectionNodeData extends Record<string, unknown> {
  section: StandardSection;
  childSectionCount: number;
  totalClauseCount: number;
  collapsed: boolean;
  drillDownRequired: boolean;
  side: 'left' | 'right';
  onToggleCollapse: (sectionId: string) => void;
  onFocusSection: (sectionId: string) => void;
}

export interface ClauseNodeData extends Record<string, unknown> {
  item: RequirementItem;
  targetClass: SimulatorClass | 'ALL';
  auditStatus: AuditStatus;
  isSelected: boolean;
  side: 'left' | 'right';
}

const MAX_INLINE_ITEMS_PER_SECTION = 6;
const MAX_INLINE_TOTAL_CLAUSES = 24;
const ROWS_PER_FOCUS_COLUMN = 7;

const CLAUSE_WIDTH = 270;
const CLAUSE_HEIGHT = 104;
const CLAUSE_GAP_Y = 16;
const CLAUSE_GAP_X = 40;
const SECTION_X_OFFSET = 320;
const CLAUSE_X_OFFSET = 640;
const SECTION_VERTICAL_GAP = 48;

export function getDescendantClauseCount(
  sections: StandardSection[],
  sectionId: string
): number {
  const sec = sections.find((s) => s.id === sectionId);
  if (!sec) return 0;
  const children = sections.filter((s) => s.parentId === sectionId);
  return (
    sec.items.length +
    children.reduce(
      (sum, child) => sum + getDescendantClauseCount(sections, child.id),
      0
    )
  );
}

export function getSectionBreadcrumb(
  sections: StandardSection[],
  focusedSectionId: string | null
): StandardSection[] {
  if (!focusedSectionId) return [];
  const trail: StandardSection[] = [];
  let currentId: string | null = focusedSectionId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const sec = sections.find((s) => s.id === currentId);
    if (!sec) break;
    trail.unshift(sec);
    currentId = sec.parentId;
  }
  return trail;
}

export function buildSpatialGraph(
  standard: StandardDocument,
  options: {
    targetClass: SimulatorClass | 'ALL';
    auditRecords: Record<string, ItemAuditRecord>;
    activeNodeId: string | null;
    focusedSectionId: string | null;
    collapsedSections: Set<string>;
    searchQuery: string;
    nodePositions: Record<string, { x: number; y: number }>;
    onToggleCollapse: (sectionId: string) => void;
    onFocusSection: (sectionId: string) => void;
  }
): { nodes: Node[]; edges: Edge[] } {
  const {
    targetClass,
    auditRecords,
    activeNodeId,
    focusedSectionId,
    collapsedSections,
    searchQuery,
    nodePositions,
    onToggleCollapse,
    onFocusSection,
  } = options;

  const query = searchQuery.trim().toLowerCase();
  const sections = standard.sections;
  const totalClauses = sections.reduce((acc, s) => acc + s.items.length, 0);

  const focusedSection = focusedSectionId
    ? sections.find((s) => s.id === focusedSectionId) ?? null
    : null;

  // 1. Focused Section Mode: dedicated canvas for one section node
  if (focusedSection) {
    const childSections = sections.filter(
      (s) => s.parentId === focusedSection.id
    );
    const filteredItems = focusedSection.items.filter((item) => {
      if (!query) return true;
      return (
        item.id.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });

    const nodes: Node[] = [
      {
        id: `focus-root-${focusedSection.id}`,
        type: 'rootRule',
        position: nodePositions[`focus-root-${focusedSection.id}`] ?? {
          x: -130,
          y: -56,
        },
        data: {
          standardCode: `Sec ${focusedSection.id}: ${focusedSection.title}`,
          edition: focusedSection.simulatorType ?? standard.standardCode,
          sectionCount: childSections.length,
          clauseCount: getDescendantClauseCount(sections, focusedSection.id),
          isFocusedSection: true,
          focusedSectionId: focusedSection.id,
        } satisfies RootNodeData,
        draggable: true,
      },
    ];

    const edges: Edge[] = [];
    const rootId = `focus-root-${focusedSection.id}`;

    // If focused section has child sections, lay them out left/right
    if (childSections.length > 0) {
      const halfSec = Math.ceil(childSections.length / 2);
      const rightSecs = childSections.slice(0, halfSec);
      const leftSecs = childSections.slice(halfSec);

      const placeChildSections = (
        wing: StandardSection[],
        side: 'left' | 'right'
      ) => {
        const dir = side === 'right' ? 1 : -1;
        const totalH =
          wing.length * 110 + Math.max(0, wing.length - 1) * 32;
        let y = -totalH / 2;

        for (const sec of wing) {
          const secNodeId = `section-${sec.id}`;
          const x = dir * SECTION_X_OFFSET - (side === 'left' ? 230 : 0);
          nodes.push({
            id: secNodeId,
            type: 'sectionNote',
            position: nodePositions[secNodeId] ?? { x, y },
            sourcePosition: side === 'right' ? Position.Right : Position.Left,
            targetPosition: side === 'right' ? Position.Left : Position.Right,
            data: {
              section: sec,
              childSectionCount: sections.filter((s) => s.parentId === sec.id)
                .length,
              totalClauseCount: getDescendantClauseCount(sections, sec.id),
              collapsed: true,
              drillDownRequired: true,
              side,
              onToggleCollapse,
              onFocusSection,
            } satisfies SectionNodeData,
            draggable: true,
          });
          edges.push({
            id: `e-${rootId}-${secNodeId}`,
            source: rootId,
            sourceHandle: side,
            target: secNodeId,
            type: 'default',
            style: { stroke: '#64748b', strokeWidth: 1.75 },
          });
          y += 110 + 32;
        }
      };

      placeChildSections(rightSecs, 'right');
      placeChildSections(leftSecs, 'left');
    }

    // Fan out focused section's items into balanced left/right multi-column grids
    if (filteredItems.length > 0) {
      const halfItems = Math.ceil(filteredItems.length / 2);
      const rightItems = filteredItems.slice(0, halfItems);
      const leftItems = filteredItems.slice(halfItems);

      const placeItemWing = (
        wingItems: RequirementItem[],
        side: 'left' | 'right'
      ) => {
        if (wingItems.length === 0) return;
        const dir = side === 'right' ? 1 : -1;
        const baseOffset = childSections.length > 0 ? 580 : 300;
        const cols = Math.ceil(wingItems.length / ROWS_PER_FOCUS_COLUMN);
        const rowsInFirstCol = Math.min(wingItems.length, ROWS_PER_FOCUS_COLUMN);
        const wingHeight =
          rowsInFirstCol * CLAUSE_HEIGHT +
          Math.max(0, rowsInFirstCol - 1) * CLAUSE_GAP_Y;

        wingItems.forEach((item, idx) => {
          const col = Math.floor(idx / ROWS_PER_FOCUS_COLUMN);
          const row = idx % ROWS_PER_FOCUS_COLUMN;
          const itemsInThisCol = Math.min(
            ROWS_PER_FOCUS_COLUMN,
            wingItems.length - col * ROWS_PER_FOCUS_COLUMN
          );
          const colHeight =
            itemsInThisCol * CLAUSE_HEIGHT +
            Math.max(0, itemsInThisCol - 1) * CLAUSE_GAP_Y;
          const colStartY = -Math.max(wingHeight, colHeight) / 2;

          const x =
            dir * (baseOffset + col * (CLAUSE_WIDTH + CLAUSE_GAP_X)) -
            (side === 'left' ? CLAUSE_WIDTH : 0);
          const y = colStartY + row * (CLAUSE_HEIGHT + CLAUSE_GAP_Y);

          const auditStatus: AuditStatus =
            auditRecords[item.id]?.status ?? 'Not Started';

          nodes.push({
            id: item.id,
            type: 'clauseNote',
            position: nodePositions[item.id] ?? { x, y },
            sourcePosition: side === 'right' ? Position.Right : Position.Left,
            targetPosition: side === 'right' ? Position.Left : Position.Right,
            data: {
              item,
              targetClass,
              auditStatus,
              isSelected: activeNodeId === item.id,
              side,
            } satisfies ClauseNodeData,
            draggable: true,
          });

          // Connect first column to root; outer columns link cleanly to root as well
          if (col === 0 || cols <= 2) {
            edges.push({
              id: `e-${rootId}-${item.id}`,
              source: rootId,
              sourceHandle: side,
              target: item.id,
              type: 'default',
              style: { stroke: '#475569', strokeWidth: 1.25 },
            });
          }
        });
      };

      placeItemWing(rightItems, 'right');
      placeItemWing(leftItems, 'left');
    }

    return { nodes, edges };
  }

  // 2. Root / Overview Mode
  const nodes: Node[] = [
    {
      id: 'root',
      type: 'rootRule',
      position: nodePositions['root'] ?? { x: -130, y: -56 },
      data: {
        standardCode: standard.standardCode,
        edition: standard.edition,
        sectionCount: sections.length,
        clauseCount: totalClauses,
      } satisfies RootNodeData,
      draggable: true,
    },
  ];

  const edges: Edge[] = [];

  // Determine top-level sections: if there's only 1 top-level section with children (e.g. Sec 4 -> 4-1..4-5),
  // show its direct child sections on the overview if they exist so the user sees all tables immediately!
  const sectionIds = new Set(sections.map((s) => s.id));
  const topLevel = sections.filter(
    (s) => !s.parentId || !sectionIds.has(s.parentId)
  );
  const overviewSections =
    topLevel.length === 1 &&
    topLevel[0].items.length === 0 &&
    sections.some((s) => s.parentId === topLevel[0].id)
      ? sections.filter((s) => s.parentId === topLevel[0].id)
      : topLevel;

  const half = Math.ceil(overviewSections.length / 2);
  const rightSections = overviewSections.slice(0, half);
  const leftSections = overviewSections.slice(half);
  const forceDrillDown = totalClauses > MAX_INLINE_TOTAL_CLAUSES;

  const layoutWing = (wingSections: StandardSection[], side: 'left' | 'right') => {
    const dir = side === 'right' ? 1 : -1;

    const sectionBlocks = wingSections.map((section) => {
      const childSectionCount = sections.filter(
        (s) => s.parentId === section.id
      ).length;
      const totalClauseCount = getDescendantClauseCount(sections, section.id);
      const drillDownRequired =
        forceDrillDown ||
        childSectionCount > 0 ||
        section.items.length > MAX_INLINE_ITEMS_PER_SECTION;

      const showInlineItems =
        !drillDownRequired && !collapsedSections.has(section.id);

      const visibleItems = showInlineItems
        ? section.items.filter((item) => {
            if (!query) return true;
            return (
              item.id.toLowerCase().includes(query) ||
              item.title.toLowerCase().includes(query) ||
              item.description.toLowerCase().includes(query) ||
              section.title.toLowerCase().includes(query)
            );
          })
        : [];

      const blockHeight = Math.max(
        118,
        visibleItems.length * CLAUSE_HEIGHT +
          Math.max(0, visibleItems.length - 1) * CLAUSE_GAP_Y
      );
      return {
        section,
        childSectionCount,
        totalClauseCount,
        drillDownRequired,
        visibleItems,
        blockHeight,
      };
    });

    const totalWingHeight =
      sectionBlocks.reduce((sum, b) => sum + b.blockHeight, 0) +
      Math.max(0, sectionBlocks.length - 1) * SECTION_VERTICAL_GAP;

    let currentY = -totalWingHeight / 2;

    for (const block of sectionBlocks) {
      const {
        section,
        childSectionCount,
        totalClauseCount,
        drillDownRequired,
        visibleItems,
        blockHeight,
      } = block;
      const sectionCenterY = currentY + blockHeight / 2;
      const sectionNodeId = `section-${section.id}`;
      const sectionX = dir * SECTION_X_OFFSET - (side === 'left' ? 230 : 0);

      nodes.push({
        id: sectionNodeId,
        type: 'sectionNote',
        position: nodePositions[sectionNodeId] ?? {
          x: sectionX,
          y: sectionCenterY - 52,
        },
        sourcePosition: side === 'right' ? Position.Right : Position.Left,
        targetPosition: side === 'right' ? Position.Left : Position.Right,
        data: {
          section,
          childSectionCount,
          totalClauseCount,
          collapsed: collapsedSections.has(section.id),
          drillDownRequired,
          side,
          onToggleCollapse,
          onFocusSection,
        } satisfies SectionNodeData,
        draggable: true,
      });

      edges.push({
        id: `e-root-${sectionNodeId}`,
        source: 'root',
        sourceHandle: side,
        target: sectionNodeId,
        type: 'default',
        style: { stroke: '#64748b', strokeWidth: 1.75 },
      });

      visibleItems.forEach((item, idx) => {
        const itemY = currentY + idx * (CLAUSE_HEIGHT + CLAUSE_GAP_Y);
        const clauseX = dir * CLAUSE_X_OFFSET - (side === 'left' ? 270 : 0);
        const auditStatus: AuditStatus =
          auditRecords[item.id]?.status ?? 'Not Started';

        nodes.push({
          id: item.id,
          type: 'clauseNote',
          position: nodePositions[item.id] ?? { x: clauseX, y: itemY },
          sourcePosition: side === 'right' ? Position.Right : Position.Left,
          targetPosition: side === 'right' ? Position.Left : Position.Right,
          data: {
            item,
            targetClass,
            auditStatus,
            isSelected: activeNodeId === item.id,
            side,
          } satisfies ClauseNodeData,
          draggable: true,
        });

        edges.push({
          id: `e-${sectionNodeId}-${item.id}`,
          source: sectionNodeId,
          target: item.id,
          type: 'default',
          style: { stroke: '#475569', strokeWidth: 1.5 },
        });
      });

      currentY += blockHeight + SECTION_VERTICAL_GAP;
    }
  };

  layoutWing(rightSections, 'right');
  layoutWing(leftSections, 'left');

  return { nodes, edges };
}
