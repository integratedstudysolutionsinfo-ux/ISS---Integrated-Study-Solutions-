import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);
function signImageParams(params: Record<string, string | number>, secret: string): string {
  const canonical = Object.keys(params).filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort().map(key => `${key}=${params[key]}`).join('&');
  return createHash('sha1').update(canonical + secret, 'utf8').digest('hex');
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Secure question-paper service is unavailable.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const authUser = await adminAuth.getUser(decoded.uid);
    if (!authUser.emailVerified) return reply(res, 403, { error: 'Please verify your email before opening an examination paper.' });
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const user = userSnap.data() || {};
    if (!userSnap.exists || user.role !== 'student' || user.status === 'suspended') return reply(res, 403, { error: 'An active student account is required.' });
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const examId = typeof body.examId === 'string' ? body.examId.trim() : '';
    const version = Number(body.version);
    if (!examId || examId.length > 150 || !Number.isInteger(version) || version < 1) return reply(res, 400, { error: 'A valid examination and paper version are required.' });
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
    if (!eligibility.empty && eligibility.docs.some(record => record.data().isEligible !== true)) return reply(res, 403, { error: 'Your examination access is restricted.' });
    const examSnap = await adminDb.collection('paper_exams').doc(examId).get();
    if (!examSnap.exists || examSnap.data()?.status !== 'PUBLISHED') return reply(res, 404, { error: 'Published examination not found.' });
    const exam = examSnap.data() || {};
    if (Number(exam.publishedVersion) !== version) return reply(res, 409, { error: 'This question-paper version is no longer active.' });
    const now = Date.now();
    const startAt = exam.startAt ? Date.parse(String(exam.startAt)) : null;
    const endAt = exam.endAt ? Date.parse(String(exam.endAt)) : null;
    if (startAt !== null && !Number.isFinite(startAt)) return reply(res, 409, { error: 'The examination start time is invalid.' });
    if (endAt !== null && !Number.isFinite(endAt)) return reply(res, 409, { error: 'The examination end time is invalid.' });
    if (startAt !== null && now < startAt) return reply(res, 403, { error: 'This examination has not started yet.' });
    if (endAt !== null && now > endAt) return reply(res, 403, { error: 'The examination window has closed.' });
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
    const questions = await adminDb.collection('paper_exams').doc(examId)
      .collection('student_versions').doc(String(version)).collection('questions').orderBy('order').get();
    if (questions.empty) return reply(res, 404, { error: 'The published question paper is unavailable.' });
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    const hasPrivateQuestionImages = questions.docs.some(item => item.data()?.imageAsset?.category === 'paper_question_image');\n    if (hasPrivateQuestionImages && (!cloudName || !apiKey || !apiSecret)) return reply(res, 503, { error: 'Private question images are temporarily unavailable.' });\n    const studentQuestions = [];
    for (const item of questions.docs) {
      const question = { id: item.id, ...item.data() } as Record<string, any>;
      const asset = question.imageAsset;
      if (asset?.provider === 'cloudinary' && asset.category === 'paper_question_image' &&
        asset.deliveryType === 'authenticated' && asset.resourceType === 'image' &&
        typeof asset.publicId === 'string' && cloudName && apiKey && apiSecret) {
        const timestamp = Math.floor(Date.now() / 1000);
        const params: Record<string, string | number> = {
          expires_at: timestamp + 300, format: String(asset.format),
          public_id: String(asset.publicId), timestamp, type: 'authenticated'
        };
        const signature = signImageParams(params, apiSecret);
        const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)])), api_key: apiKey, signature });
        question.imageUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/download?${query.toString()}`;
      }
      delete question.imageAsset; // Students receive only the short-lived signed delivery URL, never Cloudinary asset metadata.
      studentQuestions.push(question);
    }
    return reply(res, 200, { success: true, questions: studentQuestions });
  } catch (error: any) {
    console.error('[Paper student questions]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not load the question paper. Please retry.' });
  }
}
