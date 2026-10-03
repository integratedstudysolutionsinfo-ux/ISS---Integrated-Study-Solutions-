import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { StudentIdCard } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

export const ID_CARD_WATERMARK_URL = 'https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png';

export type IdCardTheme = 'cadet_college' | 'coaching_students' | 'english_languages' | 'entrance_tests';

export interface ThemeConfig {
  id: IdCardTheme;
  name: string;
  category: string;
  description: string;
  headerBgHex: string;
  headerBg: [number, number, number];
  accentHex: string;
  accentColor: [number, number, number];
  bodyBgHex: string;
  bodyBg: [number, number, number];
  labelHex: string;
  labelColor: [number, number, number];
  valueHex: string;
  valueColor: [number, number, number];
  subtitleColorHex: string;
  subtitleColor: [number, number, number];
  badgeLabel: string;
  watermarkOpacity: number;
}

export const ID_CARD_THEMES: Record<IdCardTheme, ThemeConfig> = {
  cadet_college: {
    id: 'cadet_college',
    name: '1. Cadet Colleges Admissions Test',
    category: 'Discipline, Honor, Military Tradition',
    description: 'Deep Army Green & Antique Gold palette for cadet college prep',
    headerBgHex: '#1B3A2F',
    headerBg: [27, 58, 47],
    accentHex: '#C9A961',
    accentColor: [201, 169, 97],
    bodyBgHex: '#FAF8F0',
    bodyBg: [250, 248, 240],
    labelHex: '#3D4A3D',
    labelColor: [61, 74, 61],
    valueHex: '#1A1A1A',
    valueColor: [26, 26, 26],
    subtitleColorHex: '#C9A961',
    subtitleColor: [201, 169, 97],
    badgeLabel: 'CADET COLLEGE ADMISSIONS WING',
    watermarkOpacity: 0.18
  },
  coaching_students: {
    id: 'coaching_students',
    name: '2. Coaching Students',
    category: 'Academic Excellence, Classic',
    description: 'Deep Burgundy & Gold Oxbridge classic university palette',
    headerBgHex: '#5C1A1B',
    headerBg: [92, 26, 27],
    accentHex: '#D4AF37',
    accentColor: [212, 175, 55],
    bodyBgHex: '#FDFBF7',
    bodyBg: [253, 251, 247],
    labelHex: '#3D1010',
    labelColor: [61, 16, 16],
    valueHex: '#1A1A1A',
    valueColor: [26, 26, 26],
    subtitleColorHex: '#D4AF37',
    subtitleColor: [212, 175, 55],
    badgeLabel: 'ACADEMIC COACHING WING',
    watermarkOpacity: 0.18
  },
  english_languages: {
    id: 'english_languages',
    name: '3. English Languages',
    category: 'Modern, International, Global',
    description: 'Deep Teal & Soft Silver Blue modern international learning palette',
    headerBgHex: '#0F4C5C',
    headerBg: [15, 76, 92],
    accentHex: '#A8C6D6',
    accentColor: [168, 198, 214],
    bodyBgHex: '#F8FAFB',
    bodyBg: [248, 250, 251],
    labelHex: '#3A5566',
    labelColor: [58, 85, 102],
    valueHex: '#1A1A1A',
    valueColor: [26, 26, 26],
    subtitleColorHex: '#A8C6D6',
    subtitleColor: [168, 198, 214],
    badgeLabel: 'INTERNATIONAL LANGUAGES WING',
    watermarkOpacity: 0.15
  },
  entrance_tests: {
    id: 'entrance_tests',
    name: '4. Entrance Tests',
    category: 'Prestige, High-Stakes, Competitive',
    description: 'Deep Royal Purple & Bright Gold prestige prep palette',
    headerBgHex: '#2E1A47',
    headerBg: [46, 26, 71],
    accentHex: '#E5B53B',
    accentColor: [229, 181, 59],
    bodyBgHex: '#FDFCF8',
    bodyBg: [253, 252, 248],
    labelHex: '#3D2050',
    labelColor: [61, 32, 80],
    valueHex: '#1A1A1A',
    valueColor: [26, 26, 26],
    subtitleColorHex: '#E5B53B',
    subtitleColor: [229, 181, 59],
    badgeLabel: 'COMPETITIVE ENTRANCE TEST WING',
    watermarkOpacity: 0.18
  }
};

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
function fitText(doc: jsPDF, text: string, maxWidth: number, baseFontSize: number): number {
  doc.setFontSize(baseFontSize);
  let fontSize = baseFontSize;
  while (doc.getTextWidth(text) > maxWidth && fontSize > 5) {
    fontSize -= 0.4;
    doc.setFontSize(fontSize);
  }
  return fontSize;
}

