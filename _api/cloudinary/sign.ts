import { createHash, randomBytes } from 'node:crypto';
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

const OWNER_EMAILS = new Set([
  'integratedstudysolutionsinfo@gmail.com',
  'niaz.muhammad758@gmail.com',
]);
const CATEGORIES = new Set(['admission', 'scholarship', 'profile', 'academic', 'answer_sheet', 'paper_question_image', 'course_material', 'other']);
const IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp'];
const RAW_FORMATS = ['pdf', 'doc', 'docx'];

function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const canonical = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(canonical + apiSecret, 'utf8').digest('hex');
}

function reply(res: ApiResponse, status: number, body: unknown) {
  return res.status(status).json(body);
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return reply(res, 405, { error: 'Method not allowed.' });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return reply(res, 503, { error: 'Cloudinary is not configured on the server.' });
  }
  if (!adminAuth || !adminDb) {
    return reply(res, 503, { error: 'Authentication service is not configured.' });
  }

  try {
    const authorization = String(req.headers.authorization || '');
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return reply(res, 401, { error: 'Sign in is required.' });

    const decoded = await adminAuth.verifyIdToken(tokenMatch[1], true);
    const profileSnapshot = await adminDb.collection('users').doc(decoded.uid).get();
    const profile = profileSnapshot.exists ? (profileSnapshot.data() || {}) : {};
    const email = String(decoded.email || '').toLowerCase();
    const isOwner = decoded.email_verified === true && OWNER_EMAILS.has(email);
    const isAdmin = isOwner || (profile.role === 'admin' && profile.status !== 'suspended');
    const role = String(profile.role || '').toLowerCase();

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const category = String(body.category || '');

    // First-time applicants upload admission or scholarship documents before
    // the application service creates users/{uid}. Permit bootstrap uploads
    // only to the authenticated account's own UID-scoped folder.
    const requestedOwnerUid = typeof body.ownerUid === 'string' ? body.ownerUid.trim() : '';
    const isSelfServiceApplicationUpload =
      ['admission', 'scholarship'].includes(category) &&
      (!requestedOwnerUid || requestedOwnerUid === decoded.uid);
    const isApplicantProfile = ['applicant', 'student', 'candidate', 'admission_applicant'].includes(role);
    const isOwnAnswerSheetUpload = category === 'answer_sheet' && requestedOwnerUid === decoded.uid && role === 'student';
    const isStaffQuestionImageUpload = category === 'paper_question_image' && ['admin', 'teacher'].includes(role);
    const isCourseMaterialUpload = category === 'course_material' && isAdmin;

    // Authenticated, non-suspended users may upload their OWN admission files,
    // even before their existing profile is converted to the applicant role.
    // All other upload categories remain role-restricted.
    if (!isAdmin && !isSelfServiceApplicationUpload && !isApplicantProfile && !isOwnAnswerSheetUpload && !isStaffQuestionImageUpload && !isCourseMaterialUpload) {
      return reply(res, 403, { error: 'You are not allowed to upload these documents.' });
    }
    if (profile.status === 'suspended') {
      return reply(res, 403, { error: 'This account is suspended.' });
    }
    const resourceType = String(body.resourceType || '');
    const format = String(body.format || '').toLowerCase().replace(/^\./, '');
    if (!CATEGORIES.has(category)) return reply(res, 400, { error: 'Invalid document category.' });
    if (!['image', 'raw'].includes(resourceType)) return reply(res, 400, { error: 'Invalid file type.' });
    if (category === 'paper_question_image' && resourceType !== 'image') return reply(res, 400, { error: 'Question references must be image files.' });

    const allowedFormats = resourceType === 'image' ? IMAGE_FORMATS : RAW_FORMATS;
    if (!allowedFormats.includes(format)) {
      return reply(res, 400, { error: 'This file format is not permitted.' });
    }

    if (requestedOwnerUid && requestedOwnerUid !== decoded.uid && !isAdmin) {
      return reply(res, 403, { error: 'You cannot upload documents for another account.' });
    }
    const ownerUid = requestedOwnerUid || decoded.uid;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(ownerUid)) {
      return reply(res, 400, { error: 'Invalid document owner.' });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `iss/private/${ownerUid}/${category}`;
    const publicId = `${folder}/doc_${timestamp}_${randomBytes(12).toString('hex')}${resourceType === 'raw' ? `.${format}` : ''}`;
    const params: Record<string, string | number> = {
      allowed_formats: allowedFormats.join(','),
      overwrite: 'false',
      public_id: publicId,
      timestamp,
      unique_filename: 'false',
      type: category === 'course_material' ? 'upload' : 'authenticated',
    };
    const signature = signCloudinaryParams(params, apiSecret);

    return reply(res, 200, {
      cloudName,
      apiKey,
      resourceType,
      signature,
      timestamp,
      params,
      // Store public_id + resource_type + format in Firestore, never the API secret.
      deliveryType: category === 'course_material' ? 'public' : 'authenticated',
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Request failed.';
    if (/token.*(expired|revoked|invalid)|id token/i.test(message)) {
      return reply(res, 401, { error: 'Your session has expired. Please sign in again.' });
    }
    if (/default credentials|could not load.*credential|service account|credential.*not found/i.test(message)) {
      console.error('[Cloudinary signing] Firebase Admin credentials are unavailable:', message);
      return reply(res, 503, { error: 'Server authentication is not configured. Please contact the academy administrator.' });
    }
    console.error('[Cloudinary signing] Request failed:', message);
    return reply(res, 500, { error: 'Unable to authorize this upload. Please try again or contact the academy administrator.' });
  }
}
