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
  documentId, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { calculateAttendanceStatsFromRecords, AttendanceRecord } from './attendanceService';
import { StudentProfile } from './studentService';

export interface ExamSubjectSchedule {
  id: string;
  subjectName: string;
  examDate: string;
  startTime: string;
  endTime: string;
  roomNo?: string;
  maxMarks?: number;
}

export interface InstitutionalExam {
  id: string;
  title: string; // e.g. "Midterm Examination Spring 2026"
  sessionTerm: 'Midterm' | 'Final Term' | 'Monthly Assessment' | 'Cadet Mock Series' | 'Special Exam';
  academicYear: string; // e.g. "2026-2027"
  targetPrograms: string[]; // Program names or IDs e.g. ["Cadet College Wing", "Matric Science"]
  targetBatches: string[]; // e.g. ["Morning Batch 2026", "Cadet Prep Alpha"]
  startDate: string;
  endDate: string;
  reportingTime: string;
  venue: string;
  minAttendanceThreshold: number; // e.g. 75
  requireFeeClearance: boolean; // default true
  subjects: ExamSubjectSchedule[];
  instructions: string[];
  isPublished: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface InstitutionalAdmitCard {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentDocId?: string;
  userId?: string;
  rollNo: string; // Institutional Exam Roll No e.g. "ISS-EXAM-2026-001"
  studentName: string;
  fatherName: string;
  cnic: string;
  photoUrl?: string;
  programName: string;
  batchName: string;
  
  // Real-time Eligibility Metrics
  attendancePercentage: number;
  totalPresentSessions: number;
  totalMarkedSessions: number;
  isAttendanceEligible: boolean;
  
  totalFee: number;
  paidAmount: number;
  feeBalance: number;
  isFeeCleared: boolean;
  
  // Final Decision State
  eligibilityStatus: 'ELIGIBLE' | 'LOCKED_FEES' | 'LOCKED_ATTENDANCE' | 'ADMIN_WAIVED';
  waiverReason?: string;
  waivedBy?: string;
  waivedAt?: string;
  
  isPublished: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export const DEFAULT_EXAM_INSTRUCTIONS: string[] = [
  "Candidates must bring this official printed Admit Card and Academy Student ID Card / CNIC to the exam hall.",
  "Report to the assigned examination room at least 20 minutes prior to the scheduled paper commencement.",
  "Mobile phones, smartwatches, programmable calculators, and unauthorized materials are strictly forbidden inside the hall.",
  "Candidates arriving 15 minutes after paper start time will not be permitted to enter the examination venue.",
  "Admit card is valid only with fee clearance and verified attendance record. Mutilated cards are not acceptable.",
  "Any candidate caught using unfair means will be disqualified from all subsequent examinations and disciplinary action initiated."
];

/**
 * Fetch all institutional exams for Admin
 */
export async function fetchInstitutionalExams(): Promise<InstitutionalExam[]> {
  try {
    const snap = await getDocs(collection(db, 'institutional_exams'));
    if (snap.empty) {
      return getDemoExams();
    }
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as InstitutionalExam))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    console.warn('Error fetching institutional exams:', err);
    return getDemoExams();
  }
}

/**
 * Fetch a single exam by ID
 */