/**
 * Draws the centered background watermark with opacity based on theme
 */
function drawCenteredWatermark(
  doc: jsPDF,
  watermarkBase64: string | null,
  startX: number,
  startY: number,
  w: number,
  h: number,
  opacity: number = 0.18
): void {
  if (!watermarkBase64) return;
  try {
    const size = 30; // 30mm width x 30mm height
    const x = startX + (w - size) / 2;
    const y = startY + (h - size) / 2 + 1;

    const hasGState = typeof (doc as any).saveGraphicsState === 'function' && typeof (doc as any).setGState === 'function';
    if (hasGState) {
      (doc as any).saveGraphicsState();
      try {
        const GState = (doc as any).GState;
        if (GState) {
          (doc as any).setGState(new GState({ opacity }));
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
 */
export async function drawIdCardFront(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academyName: string,
  logoBase64: string | null,
  watermarkBase64: string | null = null,
  theme: IdCardTheme = 'cadet_college'
): Promise<void> {
  const t = ID_CARD_THEMES[theme] || ID_CARD_THEMES.cadet_college;
  const w = 85.6;
  const h = 54;

  // 1. Card Base & Outline with Theme Body Color
  doc.setFillColor(...t.bodyBg);
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.3);
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Centered Background Watermark
  if (watermarkBase64) {
    drawCenteredWatermark(doc, watermarkBase64, startX, startY, w, h, t.watermarkOpacity);
  }

  // 3. Primary Header Band (11mm height)
  doc.setFillColor(...t.headerBg);
  doc.roundedRect(startX, startY, w, 11.0, 3, 3, 'F');
  doc.rect(startX, startY + 7, w, 4.0, 'F');

  // Secondary Accent line under header
  doc.setFillColor(...t.accentColor);
  doc.rect(startX, startY + 11.0, w, 0.6, 'F');

  // 4. Academy Logo and Title
  let textLeft = startX + 3.5;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', startX + 2.5, startY + 1.25, 8.5, 8.5);
      textLeft = startX + 12.0;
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

  const maxHeaderWidth = w - (textLeft - startX) - 3;
  doc.setFont('helvetica', 'bold');
  fitText(doc, cleanAcademyName, maxHeaderWidth, 8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(cleanAcademyName, textLeft, startY + 4.8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...t.subtitleColor);
  doc.text(t.badgeLabel, textLeft, startY + 8.5);

  // 5. Picture on the LEFT SIDE (16.5mm x 21mm)
  const photoW = 16.5;
  const photoH = 21.0;
  const photoX = startX + 3.5;
  const photoY = startY + 13.5;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.3);
  doc.rect(photoX, photoY, photoW, photoH, 'FD');

  if (card.photoBase64) {
    try {
      const cleanPhoto = await getBase64ImageFromUrl(card.photoBase64);
      if (cleanPhoto) {
        doc.addImage(cleanPhoto, 'JPEG', photoX, photoY, photoW, photoH);
      }
    } catch {
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('PHOTO', photoX + 3.5, photoY + 11);
    }
  } else {
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text('PHOTO', photoX + 3.5, photoY + 11);
  }

  // 6. Dynamic Two-Column Data Layout for Top Section (Font size 7.0pt)
  const leftColumnX = photoX + photoW + 2.5; // approx startX + 22.5mm

  // A. Student Name (Font size 8.0pt, bold in Primary Header Color)
  let nameY = startY + 16.8;
  const studentNameStr = (card.studentName || 'STUDENT NAME').toUpperCase();
  doc.setFont('times', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...t.headerBg);
  const nameFontSize = fitText(doc, studentNameStr, (startX + w - 3.5) - leftColumnX, 8.0);
  doc.setFontSize(nameFontSize);
  doc.text(studentNameStr, leftColumnX, nameY);

  const topRows = [
    ['F/NAME:', card.fatherName || card.guardianName || 'N/A', 'BG:', card.bloodGroup || 'N/A'],
    ['DOB:', card.dob || 'N/A', 'ISS ID:', card.rollNo || 'N/A'],
    ['ALLERGIES:', card.allergies || 'None', 'CNIC:', card.cnic || card.cnicNumber || card.guardianCnic || 'N/A'],
  ];

  // Measure longest left-column label+value
  let maxLeftWidth = 0;
  topRows.forEach(([lLabel, lValue]) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    const labelWidth = doc.getTextWidth(lLabel + ' ');
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    const valueWidth = doc.getTextWidth(lValue);
    const totalWidth = labelWidth + valueWidth;
    if (totalWidth > maxLeftWidth) maxLeftWidth = totalWidth;
  });

  const columnGap = 3.0;
  let rightColumnX = leftColumnX + maxLeftWidth + columnGap;
  const maxRightXStart = startX + w - 28.0;
  if (rightColumnX > maxRightXStart) {
    rightColumnX = maxRightXStart;
  }

  const rowY1 = startY + 21.0;
  const rowY2 = startY + 25.2; // 4.2mm spacing
  const rowY3 = startY + 29.4; // 4.2mm spacing
  const rowYs = [rowY1, rowY2, rowY3];

  const renderTopField = (x: number, y: number, label: string, value: string, maxW: number) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.labelColor);
    doc.text(label, x, y);
    const labelW = doc.getTextWidth(label + ' ');

    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.valueColor);
    const valStr = value || 'N/A';
    const valFontSize = fitText(doc, valStr, maxW - labelW, 7.0);
    doc.setFontSize(valFontSize);
    doc.text(valStr, x + labelW, y);
  };

  const rightColMaxW = (startX + w - 3.5) - rightColumnX;

  topRows.forEach(([lLabel, lVal, rLabel, rVal], idx) => {
    const currentY = rowYs[idx];
    renderTopField(leftColumnX, currentY, lLabel, lVal, rightColumnX - leftColumnX - 2);
    renderTopField(rightColumnX, currentY, rLabel, rVal, rightColMaxW);
  });

  // 7. Bottom Section Below Divider Line
  const bottomX = startX + 3.5;
  const lineY = startY + 35.5;
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.2);
  doc.line(bottomX, lineY, startX + w - 3.5, lineY);

  const groupVal = (card as any).group || (card as any).studyGroup || (card as any).section || 'N/A';
  const bottomRows = [
    ['PROGRAM:', card.program || 'Cadet Wing', 'BATCH:', card.batch || 'IELTS'],
    ['SESSION:', card.session || card.batch || '2026-2027', 'ISSUED:', card.issuedDate || 'JAN 2026'],
    ['VALID THRU:', card.validUntil || 'DEC 2027', 'GROUP:', groupVal],
  ];

  let maxBottomLeftWidth = 0;
  bottomRows.forEach(([lLabel, lValue]) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    const labelWidth = doc.getTextWidth(lLabel + ' ');
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    const valueWidth = doc.getTextWidth(lValue);
    const totalWidth = labelWidth + valueWidth;
    if (totalWidth > maxBottomLeftWidth) maxBottomLeftWidth = totalWidth;
  });

  const bottomColGap = 3.0;
  let botRightColX = bottomX + maxBottomLeftWidth + bottomColGap;
  const maxBotRightXStart = startX + w - 28.0;
  if (botRightColX > maxBotRightXStart) {
    botRightColX = maxBotRightXStart;
  }

  const botRowY1 = lineY + 3.2;
  const botRowY2 = lineY + 7.4; // 4.2mm spacing
  const botRowY3 = lineY + 11.6; // 4.2mm spacing
  const botRowYs = [botRowY1, botRowY2, botRowY3];
  const botRightMaxW = (startX + w - 3.5) - botRightColX;

  const renderBottomField = (x: number, y: number, label: string, value: string, maxW: number) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.labelColor);
    doc.text(label, x, y);
    const labelW = doc.getTextWidth(label + ' ');

    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.valueColor);
    const valStr = value || 'N/A';
    const valFontSize = fitText(doc, valStr, maxW - labelW, 7.0);
    doc.setFontSize(valFontSize);
    doc.text(valStr, x + labelW, y);
  };

  bottomRows.forEach(([lLabel, lVal, rLabel, rVal], idx) => {
    const currentY = botRowYs[idx];
    renderBottomField(bottomX, currentY, lLabel, lVal, botRightColX - bottomX - 2);
    renderBottomField(botRightColX, currentY, rLabel, rVal, botRightMaxW);
  });

  // Bottom footer bar in primary header color
  doc.setFillColor(...t.headerBg);
  doc.roundedRect(startX, startY + h - 1.8, w, 1.8, 0.5, 0.5, 'F');
}

