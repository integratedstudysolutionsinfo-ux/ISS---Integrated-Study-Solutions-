import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  where, 
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../firebase';
import { StudentOfMonth } from '../types';

const COLLECTION_NAME = 'students_of_month';

export const DEFAULT_STUDENT_OF_MONTH: StudentOfMonth = {
  id: 'sample-som-01',
  studentId: 'sample-student-01',
  studentName: 'Zainab Fatima',
  studentPhotoBase64: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
  rollNo: 'ISS-2026-104',
  program: 'Cadet College Preparation',
  batch: 'Cadet Wing Bravo 2026',
  month: 'October 2026',
  year: 2026,
  achievement: 'Secured 1st Position in Central Cadet College Entrance Evaluation with 98.4% aggregate and exemplary physical fitness ratings.',
  quote: 'Integrated Study Solutions instills discipline that turns ambition into reality. Every mock test brought me closer to my dream.',
  isFeatured: true
};

/**
 * Fetch all Student of the Month entries, ordered by year and creation
 */
export async function getStudentsOfMonth(): Promise<StudentOfMonth[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('year', 'desc'));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as StudentOfMonth[];
    }
    return [DEFAULT_STUDENT_OF_MONTH];
  } catch (error) {
    console.warn('Note on fetching students of the month, using fallback:', error);
    try {
      const snapshot = await getDocs(collection(db, COLLECTION_NAME));
      if (!snapshot.empty) {
        const list = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as StudentOfMonth[];
        return list.sort((a, b) => (b.year || 0) - (a.year || 0));
      }
    } catch {
      // ignore
    }
    return [DEFAULT_STUDENT_OF_MONTH];
  }
}

/**
 * Fetch the current featured Student of the Month
 */
export async function getFeaturedStudentOfMonth(): Promise<StudentOfMonth | null> {
  try {
    const q = query(collection(db, COLLECTION_NAME), where('isFeatured', '==', true));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const docSnap = snapshot.docs[0];
      return {
        id: docSnap.id,
        ...docSnap.data()
      } as StudentOfMonth;
    }
    // Check all
    const all = await getStudentsOfMonth();
    return all.length > 0 ? all[0] : DEFAULT_STUDENT_OF_MONTH;
  } catch (error) {
    console.warn('Note on fetching featured student of the month:', error);
    return DEFAULT_STUDENT_OF_MONTH;
  }
}

/**
 * Add a new Student of the Month. Ensures only one can be featured at a time.
 */
export async function addStudentOfMonth(data: Omit<StudentOfMonth, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const batch = writeBatch(db);

  if (data.isFeatured) {
    const existingSnap = await getDocs(query(collection(db, COLLECTION_NAME), where('isFeatured', '==', true)));
    existingSnap.forEach(d => {
      batch.update(d.ref, { isFeatured: false, updatedAt: serverTimestamp() });
    });
  }

  const newDocRef = doc(collection(db, COLLECTION_NAME));
  batch.set(newDocRef, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  await batch.commit();
  return newDocRef.id;
}

/**
 * Update an existing Student of the Month.
 */
export async function updateStudentOfMonth(id: string, data: Partial<StudentOfMonth>): Promise<void> {
  const batch = writeBatch(db);

  if (data.isFeatured) {
    const existingSnap = await getDocs(query(collection(db, COLLECTION_NAME), where('isFeatured', '==', true)));
    existingSnap.forEach(d => {
      if (d.id !== id) {
        batch.update(d.ref, { isFeatured: false, updatedAt: serverTimestamp() });
      }
    });
  }

  const docRef = doc(db, COLLECTION_NAME, id);
  batch.update(docRef, {
    ...data,
    updatedAt: serverTimestamp()
  });

  await batch.commit();
}

/**
 * Set an entry as the single featured Student of the Month
 */
export async function setFeaturedStudentOfMonth(id: string): Promise<void> {
  const batch = writeBatch(db);
  const existingSnap = await getDocs(collection(db, COLLECTION_NAME));
  
  existingSnap.forEach(d => {
    if (d.id === id) {
      batch.update(d.ref, { isFeatured: true, updatedAt: serverTimestamp() });
    } else if (d.data().isFeatured) {
      batch.update(d.ref, { isFeatured: false, updatedAt: serverTimestamp() });
    }
  });

  await batch.commit();
}

/**
 * Delete a Student of the Month record
 */
export async function deleteStudentOfMonth(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}

/**
 * Seed sample Student of the Month if none exists (admin only)
 */
export async function seedInitialStudentOfMonth(): Promise<void> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    if (snapshot.empty) {
      await addDoc(collection(db, COLLECTION_NAME), {
        studentId: 'sample-student-01',
        studentName: 'Zainab Fatima',
        studentPhotoBase64: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600',
        rollNo: 'ISS-2026-104',
        program: 'Cadet College Preparation',
        batch: 'Cadet Wing Bravo 2026',
        month: 'October 2026',
        year: 2026,
        achievement: 'Secured 1st Position in Central Cadet College Entrance Evaluation with 98.4% aggregate and exemplary physical fitness ratings.',
        quote: 'The Atlas Academy instills discipline that turns ambition into reality. Every mock test brought me closer to my dream.',
        isFeatured: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    // Non-fatal if unauthenticated
  }
}
