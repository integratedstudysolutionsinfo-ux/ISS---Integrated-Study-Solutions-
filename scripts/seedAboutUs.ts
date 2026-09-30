import firebaseConfig from '../firebase-applet-config.json';
import { initializeApp } from 'firebase/app';
import { initializeFirestore, doc, setDoc } from 'firebase/firestore';

async function seedAboutUs() {
  console.log('Initializing Firebase connection...');
  const app = initializeApp(firebaseConfig);
  const db = initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId);

  const aboutData = {
    aboutIntro: 'Integrated Study Solutions (ISS) is a premier coaching academy dedicated to guiding students toward excellence in Cadet College entry tests, medical & dental college entrance exams (MDCAT), and engineering aptitude assessments. Through rigorous academic coaching and disciplined character building, we empower youth to achieve their highest potentials.',
    aboutHistory: 'Founded with the visionary objective of making top-tier preparatory education accessible and impactful, Integrated Study Solutions was established in Charsadda by veteran academic mentors. Over the years, ISS has grown into an esteemed preparatory institution with an exceptional track record of sending students to renowned military colleges and universities across Pakistan.',
    aboutMission: 'Our mission is to foster academic mastery, analytical inquiry, and unwavering ethical discipline in every learner. We achieve this through structured computer-based test engines, comprehensive study materials, and individualized mentoring from top university educators.',
    aboutVision: 'To be recognized nationally as the leading center of academic excellence and preparatory training, transforming ambitious learners into capable future leaders, doctors, engineers, and defense officers who serve with integrity.'
  };

  console.log('Seeding dynamic About Us content to settings/academy in Firestore...');
  await setDoc(doc(db, 'settings', 'academy'), aboutData, { merge: true });
  console.log('Successfully seeded About Us content to settings/academy!');
}

seedAboutUs()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error seeding About Us content:', err);
    process.exit(1);
  });
