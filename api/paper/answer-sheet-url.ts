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
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Secure file viewing is unavailable.' });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return reply(res, 503, { error: 'Private document delivery is not configured.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const staffSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const staff = staffSnap.data() || {};
    if (!staffSnap.exists || !['admin', 'teacher'].includes(String(staff.role)) || staff.status === 'suspended') {
      return reply(res, 403, { error: 'Only authorized examination staff can view answer sheets.' });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    const publicId = typeof body.publicId === 'string' ? body.publicId : '';
    if (!attemptId || !publicId) return reply(res, 400, { error: 'Attempt and document identifiers are required.' });
    const attemptSnap = await adminDb.collection('paper_attempts').doc(attemptId).get();
    if (!attemptSnap.exists || attemptSnap.data()?.status !== 'SUBMITTED') return reply(res, 404, { error: 'Submitted answer sheet not found.' });
    const attempt = attemptSnap.data() || {};
    const examSnap = await adminDb.collection('paper_exams').doc(String(attempt.examId)).get();
    if (!examSnap.exists) return reply(res, 404, { error: 'Examination not found.' });
    const exam = examSnap.data() || {};
    if (staff.role === 'teacher' && exam.createdBy !== decoded.uid &&
      !(Array.isArray(staff.assignedCourseIds) && exam.courseId && staff.assignedCourseIds.includes(String(exam.courseId)))) {
      return reply(res, 403, { error: 'You are not assigned to this examination.' });
    }
    const files = Array.isArray(attempt.answerSheets) ? attempt.answerSheets : [];
    const asset = files.find((item: any) => item?.publicId === publicId);
    if (!asset || asset.ownerUid !== attempt.studentUid || asset.category !== 'answer_sheet' ||
      asset.deliveryType !== 'authenticated' || !['image', 'raw'].includes(asset.resourceType)) {
      return reply(res, 404, { error: 'Answer-sheet document not found.' });
    }
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    const timestamp = Math.floor(Date.now() / 1000);
    const params: Record<string, string | number> = {
      expires_at: expiresAt,
      format: String(asset.format),
      public_id: String(asset.publicId),
      timestamp,
      type: 'authenticated'
    };
    const signature = signParams(params, apiSecret);
    const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)])), api_key: apiKey, signature });
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${asset.resourceType}/download?${query.toString()}`;
    return reply(res, 200, { url, expiresAt });
  } catch (error: any) {
    console.error('[Paper answer sheet delivery]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not prepare secure document viewing.' });
  }
}
