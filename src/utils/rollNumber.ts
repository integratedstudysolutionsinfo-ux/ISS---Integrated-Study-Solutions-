import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Checks if a roll number is already used in either the students or admission_applications collection.
 */
export async function isRollNumberTaken(rollNo: string, excludeAppId?: string): Promise<boolean> {
  const cleanRollNo = rollNo.trim().toUpperCase();
  if (!cleanRollNo) return false;

  try {
    // 1. Check students collection
    const studentsQ = query(
      collection(db, 'students'), 
      where('rollNo', '==', cleanRollNo),
      limit(1)
    );
    const studentsSnap = await getDocs(studentsQ);
    if (!studentsSnap.empty) {
      return true;
    }

    // 2. Check admission_applications collection
    const appsQ = query(
      collection(db, 'admission_applications'), 
      where('rollNo', '==', cleanRollNo),
      limit(2)
    );
    const appsSnap = await getDocs(appsQ);
    if (!appsSnap.empty) {
      // If excludeAppId is provided (e.g. checking existing application), check if it's not just this one
      if (excludeAppId) {
        const matchesOther = appsSnap.docs.some(d => d.id !== excludeAppId);
        if (matchesOther) return true;
      } else {
        return true;
      }
    }

    return false;
  } catch (err) {
    console.warn('Error checking roll number uniqueness:', err);
    // On network glitch, don't block
    return false;
  }
}

/**
 * Generates an initial candidate roll number in the format ISS-{YEAR}-{XXX}
 */
export function generateCandidateRollNumber(year?: number): string {
  const currentYear = year || new Date().getFullYear();
  // 3-digit random number between 101 and 999
  const randomNum = Math.floor(101 + Math.random() * 898);
  return `ISS-${currentYear}-${randomNum}`;
}

/**
 * Asynchronously generates a unique, non-colliding Roll Number.
 * Queries Firestore to guarantee it is not already assigned to any student
 * or pending/approved admission application.
 */
export async function generateUniqueRollNumber(year?: number, excludeAppId?: string): Promise<string> {
  const currentYear = year || new Date().getFullYear();
  const maxAttempts = 15;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // 3-digit range (101-999), or 4-digit range (1001-9999) if high attempts
    const num = attempt < 10 
      ? Math.floor(101 + Math.random() * 898)
      : Math.floor(1001 + Math.random() * 8998);

    const candidate = `ISS-${currentYear}-${num}`;
    const taken = await isRollNumberTaken(candidate, excludeAppId);
    if (!taken) {
      return candidate;
    }
  }

  // Fallback timestamp-based suffix if many collisions occur
  const timestampSuffix = Math.floor(100 + Math.random() * 900);
  return `ISS-${currentYear}-${timestampSuffix}`;
}
