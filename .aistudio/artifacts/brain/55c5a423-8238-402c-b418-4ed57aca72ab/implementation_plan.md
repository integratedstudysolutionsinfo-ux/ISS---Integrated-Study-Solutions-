# Implementation Plan - Unified Scholarship Application Form, Document Viewer & Admin Dossier PDF

Unify the "Apply for Scholarship Test" workflow with the full, multi-section Scholarships & Aid application form, enforce mandatory completion across all sections (personal, academic, statements, photo, and documents), connect the submission into the roll number assignment lifecycle, provide document inspection and a multi-page official application dossier PDF for administrators, and enable roll number assignment and publishing.

---

## User Clarifications & Critical Decisions

> [!IMPORTANT]
> The following parameters were confirmed by the user:
> - **Form Experience**: Expansive multi-step modal dialog directly on the scholarship tests page (with shared backing logic on the full scholarship page).
> - **Admin Application Download**: Official multi-page admission dossier PDF with candidate photo, complete academic records, statement of purpose, and administrative endorsement blocks.

---

## 1. Unified Architecture & Data Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│ PUBLIC CANDIDATE FLOW                                                  │
├────────────────────────────────────────────────────────────────────────┤
│ 1. ScholarshipTestsPage.tsx: [Apply for Scholarship Test]              │
│    ▼                                                                   │
│ 2. Comprehensive Multi-Step Modal (All 5 Sections Mandatory)           │
│    • Step 1: Personal Details + Passport Photo Upload (Mandatory)     │
│    • Step 2: Academic Record (Marks, Institute, Auto %) (Mandatory)    │
│    • Step 3: Category & Financial Bracket (Mandatory)                  │
│    • Step 4: Statement of Purpose & Ambition (Mandatory)               │
│    • Step 5: Verification Document Upload (Marksheet/CNIC) (Mandatory) │
│    ▼                                                                   │
│ 3. Submit ➔ Firestore (scholarship_registrations & tracking ID)        │
│    • Assigned status: REGISTERED (Pending Roll No)                     │
│    • Student receives Application Tracking ID + Roll Number info link  │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ ADMIN EVALUATION & ISSUANCE FLOW (ManageScholarshipRegistrations.tsx)  │
├────────────────────────────────────────────────────────────────────────┤
│ 1. View Applicant Dossier:                                             │
│    • Full submission details & personal profile card                   │
│    • Document Inspection Lightbox (zoom, pan, view marksheet/CNIC)    │
│ 2. Download Official Application Dossier (Multi-Page PDF):            │
│    • Academy crest, candidate photo, academic marks, statement essay   │
│    • Verification signatures & committee decision block                │
│ 3. Assign & Publish Roll Number:                                       │
│    • Auto-sequential or manual roll number entry                       │
│    • Venue & reporting time configuration                              │
│    • One-click Publish to Roll Number Slip Portal                      │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ CANDIDATE VERIFICATION & EXAM ACCESS FLOW                              │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Candidate visits /scholarship-roll-numbers & enters CNIC            │
│ 2. Downloads Official Roll Number Slip with QR code & Venue details    │
│ 3. Enters Scholarship CBT Exam with CNIC + Assigned Roll Number        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Proposed Changes & Implementation Strategy

### A. Extended Registration Data Model (`src/services/scholarshipTestService.ts`)
- Extend `ScholarshipRegistration` interface to incorporate the full application payload:
  - `dob: string;`
  - `address: string;`
  - `lastExam: string;`
  - `obtainedMarks: number;`
  - `totalMarks: number;`
  - `percentage: number;`
  - `scholarshipType: 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent';`
  - `householdIncome: string;`
  - `reason: string;`
  - `achievements: string;`
  - `supportingDocumentsBase64: string[];`
  - `trackingId: string;`
- Ensure backward compatibility with existing registrations while validating that all sections are populated upon new submissions.

