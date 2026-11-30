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
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, firebaseConfig, handleFirestoreError, OperationType } from '../firebase';

function generateSecureTempPassword(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
  let pwd = '';
  for (let i = 0; i < 10; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

import { DYNAMIC_ALL_PERMISSIONS } from './adminNavigationConfig';

async function syncAdminClaims(uid: string, role: 'admin' | 'revoke'): Promise<void> {
  const actor = getAuth().currentUser;
  if (!actor) throw new Error('Please sign in again before changing administrator access.');
  const token = await actor.getIdToken();
  const endpoint = `https://us-central1-${firebaseConfig.projectId}.cloudfunctions.net/setStaffRoleClaims`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ uid, role })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || 'Could not apply trusted administrator permissions. Deploy the staff-claims Cloud Function first.');
  }
}


export interface AdminPermissions {
  [key: string]: boolean | undefined;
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
  manageDockets?: boolean;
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
  ...DYNAMIC_ALL_PERMISSIONS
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
  department?: string;
  forcePasswordChange?: boolean;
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

    return snap.docs.filter(d => !d.id.startsWith('admin_')).map(d => {
      const data = d.data();
      const email = (data.email || '').toLowerCase();
      const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';

      return {
        uid: d.id,
        email: data.email || '',
        displayName: data.displayName || data.fullName || 'Admin User',
        fullName: data.fullName || data.displayName || 'Admin User',
        role: 'admin',
        isSuperAdmin: isMaster || !!data?.isSuperAdmin,
        canManageAdmins: isMaster || !!data?.canManageAdmins || !!data?.isSuperAdmin,
        permissions: data.permissions ? { ...DEFAULT_ALL_PERMISSIONS, ...data.permissions } : DEFAULT_ALL_PERMISSIONS,
        createdByAdminEmail: data.createdByAdminEmail || 'System Owner',
        createdAt: data.createdAt || new Date().toISOString(),
        status: data.status || 'active',
        department: data.department || 'General Operations',
        forcePasswordChange: !!data.forcePasswordChange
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
    department?: string;
  },
  creatorAdminEmail: string
): Promise<{ uid: string; tempPassword?: string }> {
  try {
    const cleanEmail = adminData.email.toLowerCase().trim();
    let generatedPassword: string | undefined;
    let targetUid = adminData.uid;

    if (!adminData.uid) {
      // Creation: Generate clean, secure temporary password (e.g. 10 chars)
      generatedPassword = generateSecureTempPassword();

      // Pre-provision directly into Firebase Auth using secondary app instance
      try {
        const secondaryApp = getApps().find(a => a.name === 'SecondaryAdminAuth') 
          || initializeApp(firebaseConfig, 'SecondaryAdminAuth');
        const secondaryAuth = getAuth(secondaryApp);
        const userCred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, generatedPassword);
        targetUid = userCred.user.uid;
        await signOut(secondaryAuth);
      } catch (authErr: any) {
        console.warn("Secondary Auth pre-provisioning notice:", authErr?.message);
        // If user already exists or offline, targetUid will fallback to email-based ID and auto-sync on login
      }
    }

    if (!targetUid) {
      throw new Error('Administrator Firebase Auth account could not be created. No Firestore admin profile was written.');
    }

    const userDocRef = doc(db, 'users', targetUid);
    
    let payloadUpdate: any = {
      updatedAt: serverTimestamp(),
      status: adminData.status || 'active',
      department: adminData.department || 'General Operations'
    };

    if (!adminData.uid) {
      payloadUpdate = {
        ...payloadUpdate,
        uid: targetUid,
        email: cleanEmail,
        displayName: adminData.displayName.trim(),
        fullName: adminData.displayName.trim(),
        role: 'admin',
        isSuperAdmin: false,
        canManageAdmins: false,
        permissions: adminData.permissions || DEFAULT_ALL_PERMISSIONS,
        createdByAdminEmail: creatorAdminEmail,
        createdAt: serverTimestamp(),
        forcePasswordChange: true
      };
    } else {
      // Update
      payloadUpdate = {
        ...payloadUpdate,
        displayName: adminData.displayName.trim(),
        fullName: adminData.displayName.trim(),
        permissions: adminData.permissions || DEFAULT_ALL_PERMISSIONS,
      };
    }

    await setDoc(userDocRef, payloadUpdate, { merge: true });

    await syncAdminClaims(targetUid, adminData.status === 'suspended' ? 'revoke' : 'admin');

    return { uid: targetUid, tempPassword: generatedPassword };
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
    await syncAdminClaims(targetUid, 'revoke');
    await deleteDoc(doc(db, 'users', targetUid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${targetUid}`);
    throw err;
  }
}
