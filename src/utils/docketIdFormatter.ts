/**
 * Professional Academic Docket Tracking ID Formatter & Generator
 * Format: ISS-YYYY-XXXXX (e.g., ISS-2025-7K9W2)
 * 
 * Provides:
 * - Clean institutional docket generation for new submissions
 * - Deterministic, backward-compatible formatting for legacy Firestore IDs (e.g., EpDJppuLbp8AxmmnLwy3)
 * - Search normalization and matching
 */

import { AdmissionApplication } from '../types';

const UNAMBIGUOUS_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 characters, no 0/O, 1/I
const DEFAULT_COHORT_YEAR = 2025;

/**
 * Generates a fresh, high-entropy institutional docket number (e.g., ISS-2025-K8X92)
 */
export function generateDocketNumber(year: number = DEFAULT_COHORT_YEAR): string {
  let serial = '';
  const charsLen = UNAMBIGUOUS_CHARS.length;

  for (let i = 0; i < 5; i++) {
    const randomIndex = Math.floor(Math.random() * charsLen);
    serial += UNAMBIGUOUS_CHARS.charAt(randomIndex);
  }

  return `ISS-${year}-${serial}`;
}

/**
 * Deterministically turns any string (e.g. legacy Firestore doc ID "EpDJppuLbp8AxmmnLwy3")
 * into a stable 5-character uppercase alphanumeric code.
 */
function deterministicSerialFromId(rawId: string): string {
  if (!rawId) return '00000';

  // FNV-1a 32-bit hash algorithm for even distribution
  let hash1 = 0x811c9dc5;
  let hash2 = 0x9e3779b9;

  for (let i = 0; i < rawId.length; i++) {
    const code = rawId.charCodeAt(i);
    hash1 ^= code;
    hash1 = Math.imul(hash1, 0x01000193);
    hash2 ^= (code + i);
    hash2 = Math.imul(hash2, 0x85ebca6b);
  }

  // Combine to create 5 characters from UNAMBIGUOUS_CHARS (32 chars => 5 bits each)
  let combined = (Math.abs(hash1) * 31 + Math.abs(hash2)) >>> 0;
  let result = '';

  for (let i = 0; i < 5; i++) {
    const charIndex = combined % UNAMBIGUOUS_CHARS.length;
    result += UNAMBIGUOUS_CHARS.charAt(charIndex);
    combined = Math.floor(combined / UNAMBIGUOUS_CHARS.length) ^ (rawId.charCodeAt(i % rawId.length) * 7);
    combined = Math.abs(combined) >>> 0;
  }

  return result;
}

/**
 * Extracts submission year from application dates or defaults to current cohort
 */
function resolveApplicationYear(app?: Partial<AdmissionApplication> | null, defaultYear: number = DEFAULT_COHORT_YEAR): number {
  if (!app) return defaultYear;

  const dateValue = app.submittedAt || app.createdAt;
  if (dateValue) {
    if (typeof dateValue?.toDate === 'function') {
      return dateValue.toDate().getFullYear();
    }
    if (dateValue instanceof Date) {
      return dateValue.getFullYear();
    }
    if (typeof dateValue === 'string' || typeof dateValue === 'number') {
      const parsed = new Date(dateValue);
      if (!isNaN(parsed.getFullYear())) {
        return parsed.getFullYear();
      }
    }
  }

  return defaultYear;
}

/**
 * Returns the professional Docket ID (ISS-YYYY-XXXXX) for an application or raw string ID.
 * - If `docketNumber` already exists on the application, returns it directly.
 * - If already in `ISS-YYYY-XXXXX` format, returns it uppercase.
 * - If legacy Firestore ID (e.g. `EpDJppuLbp8AxmmnLwy3`), deterministically formats to `ISS-YYYY-XXXXX`.
 */
export function formatDocketId(
  input: Partial<AdmissionApplication> | string | undefined | null,
  fallbackYear: number = DEFAULT_COHORT_YEAR
): string {
  if (!input) {
    return `ISS-${fallbackYear}-PENDING`;
  }

  // If input is an object
  if (typeof input === 'object') {
    if (input.docketNumber && typeof input.docketNumber === 'string') {
      const trimmed = input.docketNumber.trim().toUpperCase();
      if (trimmed.startsWith('ISS-')) {
        return trimmed;
      }
    }

    const year = resolveApplicationYear(input, fallbackYear);
    const rawId = input.id || input.studentId || '';

    if (!rawId) {
      return `ISS-${year}-NEW`;
    }

    if (rawId.toUpperCase().startsWith('ISS-')) {
      return rawId.toUpperCase();
    }

    const serial = deterministicSerialFromId(rawId);
    return `ISS-${year}-${serial}`;
  }

  // If input is a string
  const str = String(input).trim().toUpperCase();
  if (str.startsWith('ISS-')) {
    return str;
  }

  const serial = deterministicSerialFromId(str);
  return `ISS-${fallbackYear}-${serial}`;
}

/**
 * Determines whether a search term matches an application either by:
 * - Its professional Docket ID (e.g. ISS-2025-XXXXX)
 * - Its underlying Firestore doc ID (e.g. EpDJppuLbp8AxmmnLwy3)
 * - Case-insensitive partial matching
 */
export function matchesDocketSearch(
  application: Partial<AdmissionApplication> | any,
  query: string
): boolean {
  if (!query) return true;
  const cleanQuery = query.trim().toUpperCase();
  if (!cleanQuery) return true;

  const docketId = formatDocketId(application).toUpperCase();
  const rawId = String(application?.id || '').toUpperCase();
  const rawStudentId = String(application?.studentId || '').toUpperCase();
  const storedDocket = String(application?.docketNumber || '').toUpperCase();

  return (
    docketId.includes(cleanQuery) ||
    rawId.includes(cleanQuery) ||
    rawStudentId.includes(cleanQuery) ||
    storedDocket.includes(cleanQuery)
  );
}
