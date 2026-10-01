import { 
  collection, 
  getDocs, 
  getDoc, 
  setDoc, 
  doc, 
  query, 
  where, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { StudentIdCard } from '../types';

const COLLECTION_NAME = 'id_cards';

/**
 * Fetch an ID card for a specific student
 */
export async function getIdCard(studentId: string): Promise<StudentIdCard | null> {
  try {
    const docSnap = await getDoc(doc(db, COLLECTION_NAME, studentId));
    if (docSnap.exists()) {
      return {
        id: docSnap.id,
        ...docSnap.data()
      } as StudentIdCard;
    }
    return null;
  } catch (error) {
    console.error('Error fetching ID card:', error);
    return null;
  }
}

/**
 * Fetch all generated ID cards
 */
export async function getAllIdCards(): Promise<Record<string, StudentIdCard>> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const result: Record<string, StudentIdCard> = {};
    snapshot.forEach(d => {
      result[d.id] = {
        id: d.id,
        ...d.data()
      } as StudentIdCard;
    });
    return result;
  } catch (error) {
    console.error('Error fetching all ID cards:', error);
    return {};
  }
}

/**
 * Save or regenerate an ID card for a student
 */
export async function saveIdCard(
  studentId: string, 
  data: Omit<StudentIdCard, 'id' | 'issuedAt'>
): Promise<void> {
  await setDoc(doc(db, COLLECTION_NAME, studentId), {
    ...data,
    issuedAt: serverTimestamp()
  }, { merge: true });
}

/**
 * Look up an ID card for public verification
 */
export async function verifyIdCard(queryStr: string): Promise<StudentIdCard | null> {
  try {
    const trimmed = queryStr.trim();
    // 1. Direct doc ID match
    const docSnap = await getDoc(doc(db, COLLECTION_NAME, trimmed));
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() } as StudentIdCard;
    }

    // 2. Query by rollNo
    const qRoll = query(collection(db, COLLECTION_NAME), where('rollNo', '==', trimmed));
    const snapRoll = await getDocs(qRoll);
    if (!snapRoll.empty) {
      const d = snapRoll.docs[0];
      return { id: d.id, ...d.data() } as StudentIdCard;
    }

    // 3. Query by studentId
    const qStudent = query(collection(db, COLLECTION_NAME), where('studentId', '==', trimmed));
    const snapStudent = await getDocs(qStudent);
    if (!snapStudent.empty) {
      const d = snapStudent.docs[0];
      return { id: d.id, ...d.data() } as StudentIdCard;
    }

    return null;
  } catch (error) {
    console.error('Error verifying ID card:', error);
    return null;
  }
}
