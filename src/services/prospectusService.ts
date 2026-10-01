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
import { ProspectusVersion } from '../types';

const COLLECTION_NAME = 'prospectus_versions';

export const DEFAULT_PROSPECTUSES: ProspectusVersion[] = [
  {
    id: 'sample-pros-01',
    title: '2026-27 Official Academy Prospectus',
    year: '2026-27',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    coverImageBase64: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600',
    description: 'Comprehensive curriculum guide, faculty profiles, cadet training methodology, hostel facilities, and admissions breakdown for the 2026-2027 academic session.',
    isCurrent: true,
    uploadedBy: 'Director of Admissions'
  },
  {
    id: 'sample-pros-02',
    title: '2025-26 Academic Guide & Prospectus',
    year: '2025-26',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    coverImageBase64: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=600',
    description: 'Historical archive of the 2025-26 academic year syllabus, entrance test statistics, Cadet college selections, and fee structure.',
    isCurrent: false,
    uploadedBy: 'Administration Office'
  }
];

/**
 * Fetch all prospectus versions
 */
export async function getProspectuses(): Promise<ProspectusVersion[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('year', 'desc'));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as ProspectusVersion[];
    }
    return DEFAULT_PROSPECTUSES;
  } catch (error) {
    console.warn('Note on fetching prospectuses, using default list:', error);
    try {
      const snapshot = await getDocs(collection(db, COLLECTION_NAME));
      if (!snapshot.empty) {
        const list = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as ProspectusVersion[];
        return list.sort((a, b) => b.year.localeCompare(a.year));
      }
    } catch {
      // ignore
    }
    return DEFAULT_PROSPECTUSES;
  }
}

/**
 * Fetch the current official prospectus
 */
export async function getCurrentProspectus(): Promise<ProspectusVersion | null> {
  try {
    const q = query(collection(db, COLLECTION_NAME), where('isCurrent', '==', true));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const docSnap = snapshot.docs[0];
      return {
        id: docSnap.id,
        ...docSnap.data()
      } as ProspectusVersion;
    }
    const all = await getProspectuses();
    return all.length > 0 ? all[0] : DEFAULT_PROSPECTUSES[0];
  } catch (error) {
    console.warn('Note on fetching current prospectus:', error);
    return DEFAULT_PROSPECTUSES[0];
  }
}

/**
 * Add a new prospectus. If isCurrent is true, automatically un-sets previous current.
 */
export async function addProspectus(
  data: Omit<ProspectusVersion, 'id' | 'uploadedAt'>
): Promise<string> {
  const batch = writeBatch(db);

  if (data.isCurrent) {
    const currentSnap = await getDocs(query(collection(db, COLLECTION_NAME), where('isCurrent', '==', true)));
    currentSnap.forEach(d => {
      batch.update(d.ref, { isCurrent: false });
    });
  }

  const newDocRef = doc(collection(db, COLLECTION_NAME));
  batch.set(newDocRef, {
    ...data,
    uploadedAt: serverTimestamp()
  });

  await batch.commit();
  return newDocRef.id;
}

/**
 * Set a specific prospectus as current
 */
export async function setCurrentProspectus(id: string): Promise<void> {
  const batch = writeBatch(db);
  const snap = await getDocs(collection(db, COLLECTION_NAME));

  snap.forEach(d => {
    if (d.id === id) {
      batch.update(d.ref, { isCurrent: true });
    } else if (d.data().isCurrent) {
      batch.update(d.ref, { isCurrent: false });
    }
  });

  await batch.commit();
}

/**
 * Delete a prospectus
 */
export async function deleteProspectus(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}

/**
 * Seed initial sample prospectus versions for testing
 */
export async function seedInitialProspectus(): Promise<void> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    if (snapshot.empty) {
      await addDoc(collection(db, COLLECTION_NAME), {
        title: '2026-27 Official Academy Prospectus',
        year: '2026-27',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        coverImageBase64: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600',
        description: 'Comprehensive curriculum guide, faculty profiles, cadet training methodology, hostel facilities, and admissions breakdown for the 2026-2027 academic session.',
        isCurrent: true,
        uploadedBy: 'Director of Admissions',
        uploadedAt: serverTimestamp()
      });
    }
  } catch (error) {
    // Non-fatal
  }
}
