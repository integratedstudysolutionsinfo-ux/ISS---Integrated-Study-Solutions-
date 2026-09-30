import firebaseConfig from '../firebase-applet-config.json';
import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, setDoc } from 'firebase/firestore';

async function updateLogo() {
  console.log('Connecting to Firestore to update logo URL...');
  const app = initializeApp(firebaseConfig);
  const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);

  const NEW_LOGO_URL = 'https://i.postimg.cc/1zYPSGLy/5BEFA9AD-1359-4367-B772-C8291848C516.png';

  await setDoc(doc(db, 'settings', 'academy'), { logoUrl: NEW_LOGO_URL }, { merge: true });
  await setDoc(doc(db, 'settings', 'main'), { logoUrl: NEW_LOGO_URL }, { merge: true });

  console.log('Successfully updated logoUrl to:', NEW_LOGO_URL);
}

updateLogo()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error updating logo:', err);
    process.exit(1);
  });
