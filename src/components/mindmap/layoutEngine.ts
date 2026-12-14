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
}

export interface SectionNodeData extends Record<string, unknown> {
  section: StandardSection;
  collapsed: boolean;
  side: 'left' | 'right';
  onToggleCollapse: (sectionId: string) => void;
}

export interface ClauseNodeData extends Record<string, unknown> {
  item: RequirementItem;
  targetClass: SimulatorClass | 'ALL';
  auditStatus: AuditStatus;
  isSelected: boolean;
  side: 'left' | 'right';
}

const CLAUSE_HEIGHT = 104;
const CLAUSE_GAP = 16;
const SECTION_X_OFFSET = 320;
const CLAUSE_X_OFFSET = 640;
const SECTION_VERTICAL_GAP = 48;

export function buildSpatialGraph(
  standard: StandardDocument,
  options: {
    targetClass: SimulatorClass | 'ALL';
    auditRecords: Record<string, ItemAuditRecord>;
    activeNodeId: string | null;
    collapsedSections: Set<string>;
    searchQuery: string;
    nodePositions: Record<string, { x: number; y: number }>;
    onToggleCollapse: (sectionId: string) => void;
  }
): { nodes: Node[]; edges: Edge[] } {
  const {
    targetClass,
    auditRecords,
    activeNodeId,
    collapsedSections,
    searchQuery,
    nodePositions,
    onToggleCollapse,
  } = options;

  const query = searchQuery.trim().toLowerCase();
  const sections = standard.sections;
  const totalClauses = sections.reduce((acc, s) => acc + s.items.length, 0);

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
  const half = Math.ceil(sections.length / 2);
  const rightSections = sections.slice(0, half);
  const leftSections = sections.slice(half);

  const layoutWing = (wingSections: StandardSection[], side: 'left' | 'right') => {
    const dir = side === 'right' ? 1 : -1;

    // Filter items if search query is active
    const sectionBlocks = wingSections.map((section) => {
      const visibleItems = collapsedSections.has(section.id)
        ? []
        : section.items.filter((item) => {
            if (!query) return true;
            return (
              item.id.toLowerCase().includes(query) ||
              item.title.toLowerCase().includes(query) ||
              item.description.toLowerCase().includes(query) ||
              section.title.toLowerCase().includes(query)
            );
          });
      const blockHeight = Math.max(
        110,
        visibleItems.length * CLAUSE_HEIGHT +
          Math.max(0, visibleItems.length - 1) * CLAUSE_GAP
      );
      return { section, visibleItems, blockHeight };
    });

    const totalWingHeight =
      sectionBlocks.reduce((sum, b) => sum + b.blockHeight, 0) +
      Math.max(0, sectionBlocks.length - 1) * SECTION_VERTICAL_GAP;

    let currentY = -totalWingHeight / 2;

    for (const block of sectionBlocks) {
      const { section, visibleItems, blockHeight } = block;
      const sectionCenterY = currentY + blockHeight / 2;
      const sectionNodeId = `section-${section.id}`;
      const sectionX = dir * SECTION_X_OFFSET - (side === 'left' ? 230 : 0);

      nodes.push({
        id: sectionNodeId,
        type: 'sectionNote',
        position: nodePositions[sectionNodeId] ?? {
          x: sectionX,
          y: sectionCenterY - 46,
        },
        sourcePosition: side === 'right' ? Position.Right : Position.Left,
        targetPosition: side === 'right' ? Position.Left : Position.Right,
        data: {
          section,
          collapsed: collapsedSections.has(section.id),
          side,
          onToggleCollapse,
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
        const itemY = currentY + idx * (CLAUSE_HEIGHT + CLAUSE_GAP);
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
