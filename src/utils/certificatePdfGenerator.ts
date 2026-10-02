import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Certificate } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';
import { loadFontFromUrl, FONT_URLS } from './fontLoader';

/**
 * ============================================================================
 * OPTIONAL BASE64 PLACEHOLDERS (Manual Overrides)
 * ============================================================================
 */
export const BORDER_IMAGE_BASE64: string = ''; // [BORDER_IMAGE_BASE64]

/**
 * Formats day into ordinal representation (e.g. 1st, 2nd, 3rd, 15th, 25th)
 */
function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/**
 * Parses conferment date into formatted tokens
 */
function parseConfermentDate(issuedAt: any): {
  dayOrdinal: string;
  monthName: string;
  yearVal: string;
  formattedDate: string;
} {
  let d = new Date();
  if (issuedAt) {
    if (typeof issuedAt.toDate === 'function') {
      d = issuedAt.toDate();
    } else if (issuedAt instanceof Date) {
      d = issuedAt;
    } else if (typeof issuedAt === 'string') {
      const parsed = new Date(issuedAt);
      if (!isNaN(parsed.getTime())) d = parsed;
    }
  }

  const day = d.getDate();
  const dayOrdinal = getOrdinal(day);
  const monthName = d.toLocaleString('en-US', { month: 'long' });
  const yearVal = d.getFullYear().toString();
  const formattedDate = `${day} ${monthName}, ${yearVal}`;

  return { dayOrdinal, monthName, yearVal, formattedDate };
}

/**
 * Generates an authentic Diploma / Certificate of Achievement (A4 Landscape — 297mm × 210mm)
 *
 * Implements:
 * 1. Certificate Type: Free-text dynamically typed by Admin (no hardcoded seeding/dropdown).
 * 2. Three-Line Title Block:
 *    - Line 1 (y: 50mm): "Certificate" (Great Vibes, 48pt) flanked by decorative lines with inner dots
 *    - Line 2 (y: 62mm): "Of" (Great Vibes, 28pt)
 *    - Line 3 (y: 75mm): certificateType (Great Vibes, 34pt, e.g. "Academic Excellence", "Merit", "Completion")
 * 3. Presentation Line (y: 86mm): "THIS CERTIFICATE IS PROUDLY PRESENTED TO" (10pt, bold, centered)
 * 4. Student Name (y: 102mm): Recipient Name (Great Vibes, 38pt, centered) with no roll parenthetical
 * 5. Description Paragraph (y: 118mm): Admin's custom description in Times-Italic, 15pt, 7mm line-spacing,
 *    centered and wrapped within 180mm (with dynamic downsizing if exceeding vertical bounds)
 * 6. Removed Program Line: Enrolled program / course is not pulled onto certificate.
 * 7. Bottom Section:
 *    - QR Code at (137.5mm, 168mm), 22mm x 22mm
 *    - Info Block (Bottom-Left): Reg No (183mm), CNIC (188mm), Roll No (193mm) at x: 28mm
 *    - Signature Block (Bottom-Right): Niaz Muhammad (Director)
 *    - Footer Verification Line at (148.5mm, 199mm)
 *    - Central Watermark Logo (18% opacity, behind all text)
 */
