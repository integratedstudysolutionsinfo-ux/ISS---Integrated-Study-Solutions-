import { getAuth } from 'firebase/auth';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp, 
  writeBatch 
} from 'firebase/firestore';
import { db } from '../firebase';

export interface CbtTest {
  id: string;
  title: string;
  subject: string;
  subjects?: string[];
  marksPerQuestion?: number;
  batchId: string;
  batchName?: string;
  programId: string;
  programTitle?: string;
  testDate: string;
  totalMarks: number;
  durationMinutes: number;
  createdBy: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  questionCount: number;
  createdAt?: any;
  // Scholarship Test Extensions
  isScholarshipTest?: boolean;
  scholarshipAccessKey?: string;
  passingPercentage?: number;
  testTime?: string;
  reportingTime?: string;
  examVenue?: string;
  examMode?: 'ONLINE_CBT' | 'ON_CAMPUS' | 'HYBRID';
  registrationDeadline?: string;
  // Scheduling & Live Countdown Extensions
  isScheduled?: boolean;
  scheduledStartDateTime?: string; // ISO e.g. 2026-10-25T10:00:00
  scheduledEndDateTime?: string;   // ISO e.g. 2026-10-25T12:00:00
  autoUnlockOnStart?: boolean;
}

export interface CbtQuestion {
  id?: string;
  questionText: string;
  options: string[];
  correctOptionIndex?: number;
  explanation?: string;
  order: number;
}

