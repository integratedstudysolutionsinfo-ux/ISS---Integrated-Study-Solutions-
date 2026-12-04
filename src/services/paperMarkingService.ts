import { collection, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '../firebase';

export interface PaperAttemptRecord {
  id: string;
  examId: string;
  examTitle?: string;
  subject?: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  rollNo: string;
  batchId: string;
  status: string;
  deliveryMode?: 'ONLINE' | 'PRINTED';
  answerSheets?: Array<{ publicId: string; format: string; originalName: string; resourceType: 'image' | 'raw' }>;
  answers: Record<string, unknown>;
  autoMarks: number;
  autoMarksPossible: number;
  manualMarksPending: number;
  marksAwarded: number;
  totalMarks: number;
  resultStatus: string;
  manualMarks?: Record<string, number>;
  questionFeedback?: Record<string, string>;
  responseSummary?: Array<{ questionId: string; type?: string; prompt?: string; options?: string[]; answer?: unknown; marksAwarded?: number | null; totalMarks: number; isCorrect?: boolean; teacherFeedback?: string; correctAnswer?: string; markingStatus?: string }>;
  deliveryMode?: 'ONLINE' | 'PRINTED';
  examVersion?: number;
  attemptNumber?: number;
  percentage?: number;
  submittedAt?: unknown;
}
async function postStaff(path: string, payload: Record<string, unknown>): Promise<any> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to continue.');
  const token = await user.getIdToken(true);
  const response = await fetch(path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'The marking service could not complete this request.');
  return data;
}
export async function fetchPaperAttempts(examId: string): Promise<PaperAttemptRecord[]> {
  const snap = await getDocs(query(collection(db, 'paper_attempts'), where('examId', '==', examId)));
  return snap.docs.map(item => ({ id: item.id, ...item.data() } as PaperAttemptRecord));
}
export async function savePaperMarks(attemptId: string, manualMarks: Record<string, number>, questionFeedback: Record<string, string> = {}): Promise<{ marksAwarded: number; totalMarks: number; resultStatus: string }> {
  return postStaff('/api/paper/mark', { attemptId, manualMarks, questionFeedback });
}
export async function approvePaperResult(attemptId: string): Promise<void> {
  await postStaff('/api/paper/approve', { attemptId });
}

export async function fetchStudentPublishedPaperResults(studentUid: string): Promise<PaperAttemptRecord[]> {
  if (!auth.currentUser || auth.currentUser.uid !== studentUid) throw new Error('You can only view your own examination results.');
  const snap = await getDocs(query(
    collection(db, 'paper_attempts'),
    where('studentUid', '==', studentUid),
    where('resultStatus', '==', 'PUBLISHED')
  ));
  return snap.docs.map(item => ({ id: item.id, ...item.data() } as PaperAttemptRecord))
    .sort((a, b) => {
      const time = (value: any) => value?.toMillis?.() || (typeof value === 'string' ? Date.parse(value) : 0);
      return time(b.submittedAt) - time(a.submittedAt);
    });
}
