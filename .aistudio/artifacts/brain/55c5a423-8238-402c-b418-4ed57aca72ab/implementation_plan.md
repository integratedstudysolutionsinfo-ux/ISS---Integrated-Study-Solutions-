# Secure Sub-Admin Password Generation & Enforcement

This plan adds a secure, temporary password generation feature for sub-admin creation, ensuring the Primary Admin can easily provision new sub-admins with temporary credentials that must be changed on first login.

## User Review & Critical Decisions

> [!IMPORTANT]
> The Primary Admin will now be able to generate and share secure temporary passwords when provisioning new sub-admins.

*   **Confirmed Decision 1 (Auto-Generation)**: Sub-admin accounts will be provisioned with a secure, auto-generated, randomized temporary password upon creation.
*   **Confirmed Decision 2 (Secure Manual Sharing)**: The generated password will be displayed in the Admin Portal immediately after provisioning with a "Copy to Clipboard" action for secure manual sharing with the new sub-admin.
*   **Confirmed Decision 3 (Forced Change Logic)**: The system will flag new sub-admin accounts with a `forcePasswordChange: true` property in Firestore, enforcing a mandatory password update on their first login.

---

## 1. Overview & Core Concept

### What It Does
When the Primary Admin creates a sub-admin, the system automatically generates a cryptographically strong, temporary password. This temporary password is stored in the user's Firestore document along with a `forcePasswordChange` flag. The Primary Admin can copy this password to their clipboard to share with the sub-admin. Upon the sub-admin's first login, the application detects this flag and redirects the sub-admin to a mandatory password change interface.

---

## 2. Technical Architecture & Data Strategy

### Changes to Firestore Schema (`firebase-blueprint.json` & `User` entity)
- Add `pending_password` (string, optional)
- Add `forcePasswordChange` (boolean, default: true)

### Data Lifecycle
1. **Provisioning (Primary Admin Action)**:
   - Generate secure random password (e.g., 12-char alphanumeric).
   - `createOrUpdateSubAdmin` service receives the new sub-admin request.
   - Saves `pending_password` (plaintext for temporary usage) and sets `forcePasswordChange: true`.
2. **First Login (Sub-Admin Action)**:
   - `AuthContext` detects `forcePasswordChange` on the authenticated user.
   - Sub-admin is redirected to a "Change Password" screen before entering the dashboard.
   - Once the password change is successfully handled via Firebase Auth, the `forcePasswordChange` flag is set to `false` and `pending_password` is cleared.

---

## 3. Implementation Steps

1.  **Backend (adminManagementService.ts)**:
    - Update `AdminAccount` interface to include `pending_password?` and `forcePasswordChange?`.
    - Modify `createOrUpdateSubAdmin` to handle the generation and storage of the temporary password *only* on creation.
2.  **Frontend (ManageAdminAccounts.tsx)**:
    - Add logic to display the temporary password in a success toast or modal after sub-admin creation.
    - Implement the "Copy to Clipboard" button.
3.  **Authentication Flow (AuthContext.tsx / Login logic)**:
    - Add logic in the authentication flow to detect the `forcePasswordChange` flag for `role: 'admin'`.
    - Redirect to a secure password change page.
