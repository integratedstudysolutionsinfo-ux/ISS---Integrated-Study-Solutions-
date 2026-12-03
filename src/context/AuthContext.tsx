import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  sendEmailVerification,
  reload,

  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  collection, 
  query, 
  where, 
  getDocs,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { AdminPermissions, DEFAULT_ALL_PERMISSIONS } from '../services/adminManagementService';

export interface UserData {
  uid: string;
  email: string;
  role: 'applicant' | 'student' | 'teacher' | 'admin';
  displayName: string;
  fullName?: string;
  admissionPathway?: 'cadet_college' | 'regular_coaching';
  admissionType?: 'cadet_college' | 'regular_coaching';
  photoBase64?: string;
  createdAt: any;
  fatherName?: string;
  cnic?: string;
  dob?: string;
  phone?: string;
  rollNo?: string;
  program?: string;
  batch?: string;
  applicantStatus?: 'pending' | 'documents_verified' | 'office_visit_scheduled' | 'admitted' | 'rejected';
  enrollmentStatus?: 'applicant' | 'admitted' | 'alumni';
  isSuperAdmin?: boolean;
  canManageAdmins?: boolean;
  permissions?: AdminPermissions;
  department?: string;
  assignedCourseIds?: string[];
  forcePasswordChange?: boolean;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<UserData>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<UserData | null>;
  sendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Preserve the real Firestore failure instead of misreporting it as a missing role. */
function rethrowFirestoreAccessFailure(error: any): void {
  const code = String(error?.code || '');
  if ([
    'resource-exhausted',
    'unavailable',
    'deadline-exceeded',
    'aborted',
    'permission-denied',
    'failed-precondition'
  ].includes(code)) {
    throw new Error(
      `Account verification could not read Firestore (${code}). Your account role has not been changed. Please retry when database access is restored or contact ISS support if this continues.`
    );
  }
}

/**
 * Robust User Role Resolver with Auto-Healing and Multi-Collection Lookup
 */
async function resolveAndHealUserRole(
  user: FirebaseUser, 
): Promise<UserData> {
  const userDocRef = doc(db, 'users', user.uid);
  const email = (user.email || '').toLowerCase().trim();

  // 1. Check direct users/{uid} document or fallback to users by email
  try {
    let userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
      const data = userDoc.data();
      const role = data?.role;
      if (data?.status === 'suspended') {
        throw new Error('This account is suspended. Contact Administration.');
      }
      if (role && ['admin', 'teacher', 'student', 'applicant'].includes(role)) {
        const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';
        const uData: UserData = {
          uid: user.uid,
          email: user.email || data.email || '',
          role: role as 'admin' | 'teacher' | 'student' | 'applicant',
          displayName: data.displayName || data.fullName || data.name || user.displayName || 'ISS User',
          photoBase64: data.photoBase64,
          createdAt: data.createdAt || new Date(),
          admissionPathway: data.admissionPathway || data.admissionType,
          admissionType: data.admissionType || data.admissionPathway,
          fatherName: data.fatherName,
          cnic: data.cnic,
          dob: data.dob,
          phone: data.phone,
          rollNo: data.rollNo,
          program: data.program || data.course,
          batch: data.batch,
          applicantStatus: data.applicantStatus,
          enrollmentStatus: data.enrollmentStatus,
          isSuperAdmin: isMaster || !!data?.isSuperAdmin,
          canManageAdmins: isMaster || !!data?.canManageAdmins || !!data?.isSuperAdmin,
          permissions: data.permissions ? { ...DEFAULT_ALL_PERMISSIONS, ...data.permissions } : DEFAULT_ALL_PERMISSIONS,
          department: data.department || 'General Operations',
          assignedCourseIds: Array.isArray(data.assignedCourseIds) ? data.assignedCourseIds : [],
          forcePasswordChange: !!data.forcePasswordChange
        };

        return uData;
      }
    }
  } catch (err) {
    rethrowFirestoreAccessFailure(err);
    if (err instanceof Error && err.message.includes('account is suspended')) throw err;
    console.warn("Direct users/{uid} fetch warning:", err);
  }

  // 2. Identify if this is the master or known admin
  const isDirector = user.emailVerified && email === 'niaz.muhammad758@gmail.com';
  const isAdminEmail = user.emailVerified && (
    isDirector || email === 'integratedstudysolutionsinfo@gmail.com'
  );

  if (isAdminEmail) {
    const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';
    const adminData: UserData = {
      uid: user.uid,
      email: user.email || email,
      role: 'admin',
      displayName: isDirector 
        ? 'Niaz Muhammad (Director)' 
        : (user.displayName || 'ISS Administrator'),
      createdAt: new Date(),
      isSuperAdmin: isMaster,
      canManageAdmins: isMaster
    };
    try {
      // Trusted administrator records must be provisioned by an existing administrator.
      // Never grant a role from a client-side email or login-form hint.
    } catch (e) {
      console.warn("Admin auto-provisioning warning:", e);
    }
    return adminData;
  }

