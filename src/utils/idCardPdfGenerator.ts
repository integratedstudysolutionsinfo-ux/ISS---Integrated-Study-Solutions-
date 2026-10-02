import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { StudentIdCard } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

export const ID_CARD_WATERMARK_URL = 'https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png';

/**
 * Helper to generate QR Code as Base64 Data URL
 */
export async function generateQrCodeDataUrl(text: string): Promise<string> {
  try {
    return await QRCode.toDataURL(text, {
      margin: 1,
      width: 250,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('Failed to generate QR Code:', err);
    return '';
  }
}

/**
 * Helper to auto-fit text size within maxWidth without overlap or truncation
 */
function fitTextSize(
  doc: jsPDF, 
  text: string, 
  maxWidth: number, 
  initialSize: number, 
  minSize: number = 3.8
): number {
  let size = initialSize;
  doc.setFontSize(size);
  while (doc.getTextWidth(text) > maxWidth && size > minSize) {
    size -= 0.15;
    doc.setFontSize(size);
  }
  return size;
}

/**
 * Draws the centered background watermark with 18% opacity
 */
function drawCenteredWatermark(
  doc: jsPDF,
  watermarkBase64: string | null,
  startX: number,
  startY: number,
  w: number,
  h: number
): void {
  if (!watermarkBase64) return;
  try {
    const size = 30; // 30mm width x 30mm height
    const x = startX + (w - size) / 2;
    const y = startY + (h - size) / 2 + 2; // centered in card body

    // Apply 18% opacity via GState
    const hasGState = typeof (doc as any).saveGraphicsState === 'function' && typeof (doc as any).setGState === 'function';
    if (hasGState) {
      (doc as any).saveGraphicsState();
      try {
        const GState = (doc as any).GState;
        if (GState) {
          (doc as any).setGState(new GState({ opacity: 0.18 }));
        }
      } catch (e) {
        // continue
      }
    }

    doc.addImage(watermarkBase64, 'PNG', x, y, size, size);

    if (hasGState) {
      (doc as any).restoreGraphicsState();
    }
  } catch (err) {
    console.error('Failed to draw background watermark:', err);
  }
}

/**
 * Draws the front face of an ID card onto a jsPDF context at (startX, startY)
 * Standard size: 85.6mm width, 54mm height
 *
 * Requirements:
 * - Academy logo centered with 18% opacity in background
 * - Picture on the LEFT side, reduced width by 1pt (17.0mm x 20.5mm)
 * - In front of (to the right of) Picture with NO LARGE GAPS between labels & text:
 *    1. Name
 *    2. Roll Number Badge
 *    3. DOB: <dob>
 *    4. BG: <bloodGroup>
 *    5. CNIC: <cnic>
 * - Below the Picture & Dividing line (with a clean gap, NO LARGE GAPS):
 *    1. PROGRAM: <program>
 *    2. BATCH: <batch>
 *    3. VALID THRU: <validUntil> + Verify URL
 */
export async function drawIdCardFront(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academyName: string,
  logoBase64: string | null,
  watermarkBase64: string | null = null
): Promise<void> {
  const w = 85.6;
  const h = 54;

  // 1. Card Base & Outline
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Centered Background Watermark (18% Opacity)
  if (watermarkBase64) {
    drawCenteredWatermark(doc, watermarkBase64, startX, startY, w, h);
  }

  // 3. Header Navy Band (12.5mm height)
  doc.setFillColor(11, 25, 44); // dark navy
  doc.roundedRect(startX, startY, w, 12.5, 3, 3, 'F');
  doc.rect(startX, startY + 8, w, 4.5, 'F');

  // Gold accent line under header
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(startX, startY + 12.5, w, 0.8, 'F');

  // 4. Academy Logo and Title
  let textLeft = startX + 3.5;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', startX + 2.5, startY + 1.25, 10, 10);
      textLeft = startX + 13.5;
    } catch {
      // ignore logo failure
    }
  }

  let cleanAcademyName = (academyName || 'INTEGRATED STUDY SOLUTIONS')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toUpperCase();
  if (!cleanAcademyName || cleanAcademyName.includes('ATLAS')) {
    cleanAcademyName = 'INTEGRATED STUDY SOLUTIONS';
  }

  // Ensure academy name fits in header without wrapping or overlapping
  const maxHeaderWidth = w - (textLeft - startX) - 3;
  doc.setFont('helvetica', 'bold');
  fitTextSize(doc, cleanAcademyName, maxHeaderWidth, 6.8, 4.8);
  doc.setTextColor(255, 255, 255);
  doc.text(cleanAcademyName, textLeft, startY + 5.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.8);
  doc.setTextColor(245, 158, 11); // gold
  doc.text('OFFICIAL STUDENT IDENTITY CARD', textLeft, startY + 9.2);

  // 5. Picture on the LEFT SIDE (reduced width by 1pt: 17mm x 20.5mm)
  const photoW = 17.0; // reduced by 1 point
  const photoH = 20.5;
  const photoX = startX + 3.5;
  const photoY = startY + 14.5;

  // Photo frame / placeholder
  doc.setFillColor(241, 245, 249); // slate-100
  doc.setDrawColor(245, 158, 11); // gold accent frame
  doc.setLineWidth(0.35);
  doc.rect(photoX, photoY, photoW, photoH, 'FD');

  if (card.photoBase64) {
    try {
      const cleanPhoto = await getBase64ImageFromUrl(card.photoBase64);
      if (cleanPhoto) {
        doc.addImage(cleanPhoto, 'JPEG', photoX, photoY, photoW, photoH);
      }
    } catch {
      doc.setFontSize(5);
      doc.setTextColor(148, 163, 184);
      doc.text('PHOTO', photoX + 5, photoY + 11);
    }
  } else {
    doc.setFontSize(5);
    doc.setTextColor(148, 163, 184);
    doc.text('PHOTO', photoX + 5, photoY + 11);
  }

  // 6. Fields in front of (beside / to the right of) the Picture
  const rightColX = photoX + photoW + 3.0; // approx startX + 23.5mm
  const rightColMaxW = (startX + w - 3.5) - rightColX; // approx 58.6mm width

  // Top Section: Name, Roll Number, Father Name, Date of Birth, Blood Group, and CNIC
  let topY = startY + 15.8;

  // A. Student Name (Auto-scaled so no cutting/overlapping)
  const studentNameStr = (card.studentName || 'STUDENT NAME').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(11, 25, 44); // dark navy
  fitTextSize(doc, studentNameStr, rightColMaxW, 7.5, 4.6);
  doc.text(studentNameStr, rightColX, topY);
  topY += 3.6;

  // B. Roll Number Badge
  const rollStr = `ROLL: ${card.rollNo || 'ISS-2026-000'}`;
  doc.setFillColor(254, 243, 199); // amber-100
  doc.setDrawColor(217, 119, 6); // amber-600
  doc.setLineWidth(0.25);
  
  doc.setFont('helvetica', 'bold');
  const rollFontSize = fitTextSize(doc, rollStr, rightColMaxW - 4, 5.5, 4.4);
  const badgeWidth = Math.min(rightColMaxW, doc.getTextWidth(rollStr) + 3.5);
  doc.roundedRect(rightColX, topY - 2.5, badgeWidth, 3.4, 0.8, 0.8, 'FD');
  
  doc.setTextColor(180, 83, 9); // amber-700
  doc.setFontSize(rollFontSize);
  doc.text(rollStr, rightColX + 1.8, topY);
  topY += 3.6;

  // C. Father Name (Below Roll Number)
  const fLabel = 'F/NAME: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(100, 116, 139);
  doc.text(fLabel, rightColX, topY);
  const fLabelW = doc.getTextWidth(fLabel);

  const fNameVal = card.fatherName || card.guardianName || 'Parent / Guardian';
  doc.setFont('helvetica', 'bold');
  fitTextSize(doc, fNameVal, rightColMaxW - fLabelW, 4.6, 3.8);
  doc.setTextColor(30, 41, 59);
  doc.text(fNameVal, rightColX + fLabelW, topY);
  topY += 2.8;

  // D. Date of Birth (DOB) - Natural tight spacing
  const dobLabel = 'DOB: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(dobLabel, rightColX, topY);
  const dobLabelW = doc.getTextWidth(dobLabel);

  const dobVal = card.dob || 'N/A';
  doc.setFont('helvetica', 'bold');
  fitTextSize(doc, dobVal, rightColMaxW - dobLabelW, 4.6, 3.8);
  doc.setTextColor(30, 41, 59);
  doc.text(dobVal, rightColX + dobLabelW, topY);
  topY += 2.8;

  // E. Blood Group (BG) - Natural tight spacing
  const bgLabel = 'BG: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(100, 116, 139);
  doc.text(bgLabel, rightColX, topY);
  const bgLabelW = doc.getTextWidth(bgLabel);

  const bloodVal = card.bloodGroup || 'O+';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(220, 38, 38); // bold red
  doc.setFontSize(4.6);
  doc.text(bloodVal, rightColX + bgLabelW, topY);
  topY += 2.8;

  // F. CNIC - Natural tight spacing
  const cnicLabel = 'CNIC: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(100, 116, 139);
  doc.text(cnicLabel, rightColX, topY);
  const cnicLabelW = doc.getTextWidth(cnicLabel);

  const cnicVal = card.cnic || 'N/A';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  fitTextSize(doc, cnicVal, rightColMaxW - cnicLabelW, 4.6, 3.8);
  doc.text(cnicVal, rightColX + cnicLabelW, topY);

  // 7. Fields BELOW the Picture & Dividing line (with clean gap)
  const bottomX = startX + 3.5;
  const fullContentWidth = w - 7.0; // 78.6mm

  // Clean Dividing line below picture
  const lineY = startY + 35.0;
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.25);
  doc.line(bottomX, lineY, startX + w - 3.5, lineY);

  // Start fields with a small gap from dividing line (at lineY + 2.4mm)
  let bottomY = lineY + 2.4;

  // Row 1: PROGRAM
  const programLabel = 'PROGRAM: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(programLabel, bottomX, bottomY);
  const progLabelW = doc.getTextWidth(programLabel);

  const progVal = card.program || 'Cadet Wing & Academic Excellence';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42); // slate-900
  fitTextSize(doc, progVal, fullContentWidth - progLabelW, 4.8, 3.8);
  doc.text(progVal, bottomX + progLabelW, bottomY);
  bottomY += 2.9;

  // Row 2: BATCH
  const batchLabel = 'BATCH: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(batchLabel, bottomX, bottomY);
  const batchLabelW = doc.getTextWidth(batchLabel);

  const batchVal = card.batch || 'IELTS';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  fitTextSize(doc, batchVal, fullContentWidth - batchLabelW, 4.6, 3.8);
  doc.text(batchVal, bottomX + batchLabelW, bottomY);
  bottomY += 2.9;

  // Row 3: SESSION (Below Batch)
  const sessionLabel = 'SESSION: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(sessionLabel, bottomX, bottomY);
  const sessionLabelW = doc.getTextWidth(sessionLabel);

  const sessionVal = card.session || card.batch || '2026-2027';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  fitTextSize(doc, sessionVal, fullContentWidth - sessionLabelW, 4.6, 3.8);
  doc.text(sessionVal, bottomX + sessionLabelW, bottomY);
  bottomY += 2.9;

  // Row 4: ISSUED (Above Valid Thru)
  const issuedLabel = 'ISSUED: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(issuedLabel, bottomX, bottomY);
  const issuedLabelW = doc.getTextWidth(issuedLabel);

  const issuedVal = card.issuedDate || 'JAN 2026';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  fitTextSize(doc, issuedVal, fullContentWidth - issuedLabelW, 4.6, 3.8);
  doc.text(issuedVal, bottomX + issuedLabelW, bottomY);
  bottomY += 2.9;

  // Row 5: VALID THRU (with verification URL on right)
  const validLabel = 'VALID THRU: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(validLabel, bottomX, bottomY);
  const validLabelW = doc.getTextWidth(validLabel);

  const validVal = card.validUntil || 'DEC 2027';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // emerald-600
  fitTextSize(doc, validVal, 32, 4.6, 3.8);
  doc.text(validVal, bottomX + validLabelW, bottomY);

  // Verification URL hint on bottom right
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.0);
  doc.setTextColor(148, 163, 184);
  const verifyHint = `Verify: iss.edu.pk/verify/${card.rollNo}`;
  const verifyHintW = doc.getTextWidth(verifyHint);
  doc.text(verifyHint, startX + w - 3.5 - verifyHintW, bottomY);

  // Bottom dark navy footer bar
  doc.setFillColor(11, 25, 44);
  doc.roundedRect(startX, startY + h - 1.8, w, 1.8, 0.5, 0.5, 'F');
}

