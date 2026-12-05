import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);
function signParams(params: Record<string, string | number>, secret: string): string {
  const canonical = Object.keys(params).filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort().map(key => `${key}=${params[key]}`).join('&');
  return createHash('sha1').update(canonical + secret, 'utf8').digest('hex');
}
export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Private question image delivery is unavailable.' });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return reply(res, 503, { error: 'Private image delivery is not configured.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const staffSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const staff = staffSnap.data() || {};
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const examId = typeof body.examId === 'string' ? body.examId.trim() : '';
    const questionId = typeof body.questionId === 'string' ? body.questionId.trim() : '';
    const version = Number(body.version || 0);
    if (!examId || !questionId) return reply(res, 400, { error: 'Examination and question identifiers are required.' });
    const examSnap = await adminDb.collection('paper_exams').doc(examId).get();
    if (!examSnap.exists) return reply(res, 404, { error: 'Examination not found.' });
    const exam = examSnap.data() || {};
    const role = String(staff.role || '');
    const isStaff = staffSnap.exists && ['admin', 'teacher'].includes(role) && staff.status !== 'suspended';
    if (isStaff) {
      const assigned = [...(Array.isArray(staff.assignedCourseIds) ? staff.assignedCourseIds : []), ...(Array.isArray(staff.assignedProgramIds) ? staff.assignedProgramIds : [])].map(String);
      if (role === 'teacher' && exam.createdBy !== decoded.uid && !assigned.includes(String(exam.courseId || '')) && !assigned.includes(String(exam.programId || ''))) {
        return reply(res, 403, { error: 'You are not assigned to this examination.' });
      }
    } else {
      if (role !== 'student' || staff.status === 'suspended' || exam.status !== 'PUBLISHED' || version !== Number(exam.publishedVersion)) {
        return reply(res, 403, { error: 'You are not authorized to view this question image.' });
      }
      const authUser = await adminAuth.getUser(decoded.uid);
      if (!authUser.emailVerified) return reply(res, 403, { error: 'Please verify your email before viewing the question image.' });
      let studentSnap = await adminDb.collection('students').doc(decoded.uid).get();
      if (!studentSnap.exists) {
        const byUid = await adminDb.collection('students').where('userId', '==', decoded.uid).limit(1).get();
        if (!byUid.empty) studentSnap = byUid.docs[0];
      }
      if (!studentSnap.exists && decoded.email) {
        const byEmail = await adminDb.collection('students').where('email', '==', String(decoded.email).toLowerCase()).limit(1).get();
        if (!byEmail.empty) studentSnap = byEmail.docs[0];
      }
      if (!studentSnap.exists) return reply(res, 403, { error: 'Student profile not found.' });
      const student = studentSnap.data() || {};
      if (student.examEligible === false) return reply(res, 403, { error: 'Your student profile is not eligible for examinations.' });
      const studentId = String(student.studentId || studentSnap.id);
      const eligibility = await adminDb.collection('exam_eligibility').where('studentId', '==', studentId).limit(20).get();
      if (!eligibility.empty && eligibility.docs.some(record => record.data().isEligible !== true)) return reply(res, 403, { error: 'Your examination access is restricted.' });
      const now = Date.now();
      const startAt = exam.startAt ? Date.parse(String(exam.startAt)) : null;
      const endAt = exam.endAt ? Date.parse(String(exam.endAt)) : null;
      if (startAt !== null && (!Number.isFinite(startAt) || now < startAt)) return reply(res, 403, { error: 'This examination is not currently available.' });
      if (endAt !== null && (!Number.isFinite(endAt) || now > endAt)) return reply(res, 403, { error: 'This examination is not currently available.' });
      const courses = Array.isArray(student.courseIds) ? student.courseIds.map(String) : [];
      const batch = String(student.batchId || student.academicBatch || student.batch || '');
      if (exam.batchId && String(exam.batchId).toUpperCase() !== 'ALL' && String(exam.batchId) !== batch && !courses.includes(String(exam.batchId))) {
        return reply(res, 403, { error: 'This paper is not assigned to your batch.' });
      }
      const requiredCourse = String(exam.courseId || '');
      if (requiredCourse && !courses.includes(requiredCourse)) return reply(res, 403, { error: 'This paper is not assigned to your course.' });
      if (exam.programId) {
        let matches = [String(student.programId || ''), ...courses].includes(String(exam.programId));
        if (!matches && batch) {
          const batchSnap = await adminDb.collection('batches').doc(batch).get();
          matches = batchSnap.exists && String(batchSnap.data()?.programId || '') === String(exam.programId);
        }
        if (!matches) return reply(res, 403, { error: 'This paper is not assigned to your program.' });
      }
    }
    const base = adminDb.collection('paper_exams').doc(examId);
    const questionRef = isStaff
      ? (version > 0
        ? base.collection('versions').doc(String(version)).collection('questions').doc(questionId)
        : base.collection('draft_questions').doc(questionId))
      : base.collection('student_versions').doc(String(version)).collection('questions').doc(questionId);
    const questionSnap = await questionRef.get();
    if (!questionSnap.exists) return reply(res, 404, { error: 'Question image record not found.' });
    const asset = questionSnap.data()?.imageAsset;
    if (!asset || asset.provider !== 'cloudinary' || asset.category !== 'paper_question_image' ||
      asset.deliveryType !== 'authenticated' || asset.resourceType !== 'image' ||
      typeof asset.publicId !== 'string' || !asset.publicId.startsWith(`iss/private/${String(asset.ownerUid || '')}/paper_question_image/`)) {
      return reply(res, 404, { error: 'Question image is unavailable.' });
    }
    const timestamp = Math.floor(Date.now() / 1000);
    const expiresAt = timestamp + 300;
    const params: Record<string, string | number> = {
      expires_at: expiresAt, format: String(asset.format), public_id: String(asset.publicId),
      timestamp, type: 'authenticated'
    };
    const signature = signParams(params, apiSecret);
    const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)])), api_key: apiKey, signature });
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/download?${query.toString()}`;
    return reply(res, 200, { url, expiresAt });
  } catch (error: any) {
    console.error('[Paper question image delivery]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not securely prepare this question image.' });
  }
}
