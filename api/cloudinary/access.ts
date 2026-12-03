import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { adminAuth, adminDb } from '../../firebaseAdmin.js';

type ApiRequest = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type ApiResponse = ServerResponse & { status: (code: number) => ApiResponse; json: (value: unknown) => void };

const OWNER_EMAILS = new Set([
  'integratedstudysolutionsinfo@gmail.com',
  'niaz.muhammad758@gmail.com',
]);
const STANDARD_FIELDS = new Set([
  'photoBase64', 'candidateCnicDoc', 'parentCnicDoc', 'lastExamDmcDoc',
  'slcDoc', 'feeChallanDoc', 'nocEquivalenceDoc',
]);

// Short-lived access URLs are issued only after Firebase ownership/role checks.
function signParams(params: Record<string, string | number>, secret: string): string {
  const canonical = Object.keys(params).sort()
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map((key) => `${key}=${params[key]}`).join('&');
  return createHash('sha1').update(canonical + secret, 'utf8').digest('hex');
}

function reply(res: ApiResponse, status: number, body: unknown) {
  return res.status(status).json(body);
}

function isCloudinaryAsset(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const asset = value as Record<string, unknown>;
  return asset.provider === 'cloudinary'
    && asset.deliveryType === 'authenticated'
    && typeof asset.ownerUid === 'string'
    && typeof asset.publicId === 'string'
    && asset.publicId.startsWith(`iss/private/${asset.ownerUid}/`)
    && ['image', 'raw'].includes(String(asset.resourceType))
    && typeof asset.format === 'string'
    && /^[a-z0-9]{2,8}$/i.test(asset.format);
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
    const userSnap = await adminDb.collection('users').doc(decoded.uid).get();
    const profile = userSnap.data() || {};
    const email = String(decoded.email || '').toLowerCase();
    const isOwner = decoded.email_verified === true && OWNER_EMAILS.has(email);
    const isAdmin = isOwner || (profile.role === 'admin' && profile.status !== 'suspended');
    if (profile.status === 'suspended') return reply(res, 403, { error: 'This account is suspended.' });

    let asset: Record<string, unknown> | null = null;
    const applicationId = typeof body.applicationId === 'string' ? body.applicationId.trim() : '';
    const workspaceApplicationId = typeof body.workspaceApplicationId === 'string' ? body.workspaceApplicationId.trim() : '';
    const scholarshipRegistrationId = typeof body.scholarshipRegistrationId === 'string' ? body.scholarshipRegistrationId.trim() : '';
    const scholarshipApplicationId = typeof body.scholarshipApplicationId === 'string' ? body.scholarshipApplicationId.trim() : '';
    const field = typeof body.field === 'string' ? body.field : '';

    if (applicationId || workspaceApplicationId || scholarshipRegistrationId || scholarshipApplicationId) {
      if ((applicationId && !/^[A-Za-z0-9_-]{1,150}$/.test(applicationId)) ||
          (workspaceApplicationId && !/^[A-Za-z0-9_-]{1,150}$/.test(workspaceApplicationId)) ||
          (scholarshipRegistrationId && !/^[A-Za-z0-9_-]{1,150}$/.test(scholarshipRegistrationId)) ||
          (!STANDARD_FIELDS.has(field) && !/^[A-Za-z0-9_-]{1,100}$/.test(field)) || (scholarshipApplicationId && !/^[A-Za-z0-9_-]{1,150}$/.test(scholarshipApplicationId))) {
        return reply(res, 400, { error: 'Invalid document reference.' });
      }
      const collectionName = scholarshipApplicationId ? 'scholarship_applications' : scholarshipRegistrationId ? 'scholarship_registrations' : workspaceApplicationId ? 'applications' : 'admission_applications';
      const recordId = scholarshipApplicationId || scholarshipRegistrationId || workspaceApplicationId || applicationId;
      if (!/^[A-Za-z0-9_-]{1,150}$/.test(recordId)) return reply(res, 400, { error: 'Invalid document reference.' });
      const applicationSnap = await adminDb.collection(collectionName).doc(recordId).get();
      if (!applicationSnap.exists) return reply(res, 404, { error: 'Document not found.' });
      const application = applicationSnap.data() || {};
      const isApplicant = application.applicantUid === decoded.uid || application.ownerUid === decoded.uid;
      if (!isAdmin && !isApplicant) return reply(res, 404, { error: 'Document not found.' });
      const rawValue = workspaceApplicationId || scholarshipApplicationId
        ? (application.provisionUploads?.[field] ?? application.documents?.[field] ?? (scholarshipApplicationId && ['profilePhoto','applicantPhotoUrl','applicantPhotoBase64'].includes(field) ? application.documents?.profilePhoto || application.applicantPhotoBase64 || application.applicantPhotoUrl : undefined))
        : scholarshipRegistrationId
          ? (field === 'photoBase64' || field === 'applicantPhotoUrl' ? application.applicantPhotoUrl : application[field])
          : (STANDARD_FIELDS.has(field) ? application[field] : application.dynamicDocuments?.[field]);
      if (typeof rawValue !== 'string') return reply(res, 404, { error: 'Document not found.' });
      try { asset = JSON.parse(rawValue) as Record<string, unknown>; }
      catch { return reply(res, 404, { error: 'Document reference is invalid.' }); }
      if (!isCloudinaryAsset(asset) || asset.ownerUid !== application.applicantUid) {
        return reply(res, 404, { error: 'Document not found.' });
      }
    } else {
      // Pre-submission preview: only the owner may open an asset in their UID folder.
      if (!isCloudinaryAsset(body.asset) || body.asset.ownerUid !== decoded.uid) {
        return reply(res, 404, { error: 'Document not found.' });
      }
      asset = body.asset;
    }

    if (!asset || !isCloudinaryAsset(asset)) return reply(res, 404, { error: 'Document not found.' });
    const timestamp = Math.floor(Date.now() / 1000);
    const expiresAt = timestamp + 90;
    // Cloudinary's private_download_url API supports authenticated delivery and
    // returns a short-lived URL through an authenticated API request.
    const params: Record<string, string | number> = {
      expires_at: expiresAt,
      format: String(asset.format),
      public_id: String(asset.publicId),
      timestamp,
      type: 'authenticated',
    };
    const signature = signParams(params, apiSecret);
    const query = new URLSearchParams({
      ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
      api_key: apiKey,
      signature,
    });
    const url = `https://api.cloudinary.com/v1_1/${cloudName}/${String(asset.resourceType)}/download?${query.toString()}`;
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    return reply(res, 200, { url, expiresAt });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Request failed.';
    if (/token.*(expired|revoked|invalid)|id token/i.test(message)) {
      return reply(res, 401, { error: 'Your session has expired. Please sign in again.' });
    }
    if (/default credentials|could not load.*credential|service account|credential.*not found/i.test(message)) {
      console.error('[Cloudinary access] Firebase Admin credentials are unavailable:', message);
      return reply(res, 503, { error: 'Server authentication is not configured. Please contact the academy administrator.' });
    }
    console.error('[Cloudinary access] Request failed:', message);
    return reply(res, 500, { error: 'Unable to authorize document access. Please try again or contact the academy administrator.' });
  }
}
