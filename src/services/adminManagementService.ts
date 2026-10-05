import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  where, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface AdminPermissions {
  // Academy Operations
  manageDashboard?: boolean;
  manageAttendance?: boolean;
  manageStudents?: boolean;
  managePrograms?: boolean;
  manageToppers?: boolean;
  manageAdmissions?: boolean;
  manageFaculty?: boolean;
  manageCourses?: boolean;
  manageFees?: boolean;
  manageTests?: boolean;
  manageScholarshipResults?: boolean;
  manageAnnouncements?: boolean;
  manageNewsletter?: boolean;
  manageGallery?: boolean;
  manageInquiries?: boolean;
  manageParentMeetings?: boolean;
  manageSettings?: boolean;
  // Student Recognition
  manageStudentOfMonth?: boolean;
  manageCertificates?: boolean;
  manageIdCards?: boolean;
  // Administration & Aid
  manageScholarships?: boolean;
  manageProspectus?: boolean;
  manageFaqs?: boolean;
  // Network
  managePrestigeWall?: boolean;
  managePartners?: boolean;
  // Content
  manageBlog?: boolean;
}

export const DEFAULT_ALL_PERMISSIONS: AdminPermissions = {
  manageDashboard: true,
  manageAttendance: true,
  manageStudents: true,
  managePrograms: true,
  manageToppers: true,
  manageAdmissions: true,
  manageFaculty: true,
  manageCourses: true,
  manageFees: true,
  manageTests: true,
  manageScholarshipResults: true,
  manageAnnouncements: true,
  manageNewsletter: true,
  manageGallery: true,
  manageInquiries: true,
  manageParentMeetings: true,
  manageSettings: true,
  manageStudentOfMonth: true,
  manageCertificates: true,
  manageIdCards: true,
  manageScholarships: true,
  manageProspectus: true,
  manageFaqs: true,
  managePrestigeWall: true,
  managePartners: true,
  manageBlog: true
};

export interface AdminAccount {
  uid: string;
  email: string;
  displayName: string;
  fullName?: string;
  role: 'admin';
  isSuperAdmin: boolean;
  canManageAdmins: boolean;
  permissions?: AdminPermissions;
  createdByAdminEmail?: string;
  createdAt?: any;
  updatedAt?: any;
  status?: 'active' | 'suspended';
}

// 1. Fetch all admin accounts (Super Admin only)
export async function fetchAllAdminAccounts(): Promise<AdminAccount[]> {
  try {
    const q = query(
      collection(db, 'users'),
      where('role', '==', 'admin')
    );
    const snap = await getDocs(q);
    if (snap.empty) return [];

    return snap.docs.map(d => {
      const data = d.data();
      const email = (data.email || '').toLowerCase();
      const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';

      return {
        uid: d.id,
        email: data.email || '',
        displayName: data.displayName || data.fullName || 'Admin User',
        fullName: data.fullName || data.displayName || 'Admin User',
        role: 'admin',
        isSuperAdmin: isMaster || !!data.isSuperAdmin,
        canManageAdmins: isMaster || !!data.canManageAdmins || !!data.isSuperAdmin,
        permissions: data.permissions ? { ...DEFAULT_ALL_PERMISSIONS, ...data.permissions } : DEFAULT_ALL_PERMISSIONS,
        createdByAdminEmail: data.createdByAdminEmail || 'System Owner',
        createdAt: data.createdAt || new Date().toISOString(),
        status: data.status || 'active'
      };
    });
  } catch (err) {
    console.error("Error fetching admin accounts:", err);
    return [];
  }
}

// 2. Create or Update Secondary Admin Account (Admin A provisioning Admin B/C/D)
export async function createOrUpdateSubAdmin(
  adminData: {
    uid?: string;
    email: string;
    displayName: string;
    permissions?: AdminPermissions;
    status?: 'active' | 'suspended';
  },
  creatorAdminEmail: string
): Promise<string> {
  try {
    const cleanEmail = adminData.email.toLowerCase().trim();
    const targetUid = adminData.uid || `admin_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`;

    const userDocRef = doc(db, 'users', targetUid);

    const docPayload: AdminAccount = {
      uid: targetUid,
      email: cleanEmail,
      displayName: adminData.displayName.trim(),
      fullName: adminData.displayName.trim(),
      role: 'admin',
      isSuperAdmin: false, // Secondary Admins are NEVER Super Admins
      canManageAdmins: false, // Secondary Admins CANNOT manage other admin accounts
      permissions: adminData.permissions || DEFAULT_ALL_PERMISSIONS,
      createdByAdminEmail: creatorAdminEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: adminData.status || 'active'
    };

    await setDoc(userDocRef, docPayload, { merge: true });
    return targetUid;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'users');
    throw err;
  }
}

// 3. Delete / Revoke Secondary Admin Account
export async function deleteSubAdminAccount(targetUid: string, targetEmail: string): Promise<void> {
  const cleanEmail = targetEmail.toLowerCase().trim();
  if (cleanEmail === 'integratedstudysolutionsinfo@gmail.com' || cleanEmail === 'niaz.muhammad758@gmail.com') {
    throw new Error('Primary Super Admin A cannot be deleted.');
  }

  try {
    await deleteDoc(doc(db, 'users', targetUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${targetUid}`);
    throw err;
  }
}
