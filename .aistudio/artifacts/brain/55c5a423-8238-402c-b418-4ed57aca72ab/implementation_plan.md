# Institutional Docket & Two-Way Communication Workflow

An enterprise-grade, transparent communication and petition workflow connecting Students, Faculty, Sub-Admins, and Primary Administration with multi-stage forwarding, official remarks, endorsements, rejection routing, and real-time audit trails.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following parameters were confirmed during the interactive architecture review:

- **Confirmed Routing Model**: Hierarchical pipeline with forwarding and endorsement stages. A docket moves across formal governance tiers rather than flat peer-to-peer chats.
- **Confirmed Initiators**: Students and Teachers initiate upward petitions, leave requests, academic appeals, and administrative dockets for review and endorsement.
- **Confirmed Audit Trail & Visibility**: Full transparent timeline showing each officer's designation, timestamp, action taken, and official remarks visible to all parties involved in the docket.
- **Recommended Docket ID Standard**: ISO alphanumeric institutional docket numbering (`ISS-DOC-YYYY-XXXXX`), automatically generated with instant copy and verification capability.
- **Recommended State Lifecycle**: `Draft` → `Submitted` → `Under Triage` → `Endorsed / Forwarded` → `Needs Revision` → `Approved / Resolved` or `Rejected` with mandatory explanatory remarks.

---

## 1. Overview & Core Concept

### What It Does
The Institutional Docket System transforms fragmented emails, informal WhatsApp messages, and verbal requests into a structured, tamper-evident communication and decision pipeline. Students and Faculty submit formalized dockets (e.g., fee installments, leave applications, grade revisions, disciplinary inquiries, resource requests). Assigned Sub-Admins triage, append official remarks, and either resolve within their authority or forward upward to the Primary Super Admin. Every stakeholder tracks the exact real-time stage, reviewing official endorsements and decisions on a live, transparent timeline.

### Target Audience & Personas
1. **Students**: Submit formal petitions, fee concession requests, certificate issuance follow-ups, and exam grievance dockets with document attachments; monitor live approval progress and officer remarks.
2. **Faculty / Teachers**: Submit curriculum adjustment requests, leave dockets, student commendations or disciplinary escalations; endorse student applications before they reach administration.
3. **Sub-Admins (Departmental Officers)**: Receive incoming dockets relevant to their department (Admissions, Accounts, Student Affairs, Academics); append departmental notes, approve within delegated authority, or endorse and forward to Super Admin.
4. **Primary Super Admin**: Final institutional authority with executive override; handles forwarded high-level dockets, issues final approval or rejection seals, and broadcasts institution-wide directives.

### Key Value Delivered
- **Accountability**: Eliminates lost paper requests; every action is timestamped and attributed to a verified user profile.
- **Hierarchical Discipline**: Prevents executive bottlenecks by routing requests through appropriate department tiers before reaching the Super Admin.
- **Two-Way Transparency**: Requesters are never left in the dark; they see which officer is reviewing their request, read actionable remarks, and can submit requested revisions directly into the same thread.

---

## 2. User Experience & Visual Design

### Key User Flows

#### Flow A: Student / Teacher Docket Origination
1. Requester navigates to **"Communication & Dockets"** portal and clicks **"New Institutional Petition"**.
2. Selects Category (Academic Appeal, Fee/Finance, Administrative Request, Leave of Absence, Facility/Resource).
3. Enters Subject, detailed justification, priority level (Standard, Urgent, Executive), and attaches supporting images/PDFs.
4. Submits: the system assigns a unique docket number (`ISS-DOC-2026-00412`), assigns the initial stage (e.g., Student Affairs or Accounts Triage), and opens the live docket view.

#### Flow B: Sub-Admin Triage & Forwarding
1. Sub-Admin sees the docket badge in their Departmental Dashboard queue.
2. Sub-Admin reviews request details and attachments.
3. Sub-Admin has four clear action pathways:
   - **Endorse & Forward Upward**: Adds official remarks ("Recommended for 25% fee concession based on attached merit records") and forwards to Primary Admin.
   - **Forward Lateral**: Re-routes to another relevant department (e.g., from Student Affairs to Accounts).
   - **Return for Revision**: Appends clarification remarks ("Please upload parent CNIC copy") and returns status to `Needs Revision` so the requester can update.
   - **Direct Approval / Resolution**: If within delegated departmental authority, approves and marks resolved.

#### Flow C: Primary Super Admin Executive Determination
1. Primary Admin reviews forwarded dockets requiring executive sanction.
2. Inspects chronological remarks trail left by Sub-Admins and Faculty.
3. Executes final verdict:
   - **Executive Approval**: Signs off with official digital seal and resolution note.
   - **Rejection**: Requires mandatory rejection remarks detailing institutional policy grounds.

