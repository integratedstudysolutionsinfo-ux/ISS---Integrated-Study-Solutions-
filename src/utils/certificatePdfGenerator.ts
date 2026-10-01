import { jsPDF } from 'jspdf';
import { Certificate } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { generateQrCodeDataUrl } from './idCardPdfGenerator';

/**
 * Generates an official, print-quality A4 Landscape Certificate PDF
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

  // 1. Soft Warm Ivory Certificate Parchment Background
  doc.setFillColor(254, 253, 250); // warm off-white
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // 2. Ornate Double Border in Gold and Deep Navy
  // Outer Gold Border
  doc.setDrawColor(217, 119, 6); // amber-600
  doc.setLineWidth(1.5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);

  // Inner Thin Gold Line
  doc.setDrawColor(245, 158, 11); // amber-500
  doc.setLineWidth(0.5);
  doc.rect(13, 13, pageWidth - 26, pageHeight - 26);

  // Corner Decorative Squares / Flourishes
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

  // 3. Academy Logo (Top Center)
  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = await getBase64ImageFromUrl(logoUrl);

  let currentY = 22;
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', pageWidth / 2 - 12, currentY, 24, 20);
      currentY += 23;
    } catch {
      currentY += 5;
    }
  } else {
    currentY += 6;
  }

  // 4. Academy Name & Tagline
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(11, 25, 44); // deep navy
  doc.text((academy.name || 'THE ATLAS ACADEMY').toUpperCase(), pageWidth / 2, currentY, { align: 'center' });
  currentY += 5;

  doc.setFont('times', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(180, 83, 9); // amber-700
  doc.text(academy.tagline || 'Excellence in Cadet, Medical & Board Preparation', pageWidth / 2, currentY, { align: 'center' });
  currentY += 10;

  // 5. Certificate Category / Title Badge
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(11, 25, 44);
  const certTitle = (cert.title || `CERTIFICATE OF ${cert.certificateType?.toUpperCase() || 'EXCELLENCE'}`).toUpperCase();
  doc.text(certTitle, pageWidth / 2, currentY, { align: 'center' });
  currentY += 4;

  // Underline bar in gold
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.8);
  doc.line(pageWidth / 2 - 40, currentY, pageWidth / 2 + 40, currentY);
  currentY += 9;

  // 6. Presentation Lead-in
  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text('This certificate is honorably and proudly awarded to', pageWidth / 2, currentY, { align: 'center' });
  currentY += 11;

  // 7. Student Name
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(180, 83, 9); // rich amber / gold
  doc.text(cert.studentName.toUpperCase(), pageWidth / 2, currentY, { align: 'center' });
  currentY += 4;

  // Delicate underline under student name
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(pageWidth / 2 - 60, currentY, pageWidth / 2 + 60, currentY);
  currentY += 6;

  // 8. Roll Number
  if (cert.rollNo) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(`ROLL NUMBER: ${cert.rollNo}`, pageWidth / 2, currentY, { align: 'center' });
    currentY += 7;
  }

  // 9. Personalized Body Description
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  const descText = cert.description || 
    `In recognition of exceptional academic merit, commendable discipline, and meritorious standing throughout the curriculum at ${academy.name || 'The Atlas Academy'}.`;
  
  const splitDesc = doc.splitTextToSize(descText, 210);
  doc.text(splitDesc, pageWidth / 2, currentY, { align: 'center' });
  currentY += splitDesc.length * 5 + 14;

  // 10. Bottom Footer: Signature (Left), Seal (Center), QR Code & Verification (Right)
  const footerY = pageHeight - 34;

  // Left: Signature Line
  const sigX = 35;
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.5);
  doc.line(sigX, footerY, sigX + 50, footerY);

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.issuedBy || 'Niaz Muhammad (Director)', sigX + 25, footerY + 5, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Director & Authorized Signatory', sigX + 25, footerY + 9, { align: 'center' });

  // Center: Official Gold Seal
  const sealX = pageWidth / 2;
  const sealY = footerY - 2;
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(1);
  doc.circle(sealX, sealY, 11);
  doc.setLineWidth(0.3);
  doc.circle(sealX, sealY, 9.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(180, 83, 9);
  doc.text('OFFICIAL SEAL', sealX, sealY - 1.5, { align: 'center' });
  doc.text('VERIFIED', sealX, sealY + 2.5, { align: 'center' });

  // Right: QR Code & Certificate Number
  const qrX = pageWidth - 55;
  const qrDataUrl = await generateQrCodeDataUrl(cert.qrCodeData || `https://iss.edu.pk/verify/${cert.certificateNumber}`);
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX, footerY - 14, 20, 20);
    } catch {
      // ignore
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`CERT NO: ${cert.certificateNumber}`, qrX + 10, footerY + 9, { align: 'center' });

  // Date
  let dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  if (cert.issuedAt?.toDate) {
    dateStr = cert.issuedAt.toDate().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`ISSUED: ${dateStr}`, qrX + 10, footerY + 13, { align: 'center' });

  doc.save(`Certificate_${cert.certificateNumber || 'Award'}.pdf`);
}
