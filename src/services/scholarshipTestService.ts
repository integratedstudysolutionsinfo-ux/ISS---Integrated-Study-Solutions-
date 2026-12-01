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
import { db, auth } from '../firebase';
import { CbtTest, fetchCbtTestById, fetchCbtQuestions } from './testService';

export interface ScholarshipSubmission {
  id: string;
  ownerUid: string;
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
  rollNumber?: string; // Roll number used to enter exam
}

export interface ScholarshipRegistration {
  id: string;
  trackingId?: string;
  testId: string;
  testTitle: string;
  subject?: string;
  studentName: string;
  fatherName: string;
  cnic: string;
  cleanCnic: string;
  phone: string;
  email?: string;
  gender?: string;
  dob?: string;
  address?: string;
  currentClassOrDegree?: string;
  currentInstitute?: string;
  lastExam?: string;
  obtainedMarks?: number;
  totalMarks?: number;
  percentage?: number;
  programAppliedFor?: string;
  scholarshipType?: 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent';
  householdIncome?: string;
  fatherOccupation?: string;
  fatherEmploymentStatus?: string;
  motherOccupation?: string;
  motherEmploymentStatus?: string;
  familySize?: number;
  earningMembers?: number;
  familyMembersDetails?: string;
  monthlyIncomeAmount?: number;
  monthlyExpenses?: number;
  dependentsCount?: number;
  siblingsInEducation?: number;
  housingStatus?: string;
  monthlyRent?: number;
  familyAssets?: string;
  outstandingDebts?: string;
  financialHardship?: string;
  existingFinancialSupport?: string;
  requestedScholarship?: string;
  scholarshipDuration?: string;
  reason?: string;
  achievements?: string;
  // Specific 3/4 Verification Documents
  candidateCnicDoc?: string; // 1) CNIC (Front/Back) or B-Form or Passport (Mandatory)
  parentCnicDoc?: string;    // 2) Parents CNIC (Mother/Father Front & Back) (Mandatory)
  lastExamDmcDoc?: string;   // 3) Last Exam DMC / Marksheet (Mandatory)
  incomeProofDoc?: string;   // 4) Home Income Proof (Non-mandatory)
  supportingDocumentsBase64?: string[];
  applicantPhotoUrl?: string; // base64 passport photo
  applicantUid?: string;
  rollNumber: string; // Assigned roll number
  isRollNumberPublished: boolean;
  publishedAt?: any;
  testDate: string;
  testTime?: string;
  reportingTime?: string;
  venue?: string;
  testCenter?: string;
  registrationNumber?: string;
  status?: string;
  appliedAt?: any;
  examMode?: 'ONLINE_CBT' | 'ON_CAMPUS' | 'HYBRID';
  createdAt: any;
  notes?: string;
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
  rollNumber?: string;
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
  const { testId, studentName, fatherName, cnic, rollNumber, selectedAnswers } = params;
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