export interface CbtSubmissionAnswer {
  questionId: string;
  selectedOptionIndex: number; // -1 if skipped
  isCorrect: boolean;
  questionText: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface CbtSubmission {
  id: string;
  testId: string;
  testTitle: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  batchId: string;
  batchName?: string;
  subject: string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctAnswers: number;
  incorrectAnswers: number;
  skippedAnswers: number;
  answers: CbtSubmissionAnswer[];
  submittedAt: any;
}

// Built-in starter seed data for tests
export const SEED_TESTS: { test: CbtTest; questions: CbtQuestion[] }[] = [
  {
    test: {
      id: 'test-cadet-math-01',
      title: 'Cadet College Grand Mock 01 (Mathematics & Intelligence)',
      subject: 'Mathematics',
      batchId: 'batch-cadet-regular',
      batchName: 'Cadet College Regular Batch',
      programId: 'prog-cadet-prep',
      programTitle: 'Cadet College Entrance Coaching (Class 8th & 1st Year)',
      testDate: '2026-10-15',
      totalMarks: 50,
      durationMinutes: 45,
      createdBy: 'admin-director',
      status: 'PUBLISHED',
      questionCount: 5,
    },
    questions: [
      {
        questionText: 'If 3x + 7 = 22, what is the value of 2x - 1?',
        options: ['7', '9', '11', '13'],
        correctOptionIndex: 1,
        explanation: '3x = 22 - 7 = 15 => x = 5. Then 2(5) - 1 = 9.',
        order: 1
      },
      {
        questionText: 'What is the sum of interior angles of a regular hexagon?',
        options: ['360°', '540°', '720°', '900°'],
        correctOptionIndex: 2,
        explanation: 'Formula: (n - 2) * 180°. For a hexagon (n=6): (6 - 2) * 180° = 720°.',
        order: 2
      },
      {
        questionText: 'Find the next number in the pattern: 2, 6, 12, 20, 30, ?',
        options: ['40', '42', '44', '48'],
        correctOptionIndex: 1,
        explanation: 'Differences: +4, +6, +8, +10, +12. 30 + 12 = 42.',
        order: 3
      },
      {
        questionText: 'A train travels 180 km in 3 hours. How far will it travel in 5 hours at the same constant speed?',
        options: ['250 km', '280 km', '300 km', '320 km'],
        correctOptionIndex: 2,
        explanation: 'Speed = 180 km / 3 h = 60 km/h. In 5 hours: 60 * 5 = 300 km.',
        order: 4
      },
      {
        questionText: 'The ratio of boys to girls in a class is 3:2. If there are 18 boys, what is the total number of students in the class?',
        options: ['24', '28', '30', '32'],
        correctOptionIndex: 2,
        explanation: '18 / 3 = 6 multiplier. Girls = 2 * 6 = 12. Total students = 18 + 12 = 30.',
        order: 5
      }
    ]
  },
  {
    test: {
      id: 'test-mdcat-bio-01',
      title: 'MDCAT 2026 Diagnostic Biology & Cellular Structure Mock',
      subject: 'Biology',
      batchId: 'batch-mdcat-morning',
      batchName: 'Morning Alpha Batch (Mon-Thu)',
      programId: 'prog-mdcat-2026',
      programTitle: 'MDCAT 2026 Comprehensive Preparation',
      testDate: '2026-10-18',
      totalMarks: 40,
      durationMinutes: 30,
      createdBy: 'teacher-ayesha',
      status: 'PUBLISHED',
      questionCount: 4,
    },
    questions: [
      {
        questionText: 'Which organelle is universally known as the powerhouse of the eukaryotic cell?',
        options: ['Ribosome', 'Golgi Apparatus', 'Mitochondria', 'Endoplasmic Reticulum'],
        correctOptionIndex: 2,
        explanation: 'Mitochondria generate most of the chemical energy needed to power biochemical reactions via ATP generation.',
        order: 1
      },
      {
        questionText: 'In cellular respiration, what is the net gain of ATP molecules produced per glucose molecule during glycolysis?',
        options: ['2 ATP', '4 ATP', '36 ATP', '38 ATP'],
        correctOptionIndex: 0,
        explanation: 'Glycolysis uses 2 ATP and produces 4 ATP, resulting in a net yield of 2 ATP per glucose molecule.',
        order: 2
      },
      {
        questionText: 'Which nitrogenous base is present in RNA but absent in DNA?',
        options: ['Adenine', 'Cytosine', 'Uracil', 'Thymine'],
        correctOptionIndex: 2,
        explanation: 'Uracil (U) is found in RNA, replacing Thymine (T) which is exclusive to DNA.',
        order: 3
      },
      {
        questionText: 'What type of bond connects individual amino acids in a polypeptide chain?',
        options: ['Hydrogen Bond', 'Peptide Bond', 'Phosphodiester Bond', 'Glycosidic Bond'],
        correctOptionIndex: 1,
        explanation: 'Peptide bonds link the carboxyl group of one amino acid to the amino group of another via condensation.',
        order: 4
      }
    ]
  }
];

/**
 * Ensures initial starter tests are loaded into Firestore
 */
export async function ensureSeedTests(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'tests'));
    if (snap.empty) {
      for (const item of SEED_TESTS) {
        await setDoc(doc(db, 'tests', item.test.id), {
          ...item.test,
          createdAt: serverTimestamp()
        });

        const batch = writeBatch(db);
        for (const q of item.questions) {
          const qRef = doc(collection(db, `tests/${item.test.id}/questions`));
          batch.set(qRef, { ...q, id: qRef.id });
          const studentRef = doc(db, `tests/${item.test.id}/student_questions/${qRef.id}`);
          batch.set(studentRef, { id: qRef.id, questionText: q.questionText, options: q.options, order: q.order });
        }
        await batch.commit();
      }
    }
  } catch (err) {
    console.warn('Could not auto-seed tests:', err);
  }
}

/**
 * Create a new test and its questions subcollection in bulk
 */
