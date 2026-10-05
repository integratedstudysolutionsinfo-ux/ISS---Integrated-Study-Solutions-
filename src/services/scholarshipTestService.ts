import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { CbtTest, fetchCbtTestById, fetchCbtQuestions } from './testService';

export interface ScholarshipSubmission {
  id: string;
  testId: string;
  testTitle: string;
  subject?: string;
  studentName: string;
  fatherName: string;
  cnic: string; // Standard format XXXXX-XXXXXXX-X
  cleanCnic: string; // digits only for easy matching
  score: number;
  totalMarks: number;
  percentage: number;
  passingPercentage: number;
  isPassed: boolean;
  correctAnswers: number;
  incorrectAnswers: number;
  skippedAnswers: number;
  submittedAt: any;
  monthYear: string; // e.g. "2026-10"
  isPublished: boolean;
  publishedAt?: any;
  // Scholarship Decision Fields
  scholarshipDecision?: 'PENDING' | 'SELECTED' | 'REJECTED';
  awardPercentage?: number; // e.g. 100, 75, 50, 25
  awardNotes?: string;
  decisionUpdatedAt?: any;
}

/**
 * Format CNIC to XXXXX-XXXXXXX-X
 */
export function formatCnic(val: string): string {
  const digits = val.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12, 13)}`;
}

export function cleanCnicDigits(val: string): string {
  return (val || '').replace(/\D/g, '');
}

/**
 * Fetch all tests flagged as Scholarship Tests and status PUBLISHED
 */
export async function fetchPublicScholarshipTests(): Promise<CbtTest[]> {
  try {
    const q = query(
      collection(db, 'tests'),
      where('status', '==', 'PUBLISHED')
    );
    const snap = await getDocs(q);
    if (snap.empty) return [];

    const tests = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as CbtTest))
      .filter(t => t.isScholarshipTest === true);

    return tests.sort((a, b) => {
      const dateA = new Date(a.testDate || 0).getTime();
      const dateB = new Date(b.testDate || 0).getTime();
      return dateB - dateA;
    });
  } catch (err) {
    console.error('Error fetching public scholarship tests:', err);
    return [];
  }
}

/**
 * Check if a candidate with this CNIC has already taken this scholarship test
 */
export async function checkCnicAlreadyAttempted(testId: string, rawCnic: string): Promise<{ attempted: boolean; existingSubmission?: ScholarshipSubmission }> {
  const clean = cleanCnicDigits(rawCnic);
  if (!clean || clean.length < 5) return { attempted: false };

  try {
    const q = query(
      collection(db, 'scholarship_submissions'),
      where('testId', '==', testId)
    );
    const snap = await getDocs(q);
    if (snap.empty) return { attempted: false };

    const match = snap.docs.find(d => {
      const data = d.data();
      const subClean = data.cleanCnic || cleanCnicDigits(data.cnic);
      return subClean === clean;
    });

    if (match) {
      return { 
        attempted: true, 
        existingSubmission: { id: match.id, ...match.data() } as ScholarshipSubmission 
      };
    }

    return { attempted: false };
  } catch (err) {
    console.error('Error checking CNIC attempt:', err);
    return { attempted: false };
  }
}

/**
 * Submit Scholarship Test
 * Calculates score, records submission, enforces single attempt
 */
export async function submitScholarshipExam(params: {
  testId: string;
  studentName: string;
  fatherName: string;
  cnic: string;
  selectedAnswers: { [questionId: string]: number }; // questionId -> selectedIndex
}): Promise<{
  success: boolean;
  score: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  passingPercentage: number;
  submissionId?: string;
  message?: string;
}> {
  const { testId, studentName, fatherName, cnic, selectedAnswers } = params;
  const clean = cleanCnicDigits(cnic);
  const formattedCnic = formatCnic(cnic);

  // 1. Double check attempt
  const attemptCheck = await checkCnicAlreadyAttempted(testId, cnic);
  if (attemptCheck.attempted) {
    throw new Error(`This CNIC (${formattedCnic}) has already completed this scholarship test.`);
  }

  // 2. Fetch test and questions
  const test = await fetchCbtTestById(testId);
  if (!test) {
    throw new Error('Test not found.');
  }

  const questions = await fetchCbtQuestions(testId);
  if (!questions || questions.length === 0) {
    throw new Error('No questions found for this test.');
  }

  const marksPerQ = test.marksPerQuestion || (test.totalMarks / questions.length) || 1;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;

  questions.forEach(q => {
    const qId = q.id || '';
    const selected = selectedAnswers[qId];
    if (selected === undefined || selected === -1) {
      skippedCount++;
    } else if (selected === q.correctOptionIndex) {
      correctCount++;
    } else {
      incorrectCount++;
    }
  });

  const totalCalculatedMarks = questions.length * marksPerQ;
  const obtainedScore = Math.round(correctCount * marksPerQ);
  const percentage = totalCalculatedMarks > 0 
    ? Math.round((obtainedScore / totalCalculatedMarks) * 100) 
    : 0;

  const passingThreshold = test.passingPercentage !== undefined ? test.passingPercentage : 50;
  const isPassed = percentage >= passingThreshold;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const monthYear = `${year}-${month}`; // e.g. "2026-10"

  const subRef = doc(collection(db, 'scholarship_submissions'));
  const newSubmission: ScholarshipSubmission = {
    id: subRef.id,
    testId,
    testTitle: test.title,
    subject: test.subject,
    studentName: studentName.trim(),
    fatherName: fatherName.trim(),
    cnic: formattedCnic,
    cleanCnic: clean,
    score: obtainedScore,
    totalMarks: totalCalculatedMarks,
    percentage,
    passingPercentage: passingThreshold,
    isPassed,
    correctAnswers: correctCount,
    incorrectAnswers: incorrectCount,
    skippedAnswers: skippedCount,
    submittedAt: serverTimestamp(),
    monthYear,
    isPublished: false, // Admin must publish it to public search
    scholarshipDecision: 'PENDING',
    awardPercentage: 0,
    awardNotes: ''
  };

  await setDoc(subRef, newSubmission);

  return {
    success: true,
    score: obtainedScore,
    totalMarks: totalCalculatedMarks,
    percentage,
    isPassed,
    passingPercentage: passingThreshold,
    submissionId: subRef.id
  };
}

/**
 * Fetch all scholarship test submissions for Admin Dashboard
 */
export async function fetchScholarshipSubmissions(filters?: {
  testId?: string;
  monthYear?: string;
  status?: 'ALL' | 'PASS' | 'FAIL';
  search?: string;
}): Promise<ScholarshipSubmission[]> {
  try {
    const snap = await getDocs(collection(db, 'scholarship_submissions'));
    if (snap.empty) return [];

    let results = snap.docs.map(d => ({ id: d.id, ...d.data() } as ScholarshipSubmission));

    if (filters?.testId && filters.testId !== 'ALL') {
      results = results.filter(r => r.testId === filters.testId);
    }
    if (filters?.monthYear && filters.monthYear !== 'ALL') {
      results = results.filter(r => r.monthYear === filters.monthYear);
    }
    if (filters?.status && filters.status !== 'ALL') {
      const wantPass = filters.status === 'PASS';
      results = results.filter(r => r.isPassed === wantPass);
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      const cleanQ = cleanCnicDigits(q);
      results = results.filter(r => 
        r.studentName?.toLowerCase().includes(q) ||
        r.fatherName?.toLowerCase().includes(q) ||
        r.cnic?.includes(q) ||
        (cleanQ && r.cleanCnic?.includes(cleanQ))
      );
    }

    // Sort newest submission first
    return results.sort((a, b) => {
      const timeA = a.submittedAt?.toDate ? a.submittedAt.toDate().getTime() : 0;
      const timeB = b.submittedAt?.toDate ? b.submittedAt.toDate().getTime() : 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.error('Error fetching scholarship submissions:', err);
    return [];
  }
}

/**
 * Toggle or set published status for a submission
 */
export async function setSubmissionPublishedStatus(submissionId: string, isPublished: boolean): Promise<void> {
  const ref = doc(db, 'scholarship_submissions', submissionId);
  await updateDoc(ref, {
    isPublished,
    publishedAt: isPublished ? serverTimestamp() : null
  });
}

/**
 * Bulk set published status for multiple submissions
 */
export async function bulkSetSubmissionsPublished(submissionIds: string[], isPublished: boolean): Promise<void> {
  await Promise.all(
    submissionIds.map(id => setSubmissionPublishedStatus(id, isPublished))
  );
}

/**
 * Delete a scholarship submission
 */
export async function deleteScholarshipSubmission(submissionId: string): Promise<void> {
  await deleteDoc(doc(db, 'scholarship_submissions', submissionId));
}

/**
 * Public Search: Find published scholarship results by CNIC and optional Month/Year
 */
export async function searchPublicScholarshipResults(rawCnic: string, monthYear?: string): Promise<ScholarshipSubmission[]> {
  const clean = cleanCnicDigits(rawCnic);
  if (!clean || clean.length < 5) return [];

  try {
    const snap = await getDocs(collection(db, 'scholarship_submissions'));
    if (snap.empty) return [];

    let results = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as ScholarshipSubmission))
      .filter(r => r.isPublished === true); // ONLY published results

    results = results.filter(r => {
      const rClean = r.cleanCnic || cleanCnicDigits(r.cnic);
      return rClean === clean;
    });

    if (monthYear && monthYear !== 'ALL') {
      results = results.filter(r => r.monthYear === monthYear);
    }

    return results;
  } catch (err) {
    console.error('Error searching public scholarship results:', err);
    return [];
  }
}

/**
 * Get distinct available month/years from published submissions
 */
export async function fetchAvailableResultMonths(): Promise<string[]> {
  try {
    const snap = await getDocs(collection(db, 'scholarship_submissions'));
    if (snap.empty) return [];

    const months = new Set<string>();
    snap.docs.forEach(d => {
      const data = d.data();
      if (data.isPublished && data.monthYear) {
        months.add(data.monthYear);
      }
    });

    return Array.from(months).sort().reverse();
  } catch (err) {
    return [];
  }
}

/**
 * Update Admin Scholarship Decision (Selected / Rejected with Award %)
 */
export async function updateScholarshipAwardDecision(
  submissionId: string,
  params: {
    scholarshipDecision: 'PENDING' | 'SELECTED' | 'REJECTED';
    awardPercentage?: number;
    awardNotes?: string;
  }
): Promise<void> {
  const ref = doc(db, 'scholarship_submissions', submissionId);
  await updateDoc(ref, {
    scholarshipDecision: params.scholarshipDecision,
    awardPercentage: params.scholarshipDecision === 'SELECTED' ? (Number(params.awardPercentage) || 0) : 0,
    awardNotes: params.awardNotes || '',
    decisionUpdatedAt: serverTimestamp()
  });
}

/**
 * Bulk update scholarship decisions for multiple candidates
 */
export async function bulkUpdateScholarshipAwardDecisions(
  submissionIds: string[],
  params: {
    scholarshipDecision: 'PENDING' | 'SELECTED' | 'REJECTED';
    awardPercentage?: number;
    awardNotes?: string;
  }
): Promise<void> {
  await Promise.all(
    submissionIds.map(id => updateScholarshipAwardDecision(id, params))
  );
}
