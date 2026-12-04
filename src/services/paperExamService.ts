import {
  addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, where,
  writeBatch
} from 'firebase/firestore';
import { auth, db } from '../firebase';

export type PaperDeliveryMode = 'ONLINE' | 'PRINTED' | 'BOTH';
export type PaperQuestionType =
  | 'MCQ' | 'SHORT_ANSWER' | 'LONG_ANSWER' | 'STRUCTURED'
  | 'IMAGE_RESPONSE' | 'DIAGRAM_LABEL' | 'DRAWING';

export interface PaperQuestionPart {
  id: string;
  label: string;
  prompt: string;
  marks: number;
  answerLines?: number;
  markingPoints?: string[];
}

export interface PaperQuestion {
  id: string;
  type: PaperQuestionType;
  prompt: string;
  marks: number;
  order: number;
  imageUrl?: string;
  imageAsset?: { provider: 'cloudinary'; publicId: string; resourceType: 'image'; format: string; version: number; bytes: number; originalName: string; ownerUid: string; category: 'paper_question_image'; deliveryType: 'authenticated' };
  options?: string[];
  correctOptionIndex?: number;
  expectedAnswer?: string;
  answerLines?: number;
  answerPages?: number;
  parts?: PaperQuestionPart[];
  markingPoints?: string[];
  diagramLabels?: string[];
  instructions?: string;
}

export interface PaperExam {
  id: string;
  title: string;
  subject: string;
  batchId: string;
  batchName?: string;
  courseId?: string;
  programId?: string;
  totalMarks: number;
  durationMinutes: number;
  deliveryMode: PaperDeliveryMode;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'ARCHIVED';
  startAt?: string;
  endAt?: string;
  resultApprovalRequired: boolean;
  publishedVersion?: number;
  questionCount: number;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

const PAPER_COLLECTION = 'paper_exams';
const MAX_PUBLISHED_QUESTIONS_PER_BATCH = 240;
const FIRESTORE_BATCH_LIMIT = 400;
function requireUid(): string {
  return requireSignedInUid();
}
async function commitOperations(operations: Array<(batch: ReturnType<typeof writeBatch>) => void>): Promise<void> {
  for (let offset = 0; offset < operations.length; offset += FIRESTORE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    operations.slice(offset, offset + FIRESTORE_BATCH_LIMIT).forEach(operation => operation(batch));
    await batch.commit();
  }
}

function requireSignedInUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in to continue.');
  return uid;
}

function cleanQuestion(question: PaperQuestion): PaperQuestion {
  if (!question.id || !question.prompt?.trim()) throw new Error('Every question needs an ID and question text.');
  if (!Number.isFinite(question.marks) || question.marks <= 0) throw new Error('Question marks must be greater than zero.');
  if (!Number.isFinite(question.order) || question.order < 1) throw new Error('Question order must be a positive number.');
  if (question.type === 'IMAGE_RESPONSE' && (!question.imageAsset || question.imageAsset.category !== 'paper_question_image')) {
    throw new Error('Upload an image for every image-based response question.');
  }
  if (question.type === 'MCQ') {
    if (!question.options || question.options.length < 2 || question.options.some(option => !option.trim())) {
      throw new Error('MCQs need at least two non-empty options.');
    }
    if (!Number.isInteger(question.correctOptionIndex) || (question.correctOptionIndex as number) < 0 ||
      (question.correctOptionIndex as number) >= question.options.length) {
      throw new Error('Select a valid correct option for every MCQ.');
    }
  }
  if (question.type === 'STRUCTURED') {
    if (!question.parts?.length) throw new Error('Structured questions need at least one sub-question.');
    const partMarks = question.parts.reduce((sum, part) => sum + Number(part.marks || 0), 0);
    if (Math.abs(partMarks - question.marks) > 0.001) {
      throw new Error('The marks of structured sub-questions must add up to the question total.');
    }
  }
  return question;
}

