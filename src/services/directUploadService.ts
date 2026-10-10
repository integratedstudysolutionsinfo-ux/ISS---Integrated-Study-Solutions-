import { ref, uploadBytes, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';
import imageCompression from 'browser-image-compression';

export interface DirectUploadResult {
  downloadUrl: string;
  storagePath: string;
  fileName: string;
  fileSize: number;
}

export interface DirectUploadOptions {
  compressImages?: boolean;
  maxFileSizeMB?: number;
}

/**
 * Checks if a string is already a valid remote URL rather than a base64 or empty string
 */
export function isCloudStorageUrl(str: string | undefined | null): boolean {
  if (!str) return false;
  return str.startsWith('https://') || str.startsWith('http://');
}

/**
 * Converts a base64 data URL to a Blob
 */
export function dataURLToBlob(dataUrl: string): Blob {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

/**
 * Uploads a file directly to Firebase Storage with real-time percentage progress.
 * If the file is an image, it is automatically compressed client-side first for instant transfer (<300KB).
 */
export async function uploadFileDirectToStorage(
  file: File | Blob,
  slotId: string,
  targetFolder: string,
  onProgress?: (percent: number) => void,
  options?: DirectUploadOptions
): Promise<DirectUploadResult> {
  const maxLimitMB = options?.maxFileSizeMB ?? 10;
  
  if (file.size > maxLimitMB * 1024 * 1024) {
    throw new Error(`File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the allowed limit of ${maxLimitMB}MB.`);
  }

  let fileToUpload: File | Blob = file;
  const originalName = (file as File).name || `${slotId}.jpg`;
  const sanitizedName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const isImage = file.type?.startsWith('image/') || (!file.type && originalName.match(/\.(jpg|jpeg|png|webp)$/i));

  // Client-side image compression for instant direct transfer
  if (isImage && (options?.compressImages !== false) && file.size > 200 * 1024) {
    try {
      if (onProgress) onProgress(5); // Show immediate feedback
      const compressionConfig = {
        maxSizeMB: 0.28, // Target ~280KB
        maxWidthOrHeight: 1200,
        useWebWorker: true,
      };
      if (file instanceof File) {
        fileToUpload = await imageCompression(file, compressionConfig);
      } else {
        const tempFile = new File([file], originalName, { type: file.type || 'image/jpeg' });
        fileToUpload = await imageCompression(tempFile, compressionConfig);
      }
    } catch (compressionErr) {
      console.warn('Image compression fallback: uploading original file directly', compressionErr);
      fileToUpload = file;
    }
  }

  const cleanFolder = targetFolder.replace(/[^a-zA-Z0-9_-]/g, '_') || 'admissions';
  const storagePath = `admission_documents/${cleanFolder}/${slotId}_${Date.now()}_${sanitizedName}`;
  const storageRef = ref(storage, storagePath);

  // Active progress ticker so UI never appears stuck at 10%
  let currentPct = 15;
  if (onProgress) onProgress(currentPct);

  const progressInterval = setInterval(() => {
    if (currentPct < 85) {
      currentPct += Math.min(15, Math.floor(Math.random() * 12) + 5);
      if (onProgress) onProgress(currentPct);
    }
  }, 400);

  try {
    // Attempt standard direct uploadBytes first for instant sub-second completion for documents < 10MB
    const uploadPromise = uploadBytes(storageRef, fileToUpload, {
      contentType: fileToUpload.type || 'application/octet-stream',
      customMetadata: {
        slotId,
        targetFolder,
        originalName,
        uploadedAt: new Date().toISOString()
      }
    });

    // 12-second timeout guard
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Cloud upload timed out. Please check your internet connection.')), 12000)
    );

    const snapshot = await Promise.race([uploadPromise, timeoutPromise]);
    clearInterval(progressInterval);

    if (onProgress) onProgress(95);
    const downloadUrl = await getDownloadURL(snapshot.ref);
    if (onProgress) onProgress(100);

    return {
      downloadUrl,
      storagePath,
      fileName: originalName,
      fileSize: fileToUpload.size
    };
  } catch (directErr: any) {
    clearInterval(progressInterval);
    console.warn(`uploadBytes direct attempt had warning, trying uploadBytesResumable fallback for ${slotId}:`, directErr);

    // Fallback to resumable upload if direct upload experienced an issue
    return new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, fileToUpload, {
        contentType: fileToUpload.type || 'application/octet-stream',
        customMetadata: { slotId, targetFolder, originalName }
      });

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (snapshot.totalBytes > 0) {
            const rawPct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            if (onProgress) onProgress(Math.max(20, Math.min(99, rawPct)));
          }
        },
        (error) => {
          console.error(`Firebase Storage upload fallback failed for ${slotId}:`, error);
          reject(new Error(error.message || `Failed to upload ${originalName}.`));
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
            if (onProgress) onProgress(100);
            resolve({
              downloadUrl,
              storagePath,
              fileName: originalName,
              fileSize: fileToUpload.size
            });
          } catch (err: any) {
            reject(err);
          }
        }
      );
    });
  }
}

/**
 * Uploads a base64 string to Firebase Storage if it's not already a cloud URL.
 * Returns the download URL string.
 */
export async function uploadBase64DirectToStorage(
  base64Str: string | undefined | null,
  slotId: string,
  targetFolder: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!base64Str) return '';
  if (isCloudStorageUrl(base64Str)) {
    return base64Str;
  }
  if (!base64Str.startsWith('data:')) {
    return base64Str;
  }

  try {
    const blob = dataURLToBlob(base64Str);
    const result = await uploadFileDirectToStorage(blob, slotId, targetFolder, onProgress);
    return result.downloadUrl;
  } catch (err) {
    console.error(`Base64 to direct storage upload failed for ${slotId}:`, err);
    throw err;
  }
}
