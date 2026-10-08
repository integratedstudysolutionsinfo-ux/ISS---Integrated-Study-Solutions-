# Admission Verification, Administrative Provision & Document Inspection System

A comprehensive multi-stage admission verification pipeline synchronizing student/candidate dashboards and the admin control panel. Provides transparent status tracking, an in-app document viewer (with zoom, print, and download capabilities), an administrative provision workflow for re-uploads or newly required attachments, office visit scheduling, and 1-click student registration.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following design and workflow decisions were aligned with your responses:

- **Confirmed Decision 1 (Student Provision UI)**: Applicants/students will see a dedicated, prominent Provision Action Panel on both their Student Dashboard and Candidate Portal whenever an application enters `provision` status, allowing them to review admin remarks, attach requested or replacement files, and submit resolutions in real time.
- **Confirmed Decision 2 (Document Inspection Experience)**: Administrators will inspect all uploaded certificates, CNICs, DMCs, and dynamic attachments via an **Integrated Document Inspection Modal** featuring zoom controls, rotation, direct browser printing, and full-resolution image downloads.
- **Confirmed Decision 3 (Office Visit Notification)**: When an application is approved for in-person review, students receive a dynamic status badge alongside a formal **Campus Office Visit Call Notice** outlining operating hours, desk location, and the checklist of physical documents required.

---

## 1. Overview & Core Concept

### What It Does
When a prospective student signs up and submits an admission application form, the application immediately reflects a **Verification Pending** status across both the student/candidate portal and the administrator dashboard.

Within the **Admin Admissions Review Dossier**, administrators can inspect all applicant particulars, dynamic form questions, and uploaded documentation. In addition to **Reject** and **1-Click Register**, administrators can **Pass Provision** on any application—supplying explicit remarks and either flagging existing documents for re-upload or dynamically creating new document attachment requirements (e.g., Equivalence Certificate, Domicile, Affidavit). 

Until the applicant resolves all provision items and submits them through their dashboard, the application remains in `provision` (pending verification). Once satisfied, the administrator marks the application as **Approved — Office Visit Called** (calling the student for physical verification), and subsequently registers the student into full academy enrollment with **1 Click**.

### Target Audience & Value
- **Applicants / Students**: Eliminates guesswork with real-time status tracking, clear instructions when documents are incomplete, and guided submission of missing credentials.
- **Admissions Staff & Administrators**: Streamlines vetting with instant document viewing, granular provision requests, printable records, and instant enrollment synchronization.

---

## 2. User Experience & Visual Design

### A. Lifecycle Status Pipeline
1. **Verification Pending (`verification_pending` / `pending`)**:
   - *Student View*: Amber status indicator indicating documents are being verified by the Admissions Board.
   - *Admin View*: Appears under the "Verification Pending" filter in Admin Admissions with quick action to open the Dossier.
2. **Under Provision (`provision`)**:
   - *Student View*: High-priority rose/amber action panel displaying administrator remarks, list of requested re-uploads or new document requirements, and single-click file upload inputs with automatic image compression.
   - *Admin View*: Labeled "Provision Passed" with an expandable history of administrative remarks and requested items.
3. **Office Visit Called (`office_visit_scheduled`)**:
   - *Student View*: Emerald and blue milestone badge with an official Campus Visit Pass specifying desk hours (08:30 AM – 05:00 PM), campus location, and checklist of original physical credentials to present.
   - *Admin View*: Labeled "Office Visit Scheduled", enabling admissions officers to verify physical documents and proceed to final registration.
4. **Admitted & Enrolled (`admitted` / `approved`)**:
   - *Student View*: Congratulations banner; full academic modules (courses, timetables, fee vouchers, results) unlocked.
   - *Admin View*: Labeled "Admitted", with option to export official publication-grade Student Dossier PDF.

### B. Admin Dossier & Integrated Document Viewer Modal
- **Section E (Uploaded Documentation)**: A comprehensive document grid inside `ReviewApplicationModal` listing every uploaded asset:
  - Standard documents: Passport Photograph, Candidate CNIC / B-Form, Parent/Guardian CNIC, Last Exam DMC.
  - Custom dynamic documents: Any attachments configured in Form Builder or added during provision.
  - Action buttons per document: **View Fullscreen**, **Print**, and **Download**.
- **Interactive Document Viewer Modal**:
  - Full-screen backdrop with smooth enter transition.
  - Image preview canvas supporting **Zoom In** (+25%), **Zoom Out** (-25%), **Reset Zoom**, and **Rotate 90°**.
  - **Print Action**: Renders a clean print document preview using standard CSS print rules.
  - **Download Action**: Initiates instant download with descriptive filename (e.g., `HAMZA_CNIC_FRONT.jpg`).

### C. Admin Provision Drawer
- Triggered by clicking **"Pass Provision"** in the review dossier.
- Contains:
  - Administrative Remarks textarea (clear instructions for the student).
  - Checkboxes for existing uploaded documents that need re-upload (e.g., "Candidate CNIC is blurry or cropped").
  - Dynamic **"Add Custom Document Requirement"** button allowing the admin to specify custom document titles (e.g., "Domicile Certificate", "Father Salary Slip").
  - **Submit Provision** button that atomically updates Firestore and triggers real-time portal synchronization.

