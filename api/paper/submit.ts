import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Secure examination service is unavailable.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const authUser = await adminAuth.getUser(decoded.uid);
    if (!authUser.emailVerified) return reply(res, 403, { error: 'Verified email is required to submit an examination.' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    if (!attemptId) return reply(res, 400, { error: 'Attempt ID is required.' });
    const attemptRef = adminDb.collection('paper_attempts').doc(attemptId);
    const attemptSnap = await attemptRef.get();
    if (!attemptSnap.exists || attemptSnap.data()?.studentUid !== decoded.uid) return reply(res, 404, { error: 'Examination attempt not found.' });
    const attempt = attemptSnap.data() || {};
    if (attempt.status !== 'IN_PROGRESS') return reply(res, 409, { error: 'This examination has already been submitted.' });
    if (attempt.deliveryMode === 'PRINTED' && (!Array.isArray(attempt.answerSheets) || attempt.answerSheets.length === 0)) {
      return reply(res, 409, { error: 'Upload at least one handwritten answer-sheet file before submitting.' });
    }
    const examRef = adminDb.collection('paper_exams').doc(String(attempt.examId));
    const examSnap = await examRef.get();
    if (!examSnap.exists || examSnap.data()?.status !== 'PUBLISHED') return reply(res, 409, { error: 'The published examination is no longer available.' });
    const questionSnap = await examRef.collection('versions').doc(String(attempt.examVersion)).collection('questions').orderBy('order').get();
    if (questionSnap.empty) return reply(res, 409, { error: 'The published paper contains no questions.' });
    const answers = (attempt.answers && typeof attempt.answers === 'object' ? attempt.answers : {}) as Record<string, any>;
    let autoMarks = 0;
    let autoMarksPossible = 0;
    let manualMarksPending = 0;
    let autoCorrect = 0;
    let autoIncorrect = 0;
    let autoSkipped = 0;
    const responseSummary: Record<string, unknown>[] = [];
    questionSnap.docs.forEach(questionDoc => {
      const question = questionDoc.data();
      const answer = answers[questionDoc.id];
      if (attempt.deliveryMode === 'PRINTED') {
        const possible = Math.max(0, Number(question.marks) || 0);
        manualMarksPending += possible;
        responseSummary.push({ questionId: questionDoc.id, type: question.type, prompt: String(question.prompt || ''), options: Array.isArray(question.options) ? question.options : [], answer: null, marksAwarded: null, totalMarks: possible, markingStatus: 'PENDING' });
        return;
      }
      if (question.type === 'MCQ') {
        const possible = Math.max(0, Number(question.marks) || 0);
        autoMarksPossible += possible;
        const selected = Number(answer);
        const valid = Number.isInteger(selected) && selected >= 0 && selected < (Array.isArray(question.options) ? question.options.length : 0);
        const skipped = answer === undefined || answer === null || answer === '';
        const correct = valid && selected === Number(question.correctOptionIndex);
        if (correct) { autoMarks += possible; autoCorrect++; }
        else if (skipped) autoSkipped++;
        else autoIncorrect++;
        responseSummary.push({ questionId: questionDoc.id, type: question.type, prompt: String(question.prompt || ''), options: Array.isArray(question.options) ? question.options : [], answer: skipped ? null : answer, isCorrect: correct, marksAwarded: correct ? possible : 0, totalMarks: possible });
      } else {
        manualMarksPending += Math.max(0, Number(question.marks) || 0);
        responseSummary.push({ questionId: questionDoc.id, type: question.type, prompt: String(question.prompt || ''), answer: answer ?? null, marksAwarded: null, totalMarks: Math.max(0, Number(question.marks) || 0), markingStatus: 'PENDING' });
      }
    });
    const resultStatus = manualMarksPending > 0 ? 'PENDING_MARKING' : 'PENDING_APPROVAL';
    const submission = {
      ...attempt,
      answers,
      responseSummary,
      status: 'SUBMITTED',
      submittedAt: FieldValue.serverTimestamp(),
      autoMarks,
      autoMarksPossible,
      autoCorrect,
      autoIncorrect,
      autoSkipped,
      manualMarksPending,
      marksAwarded: autoMarks,
      percentage: Number(attempt.totalMarks || 0) > 0 ? Math.round((autoMarks / Number(attempt.totalMarks)) * 10000) / 100 : 0,
      resultStatus,
      markedAt: null,
      approvedAt: null
    };
    await adminDb.runTransaction(async transaction => {
      const fresh = await transaction.get(attemptRef);
      if (!fresh.exists || fresh.data()?.status !== 'IN_PROGRESS') throw new Error('ATTEMPT_ALREADY_SUBMITTED');
      transaction.update(attemptRef, submission);
    });
    return reply(res, 200, { success: true, resultStatus, manualMarksPending, ...(resultStatus === 'PUBLISHED' ? { marksAwarded: autoMarks, totalMarks: Number(attempt.totalMarks || 0) } : {}) });
  } catch (error: any) {
    const message = String(error?.message || '');
    if (message === 'ATTEMPT_ALREADY_SUBMITTED') return reply(res, 409, { error: 'This examination has already been submitted.' });
    console.error('[Paper exam submit]', message);
    return reply(res, 500, { error: 'Could not submit the examination. Please contact your teacher.' });
  }
}
