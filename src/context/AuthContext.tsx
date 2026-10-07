import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  query, 
  where, 
  getDocs,
  serverTimestamp 
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { AdminPermissions, DEFAULT_ALL_PERMISSIONS } from '../services/adminManagementService';

export interface UserData {
  uid: string;
  email: string;
  role: 'applicant' | 'student' | 'teacher' | 'admin';
  displayName: string;
  fullName?: string;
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
  pending_password?: string;
  forcePasswordChange?: boolean;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, pass: string, targetRole?: 'applicant' | 'student' | 'teacher' | 'admin') => Promise<UserData>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<UserData | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Robust User Role Resolver with Auto-Healing and Multi-Collection Lookup
 */
async function resolveAndHealUserRole(
  user: FirebaseUser, 
  targetRoleHint?: 'applicant' | 'student' | 'teacher' | 'admin'
): Promise<UserData> {
  const userDocRef = doc(db, 'users', user.uid);
  const email = (user.email || '').toLowerCase().trim();

  // 1. Check direct users/{uid} document or fallback to users by email
  try {
    let userDoc = await getDoc(userDocRef);
    if (!userDoc.exists() && email) {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const snap = await getDocs(q);
      if (!snap.empty) {
        userDoc = snap.docs[0];
      }
    }

    if (userDoc.exists()) {
      const data = userDoc.data();
      const role = data?.role;
      if (role && ['admin', 'teacher', 'student', 'applicant'].includes(role)) {
        const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';
        const uData: UserData = {
          uid: user.uid,
          email: user.email || data.email || '',
          role: role as 'admin' | 'teacher' | 'student' | 'applicant',
          displayName: data.displayName || data.fullName || data.name || user.displayName || 'ISS User',
          createdAt: data.createdAt || new Date(),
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
          pending_password: data.pending_password,
          forcePasswordChange: !!data.forcePasswordChange
        };

        // If the document was under an alias ID (e.g. admin_...), save to users/{user.uid}
        if (userDoc.id !== user.uid) {
          await setDoc(userDocRef, { ...data, uid: user.uid }, { merge: true });
        }

        return uData;
      }
    }
  } catch (err) {
    console.warn("Direct users/{uid} fetch warning:", err);
  }

  // 2. Identify if this is the master or known admin
  const isDirector = email === 'niaz.muhammad758@gmail.com';
  const isAdminEmail = 
    isDirector ||
    email === 'integratedstudysolutionsinfo@gmail.com' ||
    email.startsWith('admin@') ||
    email.includes('admin') ||
    targetRoleHint === 'admin';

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
      await setDoc(userDocRef, {
        uid: user.uid,
        email: user.email || email,
        role: 'admin',
        isSuperAdmin: isMaster,
        canManageAdmins: isMaster,
        displayName: adminData.displayName,
        fullName: adminData.displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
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
      const uData: UserData = {
        uid: user.uid,
        email: user.email || sData.email || email,
        role: 'student',
        displayName: sData.name || sData.fullName || user.displayName || 'Student Aspirant',
        createdAt: new Date()
      };
      await setDoc(userDocRef, {
        uid: user.uid,
        email: uData.email,
        role: 'student',
        displayName: uData.displayName,
        createdAt: serverTimestamp()
      }, { merge: true });
      return uData;
    }

    if (email) {
      const studentQuery = query(collection(db, 'students'), where('email', '==', email));
      const studentSnap = await getDocs(studentQuery);
      if (!studentSnap.empty) {
        const sData = studentSnap.docs[0].data();
        const uData: UserData = {
          uid: user.uid,
          email: user.email || sData.email || email,
          role: 'student',
          displayName: sData.name || sData.fullName || user.displayName || 'Student Aspirant',
          createdAt: new Date()
        };
        await setDoc(userDocRef, {
          uid: user.uid,
          email: uData.email,
          role: 'student',
          displayName: uData.displayName,
          createdAt: serverTimestamp()
        }, { merge: true });
        return uData;
      }
    }
  } catch (err) {
    console.warn("Students collection lookup warning:", err);
  }

  // 4. Check teachers / faculty collection by uid or email
  try {
    const teacherDirect = await getDoc(doc(db, 'teachers', user.uid));
    if (teacherDirect.exists()) {
      const tData = teacherDirect.data();
      const uData: UserData = {
        uid: user.uid,
        email: user.email || tData.email || email,
        role: 'teacher',
        displayName: tData.name || tData.fullName || user.displayName || 'Faculty Instructor',
        createdAt: new Date()
      };
      await setDoc(userDocRef, {
        uid: user.uid,
        email: uData.email,
        role: 'teacher',
        displayName: uData.displayName,
        createdAt: serverTimestamp()
      }, { merge: true });
      return uData;
    }

    if (email) {
      const teacherQuery = query(collection(db, 'teachers'), where('email', '==', email));
      const teacherSnap = await getDocs(teacherQuery);
      if (!teacherSnap.empty) {
        const tData = teacherSnap.docs[0].data();
        const uData: UserData = {
          uid: user.uid,
          email: user.email || tData.email || email,
          role: 'teacher',
          displayName: tData.name || tData.fullName || user.displayName || 'Faculty Instructor',
          createdAt: new Date()
        };
        await setDoc(userDocRef, {
          uid: user.uid,
          email: uData.email,
          role: 'teacher',
          displayName: uData.displayName,
          createdAt: serverTimestamp()
        }, { merge: true });
        return uData;
      }
    }
  } catch (err) {
    console.warn("Teachers collection lookup warning:", err);
  }

  // 5. Default self-healing: assign based on targetRoleHint or default role
  const resolvedRole = targetRoleHint || (email.includes('admin') ? 'admin' : (email.includes('teacher') ? 'teacher' : 'student'));
  const fallbackData: UserData = {
    uid: user.uid,
    email: user.email || email,
    role: resolvedRole,
    displayName: user.displayName || (resolvedRole === 'admin' ? 'ISS Administrator' : (resolvedRole === 'teacher' ? 'Faculty Instructor' : 'Student Aspirant')),
    createdAt: new Date()
  };

  try {
    await setDoc(userDocRef, {
      uid: user.uid,
      email: fallbackData.email,
      role: resolvedRole,
      displayName: fallbackData.displayName,
      createdAt: serverTimestamp()
    }, { merge: true });
  } catch (err) {
    console.warn("Fallback role setDoc warning:", err);
  }

  return fallbackData;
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
    targetRole?: 'applicant' | 'student' | 'teacher' | 'admin'
  ): Promise<UserData> => {
    setLoading(true);
    const cleanEmail = email.toLowerCase().trim();
    const cleanPass = pass.trim();

    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
      const user = cred.user;
      setCurrentUser(user);

      // Resolve and auto-heal role
      const uData = await resolveAndHealUserRole(user, targetRole);
      setUserData(uData);
      setLoading(false);
      return uData;
    } catch (primaryError: any) {
      console.warn("Primary signIn notice:", primaryError?.code || primaryError?.message);

      // Check if this is an admin account with a pending temporary password
      if (
        primaryError?.code === 'auth/invalid-credential' || 
        primaryError?.code === 'auth/user-not-found' || 
        primaryError?.code === 'auth/wrong-password' ||
        primaryError?.code === 'auth/invalid-login-credentials'
      ) {
        try {
          const q = query(
            collection(db, 'users'), 
            where('email', '==', cleanEmail)
          );
          const snap = await getDocs(q);

          if (!snap.empty) {
            const matchedDoc = snap.docs[0];
            const docData = matchedDoc.data();

            if (
              docData.role === 'admin' &&
              docData.pending_password &&
              docData.pending_password.trim() === cleanPass
            ) {
              // Valid temporary password! Create Firebase Auth user and sign in immediately
              let authUser: FirebaseUser;
              try {
                const newCred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
                authUser = newCred.user;
              } catch (createErr: any) {
                if (createErr?.code === 'auth/email-already-in-use') {
                  throw new Error('This account already exists in Firebase Auth with a different password. Please check credentials or contact Super Admin.');
                }
                throw createErr;
              }

              setCurrentUser(authUser);

              // Merge docData to users/{authUser.uid}
              const targetDocRef = doc(db, 'users', authUser.uid);
              await setDoc(targetDocRef, {
                ...docData,
                uid: authUser.uid,
                email: cleanEmail,
                forcePasswordChange: true,
                pending_password: cleanPass,
                updatedAt: serverTimestamp()
              }, { merge: true });

              const uData = await resolveAndHealUserRole(authUser, 'admin');
              setUserData(uData);
              setLoading(false);
              return uData;
            }
          }
        } catch (subAdminFallbackErr: any) {
          console.error("Sub-admin temp password provisioning notice:", subAdminFallbackErr);
          if (subAdminFallbackErr?.message && !subAdminFallbackErr.message.includes('auth/')) {
            setLoading(false);
            throw subAdminFallbackErr;
          }
        }
      }

      setLoading(false);
      throw primaryError;
    }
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
    <AuthContext.Provider value={{ currentUser, userData, loading, signIn, signOut, refreshUserData }}>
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
