import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ScholarshipSubmission } from '../services/scholarshipTestService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

export async function generateScholarshipResultsPdf(
  submissions: ScholarshipSubmission[],
  testTitle?: string,
  filterInfo?: string
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 14;

  // Fetch Academy Settings
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default settings for scholarship PDF');
  }

  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  // 1. Header Banner
  doc.setFillColor(15, 28, 63); // Deep Navy (#0f1c3f)
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Embed Academy Logo
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, 5, 24, 24);
    } catch (e) {
      console.warn('Could not embed logo in scholarship gazette:', e);
    }
  }

  const textCenter = logoBase64 ? (margin + 26) + (pageWidth - margin - (margin + 26)) / 2 : pageWidth / 2;

  // Gold accent bar
  doc.setFillColor(245, 158, 11); // Amber-500
  doc.rect(0, 34, pageWidth, 2.5, 'F');

  // Academy Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(academy.name.toUpperCase() || 'INTEGRATED STUDY SOLUTIONS (ISS)', textCenter, 13, { align: 'center' });

  // Subtitle / Gazette Title
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(245, 158, 11);
  doc.text('OFFICIAL SCHOLARSHIP ENTRANCE TEST RESULTS GAZETTE', textCenter, 19.5, { align: 'center' });

  // Contact / Address
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`${academy.address || 'Yousaf Plaza, Mardan Road, Charsadda, KPK'}  |  Helpline: ${academy.phone || '+92 300 5020980'}`, textCenter, 26, { align: 'center' });

  // 2. Metadata / Filter Card
  let currentY = 42;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, currentY, pageWidth - 28, 24, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Examination: ${testTitle || 'Consolidated Scholarship Entrance Test'}`, 18, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Report Scope: ${filterInfo || 'All Recorded Candidates'}`, 18, currentY + 13);
  doc.text(`Generated On: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} at ${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`, 18, currentY + 19);

  // Stats block on the right
  const totalCount = submissions.length;
  const passedCount = submissions.filter(s => s.isPassed).length;
  const passRate = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Total Appeared: ${totalCount}`, pageWidth - 18, currentY + 7, { align: 'right' });
  doc.setTextColor(16, 185, 129); // Green
  doc.text(`Qualified / Passed: ${passedCount}`, pageWidth - 18, currentY + 13, { align: 'right' });
  doc.setTextColor(217, 119, 6); // Amber
  doc.text(`Overall Qualification Rate: ${passRate}%`, pageWidth - 18, currentY + 19, { align: 'right' });

  currentY += 28;

  // 3. Tabular Results Section
  const tableData = submissions.map((sub, index) => {
    const decisionText = sub.scholarshipDecision === 'SELECTED' 
      ? `SELECTED (${sub.awardPercentage || 0}%)` 
      : sub.scholarshipDecision === 'REJECTED' 
      ? 'REJECTED' 
      : 'PENDING';

    return [
      (index + 1).toString(),
      sub.studentName,
      sub.fatherName,
      sub.cnic,
      `${sub.score} / ${sub.totalMarks}`,
      `${sub.percentage}%`,
      sub.isPassed ? 'PASSED' : 'FAILED',
      decisionText
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Candidate Name', "Father's Name", 'CNIC / B-Form', 'Marks', '%', 'Result', 'Scholarship Award']],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      font: 'helvetica',
    },
    headStyles: {
      fillColor: [15, 28, 63],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 35, fontStyle: 'bold' },
      2: { cellWidth: 32 },
      3: { cellWidth: 28, halign: 'center' },
      4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 12, halign: 'center' },
      6: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      7: { cellWidth: 33, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: function(data) {
      if (data.section === 'body' && data.column.index === 6) {
        if (data.cell.raw === 'PASSED') {
          data.cell.styles.textColor = [16, 149, 100]; // Emerald
          data.cell.styles.fillColor = [236, 253, 245];
        } else {
          data.cell.styles.textColor = [220, 38, 38]; // Red
          data.cell.styles.fillColor = [254, 242, 242];
        }
      }
      if (data.section === 'body' && data.column.index === 7) {
        const val = String(data.cell.raw || '');
        if (val.startsWith('SELECTED')) {
          data.cell.styles.textColor = [180, 83, 9]; // Amber
          data.cell.styles.fillColor = [254, 243, 199];
        } else if (val === 'REJECTED') {
          data.cell.styles.textColor = [100, 116, 139]; // Slate
          data.cell.styles.fillColor = [241, 245, 249];
        }
      }
    },
    margin: { left: 14, right: 14, bottom: 25 },
    didDrawPage: function(data) {
      // Running Footer
      const footerY = pageHeight - 14;
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.3);
      doc.line(14, footerY - 4, pageWidth - 14, footerY - 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('This is an official computerized merit statement issued by Integrated Study Solutions (ISS) Directorate.', 14, footerY);

      doc.setFont('helvetica', 'bold');
      doc.text(`Page ${data.pageNumber} of ${doc.getNumberOfPages()}`, pageWidth - 14, footerY, { align: 'right' });
    }
  });

  // End of Document: Signatures Block
  const finalY = (doc as any).lastAutoTable?.finalY || currentY;
  if (finalY < pageHeight - 45) {
    const signY = pageHeight - 32;

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.4);

    // Left Signature
    doc.line(20, signY, 70, signY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text('Examination Incharge', 45, signY + 4, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('Verification & Test Records', 45, signY + 8, { align: 'center' });

    // Right Signature
    doc.line(pageWidth - 70, signY, pageWidth - 20, signY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text('Executive Director (ISS)', pageWidth - 45, signY + 4, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text('Scholarship Evaluation Committee', pageWidth - 45, signY + 8, { align: 'center' });
  }

  // Trigger Save
  const safeFilename = (testTitle || 'Scholarship_Results')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 35);
  doc.save(`${safeFilename}_Gazette.pdf`);
}
