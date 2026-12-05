import type { IncomingMessage, ServerResponse } from 'node:http';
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
  let diagnosticStage = 'request validation';
  let diagnosticTestId = '';
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { success: false, error: 'Method not allowed.' });
  }
  if (!adminAuth || !adminDb) return reply(res, 503, { success: false, error: 'Exam service is not configured.' });

  try {
    const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
    if (!match) return reply(res, 401, { success: false, error: 'Authentication required.' });
    diagnosticStage = 'Firebase token verification';
    const decoded = await adminAuth.verifyIdToken(match[1], true);
    if (!decoded.uid) return reply(res, 401, { success: false, error: 'Authentication token is invalid.' });
    // Verify against the current Firebase Auth user record, not only the token's
    // email_verified claim, which can be stale after the student verifies email.
    diagnosticStage = 'Firebase user verification status';
    const authUser = await adminAuth.getUser(decoded.uid);
    if (!authUser.emailVerified) {
      const tokenProjectId = typeof decoded.aud === 'string' ? decoded.aud : 'unknown';
      const apiProjectId = String(adminAuth.app.options.projectId || process.env.FIREBASE_PROJECT_ID || 'unknown');
      console.warn('[CBT questions] Email verification check failed', {
        uid: decoded.uid,
        email: authUser.email || decoded.email || null,
        emailVerified: authUser.emailVerified,
        tokenProjectId,
        apiProjectId,
      });
      return reply(res, 403, {
        success: false,
        error: `Firebase Authentication reports emailVerified=false for this signed-in account. API project: ${apiProjectId}; sign-in token project: ${tokenProjectId}. This is an Authentication verification issue, not an admission-status issue.`,
      });
    }

    diagnosticStage = 'ISS user profile lookup';
    const userDoc = await adminDb.collection('users').doc(decoded.uid).get();
    const user = userDoc.data() || {};
    if (!userDoc.exists || user.role !== 'student' || user.status === 'suspended') {
      return reply(res, 403, { success: false, error: 'An active student profile is required.' });
    }

    diagnosticStage = 'ISS student profile lookup';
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
    diagnosticTestId = testId;
    if (!testId) return reply(res, 400, { success: false, error: 'Test ID is required.' });

    diagnosticStage = 'test record lookup';
    const testDoc = await adminDb.collection('tests').doc(testId).get();
    if (!testDoc.exists || testDoc.data()?.status !== 'PUBLISHED') return reply(res, 404, { success: false, error: 'Published test not found.' });
    const test = testDoc.data() || {};

    const courseId = typeof test.courseId === 'string' ? test.courseId.trim() : '';
    const testBatch = typeof test.batchId === 'string' ? test.batchId.trim() : '';
    const courseIds = Array.isArray(student.courseIds) ? student.courseIds.map(String) : [];
    const studentBatchId = String(student.batchId || '').trim();
    const studentBatchName = String(student.academicBatch || student.batch || '').trim().toLowerCase();
    const testBatchName = String(test.batchName || '').trim().toLowerCase();
    const programId = typeof test.programId === 'string' ? test.programId.trim() : '';
    const studentProgramId = String(student.programId || courseIds[0] || '').trim();
    if (courseId && !courseIds.includes(courseId)) return reply(res, 403, { success: false, error: 'This test is not assigned to your enrolled course.' });
    if (!courseId && programId && studentProgramId && studentProgramId !== programId) {
      return reply(res, 403, { success: false, error: 'This test is not assigned to your enrolled programme.' });
    }
    const batchIsUniversal = !testBatch || testBatch.toUpperCase() === 'ALL';
    const batchMatches = batchIsUniversal ||
      (studentBatchId && studentBatchId === testBatch) ||
      (studentBatchName && testBatchName && studentBatchName === testBatchName);
    if (!batchMatches) {
      return reply(res, 403, { success: false, error: 'This test is not assigned to your batch. Ask the academy office to assign you to the test batch.' });
    }
    if (student.examEligible === false) return reply(res, 403, { success: false, error: 'Your student profile is not currently eligible for examinations.' });
    const studentId = String(student.studentId || student.id || studentDoc.id);
    diagnosticStage = 'exam eligibility lookup';
    const eligibility = await adminDb.collection('exam_eligibility').where('studentId', '==', studentId).limit(20).get();
    if (!eligibility.empty && eligibility.docs.some(record => record.data().isEligible !== true)) {
      return reply(res, 403, { success: false, error: 'Exam eligibility is restricted. Please contact the accounts office.' });
    }

    if (test.isScheduled) {
      const start = toMillis(test.scheduledStartDateTime);
      const end = test.scheduledEndDateTime ? toMillis(test.scheduledEndDateTime) : null;
      const now = Date.now();
      if (!Number.isFinite(start)) return reply(res, 403, { success: false, error: 'This scheduled test has an invalid start time.' });
      if (now < start) return reply(res, 403, { success: false, error: 'This test has not started yet.' });
      if (end !== null && (!Number.isFinite(end) || now > end)) return reply(res, 403, { success: false, error: 'The test access window has closed.' });
    }

    diagnosticStage = 'student-safe question bank lookup';
    const testRef = adminDb.collection('tests').doc(testId);
    const safeRef = testRef.collection('student_questions');
    let safeSnap = await safeRef.limit(500).get();

    // Older tests may predate the student-safe projection. If it is absent,
    // build it from the protected question bank on the server. Never return
    // correctOptionIndex or explanation to the student.
    if (safeSnap.empty) {
      const protectedSnap = await testRef.collection('questions').limit(500).get();
      if (protectedSnap.empty) {
        console.error('[CBT questions] No question documents found', {
          testId,
          projectId: process.env.FIREBASE_PROJECT_ID || null,
          databaseId: process.env.FIRESTORE_DATABASE_ID || 'ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab',
        });
        return reply(res, 404, {
          success: false,
          error: 'This test has no question documents in the configured ISS Firestore database. The test record exists, but its question bank is empty here.',
        });
      }

      const migration = adminDb.batch();
      protectedSnap.docs.forEach(questionDoc => {
        const data = questionDoc.data();
        migration.set(safeRef.doc(questionDoc.id), {
          id: questionDoc.id,
          questionText: data.questionText || '',
          options: Array.isArray(data.options) ? data.options : [],
          order: Number(data.order) || 0,
        }, { merge: true });
      });
      diagnosticStage = 'student-safe question projection migration';
      await migration.commit();
      diagnosticStage = 'verify migrated student-safe questions';
      safeSnap = await safeRef.limit(500).get();
      console.info('[CBT questions] Created student-safe projection from protected bank', {
        testId, protectedCount: protectedSnap.size, projectedCount: safeSnap.size,
      });
    }

    diagnosticStage = 'format question response';
    const questions = safeSnap.docs.map(d => {
      const data = d.data();
      return { id: d.id, questionText: data.questionText || '', options: Array.isArray(data.options) ? data.options : [], order: Number(data.order) || 0 };
    }).sort((a, b) => a.order - b.order);
    return reply(res, 200, { success: true, questions });
  } catch (error: any) {
    const safeMessage = String(error?.message || 'Unknown server error').replace(/[\r\n]+/g, ' ').slice(0, 240);
    console.error('[CBT Vercel questions] Failed:', {
      stage: diagnosticStage, testId: diagnosticTestId || null,
      message: safeMessage, code: error?.code || null,
      projectId: adminAuth?.app.options.projectId || process.env.FIREBASE_PROJECT_ID || null,
      databaseId: process.env.FIRESTORE_DATABASE_ID || 'ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab'
    });
    return reply(res, 500, {
      success: false,
      error: `Question service failed during ${diagnosticStage}: ${safeMessage}`
    });
  }
}
