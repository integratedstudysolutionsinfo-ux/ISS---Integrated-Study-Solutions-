# Implementation Plan - Individual Student Admit Card Creation & Roster Loading Fix

## Overview
This plan fixes the zero-student display issue in the Exam Admit Cards section by ensuring robust roster fetching from the `students` collection and adding an **"Add Individual Student Admit Card"** modal to allow admins to manually create, customize roll numbers, venues, timings, and clearance status for individual students.

---

## Proposed Changes

### 1. Service Update (`src/services/examAdmitCardService.ts`)
- **Robust Student Roster Fetching**: Ensure `generateAdmitCardsForExam` correctly queries the `students` collection without strict program mismatch filtering, falling back gracefully so all registered students appear.
- **Individual Admit Card Creator Function**: Add `saveIndividualAdmitCard(examId, studentData)` to allow creating or updating a single student's admit card directly with custom Roll No, venue, reporting time, attendance %, and fee balance.

### 2. Admin Dashboard Update (`src/pages/admin/ManageExamAdmitCards.tsx`)
- **"Add Individual Student" Button**: Add a button in the header action bar next to "Auto-Generate Admit Cards".
- **Individual Student Modal**:
  - Fields: Student Name, Father Name, Student ID / Reg No, CNIC, Program/Batch, Custom Roll Number, Venue, Reporting Time, Attendance %, Fee Balance, and Eligibility Override.
  - Allows admins to instantly issue an admit card to any individual student.
- **Improved Roster Loading**: Display feedback when students are synced from the `students` collection.

---

## Verification Plan

### Automated Build Verification
1. Run `lint_applet` to check for type errors.
2. Run `compile_applet` to confirm successful build.

### Functional Verification
1. Navigate to `/admin/exam-admit-cards`.
2. Click **"Add Individual Student"**, fill in custom student details, roll number, and venue, and save. Verify the student appears immediately in the table.
3. Click **"Auto-Generate Admit Cards"** and verify students from the `students` roster are correctly imported.