export async function createTestWithBulkQuestions(
  testData: Omit<CbtTest, 'id' | 'questionCount'>,
  questions: Omit<CbtQuestion, 'id'>[]
): Promise<string> {
  const testRef = doc(collection(db, 'tests'));
  const testId = testRef.id;

  const marksPerQ = Number(testData.marksPerQuestion) || 1;
  const computedTotal = testData.totalMarks || (questions.length * marksPerQ);

  const fullTestData: CbtTest = {
    ...testData,
    id: testId,
    marksPerQuestion: marksPerQ,
    totalMarks: computedTotal,
    questionCount: questions.length,
    createdAt: serverTimestamp()
  };

  await setDoc(testRef, fullTestData);

  // Use batch write to write all questions to tests/{testId}/questions/{questionId}
  const batch = writeBatch(db);
  questions.forEach((q, idx) => {
    const qRef = doc(collection(db, `tests/${testId}/questions`));
    const order = q.order || (idx + 1);
    batch.set(qRef, { ...q, id: qRef.id, order });
    // Student-facing copy deliberately excludes the answer key and explanation.
    batch.set(doc(db, `tests/${testId}/student_questions/${qRef.id}`), {
      id: qRef.id, questionText: q.questionText, options: q.options, order
    });
  });

  await batch.commit();
  return testId;
}

/**
 * Fetch all tests with optional filters
 */
export async function fetchCbtTests(filters?: {
  status?: string;
  batchId?: string;
  subject?: string;
}): Promise<CbtTest[]> {
  try {
    // Student views must constrain the Firestore query itself to published tests.
    // Draft and archived metadata remains staff-only.
    if (filters?.status !== 'PUBLISHED') {
      await ensureSeedTests();
    }
    const source = filters?.status === 'PUBLISHED'
      ? query(collection(db, 'tests'), where('status', '==', 'PUBLISHED'))
      : collection(db, 'tests');
    const snap = await getDocs(source);
    if (snap.empty) return [];

    let tests = snap.docs.map(d => ({ id: d.id, ...d.data() } as CbtTest));

    if (filters?.status && filters.status !== 'ALL') {
      tests = tests.filter(t => t.status === filters.status);
    }
    if (filters?.batchId && filters.batchId !== 'ALL') {
      tests = tests.filter(t => t.batchId === filters.batchId);
    }
    if (filters?.subject && filters.subject !== 'ALL') {
      tests = tests.filter(t => t.subject?.toLowerCase() === filters.subject?.toLowerCase());
    }

    // Sort newest first
    return tests.sort((a, b) => {
      const dateA = new Date(a.testDate || 0).getTime();
      const dateB = new Date(b.testDate || 0).getTime();
      return dateB - dateA;
    });
  } catch (err) {
    console.error('Error fetching tests:', err);
    return [];
  }
}

/**
 * Fetch a single test by ID
 */
export async function fetchCbtTestById(testId: string): Promise<CbtTest | null> {
  try {
    const d = await getDoc(doc(db, 'tests', testId));
    if (d.exists()) {
      return { id: d.id, ...d.data() } as CbtTest;
    }
    return null;
  } catch (err) {
    console.error('Error fetching test by id:', err);
    return null;
  }
}

/**
 * Fetch questions for a test from the subcollection tests/{testId}/questions
 */
export async function fetchCbtQuestions(testId: string, includeAnswers = false): Promise<CbtQuestion[]> {
  try {
    if (includeAnswers) {
      const snap = await getDocs(collection(db, `tests/${testId}/questions`));
      const questions = snap.docs.map(d => ({ id: d.id, ...d.data() } as CbtQuestion));
      if (questions.length) {
        const batch = writeBatch(db);
        questions.forEach(q => batch.set(doc(db, `tests/${testId}/student_questions/${q.id}`), {
          id: q.id, questionText: q.questionText, options: q.options, order: q.order || 0
        }));
        await batch.commit();
      }
      return questions.sort((a, b) => (a.order || 0) - (b.order || 0));
    }

    const user = getAuth().currentUser;
    if (!user) throw new Error('Please sign in to load this test.');
    const token = await user.getIdToken();
    const response = await fetch('/api/cbt/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ testId })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(result.questions)) {
      throw new Error(result.error || 'Could not load test questions.');
    }
    return result.questions as CbtQuestion[];
  } catch (err) {
    console.error('Error fetching CBT questions:', err);
    throw err instanceof Error ? err : new Error(String(err));
  }
}

