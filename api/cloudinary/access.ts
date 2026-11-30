import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type ApiRequest = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type ApiResponse = ServerResponse & { status: (code: number) => ApiResponse; json: (value: unknown) => void };

const OWNER_EMAILS = new Set([
  'integratedstudysolutionsinfo@gmail.com',
  'niaz.muhammad758@gmail.com',
]);
const DOCUMENT_FIELDS = new Set([
  'photoBase64', 'candidateCnicDoc', 'parentCnicDoc', 'lastExamDmcDoc',
  'slcDoc', 'feeChallanDoc', 'nocEquivalenceDoc',
]);

function signParams(params: Record<string, string | number>, secret: string): string {
  const canonical = Object.keys(params).sort()
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map((key) => `${key}=${params[key]}`).join('&');
  return createHash('sha1').update(canonical + secret, 'utf8').digest('hex');
}

function reply(res: ApiResponse, status: number, body: unknown) {
  return res.status(status).json(body);
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Method not allowed.' });
  }
  if (!adminAuth || !adminDb) return reply(res, 503, { error: 'Authentication service is not configured.' });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return reply(res, 503, { error: 'Cloudinary is not configured.' });

  try {
    const match = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/i);
    if (!match) return reply(res, 401, { error: 'Sign in is required.' });
    const decoded = await adminAuth.verifyIdToken(match[1], true);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
    const field = typeof body.field === 'string' ? body.field : '';
    if (!/^[A-Za-z0-9_-]{1,150}$/.test(applicationId) || (!DOCUMENT_FIELDS.has(field) && !/^[A-Za-z0-9_-]{1,100}$/.test(field))) {
      return reply(res, 400, { error: 'Invalid document reference.' });
    }

    const applicationSnap = await adminDb.collection('admission_applications').doc(applicationId).get();
    if (!applicationSnap.exists) return reply(res, 404, { error: 'Document not found.' });
    const application = applicationSnap.data() || {};
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const profile = userSnap.data() || {};
    const email = String(decoded.email || '').toLowerCase();
    const isOwner = decoded.email_verified === true && OWNER_EMAILS.has(email);
    const isAdmin = isOwner || (profile.role === 'admin' && profile.status !== 'suspended');
    const isApplicant = application.applicantUid === decoded.uid;
    if (!isAdmin && !isApplicant) return reply(res, 404, { error: 'Document not found.' });
    if (profile.status === 'suspended') return reply(res, 403, { error: 'This account is suspended.' });

    const rawValue = application[field];
    if (typeof rawValue !== 'string' || !rawValue.startsWith('{')) {
      return reply(res, 404, { error: 'This document has not been migrated to private Cloudinary storage.' });
    }
    let asset: Record<string, unknown>;
    try { asset = JSON.parse(rawValue) as Record<string, unknown>; }
    catch { return reply(res, 404, { error: 'Document reference is invalid.' }); }

    const publicId = typeof asset.publicId === 'string' ? asset.publicId : '';
    const format = typeof asset.format === 'string' ? asset.format : '';
    const resourceType = asset.resourceType;
    if (
      asset.provider !== 'cloudinary' || asset.deliveryType !== 'authenticated' ||
      asset.ownerUid !== application.applicantUid ||
      !publicId.startsWith(`iss/private/${decoded.uid}/`) && !isAdmin ||
      !['image', 'raw'].includes(String(resourceType)) ||
      !/^[a-z0-9]{2,8}$/i.test(format) ||
      !publicId.startsWith('iss/private/')
    ) return reply(res, 404, { error: 'Document not found.' });

    const timestamp = Math.floor(Date.now() / 1000);
    const expiresAt = timestamp + 90;
    const params = {
      expires_at: expiresAt,
      format,
      public_id: publicId,
      timestamp,
      type: 'authenticated',
    };
    const signature = signParams(params, apiSecret);
    const query = new URLSearchParams({
      ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
      api_key: apiKey,
      signature,
    });
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/download?${query.toString()}`;
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    return reply(res, 200, { url, expiresAt });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Request failed.';
    if (/token|credential|expired|revoked/i.test(message)) {
      return reply(res, 401, { error: 'Your session has expired. Please sign in again.' });
    }
    console.error('[Cloudinary access] Request failed:', message);
    return reply(res, 500, { error: 'Unable to authorize document access.' });
  }
}
