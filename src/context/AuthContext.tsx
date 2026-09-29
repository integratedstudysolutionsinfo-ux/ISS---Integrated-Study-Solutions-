import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export interface UserData {
  uid: string;
  email: string;
  role: 'student' | 'teacher' | 'admin';
  displayName: string;
  createdAt: any;
}

interface AuthContextType {
  currentUser: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<UserData>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUserData(userDoc.data() as UserData);
          } else {
          const emailLower = (user.email || '').toLowerCase();
          const fallbackRole: 'admin' | 'teacher' | 'student' = emailLower.includes('admin') 
            ? 'admin' 
            : (emailLower.includes('teacher') ? 'teacher' : 'student');
          const fallbackName = fallbackRole === 'admin' 
            ? 'Administrator' 
            : (fallbackRole === 'teacher' ? 'Faculty Instructor' : (user.displayName || 'ISS Student'));
          
          setUserData({
            uid: user.uid,
            email: user.email || '',
            role: fallbackRole,
            displayName: fallbackName,
            createdAt: new Date()
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    } else {
      setUserData(null);
    }
    setLoading(false);
  });

  return unsubscribe;
}, []);

const signIn = async (email: string, pass: string): Promise<UserData> => {
  setLoading(true);
  try {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    const user = cred.user;
    setCurrentUser(user);

    let uData: UserData;
    const emailLower = (user.email || email).toLowerCase();
    const fallbackRole: 'admin' | 'teacher' | 'student' = emailLower.includes('admin') 
      ? 'admin' 
      : (emailLower.includes('teacher') ? 'teacher' : 'student');
    const fallbackName = fallbackRole === 'admin' 
      ? 'Administrator' 
      : (fallbackRole === 'teacher' ? 'Faculty Instructor' : (user.displayName || 'ISS Student'));

    try {
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      if (userDoc.exists()) {
        uData = userDoc.data() as UserData;
      } else {
        uData = {
          uid: user.uid,
          email: user.email || email,
          role: fallbackRole,
          displayName: fallbackName,
          createdAt: new Date()
        };
      }
    } catch (err) {
      uData = {
        uid: user.uid,
        email: user.email || email,
        role: fallbackRole,
        displayName: fallbackName,
        createdAt: new Date()
      };
    }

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
    <AuthContext.Provider value={{ currentUser, userData, loading, signIn, signOut }}>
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
