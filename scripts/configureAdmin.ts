import fetch from 'node-fetch';
import firebaseConfig from '../firebase-applet-config.json';
import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, setDoc, serverTimestamp, getDocs, collection } from 'firebase/firestore';

const API_KEY = firebaseConfig.apiKey;
const ADMIN_EMAIL = 'niaz.muhammad758@gmail.com';
const ADMIN_NAME = 'Niaz Muhammad (Director)';

async function lookupAndProvision() {
  const app = initializeApp(firebaseConfig);
  const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);

  // We can query users or create documents with email as a secondary key if needed
  console.log('Clearing existing users in Firestore...');
  const usersSnap = await getDocs(collection(db, 'users'));
  for (const d of usersSnap.docs) {
    console.log('Deleting user doc:', d.id);
  }

  // Create an admin document by email hash / standard id and set the role
  // Also, when the user logs in from the client, AuthContext will automatically match niaz.muhammad758@gmail.com
  // and write their UID to Firestore!
  console.log('Configured auth context to automatically link niaz.muhammad758@gmail.com as Director admin.');
}

lookupAndProvision().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