/**
 * Submit test answers, compute score, and save to test_submissions collection
 */
export async function submitTestAnswers(
  submission: { testId: string; answers: Array<{ questionId: string; selectedOptionIndex: number }> }
): Promise<string> {
  const user = getAuth().currentUser;
  if (!user) throw new Error('Please sign in before submitting the examination.');
  const token = await user.getIdToken();
  const response = await fetch('/api/cbt/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      testId: submission.testId,
      answers: (submission.answers || []).map(answer => ({
        questionId: answer.questionId,
        selectedOptionIndex: Number(answer.selectedOptionIndex)
      }))
    })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.submissionId) {
    throw new Error(result.error || 'Secure test submission failed.');
  }
  return result.submissionId as string;
}
/**
 * Fetch a test submission by ID
 */
export async function fetchSubmissionById(submissionId: string): Promise<CbtSubmission | null> {
  try {
    const d = await getDoc(doc(db, 'test_submissions', submissionId));
    if (d.exists()) {
      return { id: d.id, ...d.data() } as CbtSubmission;
    }
    return null;
  } catch (err) {
    console.error('Error fetching submission:', err);
    return null;
  }
}

/**
 * Fetch all submissions for a student
 */
export async function fetchStudentSubmissions(_studentId: string): Promise<CbtSubmission[]> {
  try {
    const uid = getAuth().currentUser?.uid;
    if (!uid) return [];
    const q = query(
      collection(db, 'test_submissions'),
      where('studentUid', '==', uid)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CbtSubmission));
    return list.sort((a, b) => {
      const tA = a.submittedAt?.toDate ? a.submittedAt.toDate().getTime() : 0;
      const tB = b.submittedAt?.toDate ? b.submittedAt.toDate().getTime() : 0;
      return tB - tA;
    });
  } catch (err) {
    console.error('Error fetching student submissions:', err);
    return [];
  }
}

/**
 * Fetch all submissions for Admin / Teacher with optional filters
 */
export async function fetchAllSubmissions(filters?: {
  testId?: string;
  subject?: string;
  batchId?: string;
}): Promise<CbtSubmission[]> {
  try {
    const user = getAuth().currentUser;
    if (!user) return [];
    const tokenResult = await user.getIdTokenResult();
    let snap;
    const isPrimaryOwner = ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com'].includes((user.email || '').toLowerCase());
    if (tokenResult.claims.admin === true || isPrimaryOwner) {
      snap = await getDocs(collection(db, 'test_submissions'));
    } else if (tokenResult.claims.teacher === true) {
      const ownedTests = await getDocs(query(
        collection(db, 'tests'),
        where('createdByTeacherId', '==', user.uid)
      ));
      const perTest = await Promise.all(ownedTests.docs.map(testDoc =>
        getDocs(query(collection(db, 'test_submissions'), where('testId', '==', testDoc.id)))
      ));
      const byId = new Map<string, CbtSubmission>();
      perTest.forEach(resultSnap => resultSnap.docs.forEach(d =>
        byId.set(d.id, { id: d.id, ...d.data() } as CbtSubmission)
      ));
      const teacherList = Array.from(byId.values());
      return teacherList.sort((a, b) => {
        const tA = a.submittedAt?.toDate ? a.submittedAt.toDate().getTime() : 0;
        const tB = b.submittedAt?.toDate ? b.submittedAt.toDate().getTime() : 0;
        return tB - tA;
      });
    } else {
      return [];
    }
    if (snap.empty) return [];

    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CbtSubmission));

    if (filters?.testId && filters.testId !== 'ALL') {
      list = list.filter(s => s.testId === filters.testId);
    }
    if (filters?.subject && filters.subject !== 'ALL') {
      list = list.filter(s => s.subject?.toLowerCase() === filters.subject?.toLowerCase());
    }
    if (filters?.batchId && filters.batchId !== 'ALL') {
      list = list.filter(s => s.batchId === filters.batchId);
    }

    return list.sort((a, b) => {
      const tA = a.submittedAt?.toDate ? a.submittedAt.toDate().getTime() : 0;
      const tB = b.submittedAt?.toDate ? b.submittedAt.toDate().getTime() : 0;
      return tB - tA;
    });
  } catch (err) {
    console.error('Error fetching all submissions:', err);
    return [];
  }
}