export async function fetchInstitutionalExamById(id: string): Promise<InstitutionalExam | null> {
  try {
    const snap = await getDoc(doc(db, 'institutional_exams', id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as InstitutionalExam;
    }
    const demo = getDemoExams().find(e => e.id === id);
    return demo || getDemoExams()[0] || null;
  } catch (err) {
    console.warn('Notice in fetchInstitutionalExamById, falling back to local session:', err);
    const demo = getDemoExams().find(e => e.id === id);
    return demo || getDemoExams()[0] || null;
  }
}

/**
 * Save (create or update) an institutional exam
 */
export async function saveInstitutionalExam(exam: Partial<InstitutionalExam>): Promise<string> {
  const id = exam.id || `exam-${Date.now()}`;
  const ref = doc(db, 'institutional_exams', id);

  const payload = {
    id,
    title: (exam.title || 'Institutional Examination').trim(),
    sessionTerm: exam.sessionTerm || 'Midterm',
    academicYear: exam.academicYear || '2026-2027',
    targetPrograms: exam.targetPrograms || ['Cadet College Wing', 'Matric Science', 'F.Sc Pre-Medical'],
    targetBatches: exam.targetBatches || ['All Batches'],
    startDate: exam.startDate || new Date().toISOString().split('T')[0],
    endDate: exam.endDate || new Date().toISOString().split('T')[0],
    reportingTime: exam.reportingTime || '08:30 AM PKT',
    venue: exam.venue || 'ISS Main Academic Block, Yousaf Plaza, Mardan Road, Charsadda',
    minAttendanceThreshold: Number(exam.minAttendanceThreshold) || 75,
    requireFeeClearance: exam.requireFeeClearance !== false,
    subjects: exam.subjects || [
      { id: 'sub-1', subjectName: 'English & Composition', examDate: '2026-10-20', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
      { id: 'sub-2', subjectName: 'Mathematics / Intelligence', examDate: '2026-10-22', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
      { id: 'sub-3', subjectName: 'General Science & Physics', examDate: '2026-10-24', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall B', maxMarks: 100 }
    ],
    instructions: exam.instructions && exam.instructions.length > 0 ? exam.instructions : DEFAULT_EXAM_INSTRUCTIONS,
    isPublished: exam.isPublished !== undefined ? exam.isPublished : true,
    updatedAt: serverTimestamp(),
    ...(!exam.id ? { createdAt: serverTimestamp() } : {})
  };

  await setDoc(ref, payload, { merge: true });
  return id;
}

/**
 * Delete an institutional exam and its admit cards
 */
export async function deleteInstitutionalExam(examId: string): Promise<void> {
  await deleteDoc(doc(db, 'institutional_exams', examId));
  
  // Cleanup associated admit cards
  try {
    const q = query(collection(db, 'institutional_admit_cards'), where('examId', '==', examId));
    const snap = await getDocs(q);
    const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deletePromises);
  } catch (err) {
    console.warn('Cleanup admit cards notice:', err);
  }
}

/**
 * Generate or Synchronize Admit Cards for enrolled students for a specific exam
 */
export async function generateAdmitCardsForExam(
  examId: string, 
  options: { 
    rollPrefix?: string; 
    startSeq?: number; 
    autoPublish?: boolean; 
  } = {}
): Promise<{ totalProcessed: number; eligibleCount: number; lockedFeeCount: number; lockedAttendanceCount: number }> {
  const exam = await fetchInstitutionalExamById(examId);
  if (!exam) throw new Error('Exam session not found.');

  const rollPrefix = options.rollPrefix || `ISS-${exam.sessionTerm.toUpperCase().slice(0, 3)}-${new Date().getFullYear()}-`;
  let currentSeq = options.startSeq || 101;
  const autoPublish = options.autoPublish !== undefined ? options.autoPublish : true;

  // 1. Fetch all registered students
  let students: StudentProfile[] = [];
  try {
    const snap = await getDocs(collection(db, 'students'));
    students = snap.docs.map(d => ({ id: d.id, ...d.data() } as StudentProfile));
  } catch (err) {
    console.warn('Error fetching students:', err);
  }

  // Fallback demo students if database is empty
  if (students.length === 0) {
    students = getDemoStudents();
  }

  // Filter students matching target program/batches if specified
  let filteredStudents = students.filter(s => {
    if (!exam.targetPrograms || exam.targetPrograms.length === 0 || exam.targetPrograms.includes('All Programs')) return true;
    const prog = s.enrolledProgram || s.courseTitle || s.batch || '';
    return exam.targetPrograms.some(tp => prog.toLowerCase().includes(tp.toLowerCase()) || tp === 'All Programs');
  });

  if (filteredStudents.length === 0) {
    filteredStudents = students;
  }

  let eligibleCount = 0;
  let lockedFeeCount = 0;
  let lockedAttendanceCount = 0;

  // Resolve IDs once and fetch records in bounded batches instead of per student.
  const uniqueStudentIds = [...new Set(filteredStudents.map((student, index) =>
    student.studentId || student.rollNo || student.id || `STU-${currentSeq + index}`
  ))];
  const attendanceByStudent = new Map<string, AttendanceRecord[]>();
  const invoicesByStudent = new Map<string, any[]>();
  const paymentsByStudent = new Map<string, any[]>();
  const existingCardsById = new Map<string, any>();

  for (let i = 0; i < uniqueStudentIds.length; i += 30) {
    const ids = uniqueStudentIds.slice(i, i + 30);
    try {
      const snap = await getDocs(query(collection(db, 'attendance_records'), where('studentId', 'in', ids)));
      snap.docs.forEach(d => {
        const record = { id: d.id, ...d.data() } as AttendanceRecord;
        const list = attendanceByStudent.get(record.studentId) || [];
        list.push(record);
        attendanceByStudent.set(record.studentId, list);
      });
    } catch (error) {
      console.error('Batched attendance lookup failed; aborting admit-card generation to avoid incorrect eligibility:', error);
      throw new Error('Attendance records could not be verified. No admit cards were generated. Please retry when database access is restored.');
    }
    try {
      const [invoiceSnap, paymentSnap] = await Promise.all([
        getDocs(query(collection(db, 'invoices'), where('studentId', 'in', ids))),
        getDocs(query(collection(db, 'payments'), where('studentId', 'in', ids)))
      ]);
      invoiceSnap.docs.forEach(d => {
        const data = d.data();
        const list = invoicesByStudent.get(String(data.studentId)) || [];
        list.push(data);
        invoicesByStudent.set(String(data.studentId), list);
      });
      paymentSnap.docs.forEach(d => {
        const data = d.data();
        const list = paymentsByStudent.get(String(data.studentId)) || [];
        list.push(data);
        paymentsByStudent.set(String(data.studentId), list);
      });
    } catch (error) {
      console.error('Batched fee lookup failed; aborting admit-card generation to avoid incorrect fee clearance:', error);
      throw new Error('Student invoices and payments could not be verified. No admit cards were generated. Please retry when database access is restored.');
    }
  }

  try {
    const expectedCardIds = uniqueStudentIds.map(studentId =>
      `${examId}_${studentId.replace(/[^a-zA-Z0-9]/g, '_')}`
    );
    for (let i = 0; i < expectedCardIds.length; i += 30) {
      const ids = expectedCardIds.slice(i, i + 30);
      if (!ids.length) continue;
      const existingSnap = await getDocs(query(
        collection(db, 'institutional_admit_cards'),
        where(documentId(), 'in', ids)
      ));
      existingSnap.docs.forEach(d => existingCardsById.set(d.id, d.data()));
    }
  } catch (error) {
    console.error('Existing admit-card lookup failed; aborting to preserve existing roll numbers and waivers:', error);
    throw new Error('Existing admit cards could not be verified. No admit cards were changed. Please retry when database access is restored.');
  }

  for (const student of filteredStudents) {
    const sId = student.studentId || student.rollNo || student.id || `STU-${currentSeq}`;

    let attPercentage = 85;
    let presentSessions = 17;
    let totalSessions = 20;
    const attStats = calculateAttendanceStatsFromRecords(attendanceByStudent.get(sId) || []);
    if (attStats.totalDays > 0) {
      attPercentage = attStats.percentage;
      presentSessions = attStats.presentDays;
      totalSessions = attStats.totalDays;
    }

    const studentInvoices = invoicesByStudent.get(sId) || [];
    const studentPayments = paymentsByStudent.get(sId) || [];
    let totalFee = 0;
    let paidAmount = 0;
    studentInvoices.forEach(data => { totalFee += Number(data.totalAmount || data.amount || 0); });
    studentPayments.forEach(data => { paidAmount += Number(data.amountPaid || data.amount || 0); });
    if (totalFee <= 0) totalFee = 45000;
    const feeBalance = Math.max(0, totalFee - paidAmount);

    const isAttEligible = attPercentage >= exam.minAttendanceThreshold;
    const isFeeCleared = exam.requireFeeClearance ? feeBalance <= 0 : true;

    let eligibilityStatus: 'ELIGIBLE' | 'LOCKED_FEES' | 'LOCKED_ATTENDANCE' | 'ADMIN_WAIVED' = 'ELIGIBLE';

    if (!isFeeCleared) {
      eligibilityStatus = 'LOCKED_FEES';
      lockedFeeCount++;
    } else if (!isAttEligible) {
      eligibilityStatus = 'LOCKED_ATTENDANCE';
      lockedAttendanceCount++;
    } else {
      eligibleCount++;
    }

    // Existing admit card check to retain custom rollNo or waivers
    const admitCardDocId = `${examId}_${sId.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const cardRef = doc(db, 'institutional_admit_cards', admitCardDocId);
    const existingData: any = existingCardsById.get(admitCardDocId) || {};

    const assignedRollNo = existingData.rollNo || `${rollPrefix}${String(currentSeq).padStart(3, '0')}`;
    const finalEligibility = existingData.eligibilityStatus === 'ADMIN_WAIVED' ? 'ADMIN_WAIVED' : eligibilityStatus;

    const professionalStudentId = (student.rollNo && student.rollNo.length >= 4)
      ? student.rollNo
      : (student.studentId && student.studentId.length < 15 && !student.studentId.includes(' '))
        ? student.studentId
        : `ISS-2026-${String(currentSeq).padStart(3, '0')}`;

    const payload: InstitutionalAdmitCard = {
      id: admitCardDocId,
      examId,
      examTitle: exam.title,
      studentId: professionalStudentId,
      studentDocId: student.id,
      userId: student.userId || '',
      rollNo: assignedRollNo,
      studentName: student.fullName || student.studentId || 'Student',
      fatherName: student.fatherName || student.parentName || 'Guardian',
      cnic: student.cnic || '17101-0000000-0',
      photoUrl: student.photoBase64 || '',
      programName: student.enrolledProgram || student.courseTitle || 'Cadet College Prep Wing',
      batchName: student.academicBatch || student.batch || 'Batch 2026-27',
      attendancePercentage: attPercentage,
      totalPresentSessions: presentSessions,
      totalMarkedSessions: totalSessions,
      isAttendanceEligible: isAttEligible,
      totalFee,
      paidAmount,
      feeBalance,
      isFeeCleared,
      eligibilityStatus: finalEligibility,
      waiverReason: existingData.waiverReason || '',
      waivedBy: existingData.waivedBy || '',
      waivedAt: existingData.waivedAt || '',
      isPublished: autoPublish,
      updatedAt: serverTimestamp(),
      createdAt: existingData.createdAt || serverTimestamp()
    };

    await setDoc(cardRef, payload, { merge: true });
    currentSeq++;
  }

  return {
    totalProcessed: filteredStudents.length,
    eligibleCount,
    lockedFeeCount,
    lockedAttendanceCount
  };
}

/**
 * Fetch all Admit Cards for an Exam
 */
export async function fetchAdmitCardsForExam(examId: string): Promise<InstitutionalAdmitCard[]> {
  try {
    const q = query(collection(db, 'institutional_admit_cards'), where('examId', '==', examId));
    const snap = await getDocs(q);
    if (snap.empty) return [];

    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as InstitutionalAdmitCard))
      .sort((a, b) => a.rollNo.localeCompare(b.rollNo));
  } catch (err) {
    console.error('Error fetching admit cards:', err);
    return [];
  }
}

/**
 * Update Admin Waiver for an Admit Card
 */
export async function updateAdmitCardWaiver(
  admitCardId: string, 
  waived: boolean, 
  reason?: string, 
  adminName: string = 'Director / Admin'
): Promise<void> {
  const cardRef = doc(db, 'institutional_admit_cards', admitCardId);
  const snap = await getDoc(cardRef);
  if (!snap.exists()) throw new Error('Admit card not found.');

  const data = snap.data() as InstitutionalAdmitCard;
  let nextStatus: 'ELIGIBLE' | 'LOCKED_FEES' | 'LOCKED_ATTENDANCE' | 'ADMIN_WAIVED' = 'ELIGIBLE';

  if (waived) {
    nextStatus = 'ADMIN_WAIVED';
  } else {
    // Re-evaluate
    if (!data.isFeeCleared) nextStatus = 'LOCKED_FEES';
    else if (!data.isAttendanceEligible) nextStatus = 'LOCKED_ATTENDANCE';
    else nextStatus = 'ELIGIBLE';
  }

  await updateDoc(cardRef, {
    eligibilityStatus: nextStatus,
    waiverReason: waived ? (reason || 'Special administrative clearance granted by Director') : '',
    waivedBy: waived ? adminName : '',
    waivedAt: waived ? new Date().toISOString() : '',
    updatedAt: serverTimestamp()
  });
}

/**
 * Toggle single admit card published status
 */
export async function toggleAdmitCardPublished(admitCardId: string, isPublished: boolean): Promise<void> {
  await updateDoc(doc(db, 'institutional_admit_cards', admitCardId), {
    isPublished,
    updatedAt: serverTimestamp()
  });
}

/**
 * Bulk publish or unpublish admit cards
 */
export async function bulkPublishAdmitCards(cardIds: string[], isPublished: boolean): Promise<void> {
  const promises = cardIds.map(id => 
    updateDoc(doc(db, 'institutional_admit_cards', id), {
      isPublished,
      updatedAt: serverTimestamp()
    })
  );
  await Promise.all(promises);
}

/**
 * Search Institutional Admit Cards by Student ID, Roll No, or CNIC (Public & Student Portal)
 */
const ADMIT_CARD_LOOKUP_URL = (import.meta.env.VITE_ADMIT_CARD_LOOKUP_URL || '').replace(/\/$/, '');

async function callAdmitCardWorker(path: string, options: RequestInit = {}) {
  if (!ADMIT_CARD_LOOKUP_URL) {
    throw new Error('The institutional admit-card search service is not configured yet.');
  }
  const response = await fetch(`${ADMIT_CARD_LOOKUP_URL}/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const payload = await response.json();
  if (!response.ok || payload.success !== true) {
    throw new Error(payload.error || 'Admit-card lookup failed.');
  }
  return Array.isArray(payload.results) ? payload.results as Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }> : [];
}

/** Public exact-identifier lookup is served by the free-tier Cloudflare Worker. */
export async function searchInstitutionalAdmitCards(
  queryStr: string
): Promise<Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }>> {
  const clean = queryStr.trim();
  if (!clean) return [];
  return callAdmitCardWorker('public-search', {
    method: 'POST',
    body: JSON.stringify({ lookup: clean })
  });
}

/** Retrieve only the signed-in student's published admit cards directly from Firestore.
 * Supports current records linked by userId and legacy records linked by studentDocId/studentId.
 * Firestore rules enforce ownership for every returned document; no public collection access is added.
 */
export async function fetchStudentPortalAdmitCards(
  studentDocumentId: string
): Promise<Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }>> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Please sign in to view your admit cards.');

  const cardCollection = collection(db, 'institutional_admit_cards');
  // The UID lookup is the primary, rules-authorized path for current records.
  const unique = new Map<string, InstitutionalAdmitCard>();
  const ownCards = await getDocs(query(cardCollection, where('userId', '==', currentUser.uid)));
  ownCards.docs.forEach(cardDoc => {
    const card = { id: cardDoc.id, ...cardDoc.data() } as InstitutionalAdmitCard;
    if (card.isPublished === true) unique.set(card.id, card);
  });

  // Legacy matching is best-effort: a rules denial on an older identifier query
  // must not prevent the primary UID-linked cards from appearing.
  if (studentDocumentId) {
    for (const field of ['studentDocId', 'studentId'] as const) {
      try {
        const legacy = await getDocs(query(cardCollection, where(field, '==', studentDocumentId)));
        legacy.docs.forEach(cardDoc => {
          const card = { id: cardDoc.id, ...cardDoc.data() } as InstitutionalAdmitCard;
          if (card.isPublished === true) unique.set(card.id, card);
        });
      } catch (legacyError) {
        console.warn(`Legacy admit-card lookup by ${field} was not available:`, legacyError);
      }
    }
  }

  // Several student cards can refer to the same exam. Read each exam document
  // once, then associate the cached exam with every matching card.
  const examIds = [...new Set([...unique.values()].map(card => card.examId).filter(Boolean))];
  const examEntries = await Promise.all(examIds.map(async examId => {
    const examSnapshot = await getDoc(doc(db, 'institutional_exams', examId));
    if (!examSnapshot.exists()) return [examId, null] as const;
    const exam = { id: examSnapshot.id, ...examSnapshot.data() } as InstitutionalExam;
    return [examId, exam.isPublished === true ? exam : null] as const;
  }));
  const examsById = new Map(examEntries);

  return [...unique.values()]
    .flatMap(card => {
      const exam = examsById.get(card.examId);
      return exam ? [{ card, exam }] : [];
    })
    .sort((a, b) => a.exam.startDate.localeCompare(b.exam.startDate));
}

