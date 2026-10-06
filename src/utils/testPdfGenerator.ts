import { jsPDF } from 'jspdf';
import { CbtTest, CbtQuestion } from '../services/testService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

/**
 * Sanitizes text to remove Unicode characters that jsPDF default fonts cannot render,
 * replacing them with clean ASCII / English equivalents (e.g. → to ->).
 */
export function sanitizePdfText(text: string): string {
  if (!text) return '';
  return String(text)
    .replace(/→/g, '->')
    .replace(/⇒/g, '=>')
    .replace(/←/g, '<-')
    .replace(/↔/g, '<->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≠/g, '!=')
    .replace(/±/g, '+/-')
    .replace(/°/g, ' deg')
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/γ/g, 'gamma')
    .replace(/δ/g, 'delta')
    .replace(/μ/g, 'u')
    .replace(/π/g, 'pi')
    .replace(/Ω/g, 'Ohm')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/…/g, '...')
    .replace(/[’‘`]/g, "'")
    .replace(/[”“]/g, '"')
    .replace(/[–—]/g, '-');
}

/**
 * Generates a professional exam paper PDF for a CBT test with dual-column layout.
 */
export async function generateTestPdf(test: CbtTest, questions: CbtQuestion[]): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm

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
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  const subjectsText = sanitizePdfText(
    test.subjects && test.subjects.length > 0 
      ? test.subjects.join(', ') 
      : (test.subject || 'General Assessment')
  );

  const batchText = sanitizePdfText(test.batchName || test.batchId || 'All Batches');
  const testTitleText = sanitizePdfText(test.title || 'Examination');

  // Function to draw header on current page
  const drawHeader = () => {
    // Rich Navy Header Background RGB(15, 28, 63)
    doc.setFillColor(15, 28, 63);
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
    doc.text(sanitizePdfText(academy.name || 'Integrated Study Solutions'), 44, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Test: ${testTitleText}`, 44, 17);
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

  // Dual-Column settings according to exact specifications
  const leftX = 15;
  const rightX = 110;
  const colWidth = 85;
  const startY = 40; // Top margin start below header
  const maxY = 280;   // Bottom margin cutoff (297mm - 17mm)

  let currentX = leftX;
  let currentY = startY;

  questions.forEach((q, index) => {
    const qNum = index + 1;
    
    // 1. Measure Question Stem
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const sanitizedQText = sanitizePdfText(`${qNum}. ${q.questionText || ''}`);
    const qLines = doc.splitTextToSize(sanitizedQText, colWidth);
    const qLineHeight = 4.2;
    const qHeight = qLines.length * qLineHeight;

    // 2. Measure Options
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const optLineHeight = 3.8;
    const optIndent = 3;
    const optWidth = colWidth - optIndent;
    
    const options = q.options || [];
    const optionLabels = ['A', 'B', 'C', 'D', 'E'];
    const optionLinesList: string[][] = [];
    let totalOptionsHeight = 0;

    options.forEach((opt, oIdx) => {
      const optLabel = optionLabels[oIdx] || String.fromCharCode(65 + oIdx);
      const sanitizedOptText = sanitizePdfText(`(${optLabel}) ${opt}`);
      const optLines = doc.splitTextToSize(sanitizedOptText, optWidth);
      optionLinesList.push(optLines);
      totalOptionsHeight += optLines.length * optLineHeight + 1.2;
    });

    const gapBetweenQuestions = 5;
    const totalBlockHeight = qHeight + 1.5 + totalOptionsHeight + gapBetweenQuestions;

    // 3. Check if entire question block fits in current column/page.
    // Do NOT split questions across columns or pages.
    if (currentY + totalBlockHeight > maxY) {
      if (currentX === leftX) {
        // Move to Right Column
        currentX = rightX;
        currentY = startY;
      } else {
        // Move to Next Page
        doc.addPage();
        pageNum++;
        drawHeader();
        drawFooter(pageNum);
        currentX = leftX;
        currentY = startY;
      }
    }

    // 4. Render Question Stem
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, currentX, currentY);
    currentY += qHeight + 1.5;

    // 5. Render Options
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);

    optionLinesList.forEach((optLines) => {
      doc.text(optLines, currentX + optIndent, currentY);
      currentY += optLines.length * optLineHeight + 1.2;
    });

    // 6. Add 5mm gap after question block
    currentY += 3.8;
  });

  // Save PDF
  const safeTitle = (test.title || 'exam_paper').replace(/[^a-zA-Z0-9-_]/g, '_');
  doc.save(`${safeTitle}_Exam_Paper.pdf`);
}
