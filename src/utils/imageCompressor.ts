/**
 * Compresses and resizes an image base64 string on the client side before uploading.
 * Reduces large phone photos (e.g. 5MB+) into optimized JPEGs (~100-200KB)
 * while preserving clear readability for admission documents and photos.
 */
export async function compressImageBase64(
  base64Str: string,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.8
): Promise<string> {
  if (!base64Str || !base64Str.startsWith('data:image/')) {
    // If not an image (e.g. PDF or empty), return as is
    return base64Str;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      // Calculate new dimensions while maintaining aspect ratio
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        // Fallback to original if canvas context unavailable
        resolve(base64Str);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      // Export to compressed JPEG
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      resolve(compressedDataUrl);
    };

    img.onerror = () => {
      // If image loading fails, fallback to original string
      resolve(base64Str);
    };

    img.src = base64Str;
  });
}
