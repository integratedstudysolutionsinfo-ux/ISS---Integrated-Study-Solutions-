import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';

dotenv.config();

/** @type {import('firebase-admin/firestore').Firestore | null} */
let adminDb = null;
/** @type {import('firebase-admin/auth').Auth | null} */
let adminAuth = null;

try {
  const apps = getApps();
  if (apps.length === 0) {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const serviceAccount = typeof process.env.FIREBASE_SERVICE_ACCOUNT === 'string'
        ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
        : process.env.FIREBASE_SERVICE_ACCOUNT;

      initializeApp({
        credential: cert(serviceAccount),
        projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount?.project_id,
      });
    } else if (process.env.FIREBASE_PROJECT_ID) {
      initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    } else {
      initializeApp();
    }
  }

  const initializedApps = getApps();
  if (initializedApps.length > 0) {
    const dbId = process.env.FIRESTORE_DATABASE_ID || 'ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab';
    adminDb = getFirestore(initializedApps[0], dbId);
    adminAuth = getAuth(initializedApps[0]);
  }
} catch (error) {
  console.warn('Firebase Admin initialization notice:', error.message);
}

export { adminDb, adminAuth };
