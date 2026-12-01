import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ScholarshipApplication } from '../types';

const COLLECTION_NAME = 'scholarship_applications';

/**
 * Submit a new scholarship application from the public portal
 */
export async function submitScholarshipApplication(
  data: Omit<ScholarshipApplication, 'id' | 'status' | 'reviewerNotes' | 'reviewedBy' | 'reviewedAt' | 'createdAt'>
): Promise<string> {
  const applicant = auth.currentUser;
  if (!applicant) throw new Error('Please sign in before submitting a scholarship application.');
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...data,
    ownerUid: applicant.uid,
    status: 'pending',
    reviewerNotes: '',
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

/**
 * Fetch all scholarship applications for the admin dashboard
 */
export async function getScholarshipApplications(): Promise<ScholarshipApplication[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as ScholarshipApplication[];
  } catch (error) {
    console.error('Error fetching scholarship applications:', error);
    // Fallback if index not ready
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    return snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as ScholarshipApplication[];
  }
}

/**
 * Get single scholarship application by ID
 */
export async function getScholarshipApplicationById(id: string): Promise<ScholarshipApplication | null> {
  const docSnap = await getDoc(doc(db, COLLECTION_NAME, id));
  if (!docSnap.exists()) return null;
  return {
    id: docSnap.id,
    ...docSnap.data()
  } as ScholarshipApplication;
}

/**
 * Update scholarship application status and review notes
 */
export async function updateScholarshipStatus(
  id: string,
  status: 'pending' | 'under_review' | 'approved' | 'rejected',
  reviewerNotes: string,
  reviewedBy: string
): Promise<void> {
  await updateDoc(doc(db, COLLECTION_NAME, id), {
    status,
    reviewerNotes: reviewerNotes || '',
    reviewedBy: reviewedBy || 'Admin',
    reviewedAt: serverTimestamp()
  });
}

/**
 * Delete a scholarship application
 */
export async function deleteScholarshipApplication(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
