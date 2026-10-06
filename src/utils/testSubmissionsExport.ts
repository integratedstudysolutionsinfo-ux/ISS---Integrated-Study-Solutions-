import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { CbtSubmission, CbtTest } from '../services/testService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

interface ExportOptions {
  submissions: CbtSubmission[];
  selectedTest?: CbtTest | null;
  filterBatchName?: string;
  filterSubjectName?: string;
}

/**
 * Exports submissions to a formatted consolidated Excel spreadsheet (.xlsx)
 */
export async function exportSubmissionsToExcel({
  submissions,
  selectedTest,
  filterBatchName = 'All Batches',
  filterSubjectName = 'All Subjects'
}: ExportOptions): Promise<void> {
  if (submissions.length === 0) {
    alert('No submissions available to export.');
    return;
  }

  // Sort submissions by score descending to assign Merit Ranks
  const sorted = [...submissions].sort((a, b) => (b.score || 0) - (a.score || 0));

  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch (e) {
    console.warn('Using default settings for Excel export:', e);
  }

  const testTitle = selectedTest?.title || sorted[0]?.testTitle || 'Consolidated CBT Exam';
  const subject = selectedTest?.subject || filterSubjectName;

  // Metadata rows
  const metaRows = [
    [academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)'],
    [academy.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium'],
    ['CBT EXAMINATION CONSOLIDATED SUBMISSIONS & MERIT REPORT'],
    [],
    ['Exam Title:', testTitle],
    ['Academic Subject:', subject],
    ['Batch:', filterBatchName],
    ['Total Candidates Appeared:', sorted.length],
    ['Export Date:', new Date().toLocaleString('en-GB')],
    []
  ];

  // Data table headers
  const headers = [
    'Merit Rank',
    'Roll No',
    'Student Name',
    'Exam Title',
    'Subject',
    'Batch',
    'Correct Answers',
    'Incorrect Answers',
    'Skipped',
    'Obtained Marks',
    'Total Marks',
    'Percentage (%)',
    'Result Status',
    'Submission Date'
  ];

  const dataRows = sorted.map((s, index) => {
    const d = s.submittedAt?.toDate ? s.submittedAt.toDate() : new Date();
    const isPassed = s.percentage >= 50;
    return [
      index + 1,
      s.rollNo || 'N/A',
      s.studentName || 'Student',
      s.testTitle || testTitle,
      s.subject || subject,
      s.batchId || 'Regular',
      s.correctAnswers || 0,
      s.incorrectAnswers || 0,
      s.skippedAnswers || 0,
      s.score,
      s.totalMarks,
      `${s.percentage}%`,
      isPassed ? 'PASSED' : 'FAILED',
      d.toLocaleString('en-GB')
    ];
  });

  const fullSheetData = [...metaRows, headers, ...dataRows];
  const worksheet = XLSX.utils.aoa_to_sheet(fullSheetData);

  // Column width auto-fit
  const colWidths = [
    { wch: 12 }, // Rank
    { wch: 15 }, // Roll No
    { wch: 26 }, // Student Name
    { wch: 32 }, // Exam Title
    { wch: 20 }, // Subject
    { wch: 18 }, // Batch
    { wch: 15 }, // Correct
    { wch: 15 }, // Incorrect
    { wch: 12 }, // Skipped
    { wch: 15 }, // Obtained
    { wch: 14 }, // Total
    { wch: 15 }, // Percentage
    { wch: 15 }, // Result Status
    { wch: 22 }  // Date
  ];
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Submissions');

  const safeFilename = `${testTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_submissions.xlsx`;
  XLSX.writeFile(workbook, safeFilename);
}

/**
 * Exports submissions to a high-fidelity consolidated PDF report with statistics & merit ledger
 */
export async function exportSubmissionsToPdf({
  submissions,
  selectedTest,
  filterBatchName = 'All Batches',
  filterSubjectName = 'All Subjects'
}: ExportOptions): Promise<void> {
  if (submissions.length === 0) {
    alert('No submissions available to export.');
    return;
  }

  // Sort submissions by score descending to generate merit order
  const sorted = [...submissions].sort((a, b) => (b.score || 0) - (a.score || 0));

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  // 1. Fetch Dynamic Academy Settings & Logo
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
  } catch (e) {
    console.warn('Using default settings for PDF export:', e);
  }

  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  // 2. Top Header Navy Accent Banner
  doc.setFillColor(15, 28, 63); // Rich Navy
  doc.rect(0, 0, pageWidth, 30, 'F');

  let currentY = 5;

  // Draw Logo on dark navy
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, currentY + 2, 18, 18);
    } catch (e) {
      console.warn('Could not add logo to PDF:', e);
    }
  }

  const headerTextX = logoBase64 ? margin + 22 : margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS', headerTextX, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  doc.text(`${academy.address || 'Charsadda Road, KP, Pakistan'} | Helpline: ${academy.phone || '+92 300 5491203'}`, headerTextX, currentY + 13);
  doc.text(`Official Examination Portal • Report Generated on: ${new Date().toLocaleString('en-GB')}`, headerTextX, currentY + 18);

  // Right-side Report Title Badge
  const badgeWidth = 72;
  doc.setFillColor(245, 158, 11); // Amber
  doc.roundedRect(pageWidth - margin - badgeWidth, currentY + 3, badgeWidth, 8, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('CBT SUBMISSIONS & MERIT REPORT', pageWidth - margin - badgeWidth + 4, currentY + 8.5);

  currentY += 28;

  // 3. Exam Meta & Statistics Summary Box
  const testTitle = selectedTest?.title || sorted[0]?.testTitle || 'Consolidated CBT Exam';
  const testSubject = selectedTest?.subject || filterSubjectName;
  const totalMarks = selectedTest?.totalMarks || sorted[0]?.totalMarks || 100;
  const totalCandidates = sorted.length;
  
  const passedCount = sorted.filter(s => s.percentage >= 50).length;
  const passRate = Math.round((passedCount / totalCandidates) * 100);
  const topScore = sorted[0]?.score || 0;
  const avgScore = Math.round(sorted.reduce((acc, s) => acc + s.score, 0) / totalCandidates);
  const avgPercentage = Math.round(sorted.reduce((acc, s) => acc + s.percentage, 0) / totalCandidates);

  // Summary Banner
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.roundedRect(margin, currentY, contentWidth, 20, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Exam: ${testTitle}`, margin + 4, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Subject: ${testSubject}   |   Batch: ${filterBatchName}   |   Max Marks: ${totalMarks}`, margin + 4, currentY + 11);
  doc.text(`Duration: ${selectedTest?.durationMinutes || 60} Mins   |   Scheduled Date: ${selectedTest?.testDate || 'N/A'}`, margin + 4, currentY + 16);

  // Metric Pillars on Right Side of Summary Banner
  const statsX = pageWidth - margin - 120;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(30, 58, 138);
  doc.text(`Total Appeared: ${totalCandidates}`, statsX, currentY + 6);
  doc.text(`Passed: ${passedCount} (${passRate}%)`, statsX + 40, currentY + 6);
  doc.text(`Top Score: ${topScore} / ${totalMarks}`, statsX + 80, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Avg Score: ${avgScore} / ${totalMarks}`, statsX, currentY + 13);
  doc.text(`Avg %: ${avgPercentage}%`, statsX + 40, currentY + 13);
  doc.text(`Failed: ${totalCandidates - passedCount}`, statsX + 80, currentY + 13);

  currentY += 24;

  // 4. Submissions Table with autoTable
  const tableData = sorted.map((s, index) => {
    const d = s.submittedAt?.toDate ? s.submittedAt.toDate() : new Date();
    const isPassed = s.percentage >= 50;
    return [
      `#${index + 1}`,
      s.rollNo || 'N/A',
      s.studentName || 'Student',
      s.batchId || 'Regular',
      `${s.correctAnswers || 0}`,
      `${s.incorrectAnswers || 0}`,
      `${s.skippedAnswers || 0}`,
      `${s.score} / ${s.totalMarks}`,
      `${s.percentage}%`,
      isPassed ? 'PASSED' : 'FAILED',
      d.toLocaleDateString('en-GB')
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [[
      'Rank',
      'Roll No',
      'Student Name',
      'Batch',
      'Correct',
      'Wrong',
      'Skipped',
      'Score',
      '% Score',
      'Status',
      'Date'
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [15, 28, 63], // Rich Navy
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59]
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
      2: { halign: 'left', cellWidth: 55, fontStyle: 'bold' },
      3: { halign: 'center', cellWidth: 26 },
      4: { halign: 'center', cellWidth: 18 },
      5: { halign: 'center', cellWidth: 18 },
      6: { halign: 'center', cellWidth: 18 },
      7: { halign: 'center', cellWidth: 26, fontStyle: 'bold' },
      8: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
      9: { halign: 'center', cellWidth: 24, fontStyle: 'bold' },
      10: { halign: 'center', cellWidth: 28 }
    },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 9) {
        if (data.cell.raw === 'PASSED') {
          data.cell.styles.textColor = [16, 185, 129]; // Emerald
        } else {
          data.cell.styles.textColor = [225, 29, 72]; // Rose
        }
      }
    },
    margin: { left: margin, right: margin, bottom: 20 },
    didDrawPage: function(data) {
      // Footer page numbering
      const str = `Page ${doc.getNumberOfPages()} | Integrated Study Solutions (ISS) Official Result Ledger`;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(str, pageWidth / 2, pageHeight - 8, { align: 'center' });

      // Confidential notice on left
      doc.text('Confidential - For Academy Examination & Assessment Records Only', margin, pageHeight - 8);
    }
  });

  const safeFilename = `${testTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_report.pdf`;
  doc.save(safeFilename);
}