  const applicant = auth.currentUser;
  if (!applicant) throw new Error('Please sign in before submitting your scholarship test.');
  const subRef = doc(collection(db, 'scholarship_submissions'));
  const newSubmission: ScholarshipSubmission = {
    id: subRef.id,
    ownerUid: applicant.uid,
    testId,
    testTitle: test.title,
    subject: test.subject,
    studentName: studentName.trim(),
    fatherName: fatherName.trim(),
    cnic: formattedCnic,
    cleanCnic: clean,
    rollNumber: (rollNumber || '').trim().toUpperCase(),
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

// ============================================================================
// SCHOLARSHIP TEST REGISTRATION & ROLL NUMBER MANAGEMENT
// ============================================================================

/**
 * Check if candidate with this CNIC has already registered for a specific test
 */
export async function checkCnicAlreadyRegistered(
  testId: string, 
  rawCnic: string
): Promise<{ registered: boolean; existingRegistration?: ScholarshipRegistration }> {
  const clean = cleanCnicDigits(rawCnic);
  if (!clean || clean.length < 5) return { registered: false };

  try {
    const q = query(
      collection(db, 'scholarship_registrations'),
      where('testId', '==', testId)
    );
    const snap = await getDocs(q);
    if (snap.empty) return { registered: false };

    const match = snap.docs.find(d => {
      const data = d.data();
      const rClean = data.cleanCnic || cleanCnicDigits(data.cnic);
      return rClean === clean;
    });

    if (match) {
      return {
        registered: true,
        existingRegistration: { id: match.id, ...match.data() } as ScholarshipRegistration
      };
    }
    return { registered: false };
  } catch (err) {
    console.error('Error checking CNIC registration:', err);
    return { registered: false };
  }
}

/**
 * Register a candidate for a scholarship test
 */
export async function createScholarshipRegistration(params: {
  testId: string;
  testTitle: string;
  subject?: string;
  studentName: string;
  fatherName: string;
  cnic: string;
  phone: string;
  email?: string;
  gender?: string;
  dob?: string;
  address?: string;
  currentClassOrDegree?: string;
  currentInstitute?: string;
  lastExam?: string;
  obtainedMarks?: number;
  totalMarks?: number;
  percentage?: number;
  programAppliedFor?: string;
  scholarshipType?: 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent';
  householdIncome?: string;
  reason?: string;
  achievements?: string;
  candidateCnicDoc?: string;
  parentCnicDoc?: string;
  lastExamDmcDoc?: string;
  incomeProofDoc?: string;
  supportingDocumentsBase64?: string[];
  applicantPhotoUrl?: string;
  testDate?: string;
  testTime?: string;
  reportingTime?: string;
  venue?: string;
  examMode?: 'ONLINE_CBT' | 'ON_CAMPUS' | 'HYBRID';
}): Promise<ScholarshipRegistration> {
  const clean = cleanCnicDigits(params.cnic);
  const formattedCnic = formatCnic(params.cnic);

  // Check duplicate
  const check = await checkCnicAlreadyRegistered(params.testId, params.cnic);
  if (check.registered) {
    throw new Error(`Candidate with CNIC (${formattedCnic}) is already registered for this test with Roll No: ${check.existingRegistration?.rollNumber || 'Pending'}.`);
  }

  const randomTrackingSuffix = Math.floor(100000 + Math.random() * 900000);
  const trackingId = `ISS-SCH-${randomTrackingSuffix}`;

  // Consolidate document list
  const docList = params.supportingDocumentsBase64 && params.supportingDocumentsBase64.length > 0
    ? params.supportingDocumentsBase64
    : [
        params.candidateCnicDoc,
        params.parentCnicDoc,
        params.lastExamDmcDoc,
        params.incomeProofDoc
      ].filter(Boolean) as string[];

  const regRef = doc(collection(db, 'scholarship_registrations'));
  const newRegistration: ScholarshipRegistration = {
    id: regRef.id,
    trackingId,
    testId: params.testId,
    testTitle: params.testTitle,
    subject: params.subject || '',
    studentName: params.studentName.trim(),
    fatherName: params.fatherName.trim(),
    cnic: formattedCnic,
    cleanCnic: clean,
    phone: params.phone.trim(),
    email: params.email?.trim() || '',
    gender: params.gender || 'MALE',
    dob: params.dob || '',
    address: params.address?.trim() || '',
    currentClassOrDegree: params.currentClassOrDegree?.trim() || '',
    currentInstitute: params.currentInstitute?.trim() || '',
    lastExam: params.lastExam || '',
    obtainedMarks: params.obtainedMarks ?? 0,
    totalMarks: params.totalMarks ?? 1100,
    percentage: params.percentage ?? 0,
    programAppliedFor: params.programAppliedFor || params.testTitle,
    scholarshipType: params.scholarshipType || 'Merit',
    householdIncome: params.householdIncome || '',
    reason: params.reason?.trim() || '',
    achievements: params.achievements?.trim() || '',
    candidateCnicDoc: params.candidateCnicDoc || '',
    parentCnicDoc: params.parentCnicDoc || '',
    lastExamDmcDoc: params.lastExamDmcDoc || '',
    incomeProofDoc: params.incomeProofDoc || '',
    supportingDocumentsBase64: docList,
    applicantPhotoUrl: params.applicantPhotoUrl || '',
    rollNumber: '', // Unassigned initially, admin will assign
    isRollNumberPublished: false,
    testDate: params.testDate || new Date().toISOString().split('T')[0],
    testTime: params.testTime || '10:00 AM PKT',
    reportingTime: params.reportingTime || '09:15 AM PKT',
    venue: params.venue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda',
    examMode: params.examMode || 'ONLINE_CBT',
    createdAt: serverTimestamp()
  };

  await setDoc(regRef, newRegistration);
  return newRegistration;
}

/**
 * Fetch all registrations (with optional testId filter)
 */
export async function fetchScholarshipRegistrations(testId?: string): Promise<ScholarshipRegistration[]> {
  try {
    const snap = await getDocs(collection(db, 'scholarship_registrations'));
    if (snap.empty) return [];

    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as ScholarshipRegistration));

    if (testId && testId !== 'ALL') {
      list = list.filter(r => r.testId === testId);
    }

    // Sort by createdAt descending (or rollNumber if assigned)
    return list.sort((a, b) => {
      const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
      const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.error('Error fetching registrations:', err);
    return [];
  }
}

/**
 * Update an individual registration (roll number, schedule, venue, status)
 */
export async function updateScholarshipRegistration(
  regId: string, 
  updates: Partial<ScholarshipRegistration>
): Promise<void> {
  const ref = doc(db, 'scholarship_registrations', regId);
  const payload: any = { ...updates };
  if (updates.isRollNumberPublished !== undefined) {
    payload.publishedAt = updates.isRollNumberPublished ? serverTimestamp() : null;
  }
  await updateDoc(ref, payload);
}

/**
 * Delete a registration
 */
export async function deleteScholarshipRegistration(regId: string): Promise<void> {
  await deleteDoc(doc(db, 'scholarship_registrations', regId));
}

/**
 * Auto-assign sequential roll numbers to all candidates for a test
 * e.g., ISS-SCH-2026-001, ISS-SCH-2026-002...
 */
export async function autoAssignSequentialRollNumbers(params: {
  testId: string;
  prefix?: string;
  startSeq?: number;
  digits?: number;
  autoPublish?: boolean;
}): Promise<{ updatedCount: number }> {
  const { 
    testId, 
    prefix = `ISS-SCH-${new Date().getFullYear()}-`, 
    startSeq = 1, 
    digits = 3,
    autoPublish = true
  } = params;

  const registrations = await fetchScholarshipRegistrations(testId);
  if (registrations.length === 0) return { updatedCount: 0 };

  // Sort earliest applicant first to get earlier roll number
  const sorted = [...registrations].sort((a, b) => {
    const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
    const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
    return timeA - timeB;
  });

  let currentSeq = startSeq;
  let updatedCount = 0;

  for (const reg of sorted) {
    const seqStr = String(currentSeq).padStart(digits, '0');
    const assignedRollNo = `${prefix}${seqStr}`;

    const updateData: Partial<ScholarshipRegistration> = {
      rollNumber: assignedRollNo,
      isRollNumberPublished: autoPublish
    };

    await updateScholarshipRegistration(reg.id, updateData);
    currentSeq++;
    updatedCount++;
  }

  return { updatedCount };
}

/**
 * Bulk publish or unpublish roll numbers
 */
export async function bulkPublishRollNumbers(
  registrationIds: string[], 
  isPublished: boolean
): Promise<void> {
  await Promise.all(
    registrationIds.map(id => updateScholarshipRegistration(id, { isRollNumberPublished: isPublished }))
  );
}

/**
 * Public Search: find published roll numbers by candidate CNIC
 */
export async function searchPublicScholarshipRollNumber(rawCnic: string): Promise<ScholarshipRegistration[]> {
  const clean = cleanCnicDigits(rawCnic);
  if (!clean || clean.length < 5) return [];

  try {
    const snap = await getDocs(collection(db, 'scholarship_registrations'));
    if (snap.empty) return [];

    const matches = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as ScholarshipRegistration))
      .filter(r => {
        // Must be published and have a non-empty roll number
        if (!r.isRollNumberPublished || !r.rollNumber) return false;
        const rClean = r.cleanCnic || cleanCnicDigits(r.cnic);
        return rClean === clean;
      });

    return matches;
  } catch (err) {
    console.error('Error searching public roll number:', err);
    return [];
  }
}