/**
 * Draws the back face of an ID card onto a jsPDF context at (startX, startY)
 * Standard size: 85.6mm width, 54mm height
 *
 * Requirements:
 * - Academy logo centered with 18% opacity in background
 * - QR code on the back side with "SCAN TO VERIFY" container
 * - Emergency information on back side with natural tight spacing (no extra blank gaps)
 */
export async function drawIdCardBack(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academySettings: any,
  watermarkBase64: string | null = null
): Promise<void> {
  const w = 85.6;
  const h = 54;

  // 1. Base card & border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Centered Background Watermark (18% Opacity)
  if (watermarkBase64) {
    drawCenteredWatermark(doc, watermarkBase64, startX, startY, w, h);
  }

  // 3. Top Header Band
  doc.setFillColor(11, 25, 44); // dark navy
  doc.roundedRect(startX, startY, w, 7.5, 3, 3, 'F');
  doc.rect(startX, startY + 4, w, 3.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.text('EMERGENCY & VERIFICATION DETAILS', startX + 3.5, startY + 5.2);

  // Gold accent line
  doc.setFillColor(245, 158, 11);
  doc.rect(startX, startY + 7.5, w, 0.8, 'F');

  // 4. QR Code on BACK SIDE (Right Column)
  const qrSize = 17.5;
  const qrX = startX + w - qrSize - 4.0; // approx startX + 64.1mm
  const qrY = startY + 10.5;

  // White backing box with gold accent frame
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(245, 158, 11); // amber border
  doc.setLineWidth(0.35);
  doc.roundedRect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2, 1, 1, 'FD');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
  const qrTarget = card.qrCodeData || `${origin}/verify/${card.rollNo}`;
  const qrDataUrl = await generateQrCodeDataUrl(qrTarget);

  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    } catch {
      // ignore
    }
  }

  // Scan instruction badge below QR Code
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.roundedRect(qrX - 1, qrY + qrSize + 1.8, qrSize + 2, 3.8, 0.8, 0.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.2);
  doc.setTextColor(11, 25, 44);
  doc.text('SCAN TO VERIFY', qrX + 1.2, qrY + qrSize + 4.3);

  // 5. Contact & Identity Information (Left Column in front of QR)
  // Strictly bounded to (qrX - 3.5) with NO EXTRA GAPS between labels & values
  const leftX = startX + 3.5;
  const leftMaxW = (qrX - 3.5) - leftX; // approx 57mm max width
  let currY = startY + 11.5;

  // Guardian Name - tight spacing
  const gLabel = 'GUARDIAN: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(gLabel, leftX, currY);
  const gLabelW = doc.getTextWidth(gLabel);

  const gNameVal = card.guardianName || 'Parent / Guardian';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, gNameVal, leftMaxW - gLabelW, 4.8, 3.8);
  doc.text(gNameVal, leftX + gLabelW, currY);
  currY += 3.3;

  // Guardian Phone - tight spacing
  const pLabel = 'EMERGENCY PHONE: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(pLabel, leftX, currY);
  const pLabelW = doc.getTextWidth(pLabel);

  const gPhoneVal = card.guardianPhone || 'N/A';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, gPhoneVal, leftMaxW - pLabelW, 4.8, 3.8);
  doc.text(gPhoneVal, leftX + pLabelW, currY);
  currY += 3.3;

  // Student CNIC / B-Form - tight spacing
  const cLabel = 'CNIC / B-FORM: ';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.8);
  doc.setTextColor(100, 116, 139);
  doc.text(cLabel, leftX, currY);
  const cLabelW = doc.getTextWidth(cLabel);

  const cnicVal = card.cnic || 'N/A';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, cnicVal, leftMaxW - cLabelW, 4.8, 3.8);
  doc.text(cnicVal, leftX + cLabelW, currY);
  currY += 3.8;

  // Divider line (strictly within left column)
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(leftX, currY, qrX - 3.0, currY);
  currY += 3.0;

  // Academy Info
  const backAcademyName = (academySettings.name || 'INTEGRATED STUDY SOLUTIONS')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toUpperCase();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.0);
  doc.setTextColor(11, 25, 44);
  fitTextSize(doc, backAcademyName, leftMaxW, 5.0, 3.8);
  doc.text(backAcademyName, leftX, currY);
  currY += 2.8;

  // Phone and Email (Auto-fitted within leftMaxW)
  const contactLine = `Phone: ${academySettings.phone || '+92 300 5491203'} | ${academySettings.email || 'info@iss.edu.pk'}`;
  doc.setFont('helvetica', 'normal');
  fitTextSize(doc, contactLine, leftMaxW, 4.4, 3.5);
  doc.setTextColor(100, 116, 139);
  doc.text(contactLine, leftX, currY);
  currY += 2.6;

  // Campus Address (Auto-fitted strictly within leftMaxW so "Charsadda" NEVER overflows into QR container!)
  const addressLine = `Campus: ${academySettings.address || 'ISS Academy, Charsadda, KPK'}`;
  doc.setFont('helvetica', 'normal');
  fitTextSize(doc, addressLine, leftMaxW, 4.4, 3.4);
  doc.setTextColor(100, 116, 139);
  doc.text(addressLine, leftX, currY);

  // 6. Instructions Notice Box at Bottom (Full width across card)
  const boxY = startY + 38.5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(leftX, boxY, w - 7.0, 10.5, 1, 1, 'FD');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(4.4);
  doc.setTextColor(100, 116, 139);
  doc.text('1. This card is official property of ISS and must be displayed on campus at all times.', leftX + 2, boxY + 3.5);
  doc.text('2. In case of loss, report immediately to the Registrar Desk.', leftX + 2, boxY + 6.2);
  doc.text('3. If found, please return to any nearest post office or academy reception.', leftX + 2, boxY + 8.9);

  // Bottom footer bar
  doc.setFillColor(11, 25, 44);
  doc.roundedRect(startX, startY + h - 1.8, w, 1.8, 0.5, 0.5, 'F');
}