#### Flow D: Requester Notification & Audit Inspection
1. Requester receives instantaneous badge update and live notification.
2. Opens docket to inspect complete visual timeline showing officer photos, designations, status transition badges, and formal remarks.

### Visual Identity & Theme
- **Aesthetic Direction**: High-trust, institutional, utilitarian legal-docket design. Clean geometry, hairline borders, zero flashy neon or purple gradient AI clichés.
- **Color Discipline (60-30-10)**:
  - *60% Canvas*: Crisp slate-50 (`#F8FAFC`) with deep navy/slate container backgrounds.
  - *30% Structural Surfaces*: Pure white (`#FFFFFF`) cards with hairline borders (`#E2E8F0` / `border-slate-200`) and dark navy headers (`#0F172A`).
  - *10% Action & Status Accents*:
    - Active / Approved: Classic institutional Emerald (`#059669` / `bg-emerald-50 text-emerald-700`).
    - Under Triage / In Progress: Deep Oxford Blue (`#1E3A8A` / `bg-blue-50 text-blue-900`).
    - Forwarded / Endorsed: Royal Purple (`#7C3AED` / `bg-purple-50 text-purple-700`).
    - Needs Revision: Warm Amber (`#D97706` / `bg-amber-50 text-amber-800`).
    - Rejected: Deep Brick Crimson (`#DC2626` / `bg-rose-50 text-rose-700`).
- **Typography & Hierarchy**:
  - Display / Headings: `Plus Jakarta Sans` or `Cabinet Grotesk` (clean, authoritative, bold weights).
  - Body & Remarks: `Plus Jakarta Sans` (14px/15px, optimal reading measure).
  - Docket IDs, Timestamps, and Reference Numbers: Monospace tabular numerals (`font-mono tabular-nums`).
- **Zero-Pill Discipline**: Metadata displayed as clean unboxed text separated by typographic middots (`·`), reserving bordered rounded badges strictly for actionable state filters and interactive buttons.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Hierarchical State Machine vs. Flat Chat
- **Chosen Approach**: State-driven workflow engine with immutable remarks logs and defined transition rules.
- **Why**: Educational institutions require formal auditability. Casual chat threads lose context, lack clear accountability, and do not provide binding approval or rejection records.
- **Alternative Considered**: Slack-style channel messaging. Rejected because it lacks formal forward/endorse gates and makes compliance tracking impossible.

### Decision 2: Unified Docket Schema with Role-Based Views
- **Chosen Approach**: Single `communication_dockets` collection backed by an immutable `docket_timeline` subcollection. Different roles share the same document model but experience tailored UI views based on their authority level.
- **Why**: Guarantees zero data desynchronization. If an Admin updates a remark or forwards a docket, the student immediately observes the update on the same document via Firestore snapshot listeners.
- **Alternative Considered**: Separate tables for student tickets vs admin memos. Rejected due to relational synchronization overhead and duplicate write risks.

### Decision 3: Sub-Admin Departmental Scoping
- **Chosen Approach**: Sub-Admins only see dockets assigned to their department or forwarded to their queue, while Super Admin retains comprehensive institution-wide oversight.
- **Why**: Keeps Sub-Admin workspaces clean and focused, preventing clutter and honoring the strict principle that sub-admins only access assigned domains.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        INSTITUTIONAL ROLES                             │
│   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐  ┌──────────┐ │
│   │   Students   │   │   Faculty    │   │  Sub-Admins  │  │  Super   │ │
│   │ (Originator) │   │ (Endorser)   │   │ (Dept Triage)│  │  Admin   │ │
│   └──────┬───────┘   └──────┬───────┘   └──────┬───────┘  └────┬─────┘ │
└──────────┼──────────────────┼──────────────────┼───────────────┼───────┘
           │                  │                  │               │
           ▼                  ▼                  ▼               ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   COMMUNICATION ROUTING INTERFACE                      │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ DocketCreateModal · RequesterDocketList · DocketDetailView       │  │
│  │ ActionTray: [Forward] [Endorse] [Request Revision] [Approve/Reject]│  │
│  └──────────────────────────────────┬───────────────────────────────┘  │
└─────────────────────────────────────┼──────────────────────────────────┘
                                      │
                                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  FIRESTORE PERSISTENCE & RBAC RULES                    │