/**
 * Verify candidate roll number before entering test
 */
export async function verifyRollNumberForTest(
  testId: string, 
  rawCnic: string, 
  rollNumber: string
): Promise<{ valid: boolean; registration?: ScholarshipRegistration; message?: string }> {
  const clean = cleanCnicDigits(rawCnic);
  const targetRoll = (rollNumber || '').trim().toUpperCase();

  if (!clean || !targetRoll) {
    return { valid: false, message: 'Please provide both CNIC and official Roll Number.' };
  }

  try {
    const snap = await getDocs(
      query(collection(db, 'scholarship_registrations'), where('testId', '==', testId))
    );

    if (snap.empty) {
      return { 
        valid: false, 
        message: 'No applicant registration records found for this scholarship examination.' 
      };
    }

    const reg = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as ScholarshipRegistration))
      .find(r => {
        const rClean = r.cleanCnic || cleanCnicDigits(r.cnic);
        return rClean === clean;
      });

    if (!reg) {
      return { 
        valid: false, 
        message: 'No scholarship registration record found for this CNIC. Please submit an application form first.' 
      };
    }

    if (!reg.isRollNumberPublished || !reg.rollNumber) {
      return { 
        valid: false, 
        message: 'Your roll number has not yet been assigned or published by the administration. Please check back shortly in the Scholarship Roll Numbers section.' 
      };
    }

    if (reg.rollNumber.trim().toUpperCase() !== targetRoll) {
      return { 
        valid: false, 
        message: `The entered roll number (${targetRoll}) does not match the official roll number assigned to your CNIC (${reg.rollNumber}).` 
      };
    }

    return { valid: true, registration: reg };
  } catch (err: any) {
    console.error('Error verifying roll number:', err);
    return { valid: false, message: err.message || 'Error checking roll number verification.' };
  }
}

