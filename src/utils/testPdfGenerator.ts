import { jsPDF } from 'jspdf';
import { CbtTest, CbtQuestion } from '../services/testService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

/**
 * Generates a professional exam paper PDF for a CBT test with dual-column layout.
 */
export async function generateTestPdf(test: CbtTest, questions: CbtQuestion[]): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Fetch Academy Settings & Logo
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings for test PDF:', e);
  }

  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  const logoBase64 = await getBase64ImageFromUrl(logoUrl);

  const subjectsText = test.subjects && test.subjects.length > 0 
    ? test.subjects.join(', ') 
    : (test.subject || 'General Assessment');

  const batchText = test.batchName || test.batchId || 'All Batches';

  // Function to draw header on current page
  const drawHeader = () => {
    // Dark Navy Header Background (#0a0e1a)
    doc.setFillColor(10, 14, 26);
    doc.rect(0, 0, pageWidth, 35, 'F');

    // Logo on left
    if (logoBase64) {
      try {
        doc.addImage(logoBase64, 'PNG', 15, 6, 25, 23);
      } catch (e) {
        console.warn('Could not render logo in test PDF header:', e);
      }
    }

    // Header text in white
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(academy.name || 'Integrated Study Solutions', 44, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Test: ${test.title}`, 44, 17);
    doc.text(`Subject: ${subjectsText} | Batch: ${batchText}`, 44, 22);
    doc.text(`Duration: ${test.durationMinutes || 60} Mins | Total Marks: ${test.totalMarks} Marks`, 44, 27);

    // Thin separator line below header
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(15, 37, pageWidth - 15, 37);
  };

  // Function to draw footer on current page
  const drawFooter = (pageNum: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(`Integrated Study Solutions - Fides, Veritas, Ingenium`, 15, pageHeight - 10);
    doc.text(`Page ${pageNum}`, pageWidth - 25, pageHeight - 10);
  };

  let pageNum = 1;
  drawHeader();
  drawFooter(pageNum);

  // Dual-Column settings
  const leftX = 15;
  const rightX = 110;
  const colWidth = 85;
  const startY = 42;
  const maxY = 270;

  let currentX = leftX;
  let currentY = startY;

  questions.forEach((q, index) => {
    const qNum = index + 1;
    const qText = `${qNum}. ${q.questionText || ''}`;
    
    // Split question text to column width (85mm)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(20, 20, 20);
    const qLines = doc.splitTextToSize(qText, colWidth);
    const qHeight = qLines.length * 4; // ~4mm per line

    // Calculate options text & height
    const options = q.options || [];
    const optionLabels = ['A', 'B', 'C', 'D', 'E'];
    const optionLinesList: string[][] = [];
    let totalOptionsHeight = 0;

    options.forEach((opt, oIdx) => {
      const optLabel = optionLabels[oIdx] || String.fromCharCode(65 + oIdx);
      const optText = `(${optLabel}) ${opt}`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const optLines = doc.splitTextToSize(optText, colWidth - 5);
      optionLinesList.push(optLines);
      totalOptionsHeight += optLines.length * 3.5 + 1;
    });

    const totalItemHeight = qHeight + totalOptionsHeight + 3;

    // Check if item fits in current column/page
    if (currentY + totalItemHeight > maxY) {
      if (currentX === leftX) {
        // Move to right column
        currentX = rightX;
        currentY = startY;
      } else {
        // Move to next page
        doc.addPage();
        pageNum++;
        drawHeader();
        drawFooter(pageNum);
        currentX = leftX;
        currentY = startY;
      }
    }

    // Draw Question
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, currentX, currentY);
    currentY += qHeight + 1;

    // Draw Options
    options.forEach((_, oIdx) => {
      const optLines = optionLinesList[oIdx];
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);

      doc.text(optLines, currentX + 4, currentY);
      currentY += optLines.length * 3.5 + 1;
    });

    // Space between questions
    currentY += 3;
  });

  // Save PDF
  const safeTitle = (test.title || 'exam_paper').replace(/[^a-zA-Z0-9-_]/g, '_');
  doc.save(`${safeTitle}_Exam_Paper.pdf`);
}