// Fallback Mock / Seed Data
function getDemoExams(): InstitutionalExam[] {
  return [
    {
      id: 'exam-midterm-2026',
      title: 'Midterm Examination Spring 2026',
      sessionTerm: 'Midterm',
      academicYear: '2026-2027',
      targetPrograms: ['Cadet College Wing', 'Matric Science', 'F.Sc Pre-Medical'],
      targetBatches: ['All Batches'],
      startDate: '2026-10-20',
      endDate: '2026-10-28',
      reportingTime: '08:30 AM PKT',
      venue: 'ISS Main Academic Block, Yousaf Plaza, Mardan Road, Charsadda',
      minAttendanceThreshold: 75,
      requireFeeClearance: true,
      subjects: [
        { id: 'sub-1', subjectName: 'English Language & Composition', examDate: '2026-10-20', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
        { id: 'sub-2', subjectName: 'Mathematics & Logical Intelligence', examDate: '2026-10-22', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
        { id: 'sub-3', subjectName: 'Physics & Applied Sciences', examDate: '2026-10-24', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall B', maxMarks: 100 },
        { id: 'sub-4', subjectName: 'Chemistry & Biology', examDate: '2026-10-26', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall B', maxMarks: 100 },
        { id: 'sub-5', subjectName: 'Islamiyat & Pakistan Studies', examDate: '2026-10-28', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall C', maxMarks: 100 }
      ],
      instructions: DEFAULT_EXAM_INSTRUCTIONS,
      isPublished: true
    }
  ];
}

function getDemoStudents(): StudentProfile[] {
  return [
    {
      id: 'demo-stu-1',
      studentId: 'ISS-2026-001',
      userId: 'user-1',
      rollNo: '26-CC-01',
      fullName: 'Muhammad Usman Khan',
      fatherName: 'Tariq Mehmood Khan',
      email: 'usman.khan@gmail.com',
      cnic: '17101-8392019-3',
      phone: '0300-1234567',
      parentName: 'Tariq Mehmood Khan',
      courseIds: ['cadet-prep'],
      courseTitle: 'Cadet College Entry Prep',
      enrolledProgram: 'Cadet College Wing',
      batch: 'Alpha Batch 2026-27',
      academicBatch: 'Alpha Batch 2026-27'
    },
    {
      id: 'demo-stu-2',
      studentId: 'ISS-2026-002',
      userId: 'user-2',
      rollNo: '26-CC-02',
      fullName: 'Shahzaib Ahmed',
      fatherName: 'Ahmed Bilal',
      email: 'shahzaib.ahmed@gmail.com',
      cnic: '17101-4491023-1',
      phone: '0312-9876543',
      parentName: 'Ahmed Bilal',
      courseIds: ['matric-science'],
      courseTitle: 'Matric Science Coaching',
      enrolledProgram: 'Matric Science',
      batch: 'Morning Session',
      academicBatch: 'Morning Session'
    },
    {
      id: 'demo-stu-3',
      studentId: 'ISS-2026-003',
      userId: 'user-3',
      rollNo: '26-FSC-03',
      fullName: 'Hamza Ali Bangash',
      fatherName: 'Javed Ali',
      email: 'hamza.bangash@gmail.com',
      cnic: '17101-7719283-5',
      phone: '0333-5551234',
      parentName: 'Javed Ali',
      courseIds: ['fsc-medical'],
      courseTitle: 'F.Sc Pre-Medical Coaching',
      enrolledProgram: 'F.Sc Pre-Medical',
      batch: 'Pre-Medical Elite',
      academicBatch: 'Pre-Medical Elite'
    }
  ];
}

/**
 * Create or update an admit card for an individual student manually
 */
export async function saveIndividualAdmitCard(
  examId: string,
  data: {
    studentName: string;
    fatherName: string;
    studentId: string;
    cnic: string;
    programName: string;
    batchName: string;
    rollNo: string;
    attendancePercentage?: number;
    feeBalance?: number;
    isPublished?: boolean;
    eligibilityStatus?: 'ELIGIBLE' | 'LOCKED_FEES' | 'LOCKED_ATTENDANCE' | 'ADMIN_WAIVED';
    waiverReason?: string;
  }
): Promise<string> {
  const exam = await fetchInstitutionalExamById(examId);
  if (!exam) throw new Error('Exam session not found.');

  const cleanId = (data.studentId || data.rollNo || `STU-${Date.now()}`).replace(/[^a-zA-Z0-9]/g, '_');
  const admitCardDocId = `${examId}_${cleanId}`;
  const cardRef = doc(db, 'institutional_admit_cards', admitCardDocId);

  const att = data.attendancePercentage !== undefined ? Number(data.attendancePercentage) : 85;
  const bal = data.feeBalance !== undefined ? Number(data.feeBalance) : 0;
  const isAttEligible = att >= exam.minAttendanceThreshold;
  const isFeeCleared = exam.requireFeeClearance ? bal <= 0 : true;

  let status = data.eligibilityStatus || 'ELIGIBLE';
  if (!data.eligibilityStatus) {
    if (!isFeeCleared) status = 'LOCKED_FEES';
    else if (!isAttEligible) status = 'LOCKED_ATTENDANCE';
    else status = 'ELIGIBLE';
  }

  let existingData: any = {};
  try {
    const exSnap = await getDoc(cardRef);
    if (exSnap.exists()) existingData = exSnap.data();
  } catch {}

  const payload: InstitutionalAdmitCard = {
    id: admitCardDocId,
    examId,
    examTitle: exam.title,
    studentId: data.studentId.trim() || 'STU-001',
    rollNo: data.rollNo.trim().toUpperCase() || `ISS-ROLL-${Date.now().toString().slice(-4)}`,
    studentName: data.studentName.trim(),
    fatherName: data.fatherName.trim() || 'Guardian',
    cnic: data.cnic.trim() || '17101-0000000-0',
    programName: data.programName.trim() || 'Cadet College Prep Wing',
    batchName: data.batchName.trim() || 'Batch 2026-27',
    attendancePercentage: att,
    totalPresentSessions: Math.round((att / 100) * 20),
    totalMarkedSessions: 20,
    isAttendanceEligible: isAttEligible,
    totalFee: 45000,
    paidAmount: 45000 - bal,
    feeBalance: bal,
    isFeeCleared,
    eligibilityStatus: status,
    waiverReason: data.waiverReason || '',
    isPublished: data.isPublished !== false,
    updatedAt: serverTimestamp(),
    createdAt: existingData.createdAt || serverTimestamp()
  };

  await setDoc(cardRef, payload, { merge: true });
  return admitCardDocId;
}
