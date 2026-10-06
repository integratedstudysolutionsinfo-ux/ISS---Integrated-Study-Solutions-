import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { ScholarshipRegistration } from '../services/scholarshipTestService';

export async function generateRollNumberSlipPdf(reg: ScholarshipRegistration): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2);

  // Background subtle watermark / border
  doc.setDrawColor(218, 165, 32); // Gold border
  doc.setLineWidth(1);
  doc.rect(margin - 4, margin - 4, contentWidth + 8, pageHeight - (margin * 2) + 8);
  
  doc.setDrawColor(10, 37, 64); // Dark Navy inner border
  doc.setLineWidth(0.3);
  doc.rect(margin - 2.5, margin - 2.5, contentWidth + 5, pageHeight - (margin * 2) + 5);

  // Top Academy Header Banner
  doc.setFillColor(10, 30, 60); // Deep Navy
  doc.rect(margin, margin, contentWidth, 34, 'F');

  // Academy Name & Title
  doc.setTextColor(255, 215, 0); // Gold
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('INTEGRATED STUDY SOLUTIONS (ISS)', margin + contentWidth / 2, margin + 9, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Center of Academic Excellence • Yousaf Plaza, Mardan Road, Charsadda, KP', margin + contentWidth / 2, margin + 15, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DIRECTORATE OF SCHOLARSHIPS & ACADEMIC ADMISSIONS', margin + contentWidth / 2, margin + 22, { align: 'center' });

  doc.setFillColor(218, 165, 32); // Gold Sub-banner
  doc.rect(margin, margin + 27, contentWidth, 7, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL SCHOLARSHIP ENTRANCE TEST ROLL NUMBER SLIP • SESSION 2026-2027', margin + contentWidth / 2, margin + 32, { align: 'center' });

  // Generate QR Code
  const qrString = `ISS-SCHOLARSHIP-VERIFIED\nRoll No: ${reg.rollNumber}\nName: ${reg.studentName}\nCNIC: ${reg.cnic}\nExam: ${reg.testTitle}\nDate: ${reg.testDate}\nVenue: ${reg.venue || 'ISS Main Campus'}`;
  let qrDataUrl = '';
  try {
    qrDataUrl = await QRCode.toDataURL(qrString, {
      margin: 1,
      width: 180,
      color: {
        dark: '#0a1e3c',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('QR code generation failed:', err);
  }

  // Candidate Roll Number Highlight Bar
  let y = margin + 40;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ASSIGNED ROLL NUMBER', margin + 6, y + 6);

  doc.setTextColor(180, 83, 9); // Amber-700
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(reg.rollNumber || 'PENDING ASSIGNMENT', margin + 6, y + 13.5);

  // Exam Mode Badge
  const modeText = reg.examMode === 'ONLINE_CBT' 
    ? 'ONLINE COMPUTER BASED (CBT)' 
    : reg.examMode === 'ON_CAMPUS' 
      ? 'ON-CAMPUS PHYSICAL EXAM' 
      : 'HYBRID (CBT / ON-CAMPUS)';
  doc.setFillColor(10, 30, 60);
  doc.roundedRect(margin + contentWidth - 65, y + 4.5, 60, 9, 1.5, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.text(modeText, margin + contentWidth - 35, y + 10.5, { align: 'center' });

  // Section 1: Candidate Bio-Data & Photo
  y += 24;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SECTION 1: CANDIDATE IDENTIFICATION DETAILS', margin + 4, y + 4.5);

  y += 10;
  const leftColX = margin + 4;
  const labelWidth = 36;
  const valColX = leftColX + labelWidth;
  const photoWidth = 32;
  const photoHeight = 40;
  const photoX = margin + contentWidth - photoWidth - 4;
  const photoY = y;

  // Draw Photo Frame
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(241, 245, 249);
  doc.rect(photoX, photoY, photoWidth, photoHeight, 'FD');

  if (reg.applicantPhotoUrl && reg.applicantPhotoUrl.startsWith('data:image')) {
    try {
      doc.addImage(reg.applicantPhotoUrl, 'JPEG', photoX + 1, photoY + 1, photoWidth - 2, photoHeight - 2);
    } catch (e) {
      console.warn('Could not embed photo:', e);
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('PASSPORT\nPHOTO', photoX + photoWidth / 2, photoY + 18, { align: 'center' });
    }
  } else {
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'bold');
    doc.text('AFFIX RECENT\nPASSPORT PHOTO\nIF NOT PRINTED', photoX + photoWidth / 2, photoY + 16, { align: 'center' });
  }

  // Candidate Data Rows
  const bioData = [
    { label: "Candidate's Full Name:", val: reg.studentName.toUpperCase() },
    { label: "Father's Name:", val: reg.fatherName.toUpperCase() },
    { label: "CNIC / B-Form Number:", val: reg.cnic },
    { label: "Contact Phone / WhatsApp:", val: reg.phone },
    { label: "Gender / Domicile:", val: `${reg.gender || 'MALE'} / KP` },
    { label: "Current Class / Qualification:", val: reg.currentClassOrDegree || 'Metric / F.Sc Pre-Medical' },
    { label: "Current School / College:", val: reg.currentInstitute || 'Not Specified' }
  ];

  let currentY = y + 2;
  bioData.forEach(row => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(row.label, leftColX, currentY);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(row.val, valColX, currentY);

    // subtle dashed line
    doc.setDrawColor(241, 245, 249);
    doc.line(leftColX, currentY + 2, photoX - 6, currentY + 2);
    currentY += 6.5;
  });

  // Section 2: Examination Schedule & Venue
  y = photoY + photoHeight + 6;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SECTION 2: EXAMINATION SCHEDULE & VENUE DETAILS', margin + 4, y + 4.5);

  y += 10;
  const examDetails = [
    { label: 'Examination Title:', val: reg.testTitle },
    { label: 'Subject / Syllabus:', val: reg.subject || 'Comprehensive Scholarship Syllabus (English, Math, Science & IQ)' },
    { label: 'Scheduled Exam Date:', val: reg.testDate || 'As announced' },
    { label: 'Test Starting Time:', val: reg.testTime || '10:00 AM PKT' },
    { label: 'Mandatory Reporting Time:', val: `${reg.reportingTime || '09:15 AM PKT'} (Strict Entry Closure)` },
    { label: 'Designated Examination Venue:', val: reg.venue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda' }
  ];

  examDetails.forEach(row => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(row.label, leftColX, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    // Wrap venue or long titles
    const splitVal = doc.splitTextToSize(row.val, contentWidth - labelWidth - 12);
    doc.text(splitVal, valColX, y);

    doc.setDrawColor(241, 245, 249);
    doc.line(leftColX, y + 2.5, margin + contentWidth - 4, y + 2.5);
    y += (splitVal.length > 1 ? 8 : 6);
  });

  // Section 3: Official Test Day Instructions & Rules
  y += 4;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SECTION 3: MANDATORY TEST DAY INSTRUCTIONS & REGULATIONS', margin + 4, y + 4.5);

  y += 9;
  const instructions = [
    "1. Print this Roll Number Slip and bring it along with your Original CNIC or B-Form to the test venue.",
    "2. For Online CBT Exams, access the ISS Portal, enter your CNIC and the exact Roll Number printed above.",
    "3. Report strictly by the reporting time. The entrance gate closes 15 minutes before exam commencement.",
    "4. Cellular phones, smart watches, calculators, and unauthorized material are strictly prohibited inside the hall.",
    "5. Candidates will be provided test paper/tablets and rough sheets inside the examination hall.",
    "6. Any candidate found indulging in unfair means or impersonation will be disqualified permanently.",
    "7. Scholarship award decisions will be announced on the ISS portal based strictly on merit."
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.setTextColor(51, 65, 85);
  instructions.forEach(ins => {
    doc.text(ins, margin + 4, y);
    y += 4.5;
  });

  // Bottom Verification Area: QR Code, Watermark Stamp, Signatures
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, margin + contentWidth, y);
  y += 4;

  // QR Code on bottom left
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', margin + 4, y, 22, 22);
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Official Security QR\nScan to verify identity', margin + 28, y + 9);
    } catch (e) {
      console.warn('QR render error:', e);
    }
  }

  // Signatures on right
  const sigX1 = margin + contentWidth - 95;
  const sigX2 = margin + contentWidth - 45;

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(sigX1, y + 16, sigX1 + 35, y + 16);
  doc.line(sigX2, y + 16, sigX2 + 38, y + 16);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text("Candidate's Signature", sigX1 + 17, y + 20, { align: 'center' });
  doc.text("Controller of Examinations", sigX2 + 19, y + 20, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(148, 163, 184);
  doc.text("Integrated Study Solutions (ISS)", sigX2 + 19, y + 23, { align: 'center' });

  // System Footer bar
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, pageHeight - margin - 5, contentWidth, 5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(6);
  doc.setFont('helvetica', 'normal');
  doc.text(`Official Document Ref: ISS-SLIP-${reg.id.substring(0, 8).toUpperCase()} • Generated: ${new Date().toLocaleDateString('en-GB')} • www.iss.edu.pk`, margin + contentWidth / 2, pageHeight - margin - 1.8, { align: 'center' });

  return doc;
}

export async function downloadRollNumberSlipPdf(reg: ScholarshipRegistration) {
  const doc = await generateRollNumberSlipPdf(reg);
  const cleanRoll = (reg.rollNumber || 'SLIP').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`ISS_Roll_Number_Slip_${cleanRoll}.pdf`);
}
