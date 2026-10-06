import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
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
  role: 'student' | 'teacher' | 'admin';
  displayName: string;
  createdAt: any;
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
  signIn: (email: string, pass: string, targetRole?: 'student' | 'teacher' | 'admin') => Promise<UserData>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<UserData | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Robust User Role Resolver with Auto-Healing and Multi-Collection Lookup
 */
async function resolveAndHealUserRole(
  user: FirebaseUser, 
  targetRoleHint?: 'student' | 'teacher' | 'admin'
): Promise<UserData> {
  const userDocRef = doc(db, 'users', user.uid);
  const email = (user.email || '').toLowerCase().trim();

  // 1. Check direct users/{uid} document
  try {
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
      const data = userDoc.data();
      const role = data?.role;
      if (role && ['admin', 'teacher', 'student'].includes(role)) {
        const isMaster = email === 'integratedstudysolutionsinfo@gmail.com' || email === 'niaz.muhammad758@gmail.com';
        return {
          uid: user.uid,
          email: user.email || data.email || '',
          role: role as 'admin' | 'teacher' | 'student',
          displayName: data.displayName || data.fullName || data.name || user.displayName || 'ISS User',
          createdAt: data.createdAt || new Date(),
          isSuperAdmin: isMaster || !!data?.isSuperAdmin,
          canManageAdmins: isMaster || !!data?.canManageAdmins || !!data?.isSuperAdmin,
          permissions: data.permissions ? { ...DEFAULT_ALL_PERMISSIONS, ...data.permissions } : DEFAULT_ALL_PERMISSIONS,
          department: data.department || 'General Operations',
          pending_password: data.pending_password,
          forcePasswordChange: !!data.forcePasswordChange
        };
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
    targetRole?: 'student' | 'teacher' | 'admin'
  ): Promise<UserData> => {
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
      const user = cred.user;
      setCurrentUser(user);

      // Resolve and auto-heal role
      const uData = await resolveAndHealUserRole(user, targetRole);
      setUserData(uData);
      setLoading(false);
      return uData;
    } catch (error) {
      setLoading(false);
      throw error;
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
