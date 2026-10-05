import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Initializes and exports the Firebase Admin SDK Firestore instance.
 * Supports:
 * 1. FIREBASE_SERVICE_ACCOUNT (JSON string)
 * 2. GOOGLE_APPLICATION_CREDENTIALS (file path)
 * 3. Default Application Credentials (GCP / Firebase hosting environment)
 */
if (!admin.apps.length) {
  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const serviceAccount = typeof process.env.FIREBASE_SERVICE_ACCOUNT === 'string'
        ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
        : process.env.FIREBASE_SERVICE_ACCOUNT;

      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id,
      });
    } else if (process.env.FIREBASE_PROJECT_ID) {
      admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID,
      });
    } else {
      admin.initializeApp();
    }
  } catch (error) {
    console.warn('Firebase Admin initialization warning:', error.message);
  }
}

const dbId = process.env.FIRESTORE_DATABASE_ID;
export const adminDb = admin.apps.length
  ? (dbId ? admin.firestore(dbId) : admin.firestore())
  : null;
export const adminAuth = admin.apps.length ? admin.auth() : null;
export default admin;
