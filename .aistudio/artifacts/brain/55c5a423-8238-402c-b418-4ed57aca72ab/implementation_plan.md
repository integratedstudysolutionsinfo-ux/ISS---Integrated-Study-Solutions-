# Upfront Candidate Signup & Pre-Apply Gate for Admission & Scholarship Forms

Enforces candidate account creation prior to application submission across all admission and scholarship entry points, paired with a prominent instruction banner and intent-preserving redirection.

## User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural decisions have been aligned based on user clarification:
> - **Authenticated Candidates**: Logged-in users (`applicant` or `student` role) are routed directly to the respective application form without re-prompting.
> - **Unauthenticated Visitors**: Clicking any Admission or Scholarship action redirects visitors to `/signup` with clear contextual guidance ("Candidate Registration Required Prior to Application Submission") and preserves form intent.
> - **Signup Instructions**: A prominent step-by-step banner with a checklist of required identity documents (CNIC, DOB, Contact) is displayed at the top of the signup page.

---

## 1. Overview & Core Concept

- **What It Does**: Intercepts guest clicks on **Admission Forms** and **Scholarship Admission Forms** across the website (Navbar, Hero, Admissions page, Scholarship Catalog, Test Listings, and Course Detail pages). If the user is unauthenticated, it routes them to `/signup` accompanied by clear instructions stating that account creation is mandatory before applying. Once registered or logged in, the candidate is automatically directed to their chosen application form with their biographical details prefilled.
- **Target Audience**: Prospective students and parents seeking admission or merit-based scholarship tests.
- **Key Value**: Guarantees zero orphaned application records, ensures every candidate has verified login credentials, and establishes immediate access to their live application tracking hub.

---

## 2. User Experience & Visual Design

### Key User Flows

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Visitor clicks "Apply Now" / "Scholarship Form"         │
└──────────────────────────────┬──────────────────────────────┘
                               │
                Is user already logged in?
               ┌───────────────┴───────────────┐
              YES                              NO
               │                               │
┌──────────────▼──────────────┐ ┌──────────────▼──────────────────────────────┐
│ Direct Application Access   │ │ Guided Signup (/signup?intent=...)          │
│ • /apply (Admission Form)   │ │ • Prominent "Signup Required" Banner        │
│ • Modal (Scholarship Form)  │ │ • Step Guide & Document Checklist           │
│ • Details auto-prefilled    │ │ • Fast 8-Field Identity Form                │
└─────────────────────────────┘ └──────────────┬──────────────────────────────┘
                                               │
                                 Upon successful signup / login
                                               │
                                ┌──────────────▼──────────────┐
                                │ Enters /applicant Hub       │
                                │ • Opens requested form      │
                                │ • Live application tracker  │
                                └─────────────────────────────┘
```

### Visual Identity & Theme
- **Pre-Apply Instructions Banner**:
  - Deep institutional slate background (`bg-slate-900`) with warm amber accents (`border-amber-400/30`, `text-amber-300`).
  - Clear numbered process indicator: `1. Create Identity` $\to$ `2. Submit Form` $\to$ `3. Track Status`.
  - Required credentials checklist: Full Name, Father's Name, CNIC / B-Form, DOB, Phone, Gmail, Password.
- **Contextual Intent Badge**: Displays dynamic context based on entry route (e.g., *"Applying for: Regular Degree / FSC Admission"* or *"Applying for: Merit Scholarship Exam"*).
- **Zero-Pill & Anti-Slop Discipline**: Clean unboxed typographic layout, high-contrast readable inputs, clear validation feedback, and full accessibility compliance.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: URL Intent Preservation (`?intent=admission` & `?intent=scholarship&testId=...`)**:
  - *Chosen Approach*: Pass application intent in URL query parameters during redirect so the candidate does not have to re-select their program or scholarship test after creating an account.
  - *Why*: Frictionless conversion; ensures the applicant lands directly on their desired form post-signup.
- **Decision 2: Controller-Level Route Guarding**:
  - *Chosen Approach*: Apply authentication checks in `ApplyPage.tsx`, `Admissions.tsx`, `ScholarshipPage.tsx`, `ScholarshipTestsPage.tsx`, and `Navbar.tsx`.
  - *Why*: Prevents unauthenticated users from bypassing the signup step via direct URL access or deep links.

---

## 4. Technical Architecture & Data Strategy

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            Public Frontend Pages                             │
│  Navbar  ·  Home CTA  ·  Admissions (/admissions)  ·  Scholarships Catalog   │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │ Clicks "Admission / Scholarship Form"
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                        Auth State Check & Router Guard                       │
│      useAuth() Hook -> Checks currentUser & userData?.role                   │
└──────────────────────┬───────────────────────────────────────┬───────────────┘
                       │ Authenticated                         │ Unauthenticated
                       ▼                                       ▼
┌──────────────────────────────────────┐     ┌─────────────────────────────────┐
│     Application Form Controller      │     │      Signup Page (/signup)      │
│  • Pre-fills Name, CNIC, Phone, DOB  │     │  • Pre-Apply Instruction Banner │
│  • Submits to Firestore under UID    │     │  • Preserves ?intent parameter  │
└──────────────────────────────────────┘     └────────────────┬────────────────┘
                                                              │ Signup Success
                                                              ▼
                                             ┌─────────────────────────────────┐
                                             │      Applicant Hub / Form       │
                                             │  • Navigates to targeted form   │
                                             │  • Status: "Pending Review"     │
                                             └─────────────────────────────────┘
```

### Key Components to Update
1. `src/pages/SignupPage.tsx`:
   - Add prominent "Signup Required Prior to Apply" banner with step guide and requirements checklist.
   - Read URL search parameters (`intent`, `testId`, `programId`) and automatically redirect to the designated form/hub upon account creation.
2. `src/pages/ApplyPage.tsx`:
   - Check authentication state on mount; if guest, immediately redirect to `/signup?intent=admission`.
   - If authenticated as applicant/student, render the admission form with pre-filled profile data.
3. `src/pages/ScholarshipPage.tsx` & `src/pages/public/ScholarshipTestsPage.tsx`:
   - When "Apply for Scholarship" or "Register for Test" is clicked: if authenticated, open test application modal; if guest, navigate to `/signup?intent=scholarship&testId={id}`.
4. `src/components/Navbar.tsx` & `src/pages/Home.tsx` / `src/pages/Admissions.tsx`:
   - Align CTA buttons to respect authentication state and route guests to `/signup?intent=...` with seamless feedback.
