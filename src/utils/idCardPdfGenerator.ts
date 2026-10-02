import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { StudentIdCard } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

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
  minSize: number = 4.5
): number {
  let size = initialSize;
  doc.setFontSize(size);
  while (doc.getTextWidth(text) > maxWidth && size > minSize) {
    size -= 0.2;
    doc.setFontSize(size);
  }
  return size;
}

/**
 * Draws the front face of an ID card onto a jsPDF context at (startX, startY)
 * Standard size: 85.6mm width, 54mm height
 *
 * Requirements:
 * - QR code shifted to back side (NO QR code on front)
 * - Picture on the RIGHT side, reduced width by 1pt (approx 17mm)
 * - Name, Roll Number, and Date of Birth in front of (to the left of) the picture
 * - Program, Batch, Blood Group, and Validity BELOW the picture
 * - All text sizes dynamically adjustable to prevent cutting or overlapping
 */
export async function drawIdCardFront(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academyName: string,
  logoBase64: string | null
): Promise<void> {
  const w = 85.6;
  const h = 54;

  // 1. Card Base & Outline
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Header Navy Band (12.5mm height)
  doc.setFillColor(11, 25, 44); // dark navy
  doc.roundedRect(startX, startY, w, 12.5, 3, 3, 'F');
  doc.rect(startX, startY + 8, w, 4.5, 'F');

  // Gold accent line under header
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(startX, startY + 12.5, w, 0.8, 'F');

  // 3. Academy Logo and Title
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

  // 4. Picture on the RIGHT SIDE (reduced width by 1pt: 17mm x 20.5mm)
  const photoW = 17.0; // reduced by 1 point
  const photoH = 20.5;
  const photoX = startX + w - photoW - 3.5;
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

  // 5. Fields in front of (to the left of) the Picture
  // Area from left margin (startX + 3.5) to photoX - 2.5
  const leftColX = startX + 3.5;
  const leftColMaxW = (photoX - 2.5) - leftColX; // approx 42mm

  // Top Section: Name, Roll Number, and Date of Birth
  let topY = startY + 18.0;

  // A. Student Name (Auto-scaled so no cutting/overlapping)
  const studentNameStr = (card.studentName || 'STUDENT NAME').toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(11, 25, 44); // dark navy
  fitTextSize(doc, studentNameStr, leftColMaxW, 8.2, 5.2);
  doc.text(studentNameStr, leftColX, topY);
  topY += 4.6;

  // B. Roll Number Badge
  const rollStr = `ROLL: ${card.rollNo || 'ISS-2026-000'}`;
  doc.setFillColor(254, 243, 199); // amber-100
  doc.setDrawColor(217, 119, 6); // amber-600
  doc.setLineWidth(0.25);
  
  doc.setFont('helvetica', 'bold');
  const rollFontSize = fitTextSize(doc, rollStr, leftColMaxW - 4, 6.5, 4.8);
  const badgeWidth = Math.min(leftColMaxW, doc.getTextWidth(rollStr) + 4);
  doc.roundedRect(leftColX, topY - 3.0, badgeWidth, 4.4, 0.8, 0.8, 'FD');
  
  doc.setTextColor(180, 83, 9); // amber-700
  doc.setFontSize(rollFontSize);
  doc.text(rollStr, leftColX + 2, topY + 0.2);
  topY += 5.2;

  // C. Date of Birth (in front of picture)
  const dobVal = card.dob || 'N/A';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('DOB:', leftColX, topY);

  doc.setFont('helvetica', 'bold');
  fitTextSize(doc, dobVal, leftColMaxW - 12, 5.5, 4.5);
  doc.setTextColor(30, 41, 59);
  doc.text(dobVal, leftColX + 11, topY);

  // 6. Fields BELOW the Picture (Full Width Area from startY + 36.5 to startY + 51.5)
  // Program, Batch, Blood Group, and Validity
  const bottomX = startX + 3.5;
  const fullContentWidth = w - 7.0; // 78.6mm
  let bottomY = startY + 37.0;

  // Divider line above bottom fields
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.25);
  doc.line(bottomX, startY + 35.5, startX + w - 3.5, startY + 35.5);

  // Row 1: PROGRAM (Full width with auto-scaling text size)
  const programLabel = 'PROGRAM:';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text(programLabel, bottomX, bottomY);

  const progLabelW = doc.getTextWidth(programLabel) + 2;
  const progVal = card.program || 'Cadet Wing & Academic Excellence';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42); // slate-900
  fitTextSize(doc, progVal, fullContentWidth - progLabelW, 5.5, 4.2);
  doc.text(progVal, bottomX + progLabelW, bottomY);
  bottomY += 3.6;

  // Row 2: BATCH (Left) & BLOOD GROUP (Right)
  // Batch
  const batchLabel = 'BATCH:';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text(batchLabel, bottomX, bottomY);

  const batchLabelW = doc.getTextWidth(batchLabel) + 1.5;
  const batchVal = card.batch || '2026-2027';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  fitTextSize(doc, batchVal, 30 - batchLabelW, 5.2, 4.2);
  doc.text(batchVal, bottomX + batchLabelW, bottomY);

  // Blood Group (Right Column)
  const bloodColX = startX + 44.0;
  const bloodLabel = 'BLOOD GROUP:';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text(bloodLabel, bloodColX, bottomY);

  const bloodLabelW = doc.getTextWidth(bloodLabel) + 1.5;
  const bloodVal = card.bloodGroup || 'O+';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(220, 38, 38); // blood red
  doc.setFontSize(5.5);
  doc.text(bloodVal, bloodColX + bloodLabelW, bottomY);
  bottomY += 3.6;

  // Row 3: VALIDITY (VALID THRU)
  const validLabel = 'VALID THRU:';
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.0);
  doc.setTextColor(100, 116, 139);
  doc.text(validLabel, bottomX, bottomY);

  const validLabelW = doc.getTextWidth(validLabel) + 1.5;
  const validVal = card.validUntil || 'DEC 2027';
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 150, 105); // emerald-600
  fitTextSize(doc, validVal, 30, 5.2, 4.2);
  doc.text(validVal, bottomX + validLabelW, bottomY);

  // Verification URL hint on bottom right
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.4);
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
 * - QR code SHIFTED to the back side with high-density rendering and scan border
 * - Guardian & Emergency contacts, Student CNIC
 * - Official property disclaimer
 */