/**
 * Generate a single Student ID Card PDF (Front on Page 1, Back on Page 2)
 */
export async function generateSingleIdCardPdf(card: StudentIdCard): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [85.6, 54]
  });

  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch {
    // ignore
  }

  const logoBase64 = await getBase64ImageFromUrl(
    academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png'
  );

  const watermarkBase64 = await getBase64ImageFromUrl(ID_CARD_WATERMARK_URL);

  // Page 1: Front
  await drawIdCardFront(doc, card, 0, 0, academy.name, logoBase64, watermarkBase64);

  // Page 2: Back
  doc.addPage([85.6, 54], 'landscape');
  await drawIdCardBack(doc, card, 0, 0, academy, watermarkBase64);

  doc.save(`Student_ID_${card.rollNo || 'Card'}.pdf`);
}

/**
 * Generate bulk ID cards on A4 sheets (8 cards per page: 2 columns x 4 rows)
 */
export async function generateBulkIdCardsPdf(cards: StudentIdCard[]): Promise<void> {
  if (!cards.length) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch {
    // ignore
  }

  const logoBase64 = await getBase64ImageFromUrl(
    academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png'
  );

  const watermarkBase64 = await getBase64ImageFromUrl(ID_CARD_WATERMARK_URL);

  const cardW = 85.6;
  const cardH = 54;
  const startX = 14;
  const startY = 16;
  const colGap = 10;
  const rowGap = 12;

  // 8 cards per page (2 columns x 4 rows)
  for (let i = 0; i < cards.length; i++) {
    const posInPage = i % 8;

    if (i > 0 && posInPage === 0) {
      doc.addPage('a4', 'portrait');
    }

    const col = posInPage % 2;
    const row = Math.floor(posInPage / 2);

    const x = startX + col * (cardW + colGap);
    const y = startY + row * (cardH + rowGap);

    await drawIdCardFront(doc, cards[i], x, y, academy.name, logoBase64, watermarkBase64);

    // Cutting guide dotted lines around the card
    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1, 2], 0);
    doc.rect(x - 1, y - 1, cardW + 2, cardH + 2);
    doc.setLineDashPattern([], 0); // reset
  }

  doc.save(`Bulk_Student_ID_Cards_${cards.length}_Students.pdf`);
}