/**
 * Draws the back face of an ID card onto a jsPDF context at (startX, startY)
 * Standard size: 85.6mm width, 54mm height
 */
export async function drawIdCardBack(
  doc: jsPDF,
  card: StudentIdCard,
  startX: number,
  startY: number,
  academySettings: any,
  watermarkBase64: string | null = null,
  theme: IdCardTheme = 'cadet_college'
): Promise<void> {
  const t = ID_CARD_THEMES[theme] || ID_CARD_THEMES.cadet_college;
  const w = 85.6;
  const h = 54;

  // 1. Base card & border with theme background
  doc.setFillColor(...t.bodyBg);
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.3);
  doc.roundedRect(startX, startY, w, h, 3, 3, 'FD');

  // 2. Centered Background Watermark
  if (watermarkBase64) {
    drawCenteredWatermark(doc, watermarkBase64, startX, startY, w, h, t.watermarkOpacity);
  }

  // 3. Top Header Band
  doc.setFillColor(...t.headerBg);
  doc.roundedRect(startX, startY, w, 7.0, 3, 3, 'F');
  doc.rect(startX, startY + 4, w, 3.0, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('EMERGENCY & VERIFICATION DETAILS', startX + 3.5, startY + 4.8);

  // Secondary Accent line
  doc.setFillColor(...t.accentColor);
  doc.rect(startX, startY + 7.0, w, 0.6, 'F');

  // 4. QR Code on BACK SIDE (Reduced size: 11.5mm)
  const qrSize = 11.5;
  const qrX = startX + w - qrSize - 4.0;
  const qrY = startY + 9.5;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.3);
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

  // Scan instruction badge below QR Code (Compact 4.5pt normal text)
  const badgeW = qrSize + 2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.2);
  doc.roundedRect(qrX - 1, qrY + qrSize + 0.8, badgeW, 2.2, 0.4, 0.4, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);
  doc.setTextColor(...t.headerBg);
  const scanText = 'SCAN TO VERIFY';
  const scanTextW = doc.getTextWidth(scanText);
  doc.text(scanText, (qrX - 1) + (badgeW - scanTextW) / 2, qrY + qrSize + 2.3);

  // 5. Contact & Identity Information (Left Column)
  const leftX = startX + 3.5;
  const leftMaxW = (qrX - 3.5) - leftX;
  let currY = startY + 11.0;

  const renderBackField = (label: string, val: string) => {
    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.labelColor);
    doc.text(label, leftX, currY);
    const labelW = doc.getTextWidth(label + ' ');

    doc.setFont('times', 'bold');
    doc.setFontSize(7.0);
    doc.setTextColor(...t.valueColor);
    const vStr = val || 'N/A';
    fitText(doc, vStr, leftMaxW - labelW, 7.0);
    doc.text(vStr, leftX + labelW, currY);
    currY += 4.2;
  };

  renderBackField('GUARDIAN:', card.guardianName || 'Parent / Guardian');
  renderBackField('EMERGENCY PHONE:', card.guardianPhone || 'N/A');
  renderBackField('CNIC / B-FORM:', card.cnic || 'N/A');

  currY += 0.5;
  doc.setDrawColor(...t.accentColor);
  doc.setLineWidth(0.2);
  doc.line(leftX, currY, qrX - 2.0, currY);
  currY += 3.0;

  const backAcademyName = (academySettings.name || 'INTEGRATED STUDY SOLUTIONS')
    .replace(/\s*\([^)]*\)/g, '')
    .trim()
    .toUpperCase();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...t.headerBg);
  fitText(doc, backAcademyName, leftMaxW, 7.5);
  doc.text(backAcademyName, leftX, currY);
  currY += 2.8;

  const contactLine = `Phone: ${academySettings.phone || '+92 300 5491203'} | ${academySettings.email || 'info@iss.edu.pk'}`;
  doc.setFont('helvetica', 'normal');
  fitText(doc, contactLine, leftMaxW, 6.8);
  doc.setTextColor(...t.labelColor);
  doc.text(contactLine, leftX, currY);
  currY += 2.6;

  const addressLine = `Campus: ${academySettings.address || 'ISS Academy, Charsadda, KPK'}`;
  doc.setFont('helvetica', 'normal');
  fitText(doc, addressLine, leftMaxW, 6.8);
  doc.setTextColor(...t.labelColor);
  doc.text(addressLine, leftX, currY);

  // 6. Instructions Notice Box at Bottom
  const boxY = startY + 36.5;
  const boxW = w - 7.0;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...t.accentColor);
  doc.roundedRect(leftX, boxY, boxW, 11.2, 1, 1, 'FD');

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(...t.labelColor);

  const notices = [
    '1. This card is official property of ISS and must be displayed on campus at all times.',
    '2. In case of loss, report immediately to the Registrar Desk.',
    '3. If found, please return to any nearest post office or academy reception.'
  ];

  let noticeY = boxY + 2.8;
  notices.forEach((notice) => {
    const wrappedLines = doc.splitTextToSize(notice, boxW - 3.0);
    doc.text(wrappedLines, leftX + 1.5, noticeY);
    noticeY += wrappedLines.length * 2.5;
  });

  // Bottom footer bar
  doc.setFillColor(...t.headerBg);
  doc.roundedRect(startX, startY + h - 1.8, w, 1.8, 0.5, 0.5, 'F');
}

