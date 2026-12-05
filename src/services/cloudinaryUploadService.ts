import { auth } from '../firebase';
import imageCompression from 'browser-image-compression';

export type CloudinaryCategory = 'admission' | 'scholarship' | 'profile' | 'academic' | 'answer_sheet' | 'paper_question_image' | 'course_material' | 'other';
export type CloudinaryResourceType = 'image' | 'raw';

export interface CloudinaryAsset {
  provider: 'cloudinary';
  cloudName: string;
  publicId: string;
  resourceType: CloudinaryResourceType;
  format: string;
  version: number;
  bytes: number;
  originalName: string;
  ownerUid: string;
  category: CloudinaryCategory;
  deliveryType: 'authenticated' | 'public';
}

interface SigningResponse {
  cloudName: string;
  apiKey: string;
  resourceType: CloudinaryResourceType;
  signature: string;
  timestamp: number;
  params: Record<string, string | number>;
  deliveryType: 'authenticated' | 'public';
  uploadUrl: string;
}

interface CloudinaryUploadResponse {
  public_id: string;
  resource_type: CloudinaryResourceType;
  format: string;
  version: number;
  bytes: number;
  original_filename?: string;
  secure_url?: string;
}

const IMAGE_FORMATS = new Set(['image/jpeg', 'image/png', 'image/webp']);
const RAW_FORMATS = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function extensionOf(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() || '';
  if (fromName) return fromName;
  if (file.type === 'image/jpeg') return 'jpg';
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'application/pdf') return 'pdf';
  return '';
}

function resourceTypeOf(file: File): CloudinaryResourceType {
  if (IMAGE_FORMATS.has(file.type)) return 'image';
  if (RAW_FORMATS.has(file.type)) return 'raw';
  throw new Error('Unsupported file. Use JPG, PNG, WEBP, PDF, DOC or DOCX.');
}

async function requestUploadSignature(
  category: CloudinaryCategory,
  resourceType: CloudinaryResourceType,
  format: string,
  ownerUid: string
): Promise<SigningResponse> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before uploading a document.');
  const token = await user.getIdToken(true);
  const response = await fetch('/api/cloudinary/sign', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ category, resourceType, format, ownerUid }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    // Return safe server diagnostics (for example, missing Cloudinary configuration)
    // instead of masking every server-side failure with one generic upload message.
    if (response.status === 401) throw new Error(result?.error || 'Your session has expired. Please sign in again.');
    if (response.status === 403) throw new Error(result?.error || 'Your account is not currently authorized to upload these documents.');
    if (response.status === 503) throw new Error(result?.error || 'The secure upload service is temporarily unavailable.');
    throw new Error(result?.error || 'We could not securely prepare this upload. Please try again in a moment.');
  }
  return result as SigningResponse;
}

/**
 * Upload a document directly from the browser to Cloudinary.
 * The API secret remains on the server. The returned value is metadata only;
 * do not use secure_url as a public document link.
 */
export async function uploadFileToCloudinary(
  inputFile: File,
  category: CloudinaryCategory,
  ownerUid: string,
  onProgress?: (percent: number) => void,
  maxFileSizeMB = 10
): Promise<CloudinaryAsset> {
  if (!ownerUid || !auth.currentUser || auth.currentUser.uid !== ownerUid) {
    throw new Error('The signed-in account must own this document upload.');
  }
  if (inputFile.size <= 0 || inputFile.size > maxFileSizeMB * 1024 * 1024) {
    throw new Error(`File must be smaller than ${maxFileSizeMB}MB.`);
  }

  const resourceType = resourceTypeOf(inputFile);
  const format = extensionOf(inputFile);
  const allowed = resourceType === 'image'
    ? ['jpg', 'jpeg', 'png', 'webp']
    : ['pdf', 'doc', 'docx'];
  if (!allowed.includes(format)) {
    throw new Error('The selected file extension does not match an allowed document format.');
  }

  let file = inputFile;
  if (resourceType === 'image' && inputFile.size > 250 * 1024) {
    try {
      file = await imageCompression(inputFile, {
        maxSizeMB: 0.35,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
      });
    } catch (error) {
      console.warn('Image compression unavailable; using original image.', error);
    }
  }

  const signed = await requestUploadSignature(category, resourceType, format, ownerUid);
  if (signed.resourceType !== resourceType || !['authenticated', 'public'].includes(signed.deliveryType)) {
    throw new Error('The upload authorization response was invalid.');
  }

  const form = new FormData();
  form.append('file', file, inputFile.name);
  form.append('api_key', signed.apiKey);
  form.append('signature', signed.signature);
  for (const [key, value] of Object.entries(signed.params)) {
    form.append(key, String(value));
  }

  if (onProgress) onProgress(0);
  const uploaded = await new Promise<CloudinaryUploadResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', signed.uploadUrl);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading the document.'));
    xhr.onabort = () => reject(new Error('Document upload was cancelled.'));
    xhr.onload = () => {
      const body = xhr.response as CloudinaryUploadResponse & { error?: { message?: string } };
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(body?.error?.message || 'Cloudinary rejected the document upload.'));
        return;
      }
      resolve(body);
    };
    xhr.send(form);
  });

  if (!uploaded.public_id || uploaded.resource_type !== resourceType || !uploaded.version) {
    throw new Error('Cloudinary returned incomplete document metadata.');
  }
  if (onProgress) onProgress(100);

  return {
    provider: 'cloudinary',
    cloudName: signed.cloudName,
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type,
    format: uploaded.format || format,
    version: uploaded.version,
    bytes: uploaded.bytes,
    originalName: inputFile.name,
    ownerUid,
    category,
    deliveryType: 'authenticated',
  };
}

/** Serialize metadata for legacy Firestore string fields without storing file bytes or public URLs. */
export function serializeCloudinaryAsset(asset: CloudinaryAsset): string {
  return JSON.stringify(asset);
}

export function parseCloudinaryAsset(value: unknown): CloudinaryAsset | null {
  if (typeof value !== 'string' || !value.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(value) as Partial<CloudinaryAsset>;
    if (
      parsed.provider !== 'cloudinary' ||
      typeof parsed.publicId !== 'string' ||
      !['image', 'raw'].includes(String(parsed.resourceType)) ||
      !['authenticated', 'public'].includes(String(parsed.deliveryType)) ||
      typeof parsed.ownerUid !== 'string' ||
      typeof parsed.category !== 'string'
    ) return null;
    return parsed as CloudinaryAsset;
  } catch {
    return null;
  }
}