export async function generateCertificatePdf(cert: Certificate): Promise<void> {
  // Diagnostic logging at entry
  console.log('Certificate object received:', cert);

  const docPdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = docPdf.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = docPdf.internal.pageSize.getHeight(); // 210 mm
  const centerX = pageWidth / 2; // 148.5 mm

  // Load Academy Settings (fallback values)
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch {
    // ignore
  }

  // -------------------------------------------------------------------------
  // FONT LOADER: Dynamic Script Font (Great Vibes) for Title & Student Name
  // -------------------------------------------------------------------------
  let hasScriptFont = false;
  try {
    const scriptB64 = await loadFontFromUrl(FONT_URLS.GREAT_VIBES, 2500);
    if (scriptB64 && scriptB64.length > 100) {
      docPdf.addFileToVFS('GreatVibes.ttf', scriptB64);
      docPdf.addFont('GreatVibes.ttf', 'GreatVibes', 'normal');
      hasScriptFont = true;
    }
  } catch (err) {
    console.warn('Could not register script font, falling back to serif italic stack:', err);
  }

  // =========================================================================
  // FETCH CNIC FROM FIRESTORE (Only Student Name, Roll No, CNIC)
  // =========================================================================
  let cnicNumber =
    cert.cnic ||
    (cert as any).cnicNumber ||
    (cert as any).guardianCnic ||
    (cert as any).studentCnic ||
    (cert as any).bformNumber ||
    'N/A';

  try {
    const studentId = cert.studentId || (cert as any).userId;
    if (studentId) {
      const studentRef = doc(db, 'students', studentId);
      const studentSnap = await getDoc(studentRef);
      if (studentSnap.exists()) {
        const data = studentSnap.data() as any;
        cnicNumber =
          data.cnic ||
          data.cnicNumber ||
          data.guardianCnic ||
          data.studentCnic ||
          data.bformNumber ||
          'N/A';
        console.log('Fetched student data for certificate:', data);
        console.log('CNIC found:', cnicNumber);
      } else {
        console.warn('Student document not found for ID:', studentId);
        // Fallback: search students collection where studentId matches
        const qSnap = await getDocs(
          query(collection(db, 'students'), where('studentId', '==', studentId))
        );
        if (!qSnap.empty) {
          const data = qSnap.docs[0].data() as any;
          cnicNumber =
            data.cnic ||
            data.cnicNumber ||
            data.guardianCnic ||
            data.studentCnic ||
            data.bformNumber ||
            'N/A';
          console.log('Fetched student data for certificate (via query):', data);
          console.log('CNIC found:', cnicNumber);
        }
      }
    }

    // Secondary fallback: lookup by rollNo if CNIC is still N/A
    if (cnicNumber === 'N/A' && cert.rollNo) {
      const qRoll = await getDocs(
        query(collection(db, 'students'), where('rollNo', '==', cert.rollNo))
      );
      if (!qRoll.empty) {
        const data = qRoll.docs[0].data() as any;
        cnicNumber =
          data.cnic ||
          data.cnicNumber ||
          data.guardianCnic ||
          data.studentCnic ||
          data.bformNumber ||
          'N/A';
        console.log('Fetched student data for certificate (via rollNo query):', data);
        console.log('CNIC found:', cnicNumber);
      }
    }
  } catch (err) {
    console.error('Failed to fetch CNIC:', err);
  }

  const certificateNumberText = cert.certificateNumber || cert.registrationNo || 'N/A';

  // =========================================================================
  // 1. OVERALL LAYOUT & BACKGROUND
  // Very light cream/off-white (#fdfbf7) with dark gold/brown (#8B7355) double-line border
  // =========================================================================
  docPdf.setFillColor(253, 251, 247); // #fdfbf7
  docPdf.rect(0, 0, pageWidth, pageHeight, 'F');

  // Optional: Uploaded ornate custom border image override
  if (BORDER_IMAGE_BASE64 && BORDER_IMAGE_BASE64 !== '[BORDER_IMAGE_BASE64]' && BORDER_IMAGE_BASE64.length > 50) {
    try {
      docPdf.addImage(BORDER_IMAGE_BASE64, 'PNG', 0, 0, pageWidth, pageHeight);
    } catch (err) {
      console.warn('Could not render custom border image:', err);
    }
  } else {
    // Dark gold / brown double border (#8B7355 / RGB: 139, 115, 85)
    docPdf.setDrawColor(139, 115, 85);

    // Outer border: 1.0mm thick from (7, 7) to (290, 203)
    docPdf.setLineWidth(1.0);
    docPdf.rect(7, 7, pageWidth - 14, pageHeight - 14); // 283mm x 196mm

    // Inner border: 0.5mm thick from (10, 10) to (287, 200)
    docPdf.setLineWidth(0.5);
    docPdf.rect(10, 10, pageWidth - 20, pageHeight - 20); // 277mm x 190mm

    // Subtle corner accent brackets inside the inner border
    docPdf.setLineWidth(0.3);
    const cornerSize = 6;
    // Top-Left
    docPdf.line(12, 12, 12 + cornerSize, 12);
    docPdf.line(12, 12, 12, 12 + cornerSize);
    // Top-Right
    docPdf.line(pageWidth - 12, 12, pageWidth - 12 - cornerSize, 12);
    docPdf.line(pageWidth - 12, 12, pageWidth - 12, 12 + cornerSize);
    // Bottom-Left
    docPdf.line(12, pageHeight - 12, 12 + cornerSize, pageHeight - 12);
    docPdf.line(12, pageHeight - 12, 12, pageHeight - 12 - cornerSize);
    // Bottom-Right
    docPdf.line(pageWidth - 12, pageHeight - 12, pageWidth - 12 - cornerSize, pageHeight - 12);
    docPdf.line(pageWidth - 12, pageHeight - 12, pageWidth - 12, pageHeight - 12 - cornerSize);
  }

  // =========================================================================
  // CENTRAL, LARGE WATERMARK LOGO (18% OPACITY)
  // Drawn FIRST, behind all text.
  // Size: 130mm x 55mm, strictly centered at x: 83.5mm, y: 70mm
  // =========================================================================
  const logoToEmbed = cert.logoBase64 || ISS_LOGO_BASE64;
  if (logoToEmbed && logoToEmbed.length > 50) {
    try {
      const gStateClass = (docPdf as any).GState;
      const watermarkW = 130;
      const watermarkH = 55;
      const watermarkX = (pageWidth - watermarkW) / 2; // 83.5 mm (strictly centered at 148.5mm)
      const watermarkY = 70;

      if (typeof (docPdf as any).setGState === 'function' && gStateClass) {
        (docPdf as any).setGState(new gStateClass({ opacity: 0.18 }));
        docPdf.addImage(logoToEmbed, 'PNG', watermarkX, watermarkY, watermarkW, watermarkH);
        (docPdf as any).setGState(new gStateClass({ opacity: 1.0 }));
      } else {
        docPdf.addImage(logoToEmbed, 'PNG', watermarkX, watermarkY, watermarkW, watermarkH);
      }
    } catch (err) {
      console.warn('Could not render watermark logo:', err);
    }
  }

  // =========================================================================
  // 1. TOP BRANDING
  // INTEGRATED STUDY SOLUTIONS — Times-Roman, bold, 20pt, centered at (148.5mm, 25mm)
  // =========================================================================
  docPdf.setFont('times', 'bold');
  docPdf.setFontSize(20);
  docPdf.setTextColor(51, 51, 51); // #333333
  docPdf.text('INTEGRATED STUDY SOLUTIONS', centerX, 25, { align: 'center' });

  // =========================================================================
  // 2. CERTIFICATE TITLE BLOCK (THREE-LINE STRUCTURE)
  // Line 1 (y: 50mm): "Certificate" in Script Font (48pt) flanked by decorative lines
  // Line 2 (y: 62mm): "Of" in Script Font (28pt)
  // Line 3 (y: 75mm): certificateType (Admin's plain text input, 34pt)
  // All three lines strictly centered at x: 148.5mm
  // =========================================================================

  // Symmetrical flanking decorative lines for Line 1 (y: 50mm)
  docPdf.setDrawColor(26, 26, 26); // #1a1a1a
  docPdf.setLineWidth(0.3);
  // Left line: from (x: 50mm, y: 50mm) to (x: 95mm, y: 50mm)
  docPdf.line(50, 50, 95, 50);
  // Right line: from (x: 202mm, y: 50mm) to (x: 247mm, y: 50mm)
  docPdf.line(202, 50, 247, 50);

  // Small dot at the inner end of each line (at x: 95mm and x: 202mm)
  docPdf.setFillColor(26, 26, 26);
  docPdf.circle(95, 50, 0.8, 'F');
  docPdf.circle(202, 50, 0.8, 'F');

  // Title Line 1: "Certificate" at y: 50mm (48pt)
  docPdf.setTextColor(26, 26, 26); // #1a1a1a
  if (hasScriptFont) {
    docPdf.setFont('GreatVibes', 'normal');
    docPdf.setFontSize(48);
    docPdf.text('Certificate', centerX, 50, { align: 'center' });
  } else {
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(42);
    docPdf.text('Certificate', centerX, 50, { align: 'center' });
  }

  // Title Line 2: "Of" at y: 62mm (28pt)
  if (hasScriptFont) {
    docPdf.setFont('GreatVibes', 'normal');
    docPdf.setFontSize(28);
    docPdf.text('Of', centerX, 62, { align: 'center' });
  } else {
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(24);
    docPdf.text('Of', centerX, 62, { align: 'center' });
  }

  // Title Line 3: certificateType (e.g. "Academic Excellence", "Merit", "Completion") at y: 75mm (34pt)
  // Read value directly from Admin input and clean any redundant prefix if present
  let certificateType: string = (cert.certificateType as string) || 'Achievement';
  if (/^certificate\s+of\s+/i.test(certificateType)) {
    certificateType = certificateType.replace(/^certificate\s+of\s+/i, '').trim();
  } else if (/^of\s+/i.test(certificateType)) {
    certificateType = certificateType.replace(/^of\s+/i, '').trim();
  }

  if (hasScriptFont) {
    docPdf.setFont('GreatVibes', 'normal');
    docPdf.setFontSize(34);
    docPdf.text(certificateType, centerX, 75, { align: 'center' });
  } else {
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(28);
    docPdf.text(certificateType, centerX, 75, { align: 'center' });
  }

  // =========================================================================
  // 3 & 4. PRESENTATION LINE & STUDENT RECIPIENT NAME
  // Left edge of "THIS CERTIFICATE IS PROUDLY PRESENTED TO" starts at exactly
  // the same x-coordinate as the left edge of the student name.
  // =========================================================================
  let studentNameStr = cert.studentName || 'Student Name';
  // Cleanly strip any parenthetical roll numbers like "(Roll No: ISS-104)"
  studentNameStr = studentNameStr.replace(/\s*\(Roll\s*No:?.*?\)/i, '').trim();

  // Step 1: Measure student name width
  if (hasScriptFont) {
    docPdf.setFont('GreatVibes', 'normal');
    docPdf.setFontSize(38);
  } else {
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(32);
  }
  const studentNameWidth = docPdf.getTextWidth(studentNameStr);
  const nameStartX = centerX - studentNameWidth / 2;

  // Step 2: Draw the "PRESENTED TO" line starting at nameStartX
  docPdf.setFont('helvetica', 'bold');
  docPdf.setFontSize(9);
  docPdf.setTextColor(85, 85, 85); // #555555
  if (typeof (docPdf as any).setCharSpace === 'function') {
    (docPdf as any).setCharSpace(1);
  }
  docPdf.text('THIS CERTIFICATE IS PROUDLY PRESENTED TO', nameStartX, 84, { align: 'left' });
  if (typeof (docPdf as any).setCharSpace === 'function') {
    (docPdf as any).setCharSpace(0);
  }

  // Step 3: Draw the student name centered at x: 148.5mm, y: 102mm
  docPdf.setTextColor(26, 26, 26);
  if (hasScriptFont) {
    docPdf.setFont('GreatVibes', 'normal');
    docPdf.setFontSize(38);
    docPdf.text(studentNameStr, centerX, 102, { align: 'center' });
  } else {
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(32);
    docPdf.text(studentNameStr, centerX, 102, { align: 'center' });
  }

  // =========================================================================
  // 5. DESCRIPTION PARAGRAPH (Admin's Custom Description)
  // Font: Times-Italic, 15pt, dark grey (#333333), line spacing 7mm
  // Wrap width: 180mm maximum, centered at (148.5mm, 118mm)
  // If overflowing 40mm vertical space, dynamically scale font down
  // =========================================================================
  const description = cert.description || (cert as any).customDescription || '';
  if (description && description.trim().length > 0) {
    let descFontSize = 15;
    let lineSpacing = 7;
    docPdf.setFont('times', 'italic');
    docPdf.setFontSize(descFontSize);
    docPdf.setTextColor(51, 51, 51); // #333333

    let descLines = docPdf.splitTextToSize(description.trim(), 180);

    // If text exceeds 40mm height (e.g. >5 lines), scale down dynamically
    while (descLines.length * lineSpacing > 40 && descFontSize > 9) {
      descFontSize -= 1;
      lineSpacing = Math.max(4.5, descFontSize * 0.46);
      docPdf.setFontSize(descFontSize);
      descLines = docPdf.splitTextToSize(description.trim(), 180);
    }

    const descStartY = 118;
    descLines.forEach((line: string, index: number) => {
      docPdf.text(line, centerX, descStartY + index * lineSpacing, { align: 'center' });
    });
  }

  // =========================================================================
  // 6. BOTTOM SECTION
  // =========================================================================

  // QR CODE — CENTERED AT (x: 137.5mm, y: 168mm), 22mm x 22mm with thin 0.2mm dark border
  const qrSize = 22;
  const qrX = (pageWidth - qrSize) / 2; // 137.5 mm (strictly centered at 148.5mm)
  const qrY = 168;

  // Thin dark border (0.2mm) around QR code
  docPdf.setFillColor(255, 255, 255);
  docPdf.setDrawColor(42, 42, 42); // #2a2a2a
  docPdf.setLineWidth(0.2);
  docPdf.rect(qrX, qrY, qrSize, qrSize, 'FD');

  const verificationUrl = `https://iss.pk/verify/${cert.certificateNumber || cert.id}`;
  try {
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      margin: 1,
      width: 256,
      color: {
        dark: '#1a1a1a',
        light: '#ffffff'
      }
    });
    if (qrDataUrl) {
      docPdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    }
  } catch (err) {
    console.warn('Could not generate QR code:', err);
  }

  // INFO BLOCK (Bottom-Left)
  // Line 1 (y: 183mm): Registration No: [cert.certificateNumber] — Times-Roman, 9pt
  // Line 2 (y: 188mm): CNIC: [cnicNumber] — Times-Roman, 9pt
  // Line 3 (y: 193mm): Roll No: [cert.rollNo] — Times-Roman, 9pt
  // Left-aligned at x: 28mm (clear >10mm margin above bottom border at ~205mm)
  docPdf.setFont('times', 'normal'); // Times-Roman in jsPDF
  docPdf.setFontSize(9);
  docPdf.setTextColor(51, 51, 51); // #333333

  docPdf.text(`Registration No: ${certificateNumberText}`, 28, 183);
  docPdf.text(`CNIC: ${cnicNumber}`, 28, 188);
  docPdf.text(`Roll No: ${cert.rollNo || 'N/A'}`, 28, 193);

  // SIGNATURE BLOCK (Bottom-Right)
  // Signature Line: from (x: 205mm, y: 172mm) to (x: 265mm, y: 172mm), 0.3mm dark line
  // Below line at (x: 235mm, y: 180mm): "Niaz Muhammad" in Times-Italic, 11pt, centered
  // Below that at (x: 235mm, y: 185mm): "(Director)" in Times-Italic, 10pt, centered
  const sigStartX = 205;
  const sigEndX = 265;
  const sigCenterX = (sigStartX + sigEndX) / 2; // 235mm
  const sigLineY = 172;

  // Optional signature image overlay if provided
  if (cert.signatureBase64) {
    try {
      docPdf.addImage(cert.signatureBase64, 'PNG', sigCenterX - 18, sigLineY - 14, 36, 12);
    } catch {
      // ignore
    }
  }

  // Signature line (0.3mm dark line)
  docPdf.setDrawColor(42, 42, 42);
  docPdf.setLineWidth(0.3);
  docPdf.line(sigStartX, sigLineY, sigEndX, sigLineY);

  // Signer Name
  docPdf.setFont('times', 'italic');
  docPdf.setFontSize(11);
  docPdf.setTextColor(26, 26, 26);
  docPdf.text('Niaz Muhammad', sigCenterX, 180, { align: 'center' });

  // Signer Title
  docPdf.setFont('times', 'italic');
  docPdf.setFontSize(10);
  docPdf.setTextColor(51, 51, 51);
  docPdf.text('(Director)', sigCenterX, 185, { align: 'center' });

  // FOOTER VERIFICATION TEXT (Centered at x: 148.5mm, y: 199mm with wrapping)
  const footerText =
    'This certificate is issued by Integrated Study Solutions and can be verified at iss.pk';
  const footerLines = docPdf.splitTextToSize(footerText, 200);
  docPdf.setFont('times', 'italic');
  docPdf.setFontSize(8);
  docPdf.setTextColor(119, 119, 119); // #777777
  docPdf.text(footerLines, centerX, 199, { align: 'center' });

  // Save generated PDF
  docPdf.save(`Certificate_${cert.certificateNumber || 'Award'}.pdf`);
}
