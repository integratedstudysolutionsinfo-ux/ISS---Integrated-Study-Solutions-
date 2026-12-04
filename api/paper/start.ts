import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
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
    if (!authUser.emailVerified) return reply(res, 403, { error: 'Please verify your email before starting an examination.' });
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const user = userSnap.data() || {};
    if (!userSnap.exists || user.role !== 'student' || user.status === 'suspended') return reply(res, 403, { error: 'An active student account is required.' });

    let studentSnap = await adminDb.collection('students').doc(decoded.uid).get();
    if (!studentSnap.exists) {
      const byUid = await adminDb.collection('students').where('userId', '==', decoded.uid).limit(1).get();
      if (!byUid.empty) studentSnap = byUid.docs[0];
    }
    if (!studentSnap.exists && decoded.email) {
      const byEmail = await adminDb.collection('students').where('email', '==', String(decoded.email).toLowerCase()).limit(1).get();
      if (!byEmail.empty) studentSnap = byEmail.docs[0];
    }
    if (!studentSnap.exists) return reply(res, 403, { error: 'No student profile is linked to this account.' });
    const student = studentSnap.data() || {};
    if (student.examEligible === false) return reply(res, 403, { error: 'Your student profile is not eligible for examinations.' });
    const studentId = String(student.studentId || studentSnap.id);
    const eligibility = await adminDb.collection('exam_eligibility').where('studentId', '==', studentId).limit(20).get();
    if (!eligibility.empty && eligibility.docs.some(record => record.data().isEligible !== true)) {
      return reply(res, 403, { error: 'Your examination access is restricted. Please contact the accounts office.' });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const examId = typeof body.examId === 'string' ? body.examId.trim() : '';
    const printedSubmission = body.deliveryMode === 'PRINTED';
    if (!examId || examId.length > 150) return reply(res, 400, { error: 'A valid examination ID is required.' });
    const examRef = adminDb.collection('paper_exams').doc(examId);
    const examSnap = await examRef.get();
    if (!examSnap.exists || examSnap.data()?.status !== 'PUBLISHED') return reply(res, 404, { error: 'Published examination not found.' });
    const exam = examSnap.data() || {};
    if (printedSubmission ? !['PRINTED', 'BOTH'].includes(String(exam.deliveryMode)) : !['ONLINE', 'BOTH'].includes(String(exam.deliveryMode))) {
      return reply(res, 403, { error: printedSubmission ? 'This examination does not accept printed answer sheets.' : 'This paper is available in printed mode only.' });
    }
    const studentBatch = String(student.batchId || student.academicBatch || student.batch || '').trim();
    const examBatch = String(exam.batchId || '').trim();
    const courses = Array.isArray(student.courseIds) ? student.courseIds.map(String) : [];
    if (examBatch && examBatch.toUpperCase() !== 'ALL' && examBatch !== studentBatch && !courses.includes(examBatch)) {
      return reply(res, 403, { error: 'This examination is not assigned to your batch.' });
    }
    const requiredCourse = String(exam.courseId || '').trim();
    if (requiredCourse && !courses.includes(requiredCourse)) return reply(res, 403, { error: 'This examination is not assigned to your enrolled course.' });
    const requiredProgram = String(exam.programId || '').trim();
    if (requiredProgram) {
      const studentPrograms = [String(student.programId || ''), ...courses].filter(Boolean);
      let programMatches = studentPrograms.includes(requiredProgram);
      if (!programMatches && studentBatch) {
        const studentBatchSnap = await adminDb.collection('batches').doc(studentBatch).get();
        programMatches = studentBatchSnap.exists && String(studentBatchSnap.data()?.programId || '') === requiredProgram;
      }
      if (!programMatches) return reply(res, 403, { error: 'This examination is not assigned to your academic program.' });
    }
    const now = Date.now();
    const startAt = exam.startAt ? Date.parse(String(exam.startAt)) : null;
    const endAt = exam.endAt ? Date.parse(String(exam.endAt)) : null;
    if (startAt !== null && !Number.isFinite(startAt)) return reply(res, 409, { error: 'The examination start time is invalid. Please contact your teacher.' });
    if (endAt !== null && !Number.isFinite(endAt)) return reply(res, 409, { error: 'The examination end time is invalid. Please contact your teacher.' });
    if (startAt !== null && Number.isFinite(startAt) && now < startAt) return reply(res, 403, { error: 'This examination has not started yet.' });
    if (endAt !== null && Number.isFinite(endAt) && now > endAt) return reply(res, 403, { error: 'The examination window has closed.' });
    const version = Number(exam.publishedVersion || 0);
    if (!version) return reply(res, 409, { error: 'This examination has no published question version.' });
    const baseAttemptId = printedSubmission ? `${encodeURIComponent(examId)}_${decoded.uid}_printed` : `${encodeURIComponent(examId)}_${decoded.uid}`;
    const priorAttempts = await adminDb.collection('paper_attempts')
      .where('examId', '==', examId).get();
    const orderedAttempts = priorAttempts.docs
      .map(item => ({ id: item.id, data: item.data() }))
      .filter(item => item.data.studentUid === decoded.uid && item.data.deliveryMode === (printedSubmission ? 'PRINTED' : 'ONLINE'))
      .sort((a, b) => Number(b.data.attemptNumber || 1) - Number(a.data.attemptNumber || 1));
    const latest = orderedAttempts[0];
    if (latest && latest.data.status === 'IN_PROGRESS') {
      const latestRef = adminDb.collection('paper_attempts').doc(latest.id);
      const latestData = latest.data;
      const latestDeadline = latestData.deadlineAt?.toMillis?.() || 0;
      if (latestDeadline && latestDeadline <= now) return reply(res, 409, { error: 'Your examination time has expired.' });
      return reply(res, 200, { success: true, attemptId: latest.id, examId, version: latestData.examVersion || latestData.version,
        deadlineAt: latestData.deadlineAt?.toDate?.().toISOString(), answers: latestData.answers || {},
        answerSheets: latestData.answerSheets || [], resumed: true });
    }
    if (latest && latest.data.status === 'SUBMITTED' && latest.data.resultStatus !== 'PUBLISHED') {
      return reply(res, 409, { error: 'Your submitted paper is awaiting teacher or admin approval. You cannot retake it yet.' });
    }
    const attemptNumber = latest ? Number(latest.data.attemptNumber || 1) + 1 : 1;
    const attemptId = attemptNumber === 1 ? baseAttemptId : `${baseAttemptId}_${attemptNumber}`;
    const attemptRef = adminDb.collection('paper_attempts').doc(attemptId);
    const duration = Math.max(1, Number(exam.durationMinutes) || 1);
    const deadlineMs = printedSubmission
      ? (endAt && Number.isFinite(endAt) ? endAt : now + 30 * 24 * 60 * 60 * 1000)
      : Math.min(now + duration * 60_000, endAt && Number.isFinite(endAt) ? endAt : Number.MAX_SAFE_INTEGER);
    let response: Record<string, unknown> = {};
    await adminDb.runTransaction(async transaction => {
      const existing = await transaction.get(attemptRef);
      if (existing.exists) {
        const data = existing.data() || {};
        if (data.status !== 'IN_PROGRESS') throw new Error('ATTEMPT_ALREADY_SUBMITTED');
        if (data.deadlineAt?.toMillis && data.deadlineAt.toMillis() <= now) throw new Error('ATTEMPT_TIME_EXPIRED');
        response = { attemptId, examId, version: data.examVersion || data.version, deadlineAt: data.deadlineAt?.toDate?.().toISOString(), answers: data.answers || {}, answerSheets: data.answerSheets || [], resumed: true };
        return;
      }
      transaction.create(attemptRef, {
        attemptId, attemptNumber, examId, examTitle: String(exam.title || ''), subject: String(exam.subject || ''),
        examVersion: version, studentUid: decoded.uid, studentId, deliveryMode: printedSubmission ? 'PRINTED' : 'ONLINE',
        studentName: String(student.fullName || student.name || decoded.name || 'Student'),
        rollNo: String(student.rollNo || student.registrationNumber || ''),
        batchId: studentBatch, totalMarks: Number(exam.totalMarks || 0),
        durationMinutes: duration, resultApprovalRequired: exam.resultApprovalRequired === true,
        status: 'IN_PROGRESS', answers: {}, answerSheets: [], startedAt: FieldValue.serverTimestamp(),
        deadlineAt: Timestamp.fromMillis(deadlineMs), updatedAt: FieldValue.serverTimestamp()
      });
      response = { attemptId, examId, version, deadlineAt: new Date(deadlineMs).toISOString(), answers: {}, answerSheets: [], resumed: false };
    });
    return reply(res, 200, { success: true, ...response });
  } catch (error: any) {
    const message = String(error?.message || '');
    if (message === 'ATTEMPT_ALREADY_SUBMITTED') return reply(res, 409, { error: 'You have already submitted this examination.' });
    if (message === 'ATTEMPT_TIME_EXPIRED') return reply(res, 409, { error: 'Your examination time has expired.' });
    console.error('[Paper exam start]', message);
    return reply(res, 500, { error: 'Could not start the examination. Please try again.' });
  }
}
