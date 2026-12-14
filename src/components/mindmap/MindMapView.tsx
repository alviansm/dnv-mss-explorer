import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useViewport,
  type Node,
  type OnNodeDrag,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Grid3X3,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useComplianceStore } from '../../store/useComplianceStore';
import { ClauseNode, RootRuleNode, SectionNoteNode } from './ClauseNode';
import { buildSpatialGraph } from './layoutEngine';

const nodeTypes = {
  rootRule: RootRuleNode,
  sectionNote: SectionNoteNode,
  clauseNote: ClauseNode,
};

function MindMapCanvas() {
  const {
    standard,
    theme,
    targetClass,
    auditRecords,
    activeNodeId,
    searchQuery,
    nodePositions,
    showCanvasGrid,
    toggleCanvasGrid,
    setActiveNodeId,
    commitNodePositions,
    resetLayoutPositions,
  } = useComplianceStore();

  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(
    () => new Set()
  );

  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();

  const onToggleCollapse = useCallback((sectionId: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  const graph = useMemo(
    () =>
      buildSpatialGraph(standard, {
        targetClass,
        auditRecords,
        activeNodeId,
        collapsedSections,
        searchQuery,
        nodePositions,
        onToggleCollapse,
      }),
    [
      standard,
      targetClass,
      auditRecords,
      activeNodeId,
      collapsedSections,
      searchQuery,
      nodePositions,
      onToggleCollapse,
    ]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges);

  useEffect(() => {
    setNodes(graph.nodes);
    setEdges(graph.edges);
  }, [graph.nodes, graph.edges, setNodes, setEdges]);

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (node.type === 'clauseNote') {
        setActiveNodeId(node.id);
      }
    },
    [setActiveNodeId]
  );

  const handleNodeDragStop: OnNodeDrag = useCallback(
    (_event, node) => {
      commitNodePositions({
        [node.id]: { x: node.position.x, y: node.position.y },
      });
    },
    [commitNodePositions]
  );

  return (
    <div className="relative h-full w-full bg-slate-50 dark:bg-zinc-950">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        onNodeDragStop={handleNodeDragStop}
        snapToGrid={showCanvasGrid}
        snapGrid={[16, 16]}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
      >
        {showCanvasGrid && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1.8}
            bgColor={theme === 'dark' ? '#09090b' : '#f8fafc'}
            color={theme === 'dark' ? '#52525b' : '#94a3b8'}
          />
        )}
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor={(n) => {
            if (n.type === 'rootRule') return '#2563eb';
            if (n.type === 'sectionNote')
              return theme === 'dark' ? '#52525b' : '#64748b';
            return theme === 'dark' ? '#3f3f46' : '#cbd5e1';
          }}
        />
        <Panel position="top-right" className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95">
            <button
              type="button"
              onClick={toggleCanvasGrid}
              title="Toggle canvas grid"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                showCanvasGrid
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={resetLayoutPositions}
              title="Reset node positions"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-zinc-800" />
            <button
              type="button"
              onClick={() => void zoomOut({ duration: 200 })}
              title="Zoom out"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[44px] text-center font-mono text-xs font-medium text-slate-700 dark:text-zinc-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => void zoomIn({ duration: 200 })}
              title="Zoom in"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void fitView({ padding: 0.2, duration: 250 })}
              title="Fit view"
              className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

export function MindMapView() {
  return (
    <ReactFlowProvider>
      <MindMapCanvas />
    </ReactFlowProvider>
  );
}
