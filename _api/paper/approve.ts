import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Result approval service is unavailable.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const staffSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const staff = staffSnap.data() || {};
    if (!staffSnap.exists || !['admin', 'teacher'].includes(String(staff.role)) || staff.status === 'suspended') return reply(res, 403, { error: 'Teacher or administrator approval is required.' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    if (!attemptId) return reply(res, 400, { error: 'Attempt ID is required.' });
    const ref = adminDb.collection('paper_attempts').doc(attemptId);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.status !== 'SUBMITTED') return reply(res, 404, { error: 'Submitted attempt not found.' });
    const data = snap.data() || {};
    const examSnap = await adminDb.collection('paper_exams').doc(String(data.examId)).get();
    if (!examSnap.exists) return reply(res, 404, { error: 'Examination not found.' });
    const exam = examSnap.data() || {};
    const assignedCourses = Array.isArray(staff.assignedCourseIds) ? staff.assignedCourseIds.map(String) : [];
    const assignedPrograms = Array.isArray(staff.assignedProgramIds) ? staff.assignedProgramIds.map(String) : [];
    const hasAssignment = (exam.courseId && assignedCourses.includes(String(exam.courseId))) ||
      (exam.programId && (assignedPrograms.includes(String(exam.programId)) || assignedCourses.includes(String(exam.programId))));
    if (staff.role === 'teacher' && exam.createdBy !== decoded.uid && !hasAssignment) {
      return reply(res, 403, { error: 'You can only approve results for examinations assigned to your programs or courses.' });
    }
    if (data.resultStatus !== 'PENDING_APPROVAL' || Number(data.manualMarksPending || 0) > 0) {
      return reply(res, 409, { error: 'This result is not ready for approval.' });
    }
    await ref.update({ resultStatus: 'PUBLISHED', approvedBy: decoded.uid, approvedAt: FieldValue.serverTimestamp() });
    return reply(res, 200, { success: true, resultStatus: 'PUBLISHED' });
  } catch (error: any) {
    console.error('[Paper result approval]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not approve this result.' });
  }
}
