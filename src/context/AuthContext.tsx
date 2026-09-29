import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  signInWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  onAuthStateChanged, 
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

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
            const data = userDoc.data();
            const role = data?.role;
            if (role && ['admin', 'teacher', 'student'].includes(role)) {
              setUserData({
                uid: user.uid,
                email: user.email || data.email || '',
                role: role as 'admin' | 'teacher' | 'student',
                displayName: data.displayName || data.fullName || data.name || user.displayName || 'User',
                createdAt: data.createdAt || new Date()
              });
            } else {
              setUserData(null);
            }
          } else {
            setUserData(null);
          }
        } catch (error) {
          console.error("Auth state user document error:", error);
          setUserData(null);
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

      // Fetch role strictly from users/{uid} document in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await firebaseSignOut(auth);
        setCurrentUser(null);
        setUserData(null);
        setLoading(false);
        throw new Error('Account role not found. Contact Administration.');
      }

      const data = userDoc.data();
      const role = data?.role;

      if (!role || !['admin', 'teacher', 'student'].includes(role)) {
        await firebaseSignOut(auth);
        setCurrentUser(null);
        setUserData(null);
        setLoading(false);
        throw new Error('Account role not found. Contact Administration.');
      }

      const uData: UserData = {
        uid: user.uid,
        email: user.email || data.email || email,
        role: role as 'admin' | 'teacher' | 'student',
        displayName: data.displayName || data.fullName || data.name || user.displayName || 'User',
        createdAt: data.createdAt || new Date()
      };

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
