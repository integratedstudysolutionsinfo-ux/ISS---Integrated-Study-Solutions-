import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { ScholarshipRegistration } from '../services/scholarshipTestService';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

export async function generateApplicationDossierPdf(reg: ScholarshipRegistration): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - (margin * 2);

  // Fetch Academy Settings & Logo
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings for dossier PDF:', e);
  }

  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  // Helper for draw borders on a page
  const drawPageBorder = () => {
    doc.setDrawColor(218, 165, 32); // Gold
    doc.setLineWidth(0.8);
    doc.rect(margin - 4, margin - 4, contentWidth + 8, pageHeight - (margin * 2) + 8);

    doc.setDrawColor(10, 37, 64); // Navy
    doc.setLineWidth(0.3);
    doc.rect(margin - 2.5, margin - 2.5, contentWidth + 5, pageHeight - (margin * 2) + 5);
  };

  // ==========================================================================
  // PAGE 1: OFFICIAL APPLICATION DOSSIER
  // ==========================================================================
  drawPageBorder();

  // Header Banner
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, margin, contentWidth, 32, 'F');

  // Embed Academy Logo (Page 1)
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin + 3.5, margin + 3.5, 19, 19);
    } catch (e) {
      console.warn('Could not render logo in dossier PDF:', e);
    }
  }

  const textLeft = logoBase64 ? margin + 25 : margin;
  const textCenter = logoBase64 ? textLeft + (contentWidth - 25) / 2 : margin + contentWidth / 2;

  doc.setTextColor(255, 215, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)', textCenter, margin + 8.5, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Fides • Veritas • Ingenium  |  Charsadda & Peshawar Campuses, Khyber Pakhtunkhwa', textCenter, margin + 14, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('DIRECTORATE OF SCHOLARSHIPS & ACADEMIC SCRUTINY', textCenter, margin + 20, { align: 'center' });

  // Gold Sub-bar
  doc.setFillColor(218, 165, 32);
  doc.rect(margin, margin + 25.5, contentWidth, 6.5, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('CANDIDATE ADMISSION & SCHOLARSHIP APPLICATION DOSSIER • SESSION 2026-2027', margin + contentWidth / 2, margin + 30, { align: 'center' });

  let curY = margin + 37;

  // Tracking & Status Ribbon
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.rect(margin, curY, contentWidth, 14, 'FD');

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('APPLICATION TRACKING ID', margin + 4, curY + 5);
  doc.text('SUBMITTED DATE', margin + 65, curY + 5);
  doc.text('OFFICIAL ROLL NUMBER', margin + 125, curY + 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(reg.trackingId || reg.id || 'N/A', margin + 4, curY + 10.5);

  const formattedDate = reg.createdAt?.toDate 
    ? reg.createdAt.toDate().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : new Date().toLocaleDateString('en-GB');
  doc.text(formattedDate, margin + 65, curY + 10.5);

  if (reg.rollNumber && reg.rollNumber.trim()) {
    doc.setTextColor(16, 185, 129); // Green
    doc.text(reg.rollNumber, margin + 125, curY + 10.5);
  } else {
    doc.setTextColor(217, 119, 6); // Amber
    doc.text('UNASSIGNED (PENDING REVIEW)', margin + 125, curY + 10.5);
  }

  curY += 18;

  // Candidate Overview + Photo Layout
  const photoW = 30;
  const photoH = 38;
  const infoW = contentWidth - photoW - 5;

  // Photo Frame on Right
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(241, 245, 249);
  doc.rect(margin + infoW + 5, curY, photoW, photoH, 'FD');

  if (reg.applicantPhotoUrl) {
    try {
      doc.addImage(reg.applicantPhotoUrl, 'JPEG', margin + infoW + 6, curY + 1, photoW - 2, photoH - 2);
    } catch {
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(7.5);
      doc.text('Candidate Photo', margin + infoW + 5 + photoW / 2, curY + photoH / 2, { align: 'center' });
    }
  } else {
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(7.5);
    doc.text('Passport Photo', margin + infoW + 5 + photoW / 2, curY + photoH / 2, { align: 'center' });
  }

  // Section 1: Personal Profile Table (Left side)
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, infoW, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 1: PERSONAL & CONTACT INFORMATION', margin + 3, curY + 4.2);

  const personalRows = [
    { label: 'Candidate Full Name', value: reg.studentName },
    { label: 'Father / Guardian Name', value: reg.fatherName },
    { label: 'CNIC / B-Form Number', value: reg.cnic },
    { label: 'Date of Birth & Gender', value: `${reg.dob || 'N/A'} • ${reg.gender || 'MALE'}` },
    { label: 'Mobile / WhatsApp', value: reg.phone },
    { label: 'Email Address', value: reg.email || 'N/A' }
  ];

  let pY = curY + 6;
  personalRows.forEach((row, i) => {
    const rHeight = 5.3;
    doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252);
    doc.rect(margin, pY, infoW, rHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pY + rHeight, margin + infoW, pY + rHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(row.label, margin + 3, pY + 3.8);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row.value, margin + 50, pY + 3.8);

    pY += rHeight;
  });

  curY += photoH + 4;

  // Address Row
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, curY, contentWidth, 8, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.rect(margin, curY, contentWidth, 8, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Permanent Postal Address:', margin + 3, curY + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(reg.address || 'N/A', margin + 46, curY + 5.2);

  curY += 12;

  // Section 2: Academic Record
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 2: ACADEMIC QUALIFICATIONS & RESULTS', margin + 3, curY + 4.2);

  curY += 6;

  const academicHeaders = ['INSTITUTION / SCHOOL', 'CLASS / PROGRAM', 'LAST EXAM', 'OBTAINED', 'TOTAL', 'AGGREGATE'];
  const colWidths = [60, 36, 32, 18, 18, 18];

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');

  let hX = margin;
  academicHeaders.forEach((h, i) => {
    doc.text(h, hX + 2, curY + 4.2);
    hX += colWidths[i];
  });

  curY += 6;

  // Academic row data
  doc.setFillColor(255, 255, 255);
  doc.rect(margin, curY, contentWidth, 7, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, curY + 7, margin + contentWidth, curY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);

  let rX = margin;
  const instStr = (reg.currentInstitute || 'Govt High School / Institute');
  const splitInst = doc.splitTextToSize(instStr, colWidths[0] - 4);
  doc.text(splitInst[0], rX + 2, curY + 4.8);
  rX += colWidths[0];

  const classStr = (reg.currentClassOrDegree || 'Matric');
  const splitClass = doc.splitTextToSize(classStr, colWidths[1] - 4);
  doc.text(splitClass[0], rX + 2, curY + 4.8);
  rX += colWidths[1];

  const examStr = (reg.lastExam || 'Matric / O-Levels');
  const splitExam = doc.splitTextToSize(examStr, colWidths[2] - 4);
  doc.text(splitExam[0], rX + 2, curY + 4.8);
  rX += colWidths[2];

  doc.setFont('helvetica', 'bold');
  doc.text(String(reg.obtainedMarks || '0'), rX + 2, curY + 4.8);
  rX += colWidths[3];
  doc.text(String(reg.totalMarks || '1100'), rX + 2, curY + 4.8);
  rX += colWidths[4];

  doc.setTextColor(16, 185, 129); // Green
  doc.text(`${reg.percentage || '0'}%`, rX + 2, curY + 4.8);

  curY += 12;

  // Section 3: Scholarship Category & Assessment Applied For
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 3: SCHOLARSHIP CLASSIFICATION & ASSESSMENT SPECIFICATIONS', margin + 3, curY + 4.2);

  curY += 6;

  const catRows = [
    { label: 'Scholarship Category Claimed', value: `${reg.scholarshipType || 'Merit'} Scholarship` },
    { label: 'Monthly Household Income Bracket', value: reg.householdIncome || 'Under PKR 50,000 / month' },
    { label: 'Target Assessment / Test Title', value: reg.testTitle || 'ISS Scholarship Assessment' },
    { label: 'Subject / Syllabus Domain', value: reg.subject || 'Comprehensive' },
    { label: 'Designated Examination Center', value: reg.venue || 'ISS Main Campus, Yousaf Plaza, Charsadda' },
    { label: 'Examination Mode & Timing', value: `${reg.examMode || 'ONLINE_CBT'} • ${reg.testDate} at ${reg.testTime || '10:00 AM PKT'}` }
  ];

  catRows.forEach((row, i) => {
    const rHeight = 5.5;
    doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252);
    doc.rect(margin, curY, contentWidth, rHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, curY + rHeight, margin + contentWidth, curY + rHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(row.label, margin + 3, curY + 4);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(row.value, margin + 70, curY + 4);

    curY += rHeight;
  });

  // Footer on Page 1
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('INTEGRATED STUDY SOLUTIONS (ISS) • OFFICIAL CONFIDENTIAL DOSSIER • PAGE 1 OF 2', margin + contentWidth / 2, pageHeight - margin + 1, { align: 'center' });

  // ==========================================================================
  // PAGE 2: STATEMENTS, ATTACHMENTS & COMMITTEE REVIEW
  // ==========================================================================
  doc.addPage();
  drawPageBorder();

  // Compact Header on Page 2
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, margin, contentWidth, 18, 'F');

  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin + 2.5, margin + 2.5, 13, 13);
    } catch {
      // ignore
    }
  }

  const p2TextLeft = logoBase64 ? margin + 18 : margin;
  const p2TextCenter = logoBase64 ? p2TextLeft + (contentWidth - 18) / 2 : margin + contentWidth / 2;

  doc.setTextColor(255, 215, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`${academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)'} — ADMISSION DOSSIER`, p2TextCenter, margin + 7, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Candidate: ${reg.studentName} (${reg.cnic}) • Tracking ID: ${reg.trackingId || reg.id}`, p2TextCenter, margin + 13, { align: 'center' });

  curY = margin + 24;

  // Section 4: Statement of Purpose
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 4: STATEMENT OF PURPOSE & ACADEMIC ASPIRATIONS', margin + 3, curY + 4.2);

  curY += 6;

  doc.setFillColor(248, 250, 252);
  doc.rect(margin, curY, contentWidth, 34, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.rect(margin, curY, contentWidth, 34, 'D');

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);

  const statementText = reg.reason || 'No statement provided by candidate.';
  const splitStatement = doc.splitTextToSize(`"${statementText}"`, contentWidth - 6);
  doc.text(splitStatement.slice(0, 7), margin + 3, curY + 5);

  curY += 38;

  // Section 5: Distinctions & Achievements
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 5: NOTABLE ACHIEVEMENTS & CO-CURRICULAR DISTINCTIONS', margin + 3, curY + 4.2);

  curY += 6;

  doc.setFillColor(248, 250, 252);
  doc.rect(margin, curY, contentWidth, 24, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.2);
  doc.rect(margin, curY, contentWidth, 24, 'D');

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const achievementsText = reg.achievements || 'None recorded.';
  const splitAchievements = doc.splitTextToSize(achievementsText, contentWidth - 6);
  doc.text(splitAchievements.slice(0, 5), margin + 3, curY + 5);

  curY += 28;

  // Section 6: Verification Document Checklist (3 Mandatory, 1 Non-Mandatory)
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 6: VERIFICATION DOCUMENTS ATTACHED (3 MANDATORY + 1 OPTIONAL)', margin + 3, curY + 4.2);

  curY += 6;

  const docsList = [
    { 
      name: '1. Candidate CNIC (Front & Back) / B-Form / Passport * (Mandatory)', 
      status: reg.candidateCnicDoc || (reg.supportingDocumentsBase64 && reg.supportingDocumentsBase64.length >= 1) 
        ? 'Attached & Verified' 
        : 'Missing' 
    },
    { 
      name: '2. Parents CNIC (Mother/Father Front & Back) * (Mandatory)', 
      status: reg.parentCnicDoc || (reg.supportingDocumentsBase64 && reg.supportingDocumentsBase64.length >= 2) 
        ? 'Attached & Verified' 
        : 'Missing' 
    },
    { 
      name: '3. Last Exam DMC / Marksheet * (Mandatory)', 
      status: reg.lastExamDmcDoc || (reg.supportingDocumentsBase64 && reg.supportingDocumentsBase64.length >= 3) 
        ? 'Attached & Verified' 
        : 'Missing' 
    },
    { 
      name: '4. Household Income Proof / Salary Slip (Optional / Non-Mandatory)', 
      status: reg.incomeProofDoc || (reg.supportingDocumentsBase64 && reg.supportingDocumentsBase64.length >= 4) 
        ? 'Attached & Recorded' 
        : 'Not Provided (Declared in Section 3)' 
    }
  ];

  docsList.forEach((d, i) => {
    const rHeight = 5.2;
    doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252);
    doc.rect(margin, curY, contentWidth, rHeight, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, curY + rHeight, margin + contentWidth, curY + rHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(d.name, margin + 3, curY + 3.8);

    doc.setFont('helvetica', 'bold');
    const isAttached = d.status.includes('Attached');
    const isMissing = d.status.includes('Missing');
    doc.setTextColor(isAttached ? 16 : isMissing ? 220 : 100, isAttached ? 185 : isMissing ? 38 : 116, isAttached ? 129 : isMissing ? 38 : 139);
    doc.text(d.status, margin + 118, curY + 3.8);

    curY += rHeight;
  });

  curY += 8;

  // Section 7: Solemn Undertaking
  doc.setFillColor(254, 243, 199); // Light amber
  doc.rect(margin, curY, contentWidth, 16, 'F');
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.3);
  doc.rect(margin, curY, contentWidth, 16, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(146, 64, 14);
  doc.text('CANDIDATE & GUARDIAN SOLEMN UNDERTAKING:', margin + 3, curY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(120, 53, 15);
  doc.text('I hereby solemnly certify that all particulars given above and attached documents are true and complete. I understand that any false statement or forged document discovered at any stage will automatically disqualify me from scholarship grants and academy admission.', margin + 3, curY + 8.5, { maxWidth: contentWidth - 6 });

  curY += 21;

  // Section 8: Committee Scrutiny & Approval Block
  doc.setFillColor(15, 35, 70);
  doc.rect(margin, curY, contentWidth, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('SECTION 8: ACADEMY ADMISSIONS & SCHOLARSHIP COMMITTEE ENDORSEMENT', margin + 3, curY + 4.2);

  curY += 6;

  // Three signature blocks
  const blockW = contentWidth / 3;
  const blockH = 26;

  // Block 1: Scrutiny Officer
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, curY, blockW, blockH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('SCRUTINY OFFICER', margin + 3, curY + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('Documents Verified: [  ] Yes  [  ] No', margin + 3, curY + 9);
  doc.text('Signature: __________________', margin + 3, curY + 18);
  doc.text('Date: _______________________', margin + 3, curY + 23);

  // Block 2: Roll Number & Venue Allocator
  doc.rect(margin + blockW, curY, blockW, blockH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('ROLL NO & VENUE DESK', margin + blockW + 3, curY + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text(`Roll No: ${reg.rollNumber || 'PENDING'}`, margin + blockW + 3, curY + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Desk Officer: ________________', margin + blockW + 3, curY + 18);
  doc.text('Seal Stamp: [                ]', margin + blockW + 3, curY + 23);

  // Block 3: Director of Admissions
  doc.rect(margin + (blockW * 2), curY, blockW, blockH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text('DIRECTOR OF ADMISSIONS', margin + (blockW * 2) + 3, curY + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('Award: [ ] 100%  [ ] 75%  [ ] 50%', margin + (blockW * 2) + 3, curY + 9);
  doc.text('Director Signature: ___________', margin + (blockW * 2) + 3, curY + 18);
  doc.text('Decision Date: ______________', margin + (blockW * 2) + 3, curY + 23);

  // Footer on Page 2
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text('INTEGRATED STUDY SOLUTIONS (ISS) • OFFICIAL CONFIDENTIAL DOSSIER • PAGE 2 OF 2', margin + contentWidth / 2, pageHeight - margin + 1, { align: 'center' });

  return doc;
}

export async function downloadApplicationDossierPdf(reg: ScholarshipRegistration): Promise<void> {
  const doc = await generateApplicationDossierPdf(reg);
  const cleanName = (reg.studentName || 'Student').replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `ISS_Scholarship_Application_${cleanName}_${reg.trackingId || reg.cnic}.pdf`;
  doc.save(filename);
}