export async function drawIdCardBack(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academySettings: any
): Promise<void> {
  const w = 85.6;
  const h = 54;

  // 1. Base card & border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Top Header Band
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

  // 3. QR Code on BACK SIDE (Right Column)
  const qrSize = 17.5;
  const qrX = startX + w - qrSize - 4.0;
  const qrY = startY + 11.0;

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

  // 4. Contact & Identity Information (Left Column in front of QR)
  const leftX = startX + 3.5;
  const leftMaxW = (qrX - 2.5) - leftX; // approx 54mm width
  let currY = startY + 12.0;

  // Guardian Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.0);
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text('GUARDIAN NAME:', leftX, currY);

  const gNameVal = card.guardianName || 'Parent / Guardian';
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, gNameVal, leftMaxW - 19, 5.2, 4.2);
  doc.text(gNameVal, leftX + 18, currY);
  currY += 3.5;

  // Guardian Phone
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.0);
  doc.setTextColor(71, 85, 105);
  doc.text('EMERGENCY PHONE:', leftX, currY);

  const gPhoneVal = card.guardianPhone || 'N/A';
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, gPhoneVal, leftMaxW - 22, 5.2, 4.2);
  doc.text(gPhoneVal, leftX + 21, currY);
  currY += 3.5;

  // Student CNIC / B-Form
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.0);
  doc.setTextColor(71, 85, 105);
  doc.text('CNIC / B-FORM:', leftX, currY);

  const cnicVal = card.cnic || 'N/A';
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  fitTextSize(doc, cnicVal, leftMaxW - 18, 5.2, 4.2);
  doc.text(cnicVal, leftX + 17, currY);
  currY += 4.0;

  // Divider line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.2);
  doc.line(leftX, currY, qrX - 2.5, currY);
  currY += 3.2;

  // Academy Info
  const backAcademyName = (academySettings.name || 'INTEGRATED STUDY SOLUTIONS')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toUpperCase();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.2);
  doc.setTextColor(11, 25, 44);
  fitTextSize(doc, backAcademyName, leftMaxW, 5.2, 4.2);
  doc.text(backAcademyName, leftX, currY);
  currY += 3.0;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.6);
  doc.setTextColor(100, 116, 139);
  doc.text(`Phone: ${academySettings.phone || '+92 300 5491203'} | ${academySettings.email || 'info@iss.edu.pk'}`, leftX, currY);
  currY += 2.8;
  doc.text(`Campus: ${academySettings.address || 'ISS Academy, Charsadda, KPK'}`, leftX, currY);

  // 5. Instructions Notice Box at Bottom (Full width)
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

  // Page 1: Front
  await drawIdCardFront(doc, card, 0, 0, academy.name, logoBase64);

  // Page 2: Back
  doc.addPage([85.6, 54], 'landscape');
  await drawIdCardBack(doc, card, 0, 0, academy);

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

    await drawIdCardFront(doc, cards[i], x, y, academy.name, logoBase64);

    // Cutting guide dotted lines around the card
    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1, 2], 0);
    doc.rect(x - 1, y - 1, cardW + 2, cardH + 2);
    doc.setLineDashPattern([], 0); // reset
  }

  doc.save(`Bulk_Student_ID_Cards_${cards.length}_Students.pdf`);
}
