/**
 * Dynamic Font Loader Utility
 * Fetches TTF font files from remote CDNs / GitHub repositories at runtime
 * and converts them to Base64 strings for jsPDF integration.
 * Includes in-memory caching and graceful fallback handling.
 */

// Memory cache for downloaded font Base64 payloads to eliminate duplicate requests
const fontCache = new Map<string, string>();

/**
 * Public TTF URLs for Google Fonts
 */
export const FONT_URLS = {
  // Cinzel for classical Roman headings & certificate titles
  CINZEL: 'https://raw.githubusercontent.com/google/fonts/main/ofl/cinzel/Cinzel%5Bwght%5D.ttf',
  // Great Vibes for cursive script recipient student names
  GREAT_VIBES: 'https://raw.githubusercontent.com/google/fonts/main/ofl/greatvibes/GreatVibes-Regular.ttf',
  // Playfair Display alternative
  PLAYFAIR: 'https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/PlayfairDisplay%5Bopsz%2Cwght%5D.ttf'
};

/**
 * Converts an ArrayBuffer to a Base64 string safely across browser and Node environments
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 8192;
  const len = bytes.byteLength;
  for (let i = 0; i < len; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, Math.min(i + chunkSize, len))));
  }

  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    return window.btoa(binary);
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(binary, 'binary').toString('base64');
  }
  return '';
}

/**
 * Fetches a font file from a URL and returns its Base64 string representation.
 * If fetching fails, times out, or is offline, returns null so the caller can fall back.
 */
export async function loadFontFromUrl(url: string, timeoutMs: number = 3500): Promise<string | null> {
  if (!url) return null;

  if (fontCache.has(url)) {
    return fontCache.get(url)!;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'font/ttf, font/otf, application/octet-stream, */*'
      }
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`Font fetch returned status ${response.status} for ${url}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = arrayBufferToBase64(arrayBuffer);

    if (base64 && base64.length > 100) {
      fontCache.set(url, base64);
      return base64;
    }
    return null;
  } catch (error) {
    console.warn(`Could not load font from ${url}, using built-in font fallback:`, error);
    return null;
  }
}
