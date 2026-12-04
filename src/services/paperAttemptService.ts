import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

export interface PaperAttemptStart {
  attemptId: string;
  examId: string;
  version: number;
  deadlineAt: string;
  answers: Record<string, unknown>;
  answerSheets?: Array<Record<string, unknown>>;
  resumed: boolean;
}
async function postPaperApi(path: string, payload: Record<string, unknown>): Promise<any> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to continue.');
  const token = await user.getIdToken(true);
  const response = await fetch(path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'The examination service could not complete this request.');
  return data;
}
export async function startPaperAttempt(examId: string): Promise<PaperAttemptStart> {
  const data = await postPaperApi('/api/paper/start', { examId });
  return data as PaperAttemptStart;
}
export async function startPrintedPaperSubmission(examId: string): Promise<PaperAttemptStart> {
  const data = await postPaperApi('/api/paper/start', { examId, deliveryMode: 'PRINTED' });
  return data as PaperAttemptStart;
}
export async function savePaperAttempt(attemptId: string, answers: Record<string, unknown>): Promise<void> {
  await postPaperApi('/api/paper/save', { attemptId, answers });
}
export async function submitPaperAttempt(attemptId: string): Promise<{ resultStatus: string; marksAwarded?: number; totalMarks?: number; manualMarksPending: number }> {
  return postPaperApi('/api/paper/submit', { attemptId });
}
export async function fetchOwnPaperAttempt(attemptId: string): Promise<Record<string, any> | null> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to continue.');
  const snap = await getDoc(doc(db, 'paper_attempts', attemptId));
  if (!snap.exists() || snap.data().studentUid !== user.uid) return null;
  return { id: snap.id, ...snap.data() };
}