/**
 * Delete a test and its questions subcollection
 */
export async function deleteCbtTest(testId: string): Promise<void> {
  try {
    const questionsSnap = await getDocs(collection(db, `tests/${testId}/questions`));
    const studentQuestionsSnap = await getDocs(collection(db, `tests/${testId}/student_questions`));
    const batch = writeBatch(db);
    questionsSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));
    studentQuestionsSnap.docs.forEach(docSnap => batch.delete(docSnap.ref));
    batch.delete(doc(db, 'tests', testId));
    await batch.commit();
  } catch (err) {
    console.error('Error deleting test:', err);
    throw err;
  }
}

/**
 * Update test publish status
 */
export async function updateCbtTestStatus(
  testId: string, 
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
): Promise<void> {
  await updateDoc(doc(db, 'tests', testId), {
    status,
    updatedAt: serverTimestamp()
  });
}

/**
 * Update an existing CBT test metadata and optionally its questions subcollection
 */
export async function updateCbtTestAndQuestions(
  testId: string,
  testData: Partial<CbtTest>,
  questions?: CbtQuestion[]
): Promise<void> {
  const testRef = doc(db, 'tests', testId);
  
  // Firestore rejects undefined values. Remove them recursively before updateDoc,
  // while preserving null, empty strings, dates, and Firestore Timestamp/FieldValue objects.
  const removeUndefined = (value: any): any => {
    if (Array.isArray(value)) return value.filter(item => item !== undefined).map(removeUndefined);
    if (value && typeof value === 'object' && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
      return Object.fromEntries(
        Object.entries(value)
          .filter(([, item]) => item !== undefined)
          .map(([key, item]) => [key, removeUndefined(item)])
      );
    }
    return value;
  };

  const updatePayload: Record<string, any> = removeUndefined({
    ...testData,
    updatedAt: serverTimestamp()
  });

  if (questions && questions.length >= 0) {
    const marksPerQ = Number(testData.marksPerQuestion) || 1;
    updatePayload.questionCount = questions.length;
    updatePayload.totalMarks = testData.totalMarks || (questions.length * marksPerQ);
  }

  await updateDoc(testRef, updatePayload);

  if (questions && questions.length > 0) {
    // Replace protected answer-key records and their safe student projections together.
    const [questionsSnap, studentSnap] = await Promise.all([
      getDocs(collection(db, `tests/${testId}/questions`)),
      getDocs(collection(db, `tests/${testId}/student_questions`))
    ]);
    const batch = writeBatch(db);
    questionsSnap.docs.forEach(d => batch.delete(d.ref));
    studentSnap.docs.forEach(d => batch.delete(d.ref));
    questions.forEach((q, idx) => {
      const qRef = doc(collection(db, `tests/${testId}/questions`));
      const order = q.order || (idx + 1);
      batch.set(qRef, {
        questionText: q.questionText,
        options: q.options || [],
        correctOptionIndex: Number(q.correctOptionIndex) || 0,
        explanation: q.explanation || '',
        order,
        id: qRef.id
      });
      batch.set(doc(db, `tests/${testId}/student_questions/${qRef.id}`), {
        id: qRef.id, questionText: q.questionText, options: q.options || [], order
      });
    });
    await batch.commit();
  }
}

