/**
 * Reusable utility function and hook for image file size validation before upload.
 * Enforces the Firestore 1MB document size constraint with user-friendly warnings.
 */

export interface ImageValidationResult {
  valid: boolean;
  sizeMB: number;
  errorMessage?: string;
}

/**
 * Validates whether an image file is within the maximum size limit (default 2MB for Firestore docs).
 */
export function validateImageFileSize(file: File, maxSizeMB: number = 2): ImageValidationResult {
  const sizeBytes = file.size;
  const sizeMB = sizeBytes / (1024 * 1024);

  if (sizeMB > maxSizeMB) {
    return {
      valid: false,
      sizeMB: Number(sizeMB.toFixed(2)),
      errorMessage: `Selected file size (${sizeMB.toFixed(2)} MB) exceeds the Firestore 2MB document limit. Please upload an image under ${maxSizeMB} MB or use auto-compression.`
    };
  }

  return {
    valid: true,
    sizeMB: Number(sizeMB.toFixed(2))
  };
}

/**
 * Reusable React Hook for image file size validation with toast state.
 */
import { useState, useCallback } from 'react';

export function useImageValidation(maxSizeMB: number = 2) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const validateAndClean = useCallback((file: File): boolean => {
    setValidationError(null);
    const result = validateImageFileSize(file, maxSizeMB);
    if (!result.valid) {
      setValidationError(result.errorMessage || `File exceeds ${maxSizeMB}MB limit.`);
      return false;
    }
    return true;
  }, [maxSizeMB]);

  return {
    validationError,
    setValidationError,
    validateImageFileSize: validateAndClean
  };
}
