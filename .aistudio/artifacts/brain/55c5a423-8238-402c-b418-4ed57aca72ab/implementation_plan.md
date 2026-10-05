# Implementation Plan - Complete 100% Feature-Level Sub-Admin Permission Delegation

## Overview
Expand the Sub-Admin provisioning form and permission checker so Super Admin A can toggle access to **every single feature module** across the entire Admin Dashboard. Permissions will be organized into clean, categorized sections matching the Admin Sidebar layout.

---

## Comprehensive Module Permission Map

### 1. Academy Operations
- 📊 **Dashboard Overview** (`manageDashboard`)
- 📋 **Attendance System** (`manageAttendance`)
- 👥 **Manage Students** (`manageStudents`)
- 🎓 **Manage Programs & Categories** (`managePrograms`)
- 🏆 **Toppers & Merit Wall** (`manageToppers`)
- 📝 **Admission Applications** (`manageAdmissions`)
- 👨‍🏫 **Faculty Management** (`manageFaculty`)
- 📚 **Course Catalog** (`manageCourses`)
- 💳 **Fee Management & Ledger** (`manageFees`)
- 📄 **Tests & CBT Exams** (`manageTests`)
- 🏅 **Scholarship Results** (`manageScholarshipResults`)
- 🔔 **Campus Announcements** (`manageAnnouncements`)
- 📬 **Monthly Newsletter** (`manageNewsletter`)
- 🖼️ **Gallery** (`manageGallery`)
- 💬 **Inquiries Inbox** (`manageInquiries`)
- 🤝 **Parent Meetings** (`manageParentMeetings`)
- ⚙️ **Academy Settings** (`manageSettings`)

### 2. Student Recognition
- ⭐ **Student of the Month** (`manageStudentOfMonth`)
- 📜 **Certificates** (`manageCertificates`)
- 🪪 **Student ID Cards** (`manageIdCards`)

### 3. Administration & Aid
- 🤝 **Scholarships & Financial Aid** (`manageScholarships`)
- 📖 **Prospectus Management** (`manageProspectus`)
- ❓ **Manage FAQs** (`manageFaqs`)

### 4. Network & Prestige
- ✨ **Prestige Wall** (`managePrestigeWall`)
- 🏛️ **Partner Institutions** (`managePartners`)

### 5. Content & Media
- ✍️ **Blog Posts & Categories** (`manageBlog`)

---

## UI & Enforcement Updates

### 1. Sub-Admin Provisioning Form (`src/pages/admin/ManageAdminAccounts.tsx`)
- Render categorized card groups with **Select All / Deselect All** helpers per category.
- Display clear active module badges in the Sub-Admins list table.

### 2. Dynamic Sidebar Filtering (`src/components/AdminLayout.tsx`)
- Update `AdminLayout` so secondary sub-admins only see sidebar menu items for which Admin A has explicitly granted permission.

---

## Verification Plan

### User Testing & Verification
1. **Super Admin Creation**: Log in as Admin A and open "Provision New Sub-Admin".
2. **Permission Check**: Toggle specific feature permissions (e.g. enable Students and Attendance, disable Fees and Settings).
3. **Sub-Admin Log-In Test**: Log in as the Sub-Admin and verify that their sidebar renders **only** the allowed feature modules.
4. **Build Verification**: Run `compile_applet` and `lint_applet` to confirm zero build or lint issues.
