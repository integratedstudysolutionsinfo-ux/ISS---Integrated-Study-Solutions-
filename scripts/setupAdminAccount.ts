import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  updatePassword
} from 'firebase/auth';
import { 
  initializeFirestore, 
  doc, 
  setDoc, 
  collection, 
  getDocs, 
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const config = {
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
};

const app = initializeApp(config);
const databaseId = firebaseConfig.firestoreDatabaseId || "ai-studio-issintegratedstu-55c5a423-8238-402c-b418-4ed57aca72ab";
const db = initializeFirestore(app, {}, databaseId);
const auth = getAuth(app);

const ADMIN_EMAIL = 'niaz.muhammad758@gmail.com';
const ADMIN_PASSWORD = 'adminISS1@';
const ADMIN_NAME = 'Niaz Muhammad (Director)';

async function main() {
  console.log('--- Starting Admin Account Creation & Firestore Reset ---');

  // 1. Delete all documents in 'users' collection in Firestore
  console.log('1. Fetching all documents in "users" collection...');
  try {
    const usersCol = collection(db, 'users');
    const usersSnap = await getDocs(usersCol);
    console.log(`Found ${usersSnap.size} existing user documents in Firestore.`);
    for (const d of usersSnap.docs) {
      await deleteDoc(doc(db, 'users', d.id));
      console.log(`Deleted user document: ${d.id}`);
    }
  } catch (err) {
    console.error('Error clearing users collection:', err);
  }

  // 2. Authenticate or create Firebase Auth account
  let uid = '';
  try {
    console.log(`2. Attempting to sign in with ${ADMIN_EMAIL}...`);
    const cred = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
    uid = cred.user.uid;
    console.log(`Successfully signed in. UID: ${uid}`);
    
    // Update profile
    await updateProfile(cred.user, {
      displayName: ADMIN_NAME
    });
    console.log('Profile displayName updated.');
  } catch (signInErr: any) {
    if (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential') {
      console.log(`User not found or invalid credential. Creating user ${ADMIN_EMAIL}...`);
      try {
        const createCred = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
        uid = createCred.user.uid;
        console.log(`User created successfully. UID: ${uid}`);
        
        await updateProfile(createCred.user, {
          displayName: ADMIN_NAME
        });
        console.log('Profile displayName set.');
      } catch (createErr: any) {
        if (createErr.code === 'auth/email-already-in-use') {
          console.log('Email already in use, updating password if needed.');
        } else {
          console.error('Failed to create user:', createErr);
          throw createErr;
        }
      }
    } else {
      console.error('Sign-in error:', signInErr);
      throw signInErr;
    }
  }

  // 3. Create only the admin record in Firestore users collection
  if (uid) {
    console.log(`3. Writing admin document to users/${uid}...`);
    await setDoc(doc(db, 'users', uid), {
      uid: uid,
      email: ADMIN_EMAIL,
      displayName: ADMIN_NAME,
      fullName: ADMIN_NAME,
      role: 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    console.log(`Admin record created for UID ${uid} in users collection.`);
  }

  console.log('--- Admin Account Setup Complete ---');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error during setup:', err);
  process.exit(1);
});
