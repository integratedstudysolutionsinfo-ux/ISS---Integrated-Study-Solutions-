# Implementation Plan - Navbar Restructuring & Admin Scholarship Decision System

## Overview
1. **Navbar Re-organization**: Relocate `Scholarships & Aid`, `Scholarship Tests`, and `Scholarship Results` links from the **About Us** dropdown menu to the **Admissions** dropdown menu in `Navbar.tsx` (desktop & mobile).
2. **Admin Scholarship Award Management**: Enable administrators to evaluate test candidates in `ManageScholarshipResults.tsx` and decide:
   - **Award Decision**: `SELECTED` or `REJECTED` (default: `PENDING`).
   - **Scholarship Percentage**: Award percentage e.g. 100% Full Waiver, 75%, 50%, 25%, etc.
   - **Award Remarks**: Optional official notes (e.g., "50% Tuition Waiver granted based on top score").
3. **Public Scorecard Update**: Display official scholarship award decisions prominently on the public **Scholarship Results** search page (`/scholarship-results`).
4. **PDF Gazette Extension**: Include award decision status and scholarship percentage in the downloadable official PDF results report.

---

## 1. Navbar Restructuring (`src/components/Navbar.tsx`)
- Remove scholarship links from `About Us` dropdown.
- Add scholarship sub-links inside `Admissions` dropdown:
  - Admissions Overview (`/admissions`)
  - Apply Online (`/apply`)
  - Scholarships & Aid (`/scholarships`)
  - Scholarship Tests (Guest) (`/scholarship-tests`)
  - Scholarship Results (`/scholarship-results`)
  - Download Prospectus (`/prospectus`)
- Update mobile menu links to match.

---

## 2. Data Model Extension (`src/services/scholarshipTestService.ts`)
- Extend `ScholarshipSubmission` interface:
  - `scholarshipDecision?: 'PENDING' | 'SELECTED' | 'REJECTED';`
  - `awardPercentage?: number;` (default 0)
  - `awardNotes?: string;`
- Update `submitScholarshipExam()` to save new submissions with `scholarshipDecision: 'PENDING'` and `awardPercentage: 0`.
- Add service methods:
  - `updateScholarshipDecision(submissionId, { scholarshipDecision, awardPercentage, awardNotes })`
  - `bulkUpdateScholarshipDecisions(submissionIds, decisionData)`

---

## 3. Admin Decision Interface (`src/pages/admin/ManageScholarshipResults.tsx`)
- Add **"Award Decision"** column in the candidates table:
  - Badge showing `SELECTED (50%)` (Emerald), `REJECTED` (Red), or `PENDING` (Amber).
- Add **Decision Modal / Form**:
  - Select Status: **SELECTED** or **REJECTED**.
  - Input **Award Percentage** (slider / preset buttons: 100%, 75%, 50%, 25%, 10% or custom input).
  - Input **Award Notes / Reason**.
- Add bulk decision options for selected students.

---

## 4. Public Scholarship Results Search (`src/pages/public/ScholarshipResultsPage.tsx`)
- Update candidate scorecard card:
  - Display Test Score & Pass/Fail status.
  - Display prominent **Scholarship Award Badge**:
    - **SELECTED**: 🎉 `SCHOLARSHIP AWARDED: 50% TUITION WAIVER` with award remarks.
    - **REJECTED**: `SCHOLARSHIP STATUS: REJECTED / NOT AWARDED`.
    - **PENDING**: `SCHOLARSHIP DECISION: PENDING EVALUATION`.

---

## 5. PDF Gazette Updates (`src/utils/scholarshipResultPdfGenerator.ts`)
- Add columns to PDF table:
  - Candidate Name & CNIC
  - Test Score & %
  - Test Result (Pass/Fail)
  - **Scholarship Award** (e.g. `Selected (50%)` or `Rejected`)
