# Rule & Spatial Notes Data Format (`RULE_FORMAT.md`)

Guide for authoring `.yaml`, `.yml`, or `.json` rule files for **DNV-ST-0033 Compliance Matrix & Mind-Map Explorer**. Files following this specification load via **Open Rule** and render cleanly across Spatial Map, Grid View, and Detail Drawer.

---

## 1. Supported File Formats

- **Excel** (`.xlsx`, `.xls`) — recommended for cross-checking & bulk editing in Excel/LibreOffice
- **CSV** (`.csv`) — flat single-sheet table format
- **YAML** (`.yaml`, `.yml`) & **JSON** (`.json`) — also supported

Click **XLSX** or **CSV** in top bar anytime to export current rules as an editable spreadsheet.

---

## 1.5 Spreadsheet Columns (`.xlsx` / `.csv`)

### `Clauses` Sheet (or `.csv` root)

| Column | Required | Notes |
| :--- | :--- | :--- |
| `standardCode` | No | Read from row 1 (defaults to `"DNV-ST-0033"`) |
| `edition` | No | Read from row 1 (defaults to `"April 2025"`) |
| `sectionId` | **Yes** | Section ID (e.g. `"4-2"`) |
| `sectionParentId` | No | Parent section ID (e.g. `"4"`, blank for top-level) |
| `sectionTitle` | Recommended | Section title |
| `simulatorType` | No | Domain tag (`"Bridge"`, `"Machinery"`, `"Cargo"`, `"General"`) |
| `clauseId` | **Yes** | Globally unique clause ID (e.g. `"4-2.1"`) |
| `title` | Recommended | Short clause title (≤ 70 chars) |
| `description` | No | Functional scope summary |
| `category` | No | `RequirementCategory` enum (defaults to `"General"`) |
| `A_level` .. `S_level` | **Yes** | `Full`, `Limited`, `Basic`, `Task-Specific`, or `N/A` |
| `A_criteria` .. `S_criteria` | No | Acceptance criteria text |
| `A_hardwareNotes` .. `S_hardwareNotes` | No | Optional hardware/console notes |

### Optional `Sections` Sheet (`.xlsx` only)

Columns: `sectionId`, `parentId`, `title`, `simulatorType` — preserves wrapper parent sections that have 0 direct clauses (e.g. `Sec 4`).

---

## 2. Top-Level Document Schema

```yaml
standardCode: "DNV-ST-0033"
edition: "April 2025"
sections:
  - id: "2"
    parentId: null
    title: "General Requirements & Instructor Capabilities"
    simulatorType: "General"
    items:
      - id: "2.1.1"
        sectionId: "2"
        title: "Instructor Control & Monitoring Station"
        description: "Instructor facility to initialize, control, monitor, and record exercises."
        category: "Instructor Station"
        classes:
          A:
            level: "Full"
            criteria: "Dedicated instructor room with unhindered view of simulator space."
            hardwareNotes: "Physical separate console with multi-monitor array."
          B:
            level: "Full"
            criteria: "Dedicated instructor workstation with freeze/playback."
          C:
            level: "Limited"
            criteria: "Integrated or adjacent workstation."
          D:
            level: "Basic"
            criteria: "Local software controls."
          S:
            level: "Task-Specific"
            criteria: "Tailored to specialized training objectives."
```

---

## 3. Field Reference & Constraints

### Root (`StandardDocument`)

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `standardCode` | `string` | Recommended | Shown in central node & header (defaults to `"DNV-ST-0033"`) |
| `edition` | `string` | Recommended | Shown as badge on central node & header (e.g., `"April 2025"`) |
| `sections` | `StandardSection[]` | **Yes** | Must be a non-empty array |

### Section (`StandardSection`)

| Field | Type | Required | Display / Layout Behavior |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Recommended | Unique section ID (e.g., `"2"`, `"3.1"`). Rendered as `Sec <id>` |
| `parentId` | `string \| null` | No | `null` for top-level domain sections |
| `title` | `string` | Recommended | Displayed on `230px`-wide card (`line-clamp-2` — keep under ~65 chars) |
| `simulatorType` | `string` | No | Domain tag shown in card footer & Grid View `Domain` column (e.g., `"Bridge"`, `"Machinery"`, `"Cargo"`, `"GMDSS"`, `"General"`) |
| `items` | `RequirementItem[]` | **Yes** | Array of leaf clause notes under this section |

### Clause (`RequirementItem`)

| Field | Type | Required | Display / Layout Behavior |
| :--- | :--- | :--- | :--- |
| `id` | `string` | **Yes** | **Must be globally unique** across all sections (used as React Flow node ID & audit key, e.g., `"3.1.1"`) |
| `sectionId` | `string` | No | Parent section `id` (auto-filled from parent section if omitted) |
| `title` | `string` | Recommended | Displayed on `270px`-wide note card (`line-clamp-2` — keep under ~70 chars) |
| `description` | `string` | No | Shown in Grid View subtitle & Detail Drawer header |
| `category` | `RequirementCategory` | No | Defaults to `"General"` |
| `classes` | `Record<SimulatorClass, ClassRequirement>` | **Yes** | Keys `A`, `B`, `C`, `D`, `S` |

---

## 4. Exact Allowed Enums

### `SimulatorClass`
- `A` — Full Mission
- `B` — Multi-Task
- `C` — Limited Task
- `D` — Special Tasks
- `S` — Special Tasks / Custom

### `RequirementLevel` (Case-Sensitive)
| Value | Badge Color | Behavior |
| :--- | :--- | :--- |
| `Full` | Blue | Full physical/behavioral realism |
| `Limited` | Amber | Multi-function consoles, simplified dynamics |
| `Basic` | Slate | Single-screen / generic controls |
| `Task-Specific` | Purple | Applicable when task capability is claimed (Class S) |
| `N/A` | Dashed Gray | Excluded; spatial note dims (`opacity-40`) when that class is active |

> Any unrecognized level string normalizes to `N/A`.

### `RequirementCategory`
- `Physical Realism`
- `Behavioral Realism`
- `Operating Environment`
- `Instructor Station`
- `General`

---

## 5. Shorthand Syntax for Quick Table Conversion

When converting compact requirement tables where full criteria text is not yet written, class entries can be plain strings:

```yaml
classes:
  A: "Full"
  B: "Limited"
  C: "Basic"
  D: "N/A"
  S: "Task-Specific"
```

Missing classes automatically default to `{ level: "N/A", criteria: "Not specified." }`.

---

## 6. Spatial Layout Best Practices

1. **Balanced Wings**: Central node (`standardCode`) splits `sections` evenly—first half renders on the **right**, second half on the **left**. An even number of sections (4, 6, 8) gives a symmetric mind-map.
2. **Concise Card Titles**: Keep `section.title` ≤ 65 characters and `item.title` ≤ 70 characters so cards never truncate awkwardly; put long details in `description`, `criteria`, and `hardwareNotes` (all shown in full inside the Detail Drawer).
3. **Unique Clause IDs**: Never duplicate `item.id` across sections; duplicate IDs cause node collisions in the spatial graph and audit store.
4. **Template Export**: Click **YAML** in the app top bar anytime to download the active standard as a valid `.yaml` starter file.
