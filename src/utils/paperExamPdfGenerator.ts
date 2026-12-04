import { jsPDF } from 'jspdf';
import { PaperExam, PaperQuestion } from '../services/paperExamService';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';

const clean = (value: string) => String(value || '')
  .replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
  .replace(/[–—]/g, '-').replace(/…/g, '...');

export async function generatePaperExamPdf(exam: PaperExam, questions: PaperQuestion[]): Promise<void> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 16;
  const maxY = height - 17;
  let y = 16;
  let page = 1;

  const header = () => {
    pdf.setFillColor(15, 28, 63);
    pdf.rect(0, 0, width, 34, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text('INTEGRATED STUDY SOLUTIONS', margin, 11);
    pdf.setFontSize(11);
    pdf.text(clean(exam.title), margin, 19, { maxWidth: width - margin * 2 });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text(`Subject: ${clean(exam.subject)} | Duration: ${exam.durationMinutes} minutes | Total: ${exam.totalMarks} marks`, margin, 27);
    pdf.setDrawColor(210, 210, 210);
    pdf.line(margin, 36, width - margin, 36);
    y = 43;
  };
  const footer = () => {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 100, 100);
    pdf.text('ISS - Fides, Veritas, Ingenium', margin, height - 8);
    pdf.text(`Page ${page}`, width - margin, height - 8, { align: 'right' });
  };
  const newPage = () => { footer(); pdf.addPage(); page += 1; header(); };
  const ensure = (needed: number) => { if (y + needed > maxY) newPage(); };
  const write = (text: string, x: number, maxWidth: number, fontSize = 10, bold = false, lineHeight = 4.8) => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    pdf.setTextColor(25, 35, 55);
    const lines = pdf.splitTextToSize(clean(text), maxWidth) as string[];
    ensure(lines.length * lineHeight + 1);
    pdf.text(lines, x, y);
    y += lines.length * lineHeight + 1;
  };

  header();
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(30, 41, 59);
  pdf.text('Student Name: __________________________________________', margin, y);
  pdf.text('Roll No: __________________________', width - margin, y, { align: 'right' });
  y += 8;
  pdf.text('Class / Batch: ___________________________________________', margin, y);
  pdf.text('Date: ____________________________', width - margin, y, { align: 'right' });
  y += 9;
  pdf.setDrawColor(160, 170, 185);
  pdf.line(margin, y, width - margin, y);
  y += 7;
  write('Instructions: Read every question carefully. Show your working where required. Use additional sheets only when permitted by the invigilator.', margin, width - margin * 2, 8, false, 4);

  for (const [index, question] of questions.entries()) {
    const label = `Q${index + 1}. [${question.marks} marks]`;
    ensure(15);
    y += 3;
    write(label, margin, width - margin * 2, 10, true);
    write(question.prompt, margin + 3, width - margin * 2 - 3, 10, true);
    if (question.instructions) write(question.instructions, margin + 3, width - margin * 2 - 3, 8, false);
    if (question.imageUrl) {
      try {
        const imageData = await getBase64ImageFromUrl(question.imageUrl);
        if (imageData) {
          ensure(62);
          const format = imageData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
          pdf.addImage(imageData, format, margin + 4, y, width - margin * 2 - 8, 55, undefined, 'FAST');
          y += 59;
        } else {
          write('[Question image could not be embedded in this PDF]', margin + 4, width - margin * 2 - 8, 8, false);
        }
      } catch {
        write('[Question image could not be embedded in this PDF]', margin + 4, width - margin * 2 - 8, 8, false);
      }
    }
    if (question.type === 'MCQ') {
      (question.options || []).forEach((option, optionIndex) => {
        write(`(${String.fromCharCode(65 + optionIndex)})  ${option}`, margin + 6, width - margin * 2 - 6, 9, false, 4.4);
      });
    } else if (question.type === 'STRUCTURED' && question.parts?.length) {
      question.parts.forEach(part => {
        write(`${part.label}. [${part.marks} marks] ${part.prompt}`, margin + 5, width - margin * 2 - 5, 9, true);
        const lines = Math.max(1, Math.min(50, Number(part.answerLines || 3)));
        for (let i = 0; i < lines; i++) { ensure(6); pdf.setDrawColor(205, 213, 224); pdf.line(margin + 8, y + 3, width - margin, y + 3); y += 6; }
      });
    } else {
      const lines = Math.max(1, Math.min(100, Number(question.answerLines || (question.type === 'LONG_ANSWER' ? 14 : 5))));
      for (let i = 0; i < lines; i++) { ensure(6); pdf.setDrawColor(205, 213, 224); pdf.line(margin + 4, y + 3, width - margin, y + 3); y += 6; }
    }
    y += 4;
  }
  footer();
  const filename = `${clean(exam.title).replace(/[^a-zA-Z0-9-_]+/g, '_') || 'ISS_Paper'}_Version_${exam.publishedVersion || 1}.pdf`;
  pdf.save(filename);
}
