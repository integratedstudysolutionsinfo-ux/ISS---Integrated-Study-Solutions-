/**
 * Utility to sanitize payloads before writing to Firestore.
 * - Recursively strips out `undefined` values (which Firestore rejects with invalid-argument error).
 * - Detects and prevents raw File/Blob objects or excessively large base64 strings.
 * - Preserves Firestore FieldValue sentinels (serverTimestamp, delete, etc.) and Date objects.
 */

/**
 * Checks if a value is a Firestore Sentinel (like serverTimestamp, increment, arrayUnion, etc.)
 */
function isFirestoreSentinel(val: any): boolean {
  return (
    val !== null &&
    typeof val === 'object' &&
    ('_methodName' in val || '_delegate' in val || typeof val.toMillis === 'function')
  );
}

/**
 * Recursively sanitizes data for Firestore:
 * - Drops undefined keys from objects
 * - Converts undefined in arrays to null
 * - Throws clear errors if raw File or Blob objects are detected
 * - Replaces empty base64 strings with empty strings
 */
export function sanitizeFirestorePayload<T = any>(data: T): T {
  if (data === undefined) {
    return null as any;
  }

  if (data === null || typeof data !== 'object') {
    return data;
  }

  // Preserve Firestore Sentinels and Dates
  if (isFirestoreSentinel(data) || data instanceof Date) {
    return data;
  }

  // Guard against raw File or Blob objects
  if (typeof File !== 'undefined' && data instanceof File) {
    throw new Error(
      `Firestore validation failed: Detected raw File object ("${data.name}"). Documents must be uploaded to an approved private cloud provider first, saving only its asset reference.`
    );
  }

  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    throw new Error(
      'Firestore validation failed: Detected raw Blob object. Documents must be uploaded to Firebase Storage first, saving only the resulting HTTPS download URL.'
    );
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data
      .map(item => (item === undefined ? null : sanitizeFirestorePayload(item)))
      .filter(item => item !== undefined) as any;
  }

  // Handle plain objects
  const result: Record<string, any> = {};

  for (const [key, val] of Object.entries(data)) {
    // Drop undefined keys
    if (val === undefined) {
      continue;
    }

    // Guard against raw File/Blob objects on specific fields
    if (typeof File !== 'undefined' && val instanceof File) {
      throw new Error(
        `Field "${key}" contains a raw File object ("${val.name}"). A cloud asset reference is required.`
      );
    }

    if (typeof Blob !== 'undefined' && val instanceof Blob) {
      throw new Error(
        `Field "${key}" contains a raw Blob object. Direct cloud upload URL is required.`
      );
    }

    // Strip out excessively large raw base64 data URLs if accidentally passed to draft
    if (typeof val === 'string' && val.startsWith('data:') && val.length > 2000) {
      console.warn(`Stripping raw Base64 data URL from field "${key}" to protect Firestore 1MB limit.`);
      continue;
    }

    result[key] = sanitizeFirestorePayload(val);
  }

  return result as T;
}

/**
 * Guard clause to ensure document references are valid HTTPS URLs
 */
export function validateDocumentUrls(docs: Record<string, any> | Array<any>, context: string = 'document'): void {
  if (!docs) return;

  const entries = Array.isArray(docs) ? docs.entries() : Object.entries(docs);

  for (const [key, val] of entries) {
    if (!val) continue;

    if (typeof File !== 'undefined' && val instanceof File) {
      throw new Error(`Invalid ${context} for "${key}": detected un-uploaded File object ("${val.name}").`);
    }

    if (typeof Blob !== 'undefined' && val instanceof Blob) {
      throw new Error(`Invalid ${context} for "${key}": detected un-uploaded Blob object.`);
    }

    if (typeof val === 'string' && val.startsWith('data:')) {
      throw new Error(`Invalid ${context} for "${key}": raw Base64 string detected. Upload it to private cloud storage first.`);
    }

    const isCloudinaryReference = typeof val === 'string' && (() => { try { const parsed = JSON.parse(val); return parsed?.provider === 'cloudinary' && parsed?.deliveryType === 'authenticated' && typeof parsed?.publicId === 'string'; } catch { return false; } })();
    if (typeof val === 'string' && !isCloudinaryReference && !val.startsWith('http://') && !val.startsWith('https://')) {
      console.warn(`Warning: document "${key}" has non-standard URL: ${val}`);
    }
  }
}
