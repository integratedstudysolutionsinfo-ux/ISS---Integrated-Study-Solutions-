import { jsPDF } from 'jspdf';
import { Certificate } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { generateQrCodeDataUrl } from './idCardPdfGenerator';

/**
 * Generates an official, print-quality A4 Landscape Certificate PDF
 * Styled with rich navy blue background and gold accents to highlight the white transparent academy logo
 */
export async function generateCertificatePdf(cert: Certificate): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210 mm

  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch {
    // ignore
  }

  // 1. Rich Navy Blue Background (#0a0e1a / RGB: 10, 14, 26) matching the website header
  doc.setFillColor(10, 14, 26);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // 2. Ornate Double Border in Gold/Amber (#f59e0b / RGB: 245, 158, 11)
  // Outer Gold Border
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(1.6);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Inner Thin Gold Line
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.6);
  doc.rect(13, 13, pageWidth - 26, pageHeight - 26);

  // Corner Decorative Squares in Gold
  const corners = [
    [10, 10],
    [pageWidth - 14, 10],
    [10, pageHeight - 14],
    [pageWidth - 14, pageHeight - 14]
  ];
  corners.forEach(([cx, cy]) => {
    doc.setFillColor(245, 158, 11);
    doc.rect(cx, cy, 4, 4, 'F');
  });

  // 3. Academy Logo (Top Center, size h-16 to h-20 centered above the academy name)
  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = await getBase64ImageFromUrl(logoUrl);

  let currentY = 17;
  if (logoBase64) {
    try {
      const logoW = 46;
      const logoH = 18; // h-18 mm perfectly visible on rich navy
      doc.addImage(logoBase64, 'PNG', (pageWidth - logoW) / 2, currentY, logoW, logoH);
      currentY += logoH + 4;
    } catch {
      currentY += 6;
    }
  } else {
    currentY += 6;
  }

  // 4. Academy Name & Tagline
  // Academy name in text-white
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255); // text-white
  const academyDisplayName = (academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)').toUpperCase();
  doc.text(academyDisplayName, pageWidth / 2, currentY, { align: 'center' });
  currentY += 5;

  // Tagline in gold
  doc.setFont('times', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(245, 158, 11); // gold #f59e0b
  doc.text(academy.tagline || 'Excellence in Cadet, Medical & Board Preparation', pageWidth / 2, currentY, { align: 'center' });
  currentY += 9;

  // 5. Certificate Category / Title (text-white)
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255); // text-white
  const certTitle = (cert.title || `CERTIFICATE OF ${cert.certificateType?.toUpperCase() || 'EXCELLENCE'}`).toUpperCase();
  doc.text(certTitle, pageWidth / 2, currentY, { align: 'center' });
  currentY += 3.5;

  // Underline bar in gold
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.8);
  doc.line(pageWidth / 2 - 45, currentY, pageWidth / 2 + 45, currentY);
  currentY += 8;

  // 6. Presentation Lead-in (text-slate-200)
  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  doc.setTextColor(226, 232, 240); // text-slate-200
  doc.text('This certificate is honorably and proudly awarded to', pageWidth / 2, currentY, { align: 'center' });
  currentY += 10;

  // 7. Student Name (text-amber-400, gold, large serif)
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(251, 191, 36); // text-amber-400 (#fbbf24)
  doc.text(cert.studentName.toUpperCase(), pageWidth / 2, currentY, { align: 'center' });
  currentY += 3.5;

  // Delicate gold underline under student name
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 60, currentY, pageWidth / 2 + 60, currentY);
  currentY += 6;

  // 8. Roll Number (text-slate-200)
  if (cert.rollNo) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(226, 232, 240); // text-slate-200
    doc.text(`ROLL NUMBER: ${cert.rollNo}`, pageWidth / 2, currentY, { align: 'center' });
    currentY += 6.5;
  }

  // 9. Personalized Body Description (text-slate-200)
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(226, 232, 240); // text-slate-200
  const descText = cert.description || 
    `In recognition of exceptional academic merit, commendable discipline, and meritorious standing throughout the curriculum at ${academy.name || 'Integrated Study Solutions'}.`;
  
  const splitDesc = doc.splitTextToSize(descText, 210);
  doc.text(splitDesc, pageWidth / 2, currentY, { align: 'center' });

  // 10. Bottom Footer: Signature (Left), Seal (Center), QR Code & Verification (Right)
  const footerY = pageHeight - 34;

  // Left: Signature Line
  const sigX = 35;
  doc.setDrawColor(245, 158, 11); // gold line
  doc.setLineWidth(0.6);
  doc.line(sigX, footerY, sigX + 50, footerY);

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255); // text-white
  doc.text(cert.issuedBy || 'Niaz Muhammad (Director)', sigX + 25, footerY + 5, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240); // text-slate-200
  doc.text('Director & Authorized Signatory', sigX + 25, footerY + 9, { align: 'center' });

  // Center: Official Gold Seal with dark navy background
  const sealX = pageWidth / 2;
  const sealY = footerY - 2;
  doc.setFillColor(15, 23, 42); // deep navy
  doc.setDrawColor(245, 158, 11); // gold
  doc.setLineWidth(1.2);
  doc.circle(sealX, sealY, 11.5, 'FD');

  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.4);
  doc.circle(sealX, sealY, 10, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(245, 158, 11); // gold
  doc.text('OFFICIAL SEAL', sealX, sealY - 1.5, { align: 'center' });
  doc.setFontSize(5);
  doc.setTextColor(251, 191, 36); // amber-400
  doc.text('★ VERIFIED ★', sealX, sealY + 2.5, { align: 'center' });

  // Right: QR Code on White Background (scannable on dark navy)
  const qrSize = 18;
  const qrX = pageWidth - 55;
  const qrY = footerY - 14;

  // Solid white backing box with gold accent border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.5);
  doc.roundedRect(qrX - 1.5, qrY - 1.5, qrSize + 3, qrSize + 3, 1.5, 1.5, 'FD');

  const qrDataUrl = await generateQrCodeDataUrl(cert.qrCodeData || `https://iss.edu.pk/verify/${cert.certificateNumber}`);
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    } catch {
      // ignore
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36); // gold
  doc.text(`CERT NO: ${cert.certificateNumber}`, qrX + (qrSize / 2), footerY + 8.5, { align: 'center' });

  // Date
  let dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  if (cert.issuedAt?.toDate) {
    dateStr = cert.issuedAt.toDate().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(226, 232, 240); // text-slate-200
  doc.text(`ISSUED: ${dateStr}`, qrX + (qrSize / 2), footerY + 12.5, { align: 'center' });

  doc.save(`Certificate_${cert.certificateNumber || 'Award'}.pdf`);
}
