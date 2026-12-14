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
  ArrowLeft,
  ChevronRight,
  Grid3X3,
  Home,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useComplianceStore } from '../../store/useComplianceStore';
import { ClauseNode, RootRuleNode, SectionNoteNode } from './ClauseNode';
import { buildSpatialGraph, getSectionBreadcrumb } from './layoutEngine';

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
    focusedSectionId,
    searchQuery,
    nodePositions,
    showCanvasGrid,
    toggleCanvasGrid,
    setActiveNodeId,
    setFocusedSectionId,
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

  const onFocusSection = useCallback(
    (sectionId: string) => {
      setFocusedSectionId(sectionId);
    },
    [setFocusedSectionId]
  );

  const breadcrumb = useMemo(
    () => getSectionBreadcrumb(standard.sections, focusedSectionId),
    [standard.sections, focusedSectionId]
  );

  const graph = useMemo(
    () =>
      buildSpatialGraph(standard, {
        targetClass,
        auditRecords,
        activeNodeId,
        focusedSectionId,
        collapsedSections,
        searchQuery,
        nodePositions,
        onToggleCollapse,
        onFocusSection,
      }),
    [
      standard,
      targetClass,
      auditRecords,
      activeNodeId,
      focusedSectionId,
      collapsedSections,
      searchQuery,
      nodePositions,
      onToggleCollapse,
      onFocusSection,
    ]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(graph.edges);

  useEffect(() => {
    setNodes(graph.nodes);
    setEdges(graph.edges);
  }, [graph.nodes, graph.edges, setNodes, setEdges]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.2, duration: 260 });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [focusedSectionId, standard, fitView]);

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

  const parentSectionId =
    breadcrumb.length > 1 ? breadcrumb[breadcrumb.length - 2].id : null;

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
        minZoom={0.15}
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

        <Panel position="top-left" className="flex items-center gap-1.5">
          <nav
            aria-label="Spatial navigation breadcrumb"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-xs shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95"
          >
            {focusedSectionId && (
              <>
                <button
                  type="button"
                  onClick={() => setFocusedSectionId(parentSectionId)}
                  title="Go up one level"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <div className="mx-0.5 h-3.5 w-px bg-slate-200 dark:bg-zinc-700" />
              </>
            )}

            <button
              type="button"
              onClick={() => setFocusedSectionId(null)}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-medium transition-colors ${
                focusedSectionId === null
                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              <span>{standard.standardCode}</span>
            </button>

            {breadcrumb.map((sec, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              return (
                <div key={sec.id} className="flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-600" />
                  <button
                    type="button"
                    onClick={() => setFocusedSectionId(sec.id)}
                    className={`max-w-[200px] truncate rounded px-1.5 py-0.5 font-medium transition-colors ${
                      isLast
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                    }`}
                    title={`Sec ${sec.id}: ${sec.title}`}
                  >
                    Sec {sec.id}: {sec.title}
                  </button>
                </div>
              );
            })}
          </nav>
        </Panel>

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
