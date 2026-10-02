import { 
  collection, 
  getDocs, 
  addDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  getDoc 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Certificate } from '../types';

const COLLECTION_NAME = 'certificates';

export const DEFAULT_CERTIFICATE: Certificate = {
  id: 'sample-cert-01',
  studentId: 'sample-student-01',
  studentName: 'Zainab Fatima',
  rollNo: 'ISS-2026-104',
  certificateType: 'Merit',
  title: 'Certificate of Academic Excellence',
  description: 'For demonstrating exceptional dedication, intellectual rigor, and attaining 1st Position in the Central Cadet College Entrance Evaluation series.',
  issuedBy: 'Niaz Muhammad (Director)',
  certificateNumber: 'ISS-CERT-2026-0001',
  qrCodeData: 'https://iss.edu.pk/verify/ISS-CERT-2026-0001'
};

/**
 * Generate a sequential or unique certificate number: ISS-CERT-YYYY-XXXX
 */
export async function generateCertificateNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const count = snapshot.size + 1;
    const padded = String(count).padStart(4, '0');
    let candidate = `ISS-CERT-${currentYear}-${padded}`;

    // Verify uniqueness
    const checkQuery = query(collection(db, COLLECTION_NAME), where('certificateNumber', '==', candidate));
    const checkSnap = await getDocs(checkQuery);
    if (!checkSnap.empty) {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      candidate = `ISS-CERT-${currentYear}-${randomSuffix}`;
    }
    return candidate;
  } catch (error) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `ISS-CERT-${currentYear}-${randomSuffix}`;
  }
}

/**
 * Issue a new certificate and store in Firestore
 */
export async function issueCertificate(
  data: Omit<Certificate, 'id' | 'certificateNumber' | 'qrCodeData' | 'issuedAt'>
): Promise<{ id: string; certificateNumber: string; qrCodeData: string }> {
  const certificateNumber = await generateCertificateNumber();
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
  const qrCodeData = `${origin}/verify/${certificateNumber}`;

  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...data,
    certificateNumber,
    qrCodeData,
    issuedAt: serverTimestamp()
  });

  return {
    id: docRef.id,
    certificateNumber,
    qrCodeData
  };
}

/**
 * Fetch all certificates
 */
export async function getCertificates(): Promise<Certificate[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('issuedAt', 'desc'));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      })) as Certificate[];
    }
    return [DEFAULT_CERTIFICATE];
  } catch (error) {
    console.warn('Note on fetching certificates, returning fallback list:', error);
    try {
      const snapshot = await getDocs(collection(db, COLLECTION_NAME));
      if (!snapshot.empty) {
        return snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })) as Certificate[];
      }
    } catch {
      // ignore
    }
    return [DEFAULT_CERTIFICATE];
  }
}

/**
 * Get certificate by ID
 */
export async function getCertificateById(id: string): Promise<Certificate | null> {
  try {
    const docSnap = await getDoc(doc(db, COLLECTION_NAME, id));
    if (!docSnap.exists()) return null;
    return { id: docSnap.id, ...docSnap.data() } as Certificate;
  } catch {
    return null;
  }
}

/**
 * Public Verification function: Query certificate by certificateNumber
 */
export async function verifyCertificateById(certificateId: string): Promise<Certificate | null> {
  const cleanId = (certificateId || '').trim().toUpperCase();
  if (!cleanId) return null;

  try {
    const q = query(
      collection(db, 'certificates'),
      where('certificateNumber', '==', cleanId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const d = snap.docs[0];
      return { id: d.id, ...d.data() } as Certificate;
    }

    // Roll number fallback
    const qRoll = query(
      collection(db, 'certificates'),
      where('rollNo', '==', cleanId)
    );
    const snapRoll = await getDocs(qRoll);
    if (!snapRoll.empty) {
      const d = snapRoll.docs[0];
      return { id: d.id, ...d.data() } as Certificate;
    }

    // Direct doc ID fallback
    const directSnap = await getDoc(doc(db, COLLECTION_NAME, cleanId));
    if (directSnap.exists()) {
      return { id: directSnap.id, ...directSnap.data() } as Certificate;
    }

    // Default sample fallback for offline / mock testing
    if (cleanId === DEFAULT_CERTIFICATE.certificateNumber.toUpperCase() || cleanId === 'ISS-CERT-2026-0001') {
      return DEFAULT_CERTIFICATE;
    }

    return null;
  } catch (error) {
    console.error('Error in verifyCertificateById:', error);
    if (cleanId === DEFAULT_CERTIFICATE.certificateNumber.toUpperCase() || cleanId === 'ISS-CERT-2026-0001') {
      return DEFAULT_CERTIFICATE;
    }
    return null;
  }
}

/**
 * Verify / Lookup certificate by certificate number or ID
 */
export async function verifyCertificate(queryStr: string): Promise<Certificate | null> {
  return verifyCertificateById(queryStr);
}

/**
 * Delete certificate
 */
export async function deleteCertificate(id: string): Promise<void> {
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}

/**
 * Seed initial sample certificate for testing
 */
export async function seedInitialCertificate(): Promise<void> {
  try {
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    if (snapshot.empty) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
      const certNo = 'ISS-CERT-2026-0001';
      await addDoc(collection(db, COLLECTION_NAME), {
        studentId: 'sample-student-01',
        studentName: 'Zainab Fatima',
        rollNo: 'ISS-2026-104',
        certificateType: 'Merit',
        title: 'Certificate of Academic Excellence',
        description: 'For demonstrating exceptional dedication, intellectual rigor, and attaining 1st Position in the Central Cadet College Entrance Evaluation series.',
        issuedBy: 'Niaz Muhammad (Director)',
        certificateNumber: certNo,
        qrCodeData: `${origin}/verify/${certNo}`,
        issuedAt: serverTimestamp()
      });
    }
  } catch (error) {
    // Non-fatal
  }
}
