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
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    const answers = body.answers;
    if (!attemptId || !answers || typeof answers !== 'object' || Array.isArray(answers) || JSON.stringify(answers).length > 500000) {
      return reply(res, 400, { error: 'Invalid answer data.' });
    }
    const attemptRef = adminDb.collection('paper_attempts').doc(attemptId);
    const attemptSnap = await attemptRef.get();
    if (!attemptSnap.exists || attemptSnap.data()?.studentUid !== decoded.uid) return reply(res, 404, { error: 'Examination attempt not found.' });
    const attempt = attemptSnap.data() || {};
    if (attempt.status !== 'IN_PROGRESS') return reply(res, 409, { error: 'This examination has already been submitted.' });
    if (attempt.deadlineAt?.toMillis && attempt.deadlineAt.toMillis() <= Date.now()) return reply(res, 409, { error: 'Your examination time has expired. Submit your saved answers.' });
    const questionsSnap = await adminDb.collection('paper_exams').doc(String(attempt.examId))
      .collection('versions').doc(String(attempt.examVersion)).collection('questions').get();
    const validIds = new Set(questionsSnap.docs.map(question => question.id));
    const entries = Object.entries(answers);
    if (entries.length > validIds.size || entries.some(([id]) => !validIds.has(id))) return reply(res, 400, { error: 'The answer sheet contains an unknown question.' });
    for (const [, answer] of entries) {
      if (answer === null || answer === undefined) return reply(res, 400, { error: 'An answer has invalid content.' });
      if (typeof answer === 'string' && answer.length > 20000) return reply(res, 400, { error: 'An answer is too long.' });
      if (typeof answer === 'object' && JSON.stringify(answer).length > 20000) return reply(res, 400, { error: 'An answer is too long.' });
      if (!['string', 'number', 'object'].includes(typeof answer)) return reply(res, 400, { error: 'An answer has an unsupported format.' });
    }
    await attemptRef.update({ answers, updatedAt: FieldValue.serverTimestamp() });
    return reply(res, 200, { success: true, savedAt: new Date().toISOString() });
  } catch (error: any) {
    console.error('[Paper exam save]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not save your answers. Please retry.' });
  }
}
