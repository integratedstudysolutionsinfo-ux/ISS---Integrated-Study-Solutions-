import { 
  collection, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc,
  deleteDoc,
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
 * Fetch all generated ID cards as a record map indexed by studentId or docId
 */
export async function getAllIdCards(): Promise<Record<string, StudentIdCard>> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const result: Record<string, StudentIdCard> = {};
    snapshot.forEach(d => {
      const data = { id: d.id, ...d.data() } as StudentIdCard;
      result[d.id] = data;
      if (data.studentId) {
        result[data.studentId] = data;
      }
      if (data.rollNo) {
        result[data.rollNo] = data;
      }
    });
    return result;
  } catch (error) {
    console.error('Error fetching all ID cards:', error);
    return {};
  }
}

/**
 * Fetch all generated ID cards as a flat list
 */
export async function getAllIdCardsList(): Promise<StudentIdCard[]> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const list: StudentIdCard[] = [];
    snapshot.forEach(d => {
      list.push({ id: d.id, ...d.data() } as StudentIdCard);
    });
    return list;
  } catch (error) {
    console.error('Error fetching ID cards list:', error);
    return [];
  }
}

/**
 * Save or regenerate an ID card for a student
 */
export async function saveIdCard(
  studentIdOrCardId: string, 
  data: Partial<StudentIdCard>
): Promise<void> {
  const cleanId = studentIdOrCardId.trim();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
  const qrCode = data.qrCodeData || `${origin}/verify/${data.rollNo || cleanId}`;

  await setDoc(doc(db, COLLECTION_NAME, cleanId), {
    ...data,
    qrCodeData: qrCode,
    isActive: data.isActive !== undefined ? data.isActive : true,
    isRevoked: data.isRevoked || false,
    issuedAt: data.issuedAt || serverTimestamp()
  }, { merge: true });
}

/**
 * Issue / Create a brand new ID Card
 */
export async function createIdCard(
  data: Omit<StudentIdCard, 'id' | 'issuedAt'> & { customCardId?: string }
): Promise<string> {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
  const cardId = (data.customCardId || data.studentId || data.rollNo || `ID-${Date.now()}`).trim();
  const qrCode = data.qrCodeData || `${origin}/verify/${data.rollNo || cardId}`;

  await setDoc(doc(db, COLLECTION_NAME, cardId), {
    ...data,
    qrCodeData: qrCode,
    isActive: data.isActive !== undefined ? data.isActive : true,
    isRevoked: false,
    issuedAt: serverTimestamp()
  });

  return cardId;
}

/**
 * Update an existing ID card
 */
export async function updateIdCard(
  cardId: string, 
  updates: Partial<StudentIdCard>
): Promise<void> {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
  const dataToUpdate: any = { ...updates };
  if (updates.rollNo && !updates.qrCodeData) {
    dataToUpdate.qrCodeData = `${origin}/verify/${updates.rollNo}`;
  }
  
  await setDoc(doc(db, COLLECTION_NAME, cardId.trim()), dataToUpdate, { merge: true });
}

/**
 * Revoke an ID card
 */
export async function revokeIdCard(
  cardId: string, 
  reason: string = 'Administrative Revocation'
): Promise<void> {
  await updateDoc(doc(db, COLLECTION_NAME, cardId.trim()), {
    isActive: false,
    isRevoked: true,
    revokedReason: reason,
    revokedAt: serverTimestamp()
  });
}

/**
 * Reinstate / Reactivate a revoked ID card
 */
export async function reinstateIdCard(cardId: string): Promise<void> {
  await updateDoc(doc(db, COLLECTION_NAME, cardId.trim()), {
    isActive: true,
    isRevoked: false,
    revokedReason: '',
    revokedAt: null
  });
}

/**
 * Delete an ID card
 */
export async function deleteIdCard(cardId: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, cardId.trim()));
}

/**
 * Look up an ID card for public verification
 */
export async function verifyIdCard(queryStr: string): Promise<StudentIdCard | null> {
  try {
    const trimmed = queryStr.trim();
    if (!trimmed) return null;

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
