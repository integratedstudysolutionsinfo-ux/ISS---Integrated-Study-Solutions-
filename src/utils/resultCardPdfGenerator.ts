import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CbtSubmission } from '../services/testService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

/**
 * Generates an official Computer-Based Testing Result Card PDF
 */
export async function generateResultCardPdf(submission: CbtSubmission): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // 1. Fetch Dynamic Academy Settings
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings for result card PDF:', e);
  }

  // 2. Fetch Academy Logo
  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  // 3. Draw Header Background Banner (Rich Navy Blue RGB: 15, 28, 63)
  doc.setFillColor(15, 28, 63);
  doc.rect(0, 0, pageWidth, 32, 'F');

  let currentY = 6;

  // Draw Logo on dark navy
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, currentY + 2, 20, 20);
    } catch (e) {
      console.warn('Could not render logo in PDF:', e);
    }
  }

  // Academy Name & Header in White
  const headerTextX = logoBase64 ? margin + 24 : margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS', headerTextX, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  const addressLine = academy.address || 'Charsadda Road, Near City Center, KP, Pakistan';
  const contactLine = `Phone: ${academy.phone || '+92 300 1234567'} | Email: ${academy.email || 'info@iss.edu.pk'}`;
  doc.text(addressLine, headerTextX, currentY + 13);
  doc.text(contactLine, headerTextX, currentY + 18);

  // Right-aligned Document Title Badge
  doc.setFillColor(245, 158, 11); // Amber-500
  doc.roundedRect(pageWidth - margin - 52, currentY + 3, 52, 8, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text('EXAM RESULT CARD', pageWidth - margin - 48, currentY + 8.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36); // Amber-400
  doc.text(`ROLL NO: ${submission.rollNo || 'N/A'}`, pageWidth - margin, currentY + 18, { align: 'right' });

  currentY += 28;

  // Thin separator line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);

  currentY += 6;

  // 4. Candidate & Exam Meta Box
  const isPassed = submission.percentage >= 50;
  const grade = submission.percentage >= 85 ? 'A+ (Outstanding)' 
              : submission.percentage >= 70 ? 'A (Excellent)' 
              : submission.percentage >= 60 ? 'B (Good)' 
              : submission.percentage >= 50 ? 'C (Pass)' 
              : 'F (Needs Improvement)';

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'CANDIDATE & EXAMINATION PARTICULARS', colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9 } }]],
    body: [
      [
        { content: 'Student Full Name:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: submission.studentName || 'Student Name', styles: { fontStyle: 'bold', cellWidth: 49 } },
        { content: 'Assigned Roll No:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: submission.rollNo || 'N/A', styles: { fontStyle: 'bold', textColor: [30, 58, 138], cellWidth: 49 } },
      ],
      [
        { content: 'Examination Title:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: submission.testTitle || 'Computer-Based Test', colSpan: 3, styles: { fontStyle: 'bold' } },
      ],
      [
        { content: 'Academic Subject:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: submission.subject || 'All Subjects' },
        { content: 'Designated Batch:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: submission.batchId || 'Regular Batch' },
      ],
      [
        { content: 'Submission Date & Time:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { 
          content: submission.submittedAt?.toDate 
            ? submission.submittedAt.toDate().toLocaleString('en-GB')
            : new Date().toLocaleDateString('en-GB'),
          colSpan: 3 
        },
      ]
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.2,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 6;

  // 5. Score Performance Dashboard Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, currentY, contentWidth, 32, 2, 2, 'FD');

  const colWidth = contentWidth / 4;
  
  // Marks Card
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('SCORE OBTAINED', margin + colWidth * 0.5, currentY + 8, { align: 'center' });
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text(`${submission.score} / ${submission.totalMarks}`, margin + colWidth * 0.5, currentY + 19, { align: 'center' });

  // Percentage Card
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('PERCENTAGE', margin + colWidth * 1.5, currentY + 8, { align: 'center' });
  doc.setFontSize(16);
  doc.setTextColor(isPassed ? 16 : 220, isPassed ? 185 : 38, isPassed ? 129 : 38);
  doc.text(`${submission.percentage}%`, margin + colWidth * 1.5, currentY + 19, { align: 'center' });

  // Question Breakdown Card
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('ACCURACY BREAKDOWN', margin + colWidth * 2.5, currentY + 8, { align: 'center' });
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Correct: ${submission.correctAnswers}`, margin + colWidth * 2.5, currentY + 15, { align: 'center' });
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Incorrect: ${submission.incorrectAnswers} | Skipped: ${submission.skippedAnswers}`, margin + colWidth * 2.5, currentY + 22, { align: 'center' });

  // Evaluation Grade Card
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('OVERALL EVALUATION', margin + colWidth * 3.5, currentY + 8, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text(grade, margin + colWidth * 3.5, currentY + 19, { align: 'center' });

  currentY += 38;

  // 6. Detailed Question Responses Table (up to 15 or full summary)
  if (submission.answers && submission.answers.length > 0) {
    const tableRows = submission.answers.map((ans, idx) => {
      const qText = ans.questionText || `Question ${idx + 1}`;
      const selected = ans.selectedOptionIndex >= 0 && ans.options 
        ? `${String.fromCharCode(65 + ans.selectedOptionIndex)}. ${ans.options[ans.selectedOptionIndex]}` 
        : 'Skipped';
      const correct = ans.options && ans.correctOptionIndex >= 0 
        ? `${String.fromCharCode(65 + ans.correctOptionIndex)}. ${ans.options[ans.correctOptionIndex]}` 
        : 'N/A';
      const statusText = ans.selectedOptionIndex < 0 
        ? 'Skipped' 
        : ans.isCorrect 
        ? 'Correct' 
        : 'Incorrect';

      return [
        `Q${idx + 1}`,
        qText.length > 70 ? qText.substring(0, 67) + '...' : qText,
        selected.length > 30 ? selected.substring(0, 27) + '...' : selected,
        correct.length > 30 ? correct.substring(0, 27) + '...' : correct,
        statusText
      ];
    });

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      theme: 'grid',
      head: [['#', 'Question Item', 'Candidate Response', 'Correct Answer', 'Result']],
      body: tableRows,
      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        lineColor: [226, 232, 240],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [15, 28, 63],
        textColor: 255,
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 70 },
        2: { cellWidth: 42 },
        3: { cellWidth: 42 },
        4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' }
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          if (data.cell.raw === 'Correct') {
            data.cell.styles.textColor = [16, 149, 100];
          } else if (data.cell.raw === 'Incorrect') {
            data.cell.styles.textColor = [220, 38, 38];
          } else {
            data.cell.styles.textColor = [100, 116, 139];
          }
        }
      }
    });

    currentY = (doc as any).lastAutoTable.finalY + 12;
  }

  // 7. Signature and Authentication Lines
  const sigY = Math.min(Math.max(currentY + 6, pageHeight - 28), pageHeight - 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.line(margin, sigY, margin + 45, sigY);
  doc.text('Evaluator / Teacher Signature', margin, sigY + 4);

  doc.line(pageWidth - margin - 45, sigY, pageWidth - margin, sigY);
  doc.text('Controller of Examinations', pageWidth - margin - 45, sigY + 4);

  // 8. Footer
  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  const footerText = `Generated on ${todayStr} by Integrated Study Solutions ERP • Official CBT Examination Result Card`;
  doc.text(footerText, pageWidth / 2, pageHeight - 8, { align: 'center' });

  // Save PDF
  const safeName = (submission.studentName || 'Student').replace(/[^a-zA-Z0-9]/g, '_');
  const safeTest = (submission.testTitle || 'Exam').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Result_Card_${safeTest}_${safeName}.pdf`);
}
