# Implementation Plan - Scholarship Form Update, News Ticker Manager, and Custom Roll Number Slip Instructions

## Overview
This plan addresses three user requests:
1. Renaming "Scholarship & Aid" to "Scholarship Form" across the portal and ensuring when `/scholarship` is opened, the application form appears immediately at the top.
2. Creating a new dedicated **News Ticker Manager** feature in the Admin Dashboard sidebar for full CRUD control over live portal news ticker announcements.
3. Adding an interactive Roll Number Slip instructions editor in **Manage Scholarship Registrations** allowing admins to customize, add, remove, and reset test-day regulations rendered on candidate Roll Number Slips.

---

## Proposed Changes

### 1. Scholarship Form Section Update
- **`src/components/layout/Navbar.tsx` & `src/components/layout/Footer.tsx`**:
  - Rename navigation links and footer labels from "Scholarship & Aid" to "Scholarship Form".
- **`src/pages/ScholarshipPage.tsx`**:
  - Rename main page titles and breadcrumbs to "Scholarship Form".
  - Adjust layout so the multi-step application form is prominently placed right at the top when opening `/scholarship`.
- **`src/components/scholarship/ScholarshipApplicationModal.tsx`**:
  - Update modal header title to "Scholarship Form Registration".

### 2. Dedicated News Ticker Manager in Admin Dashboard
- **`src/components/layout/AdminLayout.tsx`**:
  - Add a dedicated sidebar navigation item titled **News Ticker Manager** (`/admin/news-ticker`) with a `Megaphone` / `Newspaper` icon.
- **`src/pages/admin/ManageNewsTicker.tsx`** *(New File)*:
  - Create a dedicated admin management view for news ticker notices.
  - Provide full CRUD capabilities: Add new ticker notice, edit headline/text, select badge color (`amber`, `emerald`, `sky`, `red`), set target action link, toggle active status, and delete notice.
  - Include live preview bar at top of the page reflecting exact portal display.
- **`src/services/newsTickerService.ts`**:
  - Ensure full real-time Firestore synchronization for active and archived news ticker items.

### 3. Customizable Roll Number Slip Instructions
- **`src/services/scholarshipTestService.ts`**:
  - Add Firestore helpers (`fetchRollNoInstructions`, `saveRollNoInstructions`, `resetRollNoInstructions`) to persist custom test day instructions in `scholarship_settings/roll_no_instructions`.
- **`src/pages/admin/ManageScholarshipRegistrations.tsx`**:
  - Add a **"Customize Slip Instructions"** button in the header.
  - Open an interactive modal dialog allowing admins to edit existing rules, add new custom instructions, delete instructions, reorder items, and click "Reset to Official Defaults".
- **`src/utils/scholarshipRollNoPdfGenerator.ts`**:
  - Update `generateRollNumberSlipPdf` to fetch and render dynamic custom instructions from Firestore (with fallback to official defaults).
  - Use dynamic wrapping (`splitTextToSize`) to prevent any line overlaps in Section 3 of the PDF.

---

## Verification Plan

### Automated Build & Lint Verification
1. Run `lint_applet` to check for syntax and type errors.
2. Run `compile_applet` to confirm the entire Vite / React applet builds cleanly.

### Functional Verification
1. **Scholarship Form**: Navigate to `/scholarship` and verify the section title is "Scholarship Form" and the application form renders first.
2. **News Ticker Manager**: Access `/admin/news-ticker` from the Admin sidebar, add/edit/toggle ticker items, and verify updates stream live to the top portal ticker.
3. **Roll Number Slip Instructions**: Open "Manage Scholarship Registrations", edit instructions, generate a Roll Number Slip PDF, and verify the customized rules render in Section 3 without overlapping text.