export async function createPaperExam(input: Omit<PaperExam, 'id' | 'status' | 'questionCount' | 'createdBy' | 'createdAt' | 'updatedAt' | 'publishedVersion'>): Promise<string> {
  const uid = requireSignedInUid();
  if (!input.title.trim() || !input.subject.trim() || !input.batchId.trim()) {
    throw new Error('Exam title, subject and target batch are required.');
  }
  if (!Number.isFinite(input.totalMarks) || input.totalMarks <= 0 ||
      !Number.isFinite(input.durationMinutes) || input.durationMinutes <= 0) {
    throw new Error('Total marks and duration must be greater than zero.');
  }
  const created = await addDoc(collection(db, PAPER_COLLECTION), {
    ...input,
    resultApprovalRequired: true,
    status: 'DRAFT',
    questionCount: 0,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  return created.id;
}

export async function fetchPaperExams(includeDrafts = false): Promise<PaperExam[]> {
  requireSignedInUid();
  const uid = requireUid();
  const userSnap = await getDoc(doc(db, 'users', uid));
  const role = userSnap.exists() ? String(userSnap.data().role || '') : '';
  let examQuery;
  if (role === 'admin') {
    examQuery = query(collection(db, PAPER_COLLECTION), orderBy('createdAt', 'desc'));
  } else if (role === 'teacher' && includeDrafts) {
    const assigned = Array.from(new Set([
      ...(Array.isArray(userSnap.data()?.assignedCourseIds) ? userSnap.data()?.assignedCourseIds as string[] : []),
      ...(Array.isArray(userSnap.data()?.assignedProgramIds) ? userSnap.data()?.assignedProgramIds as string[] : [])
    ].filter(Boolean))).slice(0, 30);
    const queries = [getDocs(query(collection(db, PAPER_COLLECTION), where('createdBy', '==', uid)))];
    if (assigned.length) {
      queries.push(getDocs(query(collection(db, PAPER_COLLECTION), where('courseId', 'in', assigned))));
      queries.push(getDocs(query(collection(db, PAPER_COLLECTION), where('programId', 'in', assigned))));
    }
    const results = await Promise.all(queries);
    const unique = new Map<string, PaperExam>();
    results.forEach(result => result.docs.forEach(item => unique.set(item.id, { id: item.id, ...item.data() } as PaperExam)));
    return Array.from(unique.values()).filter(exam => includeDrafts || exam.status === 'PUBLISHED');
  } else {
    examQuery = query(collection(db, PAPER_COLLECTION), where('status', '==', 'PUBLISHED'));
  }
  const snap = await getDocs(examQuery);
  return snap.docs.map(item => ({ id: item.id, ...item.data() } as PaperExam))
    .filter(exam => includeDrafts || exam.status === 'PUBLISHED')
    .sort((a, b) => {
      const stamp = (value: any) => value?.toMillis?.() || (typeof value === 'string' ? Date.parse(value) : 0);
      return stamp(b.createdAt) - stamp(a.createdAt);
    });
}

export async function fetchDraftPaperQuestions(examId: string): Promise<PaperQuestion[]> {
  requireSignedInUid();
  const snap = await getDocs(collection(db, PAPER_COLLECTION, examId, 'draft_questions'));
  return snap.docs
    .map(item => ({ id: item.id, ...item.data() } as PaperQuestion))
    .sort((a, b) => a.order - b.order);
}

export async function saveDraftPaperQuestions(examId: string, questions: PaperQuestion[]): Promise<void> {
  requireSignedInUid();
  const examRef = doc(db, PAPER_COLLECTION, examId);
  const examSnap = await getDoc(examRef);
  if (!examSnap.exists() || examSnap.data().status !== 'DRAFT') {
    throw new Error('Only draft examinations can be edited.');
  }
  const normalized = questions.map(cleanQuestion);
  if (normalized.length > MAX_PUBLISHED_QUESTIONS_PER_BATCH) {
    throw new Error('This paper contains too many questions to save in one operation.');
  }
  const total = normalized.reduce((sum, question) => sum + question.marks, 0);
  if (Math.abs(total - Number(examSnap.data().totalMarks)) > 0.001) {
    throw new Error(`Question marks total ${total}; examination total is ${examSnap.data().totalMarks}.`);
  }
  const existing = await getDocs(collection(db, PAPER_COLLECTION, examId, 'draft_questions'));
  const nextIds = new Set(normalized.map(question => question.id));
  const operations: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  normalized.forEach(question => {
    const { id, ...data } = question;
    if (data.imageAsset) delete data.imageUrl; // Never persist a temporary browser preview URL.
    operations.push(batch => batch.set(doc(db, PAPER_COLLECTION, examId, 'draft_questions', id), data));
  });
  existing.docs.filter(item => !nextIds.has(item.id)).forEach(item => operations.push(batch => batch.delete(item.ref)));
  operations.push(batch => batch.update(examRef, { questionCount: normalized.length, updatedAt: serverTimestamp() }));
  await commitOperations(operations);
}

export async function publishPaperExam(examId: string): Promise<number> {
  requireSignedInUid();
  const examRef = doc(db, PAPER_COLLECTION, examId);
  const examSnap = await getDoc(examRef);
  if (!examSnap.exists()) throw new Error('Examination not found.');
  if (examSnap.data().status !== 'DRAFT') throw new Error('Only a draft examination can be published.');
  const questions = await fetchDraftPaperQuestions(examId);
  if (!questions.length) throw new Error('Add questions before publishing this examination.');
  const total = questions.reduce((sum, question) => sum + question.marks, 0);
  if (Math.abs(total - Number(examSnap.data().totalMarks)) > 0.001) {
    throw new Error('Question marks do not match the examination total.');
  }
  const version = Number(examSnap.data().publishedVersion || 0) + 1;
  const snapshotOperations: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
  questions.forEach(question => {
    const { correctOptionIndex, expectedAnswer, markingPoints, diagramLabels, ...questionForStudent } = question;
    const studentParts = questionForStudent.parts?.map(part => {
      const { markingPoints: _privatePoints, ...partForStudent } = part;
      return partForStudent;
    });
    const studentQuestion = { ...questionForStudent, ...(studentParts ? { parts: studentParts } : {}) };
    snapshotOperations.push(batch => batch.set(doc(db, PAPER_COLLECTION, examId, 'versions', String(version), 'questions', question.id), question));
    snapshotOperations.push(batch => batch.set(doc(db, PAPER_COLLECTION, examId, 'student_versions', String(version), 'questions', question.id), studentQuestion));
  });
  await commitOperations(snapshotOperations);
  const publishBatch = writeBatch(db);
  publishBatch.set(doc(db, PAPER_COLLECTION, examId, 'versions', String(version)), {
    version, questionCount: questions.length, totalMarks: total,
    publishedAt: serverTimestamp(), publishedBy: requireSignedInUid()
  });
  publishBatch.update(examRef, {
    status: 'PUBLISHED', publishedVersion: version,
    questionCount: questions.length, updatedAt: serverTimestamp()
  });
  await publishBatch.commit();
  return version;
}

export async function fetchPublishedPaperQuestions(examId: string, version: number): Promise<PaperQuestion[]> {
  requireSignedInUid();
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to continue.');
  const token = await user.getIdToken(true);
  const response = await fetch('/api/paper/questions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ examId, version })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error || 'Could not load this examination paper.');
  return (Array.isArray(result.questions) ? result.questions : [])
    .map((item: PaperQuestion) => item)
    .sort((a: PaperQuestion, b: PaperQuestion) => a.order - b.order);
}

export async function fetchPrivatePaperQuestions(examId: string, version: number): Promise<PaperQuestion[]> {
  requireUid();
  const examSnap = await getDoc(doc(db, PAPER_COLLECTION, examId));
  if (!examSnap.exists() || examSnap.data().status !== 'PUBLISHED') throw new Error('This examination is not currently published.');
  const snap = await getDocs(collection(db, PAPER_COLLECTION, examId, 'versions', String(version), 'questions'));
  return snap.docs.map(item => ({ id: item.id, ...item.data() } as PaperQuestion)).sort((a, b) => a.order - b.order);
}

export async function getPaperQuestionImageUrl(examId: string, questionId: string, version?: number): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to view this question image.');
  const token = await user.getIdToken(true);
  const response = await fetch('/api/paper/question-image-url', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ examId, questionId, ...(version ? { version } : {}) })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.url) throw new Error(result.error || 'Could not securely load the question image.');
  return String(result.url);
}
