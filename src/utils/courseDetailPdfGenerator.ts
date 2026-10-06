import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { CoachingProgram, Course, FeeItem, SubjectCurriculum, CourseBook, AcademySettings, getPaymentFrequencyMeta } from '../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { getBase64ImageFromUrl } from './studentDossierPdfGenerator';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

interface CoursePdfData {
  program?: CoachingProgram | null;
  legacyCourse?: Course | null;
  feeItems: FeeItem[];
  feeNotes: string;
  subjects: SubjectCurriculum[];
  books: CourseBook[];
  eligibilityCriteria: string[];
  learningOutcomes: string[];
  pedagogyMethodology: string[];
  classScheduleDetails: string;
  certificateAwarded: string;
}

export async function generateCourseDetailPdf(data: CoursePdfData): Promise<void> {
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
  let academy: AcademySettings = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings for course PDF:', e);
  }

  // 2. Fetch Academy Logo as Base64
  const logoUrl = academy.logoUrl || 'https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png';
  let logoBase64: string | null = null;
  try {
    logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;
  } catch (e) {
    logoBase64 = ISS_LOGO_BASE64;
  }

  const title = data.program?.title || data.legacyCourse?.title || data.legacyCourse?.name || 'Academic Program';
  const category = data.program?.categoryName || data.legacyCourse?.category || 'Coaching Program';
  const duration = data.program?.duration || data.legacyCourse?.duration || 'Flexible Duration';
  const paymentFreq = data.program?.paymentFrequency || (data.legacyCourse as any)?.paymentFrequency || 'total-course';
  const freqMeta = getPaymentFrequencyMeta(paymentFreq);
  const totalAmount = data.program?.totalFee ?? (typeof data.legacyCourse?.fee === 'number' ? data.legacyCourse.fee : 35000);
  const feeDisplay = `PKR ${totalAmount.toLocaleString()}`;

  // 3. Draw Header Banner (Rich Navy Blue: RGB 15, 28, 63)
  doc.setFillColor(15, 28, 63);
  doc.rect(0, 0, pageWidth, 36, 'F');

  // Amber Accent Line at Bottom of Header Banner
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 36, pageWidth, 1.5, 'F');

  let currentY = 5;

  // Draw Logo
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, currentY + 1, 24, 24);
    } catch (e) {
      console.warn('Error embedding logo:', e);
    }
  }

  const textStartX = logoBase64 ? margin + 27 : margin;

  // Academy Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)', textStartX, currentY + 6);

  // Tagline
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(245, 158, 11); // Amber
  doc.text(academy.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium', textStartX, currentY + 11);

  // Address & Contacts
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Address: ${academy.address || 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda'}`, textStartX, currentY + 16);
  doc.text(`Helpline: ${academy.phone || '+92 300 5491203'}  |  WhatsApp: ${academy.whatsapp || '+923005491203'}  |  Email: ${academy.email || 'integratedstudysolutionsinfo@gmail.com'}`, textStartX, currentY + 21);

  // Right Header Badge: Official Prospectus
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(245, 158, 11);
  doc.text('OFFICIAL CURRICULUM BLUEPRINT', pageWidth - margin, currentY + 6, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(203, 213, 225);
  const refNo = `ISS-PROS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  doc.text(`Ref: ${refNo}`, pageWidth - margin, currentY + 11, { align: 'right' });
  doc.text(`Date: ${new Date().toLocaleDateString('en-GB')}`, pageWidth - margin, currentY + 16, { align: 'right' });

  currentY = 43;

  // 4. Program Title & Highlight Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, currentY, contentWidth, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(title, margin + 4, currentY + 6);

  // Badges Strip inside Program Card
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  
  const descLines = doc.splitTextToSize(data.program?.description || data.legacyCourse?.description || 'Comprehensive test preparation and academic coaching program.', contentWidth - 8);
  doc.text(descLines.slice(0, 1), margin + 4, currentY + 11);

  // Key Spec Pills
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Category: `, margin + 4, currentY + 19);
  doc.setFont('helvetica', 'normal');
  doc.text(category, margin + 18, currentY + 19);

  doc.setFont('helvetica', 'bold');
  doc.text(`Duration: `, margin + 55, currentY + 19);
  doc.setFont('helvetica', 'normal');
  doc.text(duration, margin + 68, currentY + 19);

  doc.setFont('helvetica', 'bold');
  doc.text(`Billing: `, margin + 105, currentY + 19);
  doc.setFont('helvetica', 'normal');
  doc.text(`${freqMeta.label} (${freqMeta.periodText})`, margin + 116, currentY + 19);

  doc.setFont('helvetica', 'bold');
  doc.text(`Total: `, margin + 148, currentY + 19);
  doc.setTextColor(15, 28, 63);
  doc.text(`${feeDisplay} ${freqMeta.key !== 'total-course' ? freqMeta.suffix : ''}`, margin + 158, currentY + 19);

  currentY += 28;

  // 5. Section 1: Itemized Fee Structure Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 28, 63);
  doc.text('1. ITEMIZED FEE STRUCTURE & FINANCIAL TERMS', margin, currentY);

  currentY += 2;

  const feeTableData = data.feeItems.map(item => [
    item.title + (item.description ? `\n${item.description}` : ''),
    item.periodicity || (paymentFreq === 'total-course' ? 'one-time' : paymentFreq),
    item.isOptional ? 'Optional Add-on' : 'Included / Mandatory',
    `PKR ${Number(item.amount).toLocaleString()}`
  ]);

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['Fee Component & Details', 'Billing Cadence', 'Inclusion Status', 'Amount (PKR)']],
    body: feeTableData,
    foot: [['Total Program Investment (' + freqMeta.label + ')', '', '', feeDisplay + (freqMeta.key !== 'total-course' ? ' ' + freqMeta.suffix : '')]],
    theme: 'striped',
    headStyles: {
      fillColor: [15, 28, 63],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 80, fontSize: 7 },
      1: { cellWidth: 32, halign: 'center', fontSize: 7 },
      2: { cellWidth: 35, halign: 'center', fontSize: 7, textColor: [4, 120, 87] },
      3: { cellWidth: 35, halign: 'right', fontStyle: 'bold', fontSize: 7.5, textColor: [15, 23, 42] }
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 28, 63],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    styles: {
      cellPadding: 2,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: 'linebreak'
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 3;

  // Financial terms notice box
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(251, 191, 36);
  doc.roundedRect(margin, currentY, contentWidth, 9, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(120, 53, 15);
  doc.text('Financial & Scholarship Policies: ', margin + 3, currentY + 4);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  const noteLines = doc.splitTextToSize(data.feeNotes, contentWidth - 45);
  doc.text(noteLines[0] || '', margin + 44, currentY + 4);
  if (noteLines[1]) doc.text(noteLines[1], margin + 44, currentY + 7.5);

  currentY += 13;

  // 6. Section 2: Curriculum, Subjects & Topics Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 28, 63);
  doc.text('2. SUBJECTS & DETAILED SYLLABUS TOPICS', margin, currentY);

  currentY += 2;

  const curriculumTableData = data.subjects.map((subj, idx) => [
    `${idx + 1}. ${subj.name}${subj.code ? ' [' + subj.code + ']' : ''}\nTotal: ${subj.totalHours || '30 Hours'}`,
    (subj.topics && subj.topics.length > 0) ? subj.topics.join(' • ') : 'Complete board syllabus units'
  ]);

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['Subject Module & Code', 'Topics Covered in Curriculum']],
    body: curriculumTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 50, fontSize: 7, fontStyle: 'bold' },
      1: { cellWidth: 132, fontSize: 6.5, textColor: [51, 65, 85] }
    },
    styles: {
      cellPadding: 2,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: 'linebreak'
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 4;

  // Check page overflow for Prescribed Books & Eligibility
  if (currentY > pageHeight - 55) {
    doc.addPage();
    currentY = 15;
  }

  // 7. Section 3: Prescribed Books & Literature
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 28, 63);
  doc.text('3. PRESCRIBED TEXTBOOKS & ACADEMY STUDY KIT', margin, currentY);

  currentY += 2;

  const booksTableData = data.books.map((b, idx) => [
    `${idx + 1}. ${b.title}`,
    b.authorOrPublisher || 'Author / Publisher',
    b.type || 'Core Textbook',
    b.isProvidedByAcademy ? 'Provided in Student Kit' : 'Reference Library'
  ]);

  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    head: [['Book Title', 'Author / Publisher', 'Category', 'Provision Status']],
    body: booksTableData,
    theme: 'striped',
    headStyles: {
      fillColor: [217, 119, 6],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 72, fontSize: 7, fontStyle: 'bold' },
      1: { cellWidth: 42, fontSize: 6.5 },
      2: { cellWidth: 35, fontSize: 6.5 },
      3: { cellWidth: 33, fontSize: 6.5, textColor: [5, 150, 105], fontStyle: 'bold' }
    },
    styles: {
      cellPadding: 2,
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 4;

  // Check page overflow for Eligibility & Signatures
  if (currentY > pageHeight - 50) {
    doc.addPage();
    currentY = 15;
  }

  // 8. Section 4: Eligibility & Timings 2-Column Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, currentY, contentWidth, 22, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 28, 63);
  doc.text('Admission Prerequisites:', margin + 4, currentY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  const eligLines = data.eligibilityCriteria.map(c => `• ${c}`).join('   ');
  const eligWrapped = doc.splitTextToSize(eligLines, (contentWidth / 2) - 8);
  doc.text(eligWrapped.slice(0, 2), margin + 4, currentY + 9.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 28, 63);
  doc.text('Schedule & Credential Awarded:', margin + (contentWidth / 2) + 2, currentY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Timings: ${data.classScheduleDetails}`, margin + (contentWidth / 2) + 2, currentY + 9.5);
  doc.text(`Credential: ${data.certificateAwarded}`, margin + (contentWidth / 2) + 2, currentY + 13.5);

  currentY += 26;

  // 9. Institutional Signatory & Seal Footer
  const footerY = pageHeight - 20;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY - 2, pageWidth - margin, footerY - 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 28, 63);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS ACADEMY)', margin, footerY + 2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(100, 116, 139);
  doc.text(`Official Campus: ${academy.address || 'Charsadda, Khyber Pakhtunkhwa'} | Helpline: ${academy.phone || '+92 300 5491203'}`, margin, footerY + 6);
  doc.text(`Computer-generated official prospectus for academic session 2026-2027.`, margin, footerY + 10);

  // Signature Block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(15, 23, 42);
  doc.text('Director Admissions & Academics', pageWidth - margin - 40, footerY + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(100, 116, 139);
  doc.text('ISS Academic Secretariat', pageWidth - margin - 40, footerY + 7);

  // Save the PDF
  const filename = `ISS_Academy_${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_Prospectus.pdf`;
  doc.save(filename);
}