export const DEFAULT_ROLL_NO_INSTRUCTIONS: string[] = [
  "Print this Roll Number Slip and bring it along with your Original CNIC or B-Form to the test venue.",
  "For Online CBT Exams, access the ISS Portal, enter your CNIC and the exact Roll Number printed above.",
  "Report strictly by the reporting time. The entrance gate closes 15 minutes before exam commencement.",
  "Cellular phones, smart watches, calculators, and unauthorized material are strictly prohibited inside the hall.",
  "Candidates will be provided test paper/tablets and rough sheets inside the examination hall.",
  "Any candidate found indulging in unfair means or impersonation will be disqualified permanently.",
  "Scholarship award decisions will be announced on the ISS portal based strictly on merit."
];

/**
 * Fetch Roll Number Slip instructions from Firestore settings
 */
export async function fetchRollNoInstructions(): Promise<string[]> {
  try {
    const docRef = doc(db, 'scholarship_settings', 'roll_no_instructions');
    const snap = await getDoc(docRef);
    if (snap.exists() && Array.isArray(snap.data()?.instructions) && snap.data().instructions.length > 0) {
      return snap.data().instructions;
    }
  } catch (err) {
    console.warn('Error fetching roll number instructions:', err);
  }
  return DEFAULT_ROLL_NO_INSTRUCTIONS;
}

/**
 * Save Roll Number Slip instructions to Firestore settings
 */
export async function saveRollNoInstructions(instructions: string[]): Promise<void> {
  const docRef = doc(db, 'scholarship_settings', 'roll_no_instructions');
  await setDoc(docRef, {
    instructions: instructions.filter(i => i.trim().length > 0),
    updatedAt: serverTimestamp()
  }, { merge: true });
}

/**
 * Reset Roll Number Slip instructions back to default
 */
export async function resetRollNoInstructions(): Promise<void> {
  await saveRollNoInstructions(DEFAULT_ROLL_NO_INSTRUCTIONS);
}