### D. Student Dashboard Provision Action Panel
- Rendered prominently on the Student Dashboard (`/student`) and Candidate Portal (`/applicant`).
- Highlights admin remarks with author timestamp.
- Renders dedicated upload dropzones for each requested document with live client-side compression (<350KB) and preview.
- "Submit Resolved Documents" button updates Firestore, flips status back to `verification_pending`, and alerts the administrative desk.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Dual Portal Synchronization (Student Dashboard + Candidate Portal)**:
  - *Chosen Approach*: Synchronize both `/student` and `/applicant` routes so students can see their application status, provision alerts, and office visit notifications regardless of which dashboard URL they access.
  - *Why*: Prevents confusion if an applicant navigates directly to `/student` or logs in after registration.
- **Decision 2: Integrated Modal Document Inspection over Popups**:
  - *Chosen Approach*: Render document inspection inside an overlay modal with canvas zoom/rotation controls rather than relying on browser new tabs (`window.open`).
  - *Why*: Eliminates popup blocker interruptions in iframe environments and provides native zoom/print/download controls.
- **Decision 3: Structured Provision Object Model**:
  - *Chosen Approach*: Store provisions with an array of specific requirement items (`{ id, title, isReupload, status }`), administrative remarks, and resolution timestamps.
  - *Why*: Enables precise tracking of which specific documents have been re-uploaded versus pending.

---

## 4. Technical Architecture & Data Strategy

### System Flow Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        ADMISSIONS WORKFLOW                             │
└────────────────────────────────────────────────────────────────────────┘

  [Student Signs Up & Submits Form]
                 │
                 ▼
     status: 'verification_pending'
                 │
                 ├──────────────────────────────┬─────────────────────────────┐
                 ▼                              ▼                             ▼
       [Student Dashboard]            [Admin Admissions]           [Integrated Viewer]
     - Verification Pending         - Review Dossier              - Zoom / Rotate
     - Application ID Docket        - All Records & Docs          - Print / Download
                 │                              │
                 │                 ┌────────────┴───────────┐
                 │                 ▼                        ▼
                 │        [Pass Provision]          [Approve & Call Visit]
                 │        - Remarks                 - Sets 'office_visit_scheduled'
                 │        - Re-upload flags         - Physical desk instructions
                 │        - New doc slots                   │
                 │                 │                        │
                 │                 ▼                        │
                 │        status: 'provision'               │
                 │                 │                        │
                 ▼                 │                        │
    [Student Provision Panel] ◄────┘                        │
    - View Admin Remarks                                    │
    - Upload Requested Docs                                 │
    - Click "Resolve Provision"                             │
                 │                                          │
                 ▼                                          │
       status: 'verification_pending'                       │
       (provisionResolved: true)                            │
                 │                                          │
                 └──────────────────► Admin Approves ◄──────┘
                                            │
                                            ▼
                                  [1-Click Register]
                                            │
                                            ▼
                                 - Create student doc
                                 - Assign Roll Number
                                 - status: 'admitted'
                                 - Unlocks full portal
```

### Firestore Schema Enhancements

In `admission_applications`:
```typescript
interface AdmissionApplication {
  // Existing fields...
  status: 'verification_pending' | 'provision' | 'office_visit_scheduled' | 'admitted' | 'approved' | 'rejected';
  
  // Provision tracking
  provisionRemarks?: string;
  provisionRequestedDocs?: Array<{
    id: string;
    title: string;
    isReupload: boolean;
    originalSlotKey?: string;
    description?: string;
    uploadedBase64?: string;
    resolvedAt?: string;
  }>;
  provisionResolved?: boolean;
  provisionResolvedAt?: any;
  provisionCreatedAt?: any;
  
  // Office visit scheduling
  officeVisitDate?: string;
  officeVisitTime?: string;
  officeVisitVenue?: string;
  officeVisitInstructions?: string;
}
```

### Component Structure & Integration Points
1. **`src/components/common/DocumentViewerModal.tsx`**: Reusable high-fidelity viewer supporting Zoom (+/-), Reset, Rotate (90deg), Print, and Download for any base64 document or image URL.
2. **`src/components/admin/ReviewApplicationModal.tsx`**:
   - Upgraded Section E (Uploaded Documents): Thumbnail previews with inspect/print/download triggers.
   - Provision Action Drawer: Form to input remarks, select documents for re-upload, and add dynamic new document attachment requirements.
   - Office Visit Action Drawer: Set visit instructions and schedule.
   - 1-Click Register button triggering `CreateCredentialsModal`.
3. **`src/pages/admin/AdminAdmissions.tsx`**:
   - Status filters for `all`, `verification_pending`, `provision`, `office_visit_scheduled`, `approved`, `rejected`.
   - Table columns displaying current provision status and document count.
4. **`src/pages/student/StudentDashboard.tsx` & `src/pages/applicant/ApplicantDashboard.tsx`**:
   - Real-time subscription to user's admission application.
   - Dedicated Provision Alert & Action Panel with file upload inputs, image compression, and resolution submission.
   - Office Visit Call Pass card when scheduled for physical campus visit.
5. **`src/types.ts`**: Update `AdmissionApplication` status union and provision interfaces.

---

## 5. Verification & Testing Plan
- Test new applicant signup and admission submission; confirm status displays as "Verification Pending".
- Verify admin review dossier shows all fields, dynamic form responses, and all uploaded documents.
- Test Integrated Document Viewer modal: verify zoom in/out, rotate, print preview, and file download.
- Test Pass Provision: enter remarks, flag a document for re-upload, add a new document requirement, and submit.
- Verify Student Dashboard displays the Provision Panel, admin remarks, and upload fields.
- Upload resolved documents from the student portal; verify real-time transition back to pending verification.
- Test "Approve & Call for Office Visit"; verify student portal shows the physical visit call slip.
- Test "1-Click Register Student"; verify account enrollment and full student portal unlock.
- Run `compile_applet` and verify zero TypeScript or build errors.
