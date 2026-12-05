import type { IncomingMessage, ServerResponse } from 'node:http';
import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type Req = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type Res = ServerResponse & { status: (code: number) => Res; json: (value: unknown) => void };
const reply = (res: Res, status: number, body: unknown) => res.status(status).json(body);

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(res, 405, { error: 'Method not allowed.' }); }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Answer-sheet service is unavailable.' });
  try {
    const token = String(req.headers.authorization || '').match(/^Bearer\\s+(.+)$/i)?.[1];
    if (!token) return reply(res, 401, { error: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(token, true);
    const user = await adminDb.collection('users').doc(decoded.uid).get();
    if (!user.exists || user.data()?.role !== 'student' || user.data()?.status === 'suspended') {
      return reply(res, 403, { error: 'Only an active student can attach an answer sheet.' });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    const attemptId = typeof body.attemptId === 'string' ? body.attemptId : '';
    const asset = body.asset && typeof body.asset === 'object' ? body.asset : {};
    const publicId = typeof asset.publicId === 'string' ? asset.publicId : '';
    const resourceType = asset.resourceType;
    const format = String(asset.format || '').toLowerCase();
    const validFormat = resourceType === 'image'
      ? ['jpg', 'jpeg', 'png', 'webp'].includes(format)
      : resourceType === 'raw' && format === 'pdf';
    if (!attemptId || !validFormat || asset.provider !== 'cloudinary' ||
      asset.deliveryType !== 'authenticated' || asset.category !== 'answer_sheet' ||
      asset.ownerUid !== decoded.uid || !publicId.startsWith(`iss/private/${decoded.uid}/answer_sheet/`) ||
      publicId.includes('..') || publicId.length > 500) {
      return reply(res, 400, { error: 'The answer-sheet file details are invalid.' });
    }
    const attemptRef = adminDb.collection('paper_attempts').doc(attemptId);
    const outcome = await adminDb.runTransaction(async transaction => {
      const snap = await transaction.get(attemptRef);
      if (!snap.exists || snap.data()?.studentUid !== decoded.uid) return { status: 404, error: 'Examination attempt not found.' };
      const attempt = snap.data() || {};
      if (attempt.status !== 'IN_PROGRESS') return { status: 409, error: 'Answer sheets can only be added before submission.' };
      if (attempt.deadlineAt?.toMillis && attempt.deadlineAt.toMillis() <= Date.now()) return { status: 409, error: 'The answer-sheet submission deadline has passed.' };
      const current = Array.isArray(attempt.answerSheets) ? attempt.answerSheets : [];
      if (current.length >= 20) return { status: 409, error: 'You can attach up to 20 answer-sheet files.' };
      if (current.some((item: any) => item?.publicId === publicId)) return { status: 200, duplicate: true };
      const safeAsset = {
        provider: 'cloudinary', publicId, resourceType, format,
        version: Number(asset.version) || 0, bytes: Math.max(0, Number(asset.bytes) || 0),
        originalName: String(asset.originalName || 'Answer sheet').slice(0, 120),
        ownerUid: decoded.uid, category: 'answer_sheet', deliveryType: 'authenticated'
      };
      transaction.update(attemptRef, { answerSheets: FieldValue.arrayUnion(safeAsset), updatedAt: FieldValue.serverTimestamp() });
      return { status: 200, duplicate: false };
    });
    if (outcome.status !== 200) return reply(res, outcome.status, { error: outcome.error });
    return reply(res, 200, { success: true, duplicate: Boolean(outcome.duplicate) });
  } catch (error: any) {
    console.error('[Paper answer sheet attach]', String(error?.message || error));
    return reply(res, 500, { error: 'Could not attach the answer sheet. Please retry.' });
  }
}
