# Implementation Plan - Scholarship Test Date Announcements, Roll Number Slip System & Verification

## Overview
Introduce a complete institutional workflow for Scholarship Tests:
1. **Admin Announcements**: Admin sets official **Test Date**, **Test Time**, **Reporting Time**, **Registration Deadline**, and **Exam Venue** (CBT Online / On-Campus Hybrid).
2. **Public Application Flow**: Students apply for upcoming scholarship tests with their details and passport photo.
3. **Admin Roll Number Assignment & Publishing**: Admin generates sequential roll numbers (with manual override) and publishes roll numbers for students.
4. **Public Roll Number Slip Portal (`/scholarship-roll-numbers`)**: Students search by CNIC to view and download a premium, print-ready official Roll Number Slip PDF with photo, QR code, and academy branding.
5. **CBT Entrance Roll Number Gatekeeper**: Adding mandatory **Roll Number** verification before launching the CBT exam.

---

## Architecture & Data Flow

```
[Admin Creates/Announces Test]
       │ Date, Time, Venue, Mode, Registration Deadline
       ▼
[Public Scholarship Tests Page] ──► [Apply for Scholarship Test Modal]
       │ Shows Date & Time              │ Student details + Passport Photo
       │                                ▼
       │                    [Firestore: scholarship_registrations]
       │                                │
       │                                ▼
       │                    [Admin: Manage Roll Numbers]
       │                    • Auto-assign sequential (e.g. ISS-SCH-001)
       │                    • Custom manual editing
       │                    • Publish to public registry
       ▼                                │
[Public: Scholarship Roll Numbers] ◄────┘
• Search by CNIC
• View official slip with Photo, Venue, QR Code
• Download PDF Slip with logo & branding
       │
       ▼
[Take Scholarship Test]
• Enter: Name + Father Name + CNIC + Access Key + [ROLL NUMBER]
• Verified against assigned roll number before test starts
```

---

## Key Components to Implement

### 1. Database Schema & Security Rules (`firestore.rules` & `scholarshipTestService.ts`)
- **`scholarship_registrations` Collection**:
  - `id`: unique registration ID
  - `testId`: associated scholarship test ID
  - `testTitle`: title of the exam
  - `studentName`, `fatherName`, `cnic`, `phone`, `email`
  - `applicantPhotoBase64`: passport photo string
  - `rollNumber`: string (e.g. `ISS-SCH-2026-001`)
  - `isRollNumberPublished`: boolean
  - `testDate`, `testTime`, `reportingTime`, `venue`, `examMode`
  - `createdAt`: server timestamp
- **Firestore Security Rules**: Allow public `create` and `read` for published slips; allow admin full `read`, `write`, `delete`.

### 2. Admin Test Announcement Settings (`EditTestModal.tsx` & `BulkImportTestModal.tsx`)
- Add fields for:
  - `testDate` & `testTime` (e.g. `2026-10-25` at `10:00 AM PKT`)
  - `reportingTime` (e.g. `09:15 AM PKT`)
  - `registrationDeadline`
  - `examVenue` (e.g. `ISS Academy Hall, Mardan Road, Charsadda / Online CBT Portal`)
  - `examMode`: `ONLINE_CBT` | `ON_CAMPUS` | `HYBRID`

### 3. Admin Roll Number Management (`ManageScholarshipRegistrations.tsx`)
- Route: `/admin/scholarship-registrations`
- Table of all applicants per scholarship test.
- One-click **"Auto-Generate Sequential Roll Numbers"** (`ISS-SCH-001`, `ISS-SCH-002`, etc.) with customizable prefix.
- Inline edit for individual roll numbers, venue, and reporting times.
- **"Publish Roll Numbers"** toggle (individual and bulk).
- Export candidate attendance roster PDF.

### 4. Public Apply Modal & Date Display (`ScholarshipTestsPage.tsx`)
- Display prominent scheduled **Date**, **Time**, and **Venue** on each scholarship test card.
- **"Apply for Scholarship Test"** button opening a streamlined application modal (Name, Father Name, CNIC, Mobile, Photo upload with automatic image compression).
- In the "Start Test" entrance modal, add the new mandatory **Roll Number** input and verify it matches the assigned roll number for the candidate's CNIC.

### 5. Public Scholarship Roll Number Slips (`ScholarshipRollNumbersPage.tsx`)
- Route: `/scholarship-roll-numbers`
- Sub-item in **Admissions** navigation dropdown and mobile drawer.
- Search by CNIC / B-Form.
- Renders high-fidelity slip card:
  - Official ISS crest header, candidate photo, Roll Number, Exam Date & Time, Reporting Time, Venue.
  - Instructions for CBT test and on-campus identification.
  - Verification QR Code.
  - **"Download Roll Number Slip (PDF)"** button.

### 6. Professional Roll Number PDF Generator (`scholarshipRollNoPdfGenerator.ts`)
- Utilizes `jspdf` and canvas rendering.
- Embedded academy header logo, candidate passport photo, watermark, official examination controller signature block, official institutional seal, and test-taking instructions.

---

## Verification Plan

### Automated & Manual Verification
1. **Admin Announcement**:
   - Open `/admin/tests`, edit a scholarship test, specify Date (`Oct 25, 2026`), Time (`10:00 AM`), Reporting Time (`09:15 AM`), Venue, and Key.
2. **Student Registration**:
   - Go to `/scholarship-tests`, verify Date & Time badge appears.
   - Click "Apply for Scholarship Test", upload photo and submit application.
3. **Roll Number Assignment & Publishing**:
   - In Admin `/admin/scholarship-registrations`, click "Auto-Generate Roll Numbers", review assigned numbers, and click "Publish Roll Numbers".
4. **Slip Retrieval & PDF Download**:
   - Visit `/scholarship-roll-numbers`, search CNIC.
   - Verify official slip with candidate photo and exam schedule appears.
   - Download PDF and verify print-ready layout with logo and watermark.
5. **CBT Entrance Gatekeeper**:
   - In `/scholarship-tests`, click "Start Scholarship Test".
   - Verify test cannot start without valid matching Roll Number.
   - Enter valid Roll Number + Key and confirm test launches smoothly.
6. **Build & Lint Verification**:
   - Run `compile_applet` and `lint_applet` to ensure zero compilation or type errors.
