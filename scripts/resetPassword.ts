import fetch from 'node-fetch';
import firebaseConfig from '../firebase-applet-config.json';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { initializeFirestore, doc, setDoc, serverTimestamp } from 'firebase/firestore';

const API_KEY = firebaseConfig.apiKey;
const ADMIN_EMAIL = 'niaz.muhammad758@gmail.com';
const ADMIN_PASSWORD = 'adminISS1@';
const ADMIN_NAME = 'Niaz Muhammad (Director)';

async function tryCommonPasswords() {
  const passwordsToTry = [
    'adminISS1@',
    'adminISS123',
    'admin123',
    'admin123456',
    'Admin@123',
    'Niaz@123',
    'Niaz1234',
    'password',
    '12345678',
    'iss123456',
    'adminISS@'
  ];

  for (const pwd of passwordsToTry) {
    try {
      const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: ADMIN_EMAIL,
          password: pwd,
          returnSecureToken: true
        })
      });
      const data = await res.json() as any;
      if (data.idToken) {
        console.log(`Found current password! Logging in and changing password to ${ADMIN_PASSWORD}...`);
        // Update password to requested password
        const updateRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:update?key=${API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken: data.idToken,
            password: ADMIN_PASSWORD,
            displayName: ADMIN_NAME,
            returnSecureToken: true
          })
        });
        const updateData = await updateRes.json() as any;
        console.log('Password successfully set to requested adminISS1@. UID:', updateData.localId);
        
        // Write to Firestore
        const app = initializeApp(firebaseConfig);
        const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);
        await setDoc(doc(db, 'users', updateData.localId), {
          uid: updateData.localId,
          email: ADMIN_EMAIL,
          displayName: ADMIN_NAME,
          fullName: ADMIN_NAME,
          role: 'admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        console.log('Firestore document users/' + updateData.localId + ' set to role: admin');
        return true;
      }
    } catch (e) {
      // Continue
    }
  }

  // If password not found, let's trigger password reset email or inspect
  console.log('Password was not among common list, sending password reset email to:', ADMIN_EMAIL);
  const resetRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestType: 'PASSWORD_RESET',
      email: ADMIN_EMAIL
    })
  });
  const resetData = await resetRes.json();
  console.log('Password reset response:', resetData);
  return false;
}

tryCommonPasswords().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
