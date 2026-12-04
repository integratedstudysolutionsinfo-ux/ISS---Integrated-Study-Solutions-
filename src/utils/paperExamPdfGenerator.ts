import { jsPDF } from 'jspdf';
import { PaperExam, PaperQuestion } from '../services/paperExamService';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';

const clean = (value: unknown) => String(value ?? '')
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
  .replace(/[–—]/g, '-').replace(/…/g, '...')
  .replace(/\s+/g, ' ').trim();

export async function generatePaperExamPdf(exam: PaperExam, questions: PaperQuestion[]): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = width - margin * 2;
  const maxY = height - 19;
  let y = 0;
  let page = 1;

  let logo = ISS_LOGO_BASE64;
  try {
    const settings = await getSettings();
    const logoUrl = settings?.logoUrl || DEFAULT_ACADEMY_SETTINGS.logoUrl;
    const fetchedLogo = await getBase64ImageFromUrl(logoUrl);
    if (fetchedLogo) logo = fetchedLogo;
  } catch (error) {
    console.warn('Using the bundled official ISS logo for the examination PDF.', error);
  }
  const logoFormat = logo.startsWith('data:image/png') ? 'PNG' : 'JPEG';

  const drawHeader = () => {
    pdf.setFillColor(15, 28, 63);
    pdf.rect(0, 0, width, 38, 'F');
    pdf.setFillColor(36, 83, 145);
    pdf.rect(0, 36, width, 2, 'F');
    try { pdf.addImage(logo, logoFormat, margin, 6, 25, 25, undefined, 'FAST'); } catch (error) {
      console.warn('ISS logo could not be embedded; text branding remains visible.', error);
    }
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('INTEGRATED STUDY SOLUTIONS', margin + 31, 14);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('Fides, Veritas, Ingenium', margin + 31, 20);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    const titleLines = pdf.splitTextToSize(clean(exam.title) || 'Examination Paper', width - margin * 2 - 31) as string[];
    pdf.text(titleLines.slice(0, 2), margin + 31, 28);
    y = 46;
  };

  const drawFooter = () => {
    pdf.setDrawColor(215, 222, 232);
    pdf.line(margin, height - 14, width - margin, height - 14);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(100, 116, 139);
    pdf.text('INTEGRATED STUDY SOLUTIONS  |  OFFICIAL EXAMINATION PAPER', margin, height - 9);
    pdf.text(`Page ${page}`, width - margin, height - 9, { align: 'right' });
  };

  const newPage = () => {
    drawFooter();
    pdf.addPage();
    page += 1;
    drawHeader();
  };
  const ensure = (needed: number) => {
    if (y + needed > maxY) newPage();
  };
  const write = (value: unknown, x = margin, maxWidth = contentWidth, fontSize = 9.5, bold = false, lineHeight = 4.6) => {
    const text = clean(value);
    if (!text) return;
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    pdf.setTextColor(30, 41, 59);
    const lines = pdf.splitTextToSize(text, maxWidth) as string[];
    ensure(lines.length * lineHeight + 1);
    pdf.text(lines, x, y);
    y += lines.length * lineHeight + 1.2;
  };
  const sectionLabel = (label: string) => {
    ensure(9);
    pdf.setFillColor(239, 244, 250);
    pdf.roundedRect(margin, y - 4, contentWidth, 7, 1.5, 1.5, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(31, 59, 99);
    pdf.text(label.toUpperCase(), margin + 3, y + 0.5);
    y += 8;
  };
  const answerLines = (count: number, indent = 4) => {
    const lineX = margin + indent;
    const lineEnd = width - margin;
    for (let i = 0; i < count; i++) {
      ensure(6.2);
      pdf.setDrawColor(190, 201, 216);
      pdf.setLineWidth(0.22);
      pdf.line(lineX, y + 3, lineEnd, y + 3);
      y += 6.2;
    }
  };

  drawHeader();

  // Examination information panel
  pdf.setFillColor(246, 248, 251);
  pdf.roundedRect(margin, y, contentWidth, 18, 2, 2, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(71, 85, 105);
  pdf.text('SUBJECT', margin + 4, y + 5);
  pdf.text('DURATION', margin + 69, y + 5);
  pdf.text('TOTAL MARKS', margin + 133, y + 5);
  pdf.setFontSize(10);
  pdf.setTextColor(15, 28, 63);
  pdf.text(clean(exam.subject) || '—', margin + 4, y + 12);
  pdf.text(`${Number(exam.durationMinutes) || 0} minutes`, margin + 69, y + 12);
  pdf.text(`${Number(exam.totalMarks) || 0}`, margin + 133, y + 12);
  y += 24;

  sectionLabel('Candidate information');
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(51, 65, 85);
  pdf.text('Student Name:', margin, y);
  pdf.line(margin + 25, y + 1, margin + 104, y + 1);
  pdf.text('Roll No.:', margin + 111, y);
  pdf.line(margin + 128, y + 1, width - margin, y + 1);
  y += 9;
  pdf.text('Class / Batch:', margin, y);
  pdf.line(margin + 27, y + 1, margin + 104, y + 1);
  pdf.text('Date:', margin + 111, y);
  pdf.line(margin + 123, y + 1, width - margin, y + 1);
  y += 10;

  sectionLabel('General instructions');
  write('1. Read all questions carefully before answering.', margin + 2, contentWidth - 4, 8.5, false, 4);
  write('2. Attempt all questions unless a question states otherwise. The marks for each question are shown alongside it.', margin + 2, contentWidth - 4, 8.5, false, 4);
  write('3. Write clearly and show all necessary steps, calculations and labelled diagrams where required.', margin + 2, contentWidth - 4, 8.5, false, 4);
  write('4. Do not write in the margins. Use additional sheets only with the invigilator’s permission.', margin + 2, contentWidth - 4, 8.5, false, 4);
  y += 2;

  sectionLabel('Question paper');
  for (const [index, question] of questions.entries()) {
    ensure(18);
    y += 2;
    pdf.setFillColor(15, 28, 63);
    pdf.roundedRect(margin, y - 4, 13, 7, 1.2, 1.2, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.text(String(index + 1), margin + 6.5, y + 0.7, { align: 'center' });
    pdf.setTextColor(31, 41, 55);
    pdf.setFontSize(9);
    pdf.text(`[${Number(question.marks) || 0} marks]`, width - margin, y + 0.7, { align: 'right' });
    y += 6;
    write(question.prompt, margin + 3, contentWidth - 6, 10, true, 4.8);
    if (question.instructions) write(question.instructions, margin + 3, contentWidth - 6, 8.3, false, 4.1);

    if (question.imageUrl) {
      try {
        const imageData = await getBase64ImageFromUrl(question.imageUrl);
        if (imageData) {
          ensure(58);
          const format = imageData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
          const props = pdf.getImageProperties(imageData);
          const maxW = contentWidth - 12;
          const maxH = 50;
          const scale = Math.min(maxW / props.width, maxH / props.height);
          const imgW = props.width * scale;
          const imgH = props.height * scale;
          pdf.addImage(imageData, format, margin + 6, y, imgW, imgH, undefined, 'FAST');
          y += imgH + 5;
        } else {
          write('[Question image unavailable]', margin + 5, contentWidth - 10, 8, false);
        }
      } catch {
        write('[Question image unavailable]', margin + 5, contentWidth - 10, 8, false);
      }
    }

    if (question.type === 'MCQ') {
      (question.options || []).forEach((option, optionIndex) => {
        write(`(${String.fromCharCode(65 + optionIndex)})  ${option}`, margin + 7, contentWidth - 10, 9, false, 4.4);
      });
      y += 2;
    } else if (question.type === 'STRUCTURED' && question.parts?.length) {
      question.parts.forEach(part => {
        write(`${part.label}. [${part.marks} marks] ${part.prompt}`, margin + 5, contentWidth - 9, 9, true, 4.5);
        const lines = Math.max(1, Math.min(50, Number(part.answerLines || 3)));
        answerLines(lines, 9);
        y += 2;
      });
    } else {
      if (question.type === 'DIAGRAM_LABEL') write('Label the diagram clearly.', margin + 5, contentWidth - 10, 8.5, false);
      if (question.type === 'DRAWING') write('Draw your answer in the space provided. Add clear labels where appropriate.', margin + 5, contentWidth - 10, 8.5, false);
      const lines = Math.max(1, Math.min(100, Number(question.answerLines || (question.type === 'LONG_ANSWER' || question.type === 'DRAWING' ? 14 : 5))));
      answerLines(lines, 7);
    }
    y += 5;
  }

  ensure(13);
  y += 2;
  pdf.setDrawColor(160, 174, 192);
  pdf.line(margin, y, width - margin, y);
  y += 7;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(71, 85, 105);
  pdf.text('END OF QUESTION PAPER', width / 2, y, { align: 'center' });

  drawFooter();
  const filename = `${clean(exam.title).replace(/[^a-zA-Z0-9-_]+/g, '_') || 'ISS_Paper'}_Version_${exam.publishedVersion || 1}.pdf`;
  pdf.save(filename);
}