### B. Shared Multi-Step Comprehensive Application Modal (`src/components/scholarship/ScholarshipApplicationModal.tsx`)
- Build a dedicated, reusable component matching the full Scholarships & Aid form with enhanced UX:
  - **Step 1: Personal Profile**: Name, Father Name, CNIC (with `99999-9999999-9` formatting), Date of Birth, Phone, Email, Residential Address, Gender, and Passport Photo upload with compression.
  - **Step 2: Academic Record**: Current School/College, Last Exam Passed, Obtained Marks, Total Marks, and real-time Percentage calculation.
  - **Step 3: Scholarship Category & Financials**: Program Applied For / Selected Test, Category (`Merit`, `Need-Based`, `Sports`, `Special Talent`), Household Monthly Income bracket.
  - **Step 4: Statement of Purpose**: Purpose/motivation (min 30 characters), distinction achievements/extracurriculars.
  - **Step 5: Supporting Documents & Declaration**: Mandatory document upload (e.g., DMC/Marksheet, Domicile, Father Income Slip) with instant thumbnail preview and delete buttons; solemn truthfulness declaration checkbox.
- Enforce strict mandatory validation on every single step before allowing progression to the next step or final submission.

### C. Update Scholarship Test Portal (`src/pages/public/ScholarshipTestsPage.tsx`)
- Replace the simplified apply modal with the comprehensive `ScholarshipApplicationModal`.
- Passing the active `CbtTest` sets the target test, date, reporting time, and venue automatically.
- Upon successful submission, present an official confirmation dialog with Application Tracking ID, test details, and a direct button to the **Scholarship Roll Numbers** slip page.

### D. Multi-Page Official Application Dossier PDF Generator (`src/utils/scholarshipApplicationDossierPdfGenerator.ts`)
- Generate an official multi-page PDF dossier for admin records:
  - **Header**: Integrated Study Solutions Academy crest, official letterhead, tracking ID, application date.
  - **Applicant Overview**: Embedded passport photo in decorative gold/navy frame, basic credentials.
  - **Section I**: Personal & Contact Information (CNIC, DOB, gender, permanent address, contact numbers).
  - **Section II**: Academic Qualifications Table (institute, exam passed, obtained marks, total marks, percentage).
  - **Section III**: Financial & Scholarship Category details.
  - **Section IV**: Statement of Purpose & Academic Vision statement.
  - **Section V**: Checklist of Submitted Verification Documents.
  - **Section VI**: Official Admissions Committee Assessment & Verification section (verification officer signature, roll number allocated, test center, date stamp).

### E. Admin Applicant Management & Document Viewer (`src/pages/admin/ManageScholarshipRegistrations.tsx`)
- **Document Lightbox & Viewer**:
  - Add interactive "View Supporting Documents" modal allowing admins to review marksheets, certificates, and ID documents in high resolution, zoom in, and verify authenticity.
- **Application Dossier PDF Download**:
  - Add "Download Application PDF" action button for each candidate to generate and download the complete official dossier.
- **Roll Number Assignment & Publishing**:
  - Retain and polish the existing sequential auto-assignment (`autoAssignSequentialRollNumbers`), individual editing, and bulk publishing features.

---

## 3. Verification & Acceptance Plan

1. **Mandatory Fields & Multi-Step Validation**:
   - Verify that submitting with any blank step (missing photo, missing marks, missing statement, or missing supporting document) triggers inline error guidance and blocks submission.
2. **Document & Photo Uploads**:
   - Verify that applicant photo and supporting documents compress cleanly, display live previews, and persist into Firestore.
3. **Application Dossier PDF Generation**:
   - Verify that clicking "Download Application PDF" in the admin dashboard exports a clean multi-page PDF complete with candidate photo, formatted tables, statement essay, and verification blocks.
4. **Document Inspection Lightbox**:
   - Verify that admins can click uploaded documents to view them enlarged and inspect student submissions.
5. **Roll Number Lifecycle & Slip Check**:
   - Verify that submitting an application creates a pending record.
   - Assign a roll number as admin (e.g. `ISS-SCH-2026-0001`) and publish it.
   - Search the CNIC on `/scholarship-roll-numbers` and verify the official Roll Number Slip is immediately available for viewing and PDF download.
   - Start the test on `/scholarship-tests` and verify the assigned Roll Number is validated.
6. **Code Quality & Build Integrity**:
   - Execute `lint_applet` and `compile_applet` to confirm zero TypeScript, React, or compilation errors.