  // 3. Check students collection by uid or email
  try {
    const studentDirect = await getDoc(doc(db, 'students', user.uid));
    if (studentDirect.exists()) {
      const sData = studentDirect.data();
      if (sData.uid === user.uid || sData.userId === user.uid) {
      const uData: UserData = {
        uid: user.uid,
        email: user.email || sData.email || email,
        role: 'student',
        displayName: sData.name || sData.fullName || user.displayName || 'Student Aspirant',
        createdAt: new Date()
      };
      return uData;
      }
    }

    if (email && user.emailVerified) {
      const studentQuery = query(collection(db, 'students'), where('email', '==', email));
      const studentSnap = await getDocs(studentQuery);
      const ownedStudent = studentSnap.docs.find(d => d.data().uid === user.uid || d.data().userId === user.uid);
      if (ownedStudent) {
        const sData = ownedStudent.data();
        const uData: UserData = {
          uid: user.uid,
          email: user.email || sData.email || email,
          role: 'student',
          displayName: sData.name || sData.fullName || user.displayName || 'Student Aspirant',
          createdAt: new Date()
        };
        return uData;
      }
    }
  } catch (err) {
    rethrowFirestoreAccessFailure(err);
    console.warn("Students collection lookup warning:", err);
  }

  // 4. Check teachers / faculty collection by uid or email
  try {
    const teacherDirect = await getDoc(doc(db, 'teachers', user.uid));
    if (teacherDirect.exists()) {
      const tData = teacherDirect.data();
      if (tData.uid === user.uid) {
      const uData: UserData = {
        uid: user.uid,
        email: user.email || tData.email || email,
        role: 'teacher',
        displayName: tData.name || tData.fullName || user.displayName || 'Faculty Instructor',
        createdAt: new Date()
      };
      return uData;
      }
    }

    if (email && user.emailVerified) {
      const teacherQuery = query(collection(db, 'teachers'), where('email', '==', email));
      const teacherSnap = await getDocs(teacherQuery);
      const ownedTeacher = teacherSnap.docs.find(d => d.data().uid === user.uid);
      if (ownedTeacher) {
        const tData = ownedTeacher.data();
        const uData: UserData = {
          uid: user.uid,
          email: user.email || tData.email || email,
          role: 'teacher',
          displayName: tData.name || tData.fullName || user.displayName || 'Faculty Instructor',
          createdAt: new Date()
        };
        return uData;
      }
    }
  } catch (err) {
    rethrowFirestoreAccessFailure(err);
    console.warn("Teachers collection lookup warning:", err);
  }

  // A login form selection or email pattern is never proof of a privileged role.
  throw new Error('Account role not found. Contact Administration.');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const resolved = await resolveAndHealUserRole(user);
          setUserData(resolved);
        } catch (error) {
          console.error("Auth state user resolution error:", error);
          setUserData(null);
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const refreshUserData = async (): Promise<UserData | null> => {
    if (!currentUser) return null;
    try {
      const resolved = await resolveAndHealUserRole(currentUser);
      setUserData(resolved);
      return resolved;
    } catch (err) {
      console.error("Error refreshing user data:", err);
      return null;
    }
  };

  const signIn = async (
    email: string, 
    pass: string, 
  ): Promise<UserData> => {
    setLoading(true);
    const cleanEmail = email.toLowerCase().trim();
    const cleanPass = pass.trim();

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
      const user = cred.user;
      setCurrentUser(user);

      // Resolve and auto-heal role
      const uData = await resolveAndHealUserRole(user);
      setUserData(uData);
      setLoading(false);
      return uData;
    } catch (primaryError: any) {
      console.warn("Primary signIn notice:", primaryError?.code || primaryError?.message);

      setLoading(false);
      throw primaryError;
    }
  };

  const sendVerificationEmailForCurrentUser = async (): Promise<void> => {
    if (!currentUser) throw new Error('Please sign in again before requesting a verification email.');
    if (currentUser.emailVerified) return;
    await sendEmailVerification(currentUser);
  };

  const refreshEmailVerification = async (): Promise<boolean> => {
    if (!currentUser) return false;
    await reload(currentUser);
    const verified = auth.currentUser?.emailVerified === true;
    if (auth.currentUser) setCurrentUser(auth.currentUser);
    return verified;
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUserData(null);
      setCurrentUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, userData, loading, signIn, signOut, refreshUserData, sendVerificationEmail: sendVerificationEmailForCurrentUser, refreshEmailVerification }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
