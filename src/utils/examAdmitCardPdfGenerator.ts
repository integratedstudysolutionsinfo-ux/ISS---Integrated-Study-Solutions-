import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { InstitutionalAdmitCard, InstitutionalExam, DEFAULT_EXAM_INSTRUCTIONS } from '../services/examAdmitCardService';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';

export async function generateExamAdmitCardPdf(
  card: InstitutionalAdmitCard, 
  exam: InstitutionalExam
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2);

  // 1. Fetch Academy Settings & Logo
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings:', e);
  }

  const logoBase64 = ISS_LOGO_BASE64;

  // 2. Security QR Code
  let qrDataUrl = '';
  try {
    const qrPayload = JSON.stringify({
      docType: 'INSTITUTIONAL_EXAM_ADMIT_CARD',
      examTitle: exam.title,
      rollNo: card.rollNo,
      studentId: card.studentId,
      studentName: card.studentName,
      cnic: card.cnic,
      program: card.programName,
      eligibility: card.eligibilityStatus,
      attendance: `${card.attendancePercentage}%`,
      feeStatus: card.isFeeCleared ? 'CLEARED' : `DUE_PKR_${card.feeBalance}`,
      verifiedAt: new Date().toISOString()
    });
    qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 140,
      color: { dark: '#0f1c3f', light: '#ffffff' }
    });
  } catch (err) {
    console.warn('QR code generation error:', err);
  }

  // 3. Top Header Background (Rich Navy Blue RGB: 10, 30, 60)
  const headerHeight = 32;
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, margin, contentWidth, headerHeight, 'F');

  // Accent Gold Line
  doc.setFillColor(245, 158, 11);
  doc.rect(margin, margin + headerHeight - 1.5, contentWidth, 1.5, 'F');

  // Academy Logo
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin + 3.5, margin + 3.5, 25, 25);
    } catch (e) {
      console.warn('Could not draw logo:', e);
    }
  }

  // Academy Title & Subtitles
  doc.setTextColor(255, 215, 0); // Gold
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    (academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)').toUpperCase(),
    margin + 32,
    margin + 9
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'CONTROLLER OF EXAMINATIONS • OFFICIAL EXAMINATION ADMIT CARD',
    margin + 32,
    margin + 15
  );

  doc.setFontSize(6.8);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${academy.address || 'Yousaf Plaza, Mardan Road, Charsadda, KP'} • Ph: ${academy.phone || '+92 300 5491203'}`,
    margin + 32,
    margin + 21
  );

  // 4. Exam Title & Assigned Roll Number Strip
  let y = margin + headerHeight + 5;
  
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const titleLines = doc.splitTextToSize(exam.title.toUpperCase(), contentWidth - 52);
  doc.text(titleLines, margin + 4, y + 5);

  let textY = y + 5 + (titleLines.length * 4);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`Academic Session: ${exam.academicYear} • Term: ${exam.sessionTerm}`, margin + 4, textY);
  textY += 4;

  const venueLines = doc.splitTextToSize(`Reporting: ${exam.reportingTime} • Venue: ${exam.venue}`, contentWidth - 52);
  doc.text(venueLines, margin + 4, textY);

  // Assigned Roll No Box on Right (Width 44, Height 18)
  doc.setFillColor(10, 30, 60);
  doc.roundedRect(margin + contentWidth - 48, y + 3, 44, 18, 1.5, 1.5, 'F');
  
  doc.setTextColor(245, 158, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.text('OFFICIAL ROLL NUMBER', margin + contentWidth - 26, y + 7, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(card.rollNo, margin + contentWidth - 26, y + 14, { align: 'center' });

  // 5. Section 1: Candidate Bio-Data & Clearance Verification
  y += 28;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SECTION 1: CANDIDATE REGISTRATION & CLEARANCE STATUS', margin + 4, y + 4.5);

  y += 10;
  const leftColX = margin + 4;
  const labelWidth = 46;
  const photoWidth = 30;
  const photoHeight = 38;
  const photoX = margin + contentWidth - photoWidth - 4;
  const photoY = y;

  // Draw Photo Box
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(241, 245, 249);
  doc.rect(photoX, photoY, photoWidth, photoHeight, 'FD');

  if (card.photoUrl && card.photoUrl.startsWith('data:image')) {
    try {
      doc.addImage(card.photoUrl, 'JPEG', photoX + 1, photoY + 1, photoWidth - 2, photoHeight - 2);
    } catch {
      doc.setFontSize(7);
      doc.setTextColor(148, 163, 184);
      doc.text('STUDENT\nPHOTO', photoX + photoWidth / 2, photoY + 18, { align: 'center' });
    }
  } else {
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'bold');
    doc.text('STUDENT\nPASSPORT\nPHOTO', photoX + photoWidth / 2, photoY + 16, { align: 'center' });
  }

  // Candidate Data Rows
  const studentDisplayId = (card.rollNo && card.rollNo.length >= 4) ? card.rollNo : ((card.studentId && card.studentId.length < 15 && !card.studentId.includes(' ')) ? card.studentId : card.rollNo);
  const bioData = [
    { label: "Student Full Name:", val: card.studentName.toUpperCase() },
    { label: "Father's Name:", val: card.fatherName.toUpperCase() },
    { label: "Student ID / Reg No:", val: studentDisplayId },
    { label: "CNIC / B-Form Number:", val: card.cnic },
    { label: "Enrolled Program:", val: card.programName },
    { label: "Academic Batch:", val: card.batchName }
  ];

  let currentY = y + 2;
  bioData.forEach(row => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(row.label, leftColX, currentY);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(row.val, leftColX + labelWidth, currentY);
    currentY += 5;
  });

  // Clearance Verification Badges Row
  currentY += 1;
  doc.setDrawColor(226, 232, 240);
  doc.line(leftColX, currentY, photoX - 6, currentY);
  currentY += 4.5;

  // Attendance Badge (Real Statistics)
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('Attendance Record:', leftColX, currentY);
  
  if (card.attendancePercentage >= exam.minAttendanceThreshold) {
    doc.setTextColor(16, 185, 129); // Emerald
    doc.text(`Verified (${card.attendancePercentage}% - Present ${card.totalPresentSessions}/${card.totalMarkedSessions})`, leftColX + 32, currentY);
  } else {
    doc.setTextColor(225, 29, 72); // Rose
    doc.text(`Below Threshold (${card.attendancePercentage}% / Min ${exam.minAttendanceThreshold}%)`, leftColX + 32, currentY);
  }

  // Fee Status Badge (Real Statistics)
  currentY += 4.5;
  doc.setTextColor(71, 85, 105);
  doc.text('Accounts Clearance:', leftColX, currentY);

  if (card.isFeeCleared) {
    doc.setTextColor(16, 185, 129);
    doc.text('100% Cleared (No Dues Pending)', leftColX + 32, currentY);
  } else {
    doc.setTextColor(225, 29, 72);
    doc.text(`Pending Balance (PKR ${card.feeBalance.toLocaleString()})`, leftColX + 32, currentY);
  }

  // Admin Waiver Notice Box if ADMIN_WAIVED
  if (card.eligibilityStatus === 'ADMIN_WAIVED') {
    currentY += 5;
    const waiverLines = doc.splitTextToSize(card.waiverReason || 'Director approved special exam clearance.', photoX - leftColX - 8);
    const boxHeight = 8 + (waiverLines.length * 3.5);

    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(leftColX, currentY, photoX - leftColX - 4, boxHeight, 1, 1, 'FD');

    doc.setTextColor(30, 64, 175);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('ADMINISTRATIVE SPECIAL WAIVER APPROVED:', leftColX + 2, currentY + 3.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    doc.text(waiverLines, leftColX + 2, currentY + 7.5);
    currentY += boxHeight;
  }

  // 6. Section 2: Examination Subject Timetable
  y = Math.max(photoY + photoHeight + 4, currentY + 6);
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('SECTION 2: OFFICIAL EXAMINATION TIMETABLE & ROOM ALLOCATION', margin + 4, y + 4.5);

  y += 8;

  const tableBody = exam.subjects.map((sub, idx) => [
    `Paper ${idx + 1}`,
    sub.subjectName,
    sub.examDate,
    `${sub.startTime} - ${sub.endTime}`,
    sub.roomNo || 'Main Hall',
    sub.maxMarks ? `${sub.maxMarks}` : '100'
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['#', 'Subject Title', 'Date', 'Timings', 'Room / Hall', 'Max Marks']],
    body: tableBody,
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      cellPadding: 2,
      font: 'helvetica'
    },
    headStyles: {
      fillColor: [10, 30, 60],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  const tableEndY = (doc as any).lastAutoTable.finalY || (y + 35);
  y = tableEndY + 5;

  // 7. Section 3: Test Day Regulations & Instructions
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 3: MANDATORY EXAMINATION HALL INSTRUCTIONS', margin + 4, y + 4.2);

  y += 8;
  const rawInstructions = exam.instructions && exam.instructions.length > 0 ? exam.instructions : DEFAULT_EXAM_INSTRUCTIONS;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(51, 65, 85);

  rawInstructions.forEach((insText: string, index: number) => {
    const bulletText = `${index + 1}. ${insText.trim()}`;
    const wrappedLines = doc.splitTextToSize(bulletText, contentWidth - 8);
    wrappedLines.forEach((line: string) => {
      doc.text(line, margin + 4, y);
      y += 3.4;
    });
  });

  // 8. Bottom Verification & Signatures Anchor
  const sigTopY = Math.max(y + 3, pageHeight - margin - 25);
  
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(margin, sigTopY, margin + contentWidth, sigTopY);

  // QR Code
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', margin + 2, sigTopY + 2, 18, 18);
      doc.setFontSize(5.5);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.text('Official Security QR Code\nScan to verify Admit Card', margin + 22, sigTopY + 8);
    } catch (e) {
      console.warn('QR render error:', e);
    }
  }

  // Signatures
  const sigX1 = margin + contentWidth - 90;
  const sigX2 = margin + contentWidth - 42;

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(sigX1, sigTopY + 12, sigX1 + 32, sigTopY + 12);
  doc.line(sigX2, sigTopY + 12, sigX2 + 36, sigTopY + 12);

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text("Candidate's Signature", sigX1 + 16, sigTopY + 15.5, { align: 'center' });
  doc.text("Controller of Examinations", sigX2 + 18, sigTopY + 15.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.2);
  doc.setTextColor(148, 163, 184);
  doc.text("Integrated Study Solutions (ISS)", sigX2 + 18, sigTopY + 18.5, { align: 'center' });

  // System Footer bar
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, pageHeight - margin - 4, contentWidth, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(5.8);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Official Admit Card Ref: ${card.rollNo} • Security ID: ${card.id.substring(0, 8).toUpperCase()} • Generated: ${new Date().toLocaleDateString('en-GB')} • www.iss.edu.pk`,
    margin + contentWidth / 2,
    pageHeight - margin - 1.2,
    { align: 'center' }
  );

  return doc;
}

export async function downloadExamAdmitCardPdf(
  card: InstitutionalAdmitCard, 
  exam: InstitutionalExam
): Promise<void> {
  const doc = await generateExamAdmitCardPdf(card, exam);
  doc.save(`Admit_Card_${card.rollNo}_${card.studentName.replace(/\s+/g, '_')}.pdf`);
}
