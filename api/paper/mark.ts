import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Secure marking service is unavailable.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const staffSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const staff = staffSnap.data() || {};
    if (!staffSnap.exists || !['admin', 'teacher'].includes(String(staff.role)) || staff.status === 'suspended') {
      return reply(res, 403, { error: 'Only authorized examination staff can mark answers.' });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    const manualMarks = body.manualMarks;
    const questionFeedback = body.questionFeedback && typeof body.questionFeedback === 'object' && !Array.isArray(body.questionFeedback) ? body.questionFeedback as Record<string, unknown> : {};
    if (!attemptId || !manualMarks || typeof manualMarks !== 'object' || Array.isArray(manualMarks)) {
      return reply(res, 400, { error: 'Attempt ID and manual marks are required.' });
    }
    const attemptRef = adminDb.collection('paper_attempts').doc(attemptId);
    const attemptSnap = await attemptRef.get();
    if (!attemptSnap.exists || attemptSnap.data()?.status !== 'SUBMITTED') return reply(res, 404, { error: 'Submitted attempt not found.' });
    const attempt = attemptSnap.data() || {};
    if (attempt.resultStatus === 'PUBLISHED') return reply(res, 409, { error: 'This result has already been published and is locked.' });
    const examRef = adminDb.collection('paper_exams').doc(String(attempt.examId));
    const examSnap = await examRef.get();
    if (!examSnap.exists) return reply(res, 404, { error: 'Examination not found.' });
    const exam = examSnap.data() || {};
    const assignedCourses = Array.isArray(staff.assignedCourseIds) ? staff.assignedCourseIds.map(String) : [];
    const assignedPrograms = Array.isArray(staff.assignedProgramIds) ? staff.assignedProgramIds.map(String) : [];
    const hasAssignment = (exam.courseId && assignedCourses.includes(String(exam.courseId))) ||
      (exam.programId && (assignedPrograms.includes(String(exam.programId)) || assignedCourses.includes(String(exam.programId))));
    if (staff.role === 'teacher' && exam.createdBy !== decoded.uid && !hasAssignment) {
      return reply(res, 403, { error: 'You can only mark examinations assigned to your programs or courses.' });
    }
    const questions = await examRef.collection('versions').doc(String(attempt.examVersion)).collection('questions').get();
    const questionMap = new Map(questions.docs.map(item => [item.id, item.data()]));
    let manualTotal = 0;
    const checked: Record<string, number> = {};
    for (const [questionId, raw] of Object.entries(manualMarks)) {
      const question = questionMap.get(questionId);
      if (!question || (question.type === 'MCQ' && attempt.deliveryMode !== 'PRINTED')) return reply(res, 400, { error: 'Manual marks contain an invalid question.' });
      const value = Number(raw);
      const maximum = Math.max(0, Number(question.marks) || 0);
      if (!Number.isFinite(value) || value < 0 || value > maximum) return reply(res, 400, { error: 'A mark is outside its question maximum.' });
      checked[questionId] = value;
      manualTotal += value;
    }
    const manualMaximum = questions.docs.reduce((sum, item) => {
      const data = item.data();
      return sum + (data.type === 'MCQ' && attempt.deliveryMode !== 'PRINTED' ? 0 : Math.max(0, Number(data.marks) || 0));
    }, 0);
    const expectedManualQuestions = attempt.deliveryMode === 'PRINTED'
      ? questions.size
      : questions.size - questions.docs.filter(item => item.data().type === 'MCQ').length;
    if (Object.keys(checked).length !== expectedManualQuestions) {
      return reply(res, 400, { error: 'Please mark every written question before finalizing assessment.' });
    }
    const awarded = (attempt.deliveryMode === 'PRINTED' ? 0 : Number(attempt.autoMarks || 0)) + manualTotal;
    const total = Number(attempt.totalMarks || exam.totalMarks || 0);
    const resultStatus = 'PENDING_APPROVAL';
    const responseSummary = Array.isArray(attempt.responseSummary) ? attempt.responseSummary.map((item: any) => {
      const question = questionMap.get(String(item.questionId));
      const rawFeedback = questionFeedback[String(item.questionId)];
      const feedback = typeof rawFeedback === 'string' ? rawFeedback.trim().slice(0, 1200) : '';
      const manuallyMarked = Object.prototype.hasOwnProperty.call(checked, item.questionId);
      const autoMarked = item.type === 'MCQ' && attempt.deliveryMode !== 'PRINTED';
      const correctAnswer = question?.type === 'MCQ' && Array.isArray(question.options)
        ? String(question.options[Number(question.correctOptionIndex)] ?? '')
        : String(question?.expectedAnswer || '');
      return {
        ...item,
        ...(manuallyMarked ? { marksAwarded: checked[item.questionId], markingStatus: 'COMPLETED' } : {}),
        ...(feedback ? { teacherFeedback: feedback } : { teacherFeedback: '' }),
        ...(correctAnswer ? { correctAnswer } : {}),
        ...(autoMarked ? { markingStatus: 'COMPLETED' } : {})
      };
    }) : [];
    await attemptRef.update({
      responseSummary,
      questionFeedback: Object.fromEntries(Object.entries(questionFeedback).map(([id, value]) => [id, typeof value === 'string' ? value.trim().slice(0, 1200) : ''])),
      manualMarks: checked, manualMarksAwarded: manualTotal,
      manualMarksPossible: manualMaximum, manualMarksPending: 0,
      marksAwarded: awarded, percentage: total > 0 ? Math.round((awarded / total) * 10000) / 100 : 0,
      resultStatus, markedBy: decoded.uid, markedAt: FieldValue.serverTimestamp(),
      markingStatus: 'COMPLETED'
    });
    return reply(res, 200, { success: true, marksAwarded: awarded, totalMarks: total, resultStatus });
  } catch (error: any) {
    console.error('[Paper exam marking]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not save marking. Please retry.' });
  }
}
