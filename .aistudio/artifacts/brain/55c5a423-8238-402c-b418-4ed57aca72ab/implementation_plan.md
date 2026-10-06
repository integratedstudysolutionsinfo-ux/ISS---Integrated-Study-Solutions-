# Implementation Plan - Scholarship Test Scheduling & Live Countdown Timer System

Enable administrators to schedule scholarship tests with specific start dates/times and exam windows, and display high-visibility real-time countdown timers across the scholarship test portal and examination entrance page that automatically unlock the test when the timer reaches zero.

---

## User Clarifications & Critical Decisions

> [!IMPORTANT]
> The following parameters were confirmed by the user:
> - **Timer Expiry Action**: Automatically unlock the **"Start Scholarship Test"** button for candidates without requiring a manual page refresh.
> - **Countdown Display Surfaces**: Prominently display live countdown clocks on the public **Scholarship Test Cards** and the **Exam Entrance Gatekeeper / Waiting Room**.

---

## 1. User Experience & Dynamic State Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│ 1. ADMIN TEST SCHEDULING (EditTestModal.tsx)                           │
├────────────────────────────────────────────────────────────────────────┤
│ • Set Test Date, Exact Start Time (e.g. 10:00 AM PKT) & Window Duration│
│ • Enable "Schedule Test & Activate Live Countdown" toggle              │
│ • Configure Auto-Unlock on Start Time                                  │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 2. PUBLIC SCHOLARSHIP PORTAL (/scholarship-tests)                      │
├────────────────────────────────────────────────────────────────────────┤
│ A. BEFORE START TIME (Upcoming / Scheduled):                           │
│    • Badge: [⏳ Scheduled Test • Starts in 02d : 14h : 35m : 12s]       │
│    • Apply Button: Active (Candidates can register & get Roll No)      │
│    • Start Button: Locked [🔒 Unlocks when Countdown reaches 00:00:00] │
│                                                                        │
│ B. AT ZERO / DURING EXAM WINDOW (Live & Active):                       │
│    • Badge: [🔴 LIVE EXAM IN PROGRESS • Closes in 01h : 45m]           │
│    • Start Button: AUTOMATICALLY UNLOCKED [⚡ Start Scholarship Test]   │
│                                                                        │
│ C. AFTER WINDOW (Concluded):                                           │
│    • Badge: [✓ Examination Concluded]                                  │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ 3. ENTRANCE GATEKEEPER & WAITING ROOM (ScholarshipTestRunner.tsx)      │
├────────────────────────────────────────────────────────────────────────┤
│ • Candidate enters Roll Number + CNIC                                  │
│ • If test hasn't started yet: Displays Candidate Waiting Room with     │
│   synchronized countdown clock and auto-initiates exam upon zero.      │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Proposed Changes & Implementation Strategy

### A. Data Model Enhancements (`src/services/testService.ts`)
- Extend the `CbtTest` interface with structured scheduling fields:
  - `isScheduled?: boolean;`
  - `scheduledStartDateTime?: string;` // ISO 8601 string e.g. "2026-10-25T10:00:00"
  - `scheduledEndDateTime?: string;`   // Optional window close time
  - `testStartTime?: string;`          // Formatted time e.g. "10:00 AM"
  - `autoUnlockOnStart?: boolean;`     // Default true

### B. Admin Scheduling Controls (`src/components/admin/EditTestModal.tsx`)
- Add a dedicated **"Test Scheduling & Countdown Configuration"** panel inside the Scholarship Test Settings tab:
  - Date picker & 24h / 12h start time picker with timezone clarity (PKT / UTC+5).
  - Optional test availability window duration (e.g. 2 hours, 4 hours, all day).
  - Live preview of the calculated start datetime and current countdown test.

### C. Live Countdown Hook & Component (`src/components/common/TestCountdownTimer.tsx`)
- Build a lightweight, high-performance countdown timer component:
  - Ticks every second using `requestAnimationFrame` or `setInterval` with zero drift.
  - Formats output into `DD : HH : MM : SS` with clean typography.
  - Triggers `onZero` callback to automatically transition state from `SCHEDULED` to `LIVE`.

### D. Update Scholarship Tests Public Page (`src/pages/public/ScholarshipTestsPage.tsx`)
- Render dynamic status cards for each scholarship test:
  - **Scheduled State**: Render glowing amber timer badge, formatted date/time, and locked Start button showing countdown.
  - **Live State**: Seamlessly switch to vibrant green active status with unlocked Start button upon countdown expiry.
  - Allow application submission throughout the registration period prior to test launch.

### E. Candidate Pre-Exam Waiting Room (`src/pages/public/ScholarshipTestRunner.tsx`)
- Ensure that if a verified candidate arrives early at the exam runner, they see an official ISS waiting lounge with verified candidate details, rules, and a live countdown that launches the exam immediately once the clock strikes the start time.

---

## 3. Verification & Acceptance Plan

1. **Admin Scheduling Test**:
   - Create or edit a scholarship test in the Admin Dashboard with a scheduled start time.
   - Verify that start date, time, and window persist into Firestore.
2. **Upcoming Countdown Verification**:
   - Set a test start time 2 minutes into the future.
   - Verify that `/scholarship-tests` shows the live countdown ticking down second by second.
   - Verify that the Start Test button is locked during the countdown.
3. **Auto-Unlock at Zero Verification**:
   - Observe the timer reach `00:00:00`.
   - Confirm that the status switches to **Live Exam** and the **"Start Scholarship Test"** button automatically unlocks without requiring a browser refresh.
4. **Build & Lint Verification**:
   - Run `lint_applet` and `compile_applet` to confirm zero build errors or regressions.
