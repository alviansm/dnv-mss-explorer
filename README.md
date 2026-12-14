# DNV-ST-0033 Compliance Matrix & Mind-Map Explorer

Interactive compliance explorer and audit workspace for **DNV-ST-0033** (Maritime Simulator Systems) standards, combining a spatial mind-map canvas with a filterable compliance matrix grid.

## Features

- **Multiple Views**: Switch between **Spatial Map** (interactive node graph with Dagre layout, collapsible sections, minimap, zoom/grid controls), **Grid View** (tabular compliance matrix), and **Split** mode.
- **Simulator Class Filtering & Diffing**: Filter by target simulator class (`A`, `B`, `C`, `D`, `S`, or `ALL`), compare requirements across two classes side by side, and toggle diff-only mode in the grid.
- **Clause Inspector & Audit Tracking**: Click any clause to open the detail drawer for class-by-class verification criteria, hardware notes, audit status (`Not Started`, `In Progress`, `Compliant`, `Partial / Deviation`, `Not Applicable`), audit notes, and evidence file references.
- **JSON & YAML Rule Support**: Bundled with a sample DNV-ST-0033 dataset (`src/data/dnv-st-0033.sample.json`). Load custom `.json`, `.yaml`, or `.yml` rule files or export the active standard as a YAML template.
- **Undo / Redo & Persistence**: Up to 50 history steps (`Ctrl+Z` / `Cmd+Z` to undo, `Ctrl+Y` or `Ctrl+Shift+Z` / `Cmd+Shift+Z` to redo) with automatic persistence to `localStorage` (and optional Tauri IPC bridge when running in a Tauri shell).
- **Dark & Light Theme**: Toggleable theme persisted across sessions.

## Tech Stack

- **Framework**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, `lucide-react`
- **State Management**: Zustand
- **Graph & Layout**: `@xyflow/react`, `@dagrejs/dagre`
- **Table**: `@tanstack/react-table`
- **Data Parsing**: `js-yaml`
- **Linting**: `oxlint`

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm run preview` | Preview the production build locally |

## Project Structure

```text
src/
├── components/
│   ├── layout/
│   │   ├── DetailDrawer.tsx    # Clause specs & audit record editor
│   │   └── TopNavbar.tsx       # Search, view mode, class filter, YAML/JSON import & export
│   ├── matrix/
│   │   ├── ClassDiffBadge.tsx  # Requirement level badge
│   │   └── MatrixView.tsx      # Compliance matrix table & class diff controls
│   └── mindmap/
│       ├── ClauseNode.tsx      # Custom React Flow nodes (root, section, clause)
│       ├── MindMapView.tsx     # Interactive spatial canvas
│       └── layoutEngine.ts     # Dagre graph layout builder
├── data/
│   └── dnv-st-0033.sample.json # Sample DNV-ST-0033 standard dataset
├── lib/
│   ├── ruleLoader.ts           # JSON/YAML parser and YAML serializer
│   └── storage.ts              # localStorage / Tauri storage adapter
├── store/
│   └── useComplianceStore.ts   # Zustand store (audit state, history, theme, layout)
└── types/
    └── dnv.ts                  # TypeScript definitions for standards and audit records
```

## Custom Rule Files

Rule files imported via the navbar must parse to an object containing `standardCode`, `edition`, and a non-empty `sections` array. Each section contains `id`, `title`, optional `parentId` / `simulatorType`, and `items` with per-class requirements for `A`, `B`, `C`, `D`, and `S` (`Full`, `Limited`, `Basic`, `Task-Specific`, or `N/A`).
