# Implementation Plan - Resume Application Status & Draft Auto-Saving

## User Requirements
1. **Auto-save**: Save application drafts automatically on every step change and field input.
2. **Resume Prompt**: Display a prominent dashboard banner with a resume button for returning candidates with saved draft applications.
3. **Seamless Continuation**: Allow candidates to resume their application right from where they left off.

## Proposed Changes

### 1. Data Model & Firestore Persistence (`src/types` or application state)
- Extend candidate admission/scholarship application models to include:
  - `status`: `'draft' | 'submitted' | 'under_review' | 'accepted' | 'rejected'`
  - `currentStep`: number / string indicating the last active form step / tab.
  - `lastUpdated`: timestamp.
- Implement auto-saving logic in `ApplicantDashboard.tsx` and admission modal forms (`DetailedAdmissionFormModal.tsx`, scholarship forms, etc.) using `useEffect` with debounce or on-change callbacks to persist drafts to Firestore (`applications` or `candidateDrafts` collection).

### 2. Dashboard Resume Banner (`src/pages/applicant/ApplicantDashboard.tsx`)
- On candidate login / dashboard load, query the candidate's existing application draft.
- If a draft exists (status `'draft'`), display a sleek banner at the top:
  - *"You have an incomplete admission application saved from [Date]. Would you like to resume where you left off?"*
  - **[Resume Application]** button that opens the application form directly at the saved `currentStep` with all previously entered fields restored.

### 3. Step & Field Tracking in Forms
- Track current active step/tab in form state and save it along with form values upon any change.
- Restore form data and active step when opening the modal or resume flow.

## Verification Plan
- **Automated Build Verification**: Run `compile_applet` to ensure TypeScript compilation and zero build errors.
- **Manual Verification Checklist**:
  - Fill out part of an admission application and close/refresh.
  - Log back in (or refresh dashboard) to confirm the resume banner appears.
  - Click "Resume Application" to verify it opens at the exact step left off with all data intact.
  - Type new fields or change steps and verify real-time auto-saving to Firestore.
