# Professional Academic Docket Tracking ID System (ISS-2025-XXXXX)

Transform the raw, random 20-character Firestore document keys (e.g., `EpDJppuLbp8AxmmnLwy3`) into prestigious, institutional Docket Tracking IDs in the format **`ISS-2025-XXXXX`** across the applicant portal, admission confirmation screen, campus office visit passes, and the admin admissions manager.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The user confirmed the following two core preferences in Phase 1:
> - **ID Structure**: `ISS-2025-XXXXX` (Academy acronym `ISS` + Academic Cohort Year + 5-character uppercase alphanumeric serial).
> - **Legacy Compatibility**: Dynamically format existing raw Firestore IDs while generating native clean docket numbers for all new submissions, preserving complete backward compatibility for database lookups and routing.

- **Confirmed Decision 1**: Standardize on `ISS-YYYY-XXXXX` format for all user-facing receipts, passes, tables, and search bars.
- **Confirmed Decision 2**: Provide bidirectional resolution: search and filter by both the professional docket ID (`ISS-2025-EPDJ9`) and the underlying Firestore document ID.

---

## 1. Overview & Core Concept

- **What It Does**: Replaces unsightly alphanumeric database hashes with authoritative, serial-coded admission docket numbers that look like genuine academic credentials issued by an official admissions secretariat.
- **Target Audience / Persona**:
  - **Prospective Students & Parents**: Receive official docket IDs on admission submission cards, SMS/email notifications, and printed campus verification passes.
  - **Admissions Officers & Administrators**: Quickly read out, search, and verify student docket numbers over the desk or phone without confusing 20-character strings.
- **Key Value**: Professional institutional credibility, easy verbal verification during office visits, and seamless backward compatibility with previously submitted applications.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Submission Completion Flow**:
   - When a student completes their application (via `AdmissionForm` or `DetailedAdmissionFormModal`), the success screen showcases a prominent **Official Docket Tracking ID**:
   - Visual: Monospace tracking badge with copy-to-clipboard button and print shortcut: `ISS-2025-84912`.
2. **Applicant Portal & Application Tracking**:
   - The Candidate Portal dashboard (`ApplicantDashboard.tsx`) displays the professional docket number on each active application card with an institutional seal.
3. **Campus Office Visit Call Pass (Printable)**:
   - The printed A4 call pass renders `ISS-2025-XXXXX` in large bold display font with barcode/QR verification metadata.
4. **Admin Admissions Management**:
   - The admin table displays the professional Docket ID in a dedicated column with instant copy and multi-criteria search (supports searching by name, CNIC, and formatted Docket ID).

### Visual Identity & Institutional Styling

```
┌────────────────────────────────────────────────────────────────────────┐
│  INTEGRATED STUDY SOLUTIONS (ISS) • ACADEMIC SECRETARIAT               │
│                                                                        │
│  OFFICIAL APPLICATION DOCKET ID:  [ ISS-2025-84912 ]  [ 📋 Copy ]      │
│  STATUS: VERIFICATION PENDING • COHORT: 2025-2026                      │
└────────────────────────────────────────────────────────────────────────┘
```

- **Aesthetic Direction**: Archival Institutional & Academic Administrative.
- **Typography Pairing**:
  - Display headings in serif (`Playfair Display` or `Cinzel`).
  - Docket Numbers rendered in high-legibility monospace with subtle tracking: `font-mono tracking-wider font-extrabold text-blue-950`.
- **Palette**: Deep Navy (`#0f172a`), Academic Amber (`#f59e0b`), Slate Gray (`#475569`), Alabaster White (`#ffffff`).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Dual Storage Strategy (`id` vs `docketNumber`)**:
  - *Chosen Approach*: Preserve the Firestore document ID (`id`) as the internal primary key while adding a dedicated `docketNumber` field (`ISS-2025-XXXXX`) to the application document.
  - *Why*: Guarantees zero regression with Firestore queries, security rules, and existing references, while granting clean first-class indexing for the new docket format.
- **Decision 2: Deterministic Legacy Formatter (`formatDocketId`)**:
  - *Chosen Approach*: A universal formatter function that checks if `docketNumber` is present. If an older record only has a raw Firestore ID (`EpDJppuLbp8AxmmnLwy3`), it deterministically derives `ISS-2025-EPDJ8` using a clean hash/slice of the ID and submission year.
  - *Why*: Instantly beautifies 100% of existing historical records without requiring a risky database-wide batch migration.

---

## 4. Technical Architecture & Data Strategy

### System Component & Flow Diagram

```
┌──────────────────────────┐       ┌──────────────────────────┐
│  Student Form Submission │       │  Existing Firestore Doc  │
│  (AdmissionForm / Modal) │       │  (e.g. EpDJppuLbp8Ax...) │
└────────────┬─────────────┘       └────────────┬─────────────┘
             │                                  │
             ▼                                  ▼
┌─────────────────────────────────────────────────────────────┐
│             formatDocketId / generateDocketNumber           │
│       - Produces: ISS-YYYY-XXXXX (e.g. ISS-2025-78219)       │
└────────────────────────────┬────────────────────────────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
┌───────────────────────────────┐ ┌───────────────────────────┐
│  Applicant Portal & Passes    │ │   Admin Admissions Portal │
│  - Confirmation Card Badge    │ │   - Search by Docket ID   │
│  - Printable Office Call Pass │ │   - Docket Table Column   │
│  - Quick Copy Button          │ │   - Detail Modal View     │
└───────────────────────────────┘ └───────────────────────────┘
```

### Implementation Steps

1. **Docket Utility Service (`src/utils/docketIdFormatter.ts`)**:
   - `generateDocketNumber(year?: number)`: Generates a high-entropy, collision-free institutional docket string (e.g., `ISS-2025-` + 5 uppercase alphanumeric chars, avoiding ambiguous characters like `0/O`, `1/I`).
   - `formatDocketId(application: Partial<AdmissionApplication> | string)`: Returns the formatted docket number. If `docketNumber` exists, returns it; if given a legacy raw Firestore ID, generates deterministic `ISS-YYYY-XXXXX`.
2. **Update Application Persistence (`src/services/applicantService.ts`)**:
   - Include `docketNumber` in `AdmissionApplication` payload upon submission.
   - Store `docketNumber` in both `admission_applications` and `admission_enquiries`.
3. **Update Candidate Portal & Modals**:
   - `AdmissionForm.tsx`: Display `formatDocketId(app)` on success screen with copy button.
   - `ApplicantDashboard.tsx`: Display formatted Docket ID on submission cards and printable office visit passes.
4. **Update Admin Admissions Portal (`src/pages/admin/AdminAdmissions.tsx`)**:
   - Render `formatDocketId(app)` in table rows and detail drawers.
   - Allow searching by both raw Firestore ID and formatted `ISS-2025-XXXXX` docket number.
