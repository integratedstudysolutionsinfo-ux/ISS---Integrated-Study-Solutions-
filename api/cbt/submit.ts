import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type ApiRequest = IncomingMessage & {
  method?: string;
  headers: IncomingMessage['headers'];
  body?: unknown;
};
type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (value: unknown) => void;
};

function reply(res: ApiResponse, status: number, body: unknown) {
  return res.status(status).json(body);
}

function toMillis(value: any): number {
  if (value && typeof value.toMillis === 'function') return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  return typeof value === 'string' ? Date.parse(value) : NaN;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { success: false, error: 'Method not allowed.' });
  }
  if (!adminAuth || !adminDb) {
    return reply(res, 503, { success: false, error: 'Secure grading service is not configured.' });
  }

  try {
    const authorization = String(req.headers.authorization || '');
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return reply(res, 401, { success: false, error: 'Authentication required.' });

    const decoded = await adminAuth.verifyIdToken(tokenMatch[1], true);
    if (!decoded.uid) return reply(res, 401, { success: false, error: 'Authentication token is invalid.' });
    // Read the current Auth record so a recently verified account is not
    // rejected because its ID token still contains an old email_verified claim.
    const authUser = await adminAuth.getUser(decoded.uid);
    if (!authUser.emailVerified) {
      return reply(res, 403, { success: false, error: 'A verified student account is required.' });
    }

    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    const user = userDoc.data() || {};
    if (!userDoc.exists || user.role !== 'student' || user.status === 'suspended') {
      return reply(res, 403, { success: false, error: 'An active student profile is required.' });
    }

    let studentDoc = await adminDb.collection('students').doc(decoded.uid).get();
    if (!studentDoc.exists) {
      const byUserId = await adminDb.collection('students').where('userId', '==', decoded.uid).limit(1).get();
      if (!byUserId.empty) studentDoc = byUserId.docs[0];
    }
    if (!studentDoc.exists && decoded.email) {
      const byEmail = await adminDb.collection('students').where('email', '==', String(decoded.email).toLowerCase()).limit(1).get();
      if (!byEmail.empty) studentDoc = byEmail.docs[0];
    }
    if (!studentDoc.exists) return reply(res, 403, { success: false, error: 'No student profile is linked to this account.' });

    const student = studentDoc.data() || {};
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    const testId = typeof body.testId === 'string' ? body.testId.trim() : '';
    const submittedAnswers = body.answers;
    if (!testId || !Array.isArray(submittedAnswers) || submittedAnswers.length > 500) {
      return reply(res, 400, { success: false, error: 'A valid test ID and answer list are required.' });
    }

    const testDoc = await adminDb.collection('tests').doc(testId).get();
    if (!testDoc.exists || testDoc.data()?.status !== 'PUBLISHED') {
      return reply(res, 404, { success: false, error: 'Published test not found.' });
    }
    const test = testDoc.data() || {};

    const courseId = typeof test.courseId === 'string' ? test.courseId.trim() : '';
    const batchIdForTest = typeof test.batchId === 'string' ? test.batchId.trim() : '';
    const studentCourseIds = Array.isArray(student.courseIds) ? student.courseIds.map(String) : [];
    const studentBatchId = String(student.batchId || student.academicBatch || student.batch || '').trim();
    const programId = typeof test.programId === 'string' ? test.programId.trim() : '';
    if (courseId && !studentCourseIds.includes(courseId)) {
      return reply(res, 403, { success: false, error: 'This test is not assigned to your enrolled course.' });
    }
    if (!courseId && programId && student.programId && String(student.programId) !== programId) {
      return reply(res, 403, { success: false, error: 'This test is not assigned to your enrolled programme.' });
    }
    if (batchIdForTest && studentBatchId !== batchIdForTest && !studentCourseIds.includes(batchIdForTest)) {
      return reply(res, 403, { success: false, error: 'This test is not assigned to your batch.' });
    }
    if (student.examEligible === false) {
      return reply(res, 403, { success: false, error: 'Your student profile is not currently eligible for examinations.' });
    }
    const studentId = String(student.studentId || student.id || studentDoc.id);
    const eligibility = await adminDb.collection('exam_eligibility').where('studentId', '==', studentId).limit(20).get();
    if (!eligibility.empty && eligibility.docs.some(record => record.data().isEligible !== true)) {
      return reply(res, 403, { success: false, error: 'Exam eligibility is restricted. Please contact the accounts office.' });
    }

    const now = Date.now();
    if (test.isScheduled) {
      const start = toMillis(test.scheduledStartDateTime);
      const end = test.scheduledEndDateTime ? toMillis(test.scheduledEndDateTime) : null;
      if (!Number.isFinite(start)) return reply(res, 403, { success: false, error: 'This scheduled test has an invalid start time.' });
      if (now < start) return reply(res, 403, { success: false, error: 'This test has not started yet.' });
      if (end !== null && (!Number.isFinite(end) || now > end)) {
        return reply(res, 403, { success: false, error: 'The test submission window has closed.' });
      }
    }

    const questionSnap = await adminDb.collection('tests').doc(testId).collection('questions').orderBy('order').limit(500).get();
    if (questionSnap.empty) return reply(res, 409, { success: false, error: 'This test has no configured questions.' });

    const questionMap = new Map(questionSnap.docs.map(question => [question.id, question.data()]));
    const seen = new Set<string>();
    let correct = 0;
    let incorrect = 0;
    let skipped = 0;
    const detailedAnswers: any[] = [];

    for (const answer of submittedAnswers) {
      const questionId = typeof answer?.questionId === 'string' ? answer.questionId : '';
      const selected = Number(answer?.selectedOptionIndex);
      if (!questionId || seen.has(questionId) || !questionMap.has(questionId)) {
        return reply(res, 400, { success: false, error: 'Invalid or duplicate question response.' });
      }
      seen.add(questionId);
      const question: any = questionMap.get(questionId);
      const options = Array.isArray(question.options) ? question.options : [];
      if (!Number.isInteger(selected) || selected < -1 || selected >= options.length) {
        return reply(res, 400, { success: false, error: 'Invalid selected answer option.' });
      }
      const isSkipped = selected === -1;
      const isCorrect = !isSkipped && selected === Number(question.correctOptionIndex);
      if (isSkipped) skipped++;
      else if (isCorrect) correct++;
      else incorrect++;
      detailedAnswers.push({
        questionId, selectedOptionIndex: selected, isCorrect,
        questionText: question.questionText || '', options,
        correctOptionIndex: Number(question.correctOptionIndex),
        explanation: question.explanation || ''
      });
    }

    for (const question of questionSnap.docs) {
      if (seen.has(question.id)) continue;
      skipped++;
      const data = question.data();
      detailedAnswers.push({
        questionId: question.id, selectedOptionIndex: -1, isCorrect: false,
        questionText: data.questionText || '',
        options: Array.isArray(data.options) ? data.options : [],
        correctOptionIndex: Number(data.correctOptionIndex),
        explanation: data.explanation || ''
      });
    }

    const marksPerQuestion = Number(test.marksPerQuestion) || (Number(test.totalMarks) / questionSnap.size) || 1;
    const totalMarks = Number(test.totalMarks) || questionSnap.size * marksPerQuestion;
    const score = Math.round(correct * marksPerQuestion);
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const studentName = String(student.fullName || student.name || decoded.name || 'Student');
    const rollNo = String(student.rollNo || student.registrationNumber || '');
    let batchName = '';
    if (studentBatchId) {
      const assignedBatchDoc = await adminDb.collection('batches').doc(studentBatchId).get();
      if (assignedBatchDoc.exists) batchName = String(assignedBatchDoc.data()?.name || '');
    }
    if (!batchName && student.academicBatch && String(student.academicBatch) !== studentBatchId) batchName = String(student.academicBatch);
    if (!batchName && student.batch && typeof student.batch === 'string' && student.batch !== studentBatchId) batchName = student.batch;
    if (!batchName) batchName = 'Batch not recorded';
    const submissionRef = adminDb.collection('test_submissions').doc(`${encodeURIComponent(testId)}_${decoded.uid}`);
    const resultRef = adminDb.collection('results').doc(`cbt_${encodeURIComponent(testId)}_${decoded.uid}`);

    const submissionData = {
      testId, testTitle: String(test.title || 'CBT Examination'),
      studentUid: decoded.uid, studentId, studentName, rollNo,
      batchId: studentBatchId, batchName, subject: String(test.subject || ''),
      score, totalMarks, percentage, correctAnswers: correct,
      incorrectAnswers: incorrect, skippedAnswers: skipped,
      answers: detailedAnswers, submittedAt: FieldValue.serverTimestamp()
    };
    const resultData = {
      testId, studentUid: decoded.uid, studentId, studentName, rollNo,
      subject: String(test.subject || ''), testName: String(test.title || 'CBT Examination'),\n      batchId: studentBatchId, batchName,
      marks: `${score} / ${totalMarks}`, obtainedMarks: score, totalMarks,
      percentage, date: new Date().toISOString().split('T')[0],
      createdAt: FieldValue.serverTimestamp()
    };

    await adminDb.runTransaction(async transaction => {
      const existing = await transaction.get(submissionRef);
      const existingResult = await transaction.get(resultRef);
      if (existing.exists || existingResult.exists) throw new Error('ALREADY_SUBMITTED');
      transaction.create(submissionRef, submissionData);
      transaction.create(resultRef, resultData);
    });

    return reply(res, 200, { success: true, submissionId: submissionRef.id });
  } catch (error: any) {
    const message = String(error?.message || '');
    if (message === 'ALREADY_SUBMITTED') {
      return reply(res, 409, { success: false, error: 'You have already submitted this test.' });
    }
    console.error('[CBT Vercel grading] Submission failed:', message);
    return reply(res, 500, { success: false, error: 'Test submission failed. Please try again or contact support.' });
  }
}
