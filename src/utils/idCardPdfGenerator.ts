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
      width: 180,
      color: {
        dark: '#0a192f',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('Failed to generate QR Code:', err);
    return '';
  }
}

/**
 * Draws the front face of an ID card onto a jsPDF context at (startX, startY)
 * Standard size: 85.6mm width, 54mm height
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

  // 2. Header Navy Band
  doc.setFillColor(11, 25, 44); // dark navy
  doc.roundedRect(startX, startY, w, 13, 3, 3, 'F');
  // Fill the bottom corners of header
  doc.rect(startX, startY + 8, w, 5, 'F');

  // Gold accent line under header
  doc.setFillColor(245, 158, 11); // amber-500
  doc.rect(startX, startY + 13, w, 1, 'F');

  // 3. Academy Logo and Title
  let textLeft = startX + 4;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', startX + 3, startY + 1.5, 10, 10);
      textLeft = startX + 15;
    } catch {
      // ignore image failure
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(academyName.toUpperCase().slice(0, 30), textLeft, startY + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(245, 158, 11);
  doc.text('OFFICIAL STUDENT IDENTITY CARD', textLeft, startY + 9.5);

  // 4. Student Photo (Right side)
  const photoW = 18;
  const photoH = 22;
  const photoX = startX + w - photoW - 4;
  const photoY = startY + 16;

  // Photo frame
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(245, 158, 11); // gold border
  doc.setLineWidth(0.4);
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
      doc.text('PHOTO', photoX + 5, photoY + 12);
    }
  } else {
    doc.setFontSize(5);
    doc.setTextColor(148, 163, 184);
    doc.text('PHOTO', photoX + 5, photoY + 12);
  }

  // 5. Student Details (Left side)
  const infoX = startX + 4;
  let currY = startY + 19;

  // Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text(card.studentName.toUpperCase(), infoX, currY);
  currY += 4.5;

  // Roll No Badge
  doc.setFillColor(254, 243, 199); // amber-100
  doc.setDrawColor(217, 119, 6);
  doc.roundedRect(infoX, currY - 2.8, 32, 4.5, 1, 1, 'FD');
  doc.setFontSize(6.5);
  doc.setTextColor(180, 83, 9); // amber-700
  doc.setFont('helvetica', 'bold');
  doc.text(`ROLL: ${card.rollNo || 'N/A'}`, infoX + 2, currY + 0.5);
  currY += 5;

  // Program & Batch
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('PROGRAM:', infoX, currY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text((card.program || 'N/A').slice(0, 24), infoX + 13, currY);
  currY += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('BATCH:', infoX, currY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text((card.batch || 'N/A').slice(0, 24), infoX + 13, currY);
  currY += 3.5;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('BLOOD / DOB:', infoX, currY);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(220, 38, 38); // blood red
  doc.text(`${card.bloodGroup || 'N/A'}  `, infoX + 15, currY);
  doc.setTextColor(30, 41, 59);
  doc.text(`|  ${card.dob || 'N/A'}`, infoX + 22, currY);
  currY += 3.5;

  // 6. Valid Until & QR Code
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5);
  doc.setTextColor(15, 23, 42);
  doc.text(`VALID THRU: ${card.validUntil || 'DEC 2027'}`, infoX, currY + 1.5);

  // QR Code on bottom right
  const qrX = startX + w - 16;
  const qrY = startY + h - 14.5;
  const qrDataUrl = await generateQrCodeDataUrl(card.qrCodeData || `https://iss.edu.pk/verify/${card.rollNo}`);
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, 13, 13);
    } catch {
      // ignore
    }
  }

  // Footer subtle bar
  doc.setFillColor(11, 25, 44);
  doc.roundedRect(startX, startY + h - 2, w, 2, 0.5, 0.5, 'F');
}

/**
 * Draws the back face of an ID card onto a jsPDF context at (startX, startY)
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

  // 1. Base card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // Top header band
  doc.setFillColor(11, 25, 44);
  doc.roundedRect(startX, startY, w, 7, 3, 3, 'F');
  doc.rect(startX, startY + 4, w, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text('EMERGENCY & ACADEMY CONTACT', startX + 4, startY + 5);

  // Gold accent line
  doc.setFillColor(245, 158, 11);
  doc.rect(startX, startY + 7, w, 0.8, 'F');

  // 2. Guardian & Student Contacts
  let currY = startY + 12;
  const leftX = startX + 4;

  doc.setFontSize(5.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('GUARDIAN NAME:', leftX, currY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(card.guardianName || 'N/A', leftX + 22, currY);
  currY += 3.8;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('GUARDIAN PHONE:', leftX, currY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(card.guardianPhone || 'N/A', leftX + 22, currY);
  currY += 3.8;

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('STUDENT CNIC / B-FORM:', leftX, currY);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(card.cnic || 'N/A', leftX + 26, currY);
  currY += 4.5;

  // Divider
  doc.setDrawColor(226, 232, 240);
  doc.line(leftX, currY, startX + w - 4, currY);
  currY += 3.5;

  // 3. Academy Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(11, 25, 44);
  doc.text(academySettings.name || 'THE ATLAS ACADEMY', leftX, currY);
  currY += 3.2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Phone: ${academySettings.phone || '+92 300 0000000'} | Email: ${academySettings.email || 'info@iss.edu.pk'}`, leftX, currY);
  currY += 3;
  doc.text(`Campus: ${academySettings.address || 'Integrated Study Solutions Campus'}`, leftX, currY);
  currY += 4.5;

  // 4. Instructions Notice Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(leftX, currY, w - 8, 10, 1, 1, 'FD');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(4.5);
  doc.setTextColor(100, 116, 139);
  doc.text('This card is the property of the academy and must be returned upon graduation.', leftX + 2, currY + 3.5);
  doc.text('If found, please hand it over to the nearest post office or academy reception.', leftX + 2, currY + 6.5);

  // Bottom footer
  doc.setFillColor(11, 25, 44);
  doc.roundedRect(startX, startY + h - 2, w, 2, 0.5, 0.5, 'F');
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

  const logoBase64 = await getBase64ImageFromUrl(academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png');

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

  const logoBase64 = await getBase64ImageFromUrl(academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png');

  const cardW = 85.6;
  const cardH = 54;
  const startX = 14;
  const startY = 16;
  const colGap = 10;
  const rowGap = 12;

  // 8 cards per page (2 columns x 4 rows)
  for (let i = 0; i < cards.length; i++) {
    const pageIndex = Math.floor(i / 8);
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
