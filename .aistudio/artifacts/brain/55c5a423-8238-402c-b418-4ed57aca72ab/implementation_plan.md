# Upfront Candidate Account Creation & Application Discovery System

An end-to-end two-stage admissions and scholarship onboarding workflow where visitors and prospective students first register an institutional candidate account with their verified identity (Name, Father's Name, CNIC, DOB, Phone, Email, Password). Upon account creation, candidates are directed into an applicant discovery hub showing all available coaching programs, scholarship assessment exams, pre-filled application forms, and live multi-stage review trackers.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The workflow operates in two distinct, sequential stages to prevent incomplete submissions and enforce candidate identity integrity:
>
> 1. **Stage 1 — Candidate Account Creation**: Prospective students create their account upfront via `/signup` (or dedicated applicant register links on `/apply` and `/admissions`).
> 2. **Stage 2 — Application Hub & Submission**: Logged-in candidates access the `/applicant` portal where all available academic programs, scholarship diagnostic tests, and application forms are displayed with pre-filled personal records.
> 3. **Approval & 1-Click Registration**:
>    - **Scholarship Form**: When approved by admin/sub-admin, the test roll number is published; candidate can view and print their official Test Roll Number Slip (no access to full student portal yet).
>    - **Admission Form**: Candidate is guided to complete physical office formalities; admins can then click **1-Click Register Student** to elevate the role to `student` with an auto-generated roll number, preserving existing credentials and unlocking the Student Dashboard (`/student`).

- **Confirmed Decision 1**: Candidate signup is accessed upfront via a dedicated page (`/signup`) and direct banners on `/apply` and `/admissions`.
- **Confirmed Decision 2**: Immediately upon account creation or login, candidates are routed to the **Candidate Discovery & Application Hub (`/applicant`)** which displays active programs, scholarship exams, and live application progress trackers.
- **Confirmed Decision 3**: Candidate credentials (email & password) remain 100% identical when promoted to enrolled students.

---

## 1. Overview & Core Concept

- **What It Does**: Establishes a transparent, secure applicant onboarding architecture where visitors create an account with verifiable national identity particulars before submitting applications. Post-signup, candidates gain access to a dedicated Applicant Hub containing catalog of available programs, scholarship exams, pre-filled one-click application forms, and real-time application status tracking.
- **Target Audience**: Prospective students, cadets, and visitors applying for academic coaching cohorts, entry test prep, or merit/need-based scholarships at Integrated Study Solutions (ISS).
- **Key Value**: Eliminates duplicate identity entries, prevents unauthenticated application spam, provides clear visibility into document verification stages, and allows academy admins to seamlessly transition approved applicants into registered students with 1 click.

---

## 2. User Experience & Visual Design

### Key User Flows

```
[ Visitor on Website ]
         │
         ▼
[ Upfront Signup Page: /signup ] ───► Collects: Name, F/Name, CNIC (13-digit format),
         │                             DOB, Phone, Email, Password, Confirm Password
         ▼
[ Account Provisioned (role: 'applicant') ]
         │
         ▼
[ Candidate Portal Hub: /applicant ]
   ├── ① Active Programs Catalog ────► Click "Apply Now" ──► Pre-filled Admission Form (Documents Upload)
   ├── ② Scholarship Tests Catalog ──► Click "Apply" ──────► Pre-filled Scholarship Assessment Form
   └── ③ Live Application Trackers ──► Status milestones, Office Call letter & Print Roll Slip
         │
         ▼
[ Admin / Sub-Admin Verification ]
   ├── If Scholarship ──► Approve & Assign Roll No ──► Candidate prints Test Roll Number Slip
   └── If Admission ───► Review Docs & Physical Call ─► 1-Click Register Student ──► Unlocks /student
```

### Visual Identity & Layout

- **Color Palette**: Deep ISS Navy (`#0F172A`, `#1E3A8A`), Warm Amber/Gold accents (`#D97706`, `#F59E0B`), Clean Off-White canvas (`#F8FAFC`), Emerald for verified milestones (`#059669`).
- **Typography**: Display serif headings (`Cinzel` / `Fraunces` inspired academic serif) paired with crisp geometric body typography (`Poppins` / `Plus Jakarta Sans`) and tabular mono figures for CNIC and roll numbers (`tabular-nums font-mono`).
- **Zero-Pill Discipline**: Metadata, shift timings, and dates use unboxed inline typography with `·` separators instead of noisy decorative chips.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Upfront Signup Page (`/signup`) vs Inline Embedded Forms**
  - *Chosen Approach*: Dedicated, distraction-free Candidate Signup page (`/signup`) with full bio validation, plus smart redirection on public pages (`/apply`, `/admission-form`) that checks authentication state.
  - *Why*: Ensures candidate accounts are created once, securely stored in Firebase Auth & `users/{uid}`, and enables prospective students to apply for multiple programs or scholarship exams without re-entering their credentials.

- **Decision 2: Dedicated Candidate Discovery Hub (`/applicant`)**
  - *Chosen Approach*: Candidate portal provides three dynamic sections: (1) Live Progress & Status Tracker, (2) Available Programs & Admission Forms, (3) Available Scholarship Exams & Registration Forms.
  - *Why*: Provides candidates with a unified command center where they can explore all educational offerings, submit forms with pre-filled personal records, and follow real-time review progress.

- **Decision 3: Seamless Role Promotion (`role: 'applicant'` -> `role: 'student'`)**
  - *Chosen Approach*: In `AdminAdmissions`, when the admin clicks **Register Student**, the system updates the Firestore user doc `role: 'student'` and syncs records to `students/{uid}` with an auto-generated roll number.
  - *Why*: The candidate does not need to create a new password or verify another email; logging in with their existing credentials immediately routes them to `/student`.

---

## 4. Technical Architecture & Data Strategy

### System Component Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Client Application                            │
│                                                                        │
│   ┌───────────────────┐    ┌────────────────────┐    ┌─────────────┐   │
│   │   /signup Page    │    │  /applicant Portal │    │ /login Page │   │
│   │ (Upfront Register)│    │ (Discovery Hub)    │    │ (Multi-role)│   │
│   └─────────┬─────────┘    └─────────┬──────────┘    └──────┬──────┘   │
│             │                        │                      │          │
│             ▼                        ▼                      ▼          │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │           AuthContext & ProtectedRoute Security Engine         │   │
│   │    - Role 'applicant': restricted to /applicant hub & forms    │   │
│   │    - Role 'student': unlocked full student portal (/student)   │   │
│   │    - Role 'admin' / 'teacher': administrative portals          │   │
│   └────────────────────────────────┬───────────────────────────────┘   │
└────────────────────────────────────┼───────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Firebase Services                               │
│                                                                        │
│  ┌─────────────────────────┐         ┌──────────────────────────────┐  │
│  │      Firebase Auth      │         │      Cloud Firestore         │  │
│  │  - Email/Password auth  │         │  - users/{uid}               │  │
│  │  - UID management       │         │  - admission_applications    │  │
│  └─────────────────────────┘         │  - scholarship_registrations │  │
│                                      │  - students/{uid}            │  │
│                                      │  - programs / tests          │  │
│                                      └──────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

### Key Data Models & State Mutations

1. **`users/{uid}` Document**:
   ```typescript
   {
     uid: string;
     email: string;
     role: 'applicant' | 'student' | 'teacher' | 'admin';
     displayName: string;
     fullName: string;
     fatherName: string;
     cnic: string; // XXXXX-XXXXXXX-X
     dob: string;
     phone: string;
     applicantStatus: 'pending' | 'documents_verified' | 'office_visit_scheduled' | 'admitted' | 'rejected';
     enrollmentStatus: 'applicant' | 'admitted';
     photoBase64?: string;
     rollNo?: string; // Populated when promoted to student
   }
   ```

2. **`admission_applications/{id}` & `scholarship_registrations/{id}`**:
   - Stores candidate application records with `applicantUid: uid`.
   - Admin review updates status to `'approved'` or assigns test roll numbers.

3. **`students/{uid}` Profile**:
   - Created upon 1-Click Registration by Admin, copying all personal, guardian, and academic fields with assigned student roll number.