│                                                                        │
│  collection: `communication_dockets`                                   │
│  ├── id: "ISS-DOC-2026-00412"                                          │
│  ├── originatorId, originatorRole, originatorName, department          │
│  ├── currentStage: "ACCOUNTS_REVIEW" | "SUPER_ADMIN" | "COMPLETED"     │
│  ├── status: "submitted"|"in_review"|"forwarded"|"approved"|"rejected" │
│  ├── assignedToDepartment: "Accounts & Finance"                        │
│  └── subcollection: `timeline`                                         │
│      ├── eventId: autoId                                               │
│      ├── actorId, actorName, actorRole, actorDepartment                │
│      ├── actionType: "SUBMITTED"|"FORWARDED"|"ENDORSED"|"APPROVED"     │
│      ├── remarks: "Recommended for sanction after record audit."       │
│      └── timestamp: serverTimestamp()                                  │
└────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Entity Specifications

```typescript
export type DocketCategory = 
  | 'Academic Grievance'
  | 'Fee & Financial Concession'
  | 'Leave of Absence'
  | 'Certificate / Document Request'
  | 'Examination Review'
  | 'Faculty Operational Memo'
  | 'General Administrative Petition';

export type DocketStatus = 
  | 'draft'
  | 'submitted'
  | 'under_triage'
  | 'forwarded'
  | 'needs_revision'
  | 'approved'
  | 'rejected'
  | 'closed';

export type DocketPriority = 'normal' | 'urgent' | 'executive';

export interface DocketTimelineEvent {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: 'student' | 'teacher' | 'subadmin' | 'superadmin';
  actorDepartment?: string;
  action: 'CREATED' | 'FORWARDED' | 'ENDORSED' | 'REVISED' | 'REVISION_REQUESTED' | 'APPROVED' | 'REJECTED';
  fromStage: string;
  toStage: string;
  remarks: string;
  attachments?: string[];
  createdAt: any;
}

export interface CommunicationDocket {
  id: string;
  docketNumber: string; // e.g. ISS-DOC-2026-00104
  title: string;
  category: DocketCategory;
  priority: DocketPriority;
  description: string;
  originatorUid: string;
  originatorEmail: string;
  originatorName: string;
  originatorRole: 'student' | 'teacher' | 'subadmin';
  originatorRollNo?: string;
  departmentTarget: string; // e.g. "Accounts & Finance", "Student Affairs"
  currentStage: string; // e.g. "Department Triage", "Super Admin Sanction", "Resolved"
  currentAssigneeEmail?: string;
  status: DocketStatus;
  resolutionSummary?: string;
  attachments?: string[];
  timeline: DocketTimelineEvent[];
  createdAt: any;
  updatedAt: any;
}
```

### Interactive State Transitions & Action Handlers

1. **Submit New Petition**:
   - Validates required inputs, generates formatted docket serial, sets initial stage based on chosen category, writes initial timeline event (`ACTION: CREATED`).
2. **Forward / Endorse Upward**:
   - Requires officer to select target recipient/department (`Super Admin`, `Accounts`, `Academic Committee`).
   - Appends mandatory endorsement remarks (`ACTION: FORWARDED`).
   - Updates `currentStage` and `status: "forwarded"`.
3. **Request Revision**:
   - Reverts state to `needs_revision`.
   - Originator receives clear call-to-action to edit details or attach requested documents.
4. **Approve / Resolve**:
   - Seals the docket with `status: "approved"`.
   - Appends official resolution remarks and approval badge.
5. **Reject with Remarks**:
   - Sets `status: "rejected"`.
   - Requires non-empty explanation remarks for institutional compliance.

---

## 5. Phased Implementation Roadmap

- **Phase 1: Foundation & Data Schema**
  - Define TypeScript types in `src/types/communication.ts`.
  - Create `communicationService.ts` for Firestore queries, real-time snapshot streams, and state-machine transitions.
  - Update `firebase-blueprint.json` and security rules to authorize originators, departmental sub-admins, and super admins.
- **Phase 2: Sub-Admin & Primary Admin Docket Desks**
  - Mount communication desk route `/admin/dockets` inside `AdminLayout` and `adminNavigationConfig.ts`.
  - Provide role-tailored view: Sub-Admins see only their department's queue; Super Admin sees the institutional master docket.
  - Build the interactive **Action Tray Modal** (Forward, Endorse, Request Revision, Approve, Reject).
- **Phase 3: Student & Faculty Portal Access**
  - Add "My Petitions & Dockets" tab in the Student Portal and Faculty Portal.
  - Deliver the transparent timeline component showing real-time officer remarks and status progression.
- **Phase 4: Notifications & Badge Integration**
  - Add unread action counters on navigation bars and sub-admin workspace banners.
