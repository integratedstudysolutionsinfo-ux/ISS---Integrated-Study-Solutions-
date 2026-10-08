# Implementation Plan - Scheduled Firebase Cloud Function for Stale Draft Cleanup

## Overview
Implement a Firebase Cloud Function using Firebase Functions v2 (`onSchedule` / PubSub) that runs weekly to identify draft admission applications that have not been updated or accessed in more than 30 days (or send warning emails at 27 days of inactivity).

## Proposed Changes

### 1. Cloud Functions Setup (`functions/`)
- Create a Firebase Functions project structure if not already present (`functions/package.json`, `functions/src/index.ts`).
- Install `firebase-functions` and `firebase-admin`.

### 2. Stale Draft Cleanup Scheduled Function
- **Schedule**: Weekly cron (`0 2 * * 0` - every Sunday at 2 AM).
- **Logic**:
  1. Query `admission_applications` where `status == 'draft'`.
  2. Check `updatedAt` or `createdAt` timestamp.
  3. If inactive for `>= 27 days` and `< 30 days` (and warning email not yet sent), send a reminder/warning email to the candidate.
  4. If inactive for `>= 30 days`, delete the stale draft application document from Firestore to free up storage.

### 3. Documentation & Deployment Script
- Provide instructions and deployment configuration (`firebase.json` functions entry).
