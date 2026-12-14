export type SimulatorClass = 'A' | 'B' | 'C' | 'D' | 'S';

export type RequirementLevel =
  | 'Full'          // Complete physical/behavioral realism, dedicated hardware, high-fidelity modeling
  | 'Limited'       // Multi-function workstation consoles, simplified transient dynamics
  | 'Basic'         // Single-screen workstation, functional generic controls
  | 'Task-Specific' // Applicable strictly when associated task capability is claimed (Class S)
  | 'N/A';          // Excluded from verification scope for this class designation

export type AuditStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Compliant'
  | 'Partial / Deviation'
  | 'Not Applicable';

export type RequirementCategory =
  | 'Physical Realism'
  | 'Behavioral Realism'
  | 'Operating Environment'
  | 'Instructor Station'
  | 'General';

export interface ClassRequirement {
  level: RequirementLevel;
  criteria: string;         // Explicit regulatory verification and acceptance criteria
  hardwareNotes?: string;   // Ergonomic, spatial, or physical console requirements
}

export interface RequirementItem {
  id: string;               // Normalized clause reference (e.g., "4.2.1")
  sectionId: string;        // Immediate parent section reference (e.g., "4.2")
  title: string;            // Formal requirement title
  description: string;      // Concise functional scope statement
  category: RequirementCategory;
  classes: Record<SimulatorClass, ClassRequirement>;
}

export interface StandardSection {
  id: string;               // Section identifier (e.g., "3" or "3.4")
  parentId: string | null;  // Reference to superior section; null indicates top-level domain
  title: string;            // Section title (e.g., "Bridge Operation & Visual System")
  simulatorType?: string;   // Functional domain (e.g., "Bridge", "Machinery", "Cargo", "GMDSS")
  items: RequirementItem[];
}

export interface StandardDocument {
  standardCode: string;     // Document standard code: "DNV-ST-0033"
  edition: string;          // Active release edition (e.g., "Edition 2021-06")
  sections: StandardSection[];
}

export interface ItemAuditRecord {
  itemId: string;           // Target RequirementItem id reference
  status: AuditStatus;
  notes: string;            // Technical audit observations, deviation justifications, or logs
  evidencePath: string;     // Relative workspace path, document reference, or URL
  updatedAt: string;        // ISO-8601 modification timestamp
}

export interface ProjectAuditFile {
  projectName: string;
  targetClass: SimulatorClass;
  lastModified: string;
  records: Record<string, ItemAuditRecord>;
}

export type ViewMode = 'mindmap' | 'matrix' | 'split';