/**
 * Generate a single Student ID Card PDF (Front on Page 1, Back on Page 2)
 */
export async function generateSingleIdCardPdf(card: StudentIdCard, theme: IdCardTheme = 'cadet_college'): Promise<void> {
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
  await drawIdCardFront(doc, card, 0, 0, academy.name, logoBase64, watermarkBase64, theme);

  // Page 2: Back
  doc.addPage([85.6, 54], 'landscape');
  await drawIdCardBack(doc, card, 0, 0, academy, watermarkBase64, theme);

  doc.save(`Student_ID_${card.rollNo || 'Card'}_${theme}.pdf`);
}

/**
 * Generate bulk ID cards on A4 sheets (8 cards per page: 2 columns x 4 rows)
 */
export async function generateBulkIdCardsPdf(cards: StudentIdCard[], theme: IdCardTheme = 'cadet_college'): Promise<void> {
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

    await drawIdCardFront(doc, cards[i], x, y, academy.name, logoBase64, watermarkBase64, theme);

    // Cutting guide dotted lines around the card
    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1, 2], 0);
    doc.rect(x - 1, y - 1, cardW + 2, cardH + 2);
    doc.setLineDashPattern([], 0); // reset
  }

  doc.save(`Bulk_Student_ID_Cards_${cards.length}_Students_${theme}.pdf`);
}

/**
 * Alias for generateSingleIdCardPdf accepting theme parameter
 */
export const generateIdCard = generateSingleIdCardPdf;

