import { jsPDF } from 'jspdf';
import { auth } from '../firebase';
import autoTable from 'jspdf-autotable';
import { StudentProfile } from '../services/studentService';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';
import { calculateStudentAttendanceStats } from '../services/attendanceService';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';

/**
 * Fetches an image URL and converts it to a Base64 data URL
 * Uses browser canvas with image onload and fallback to fetch/FileReader
 */
export async function getBase64ImageFromUrl(imageUrl: string): Promise<string | null> {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image/')) return imageUrl;

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width || 120;
          canvas.height = img.naturalHeight || img.height || 120;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL('image/png');
            resolve(dataURL);
            return;
          }
        } catch (canvasErr) {
          console.warn('Canvas export failed, falling back to fetch blob:', canvasErr);
        }

        // Fallback to fetch blob
        fetchBlob(imageUrl).then(resolve);
      };

      img.onerror = () => {
        fetchBlob(imageUrl).then(resolve);
      };

      img.src = imageUrl;
    } catch {
      fetchBlob(imageUrl).then(resolve);
    }
  });
}

export async function resolveStudentDossierPhoto(student: StudentProfile): Promise<string | null> {
  const raw = String(student.photoBase64 || (student as any).applicationDocuments?.profilePhoto || '');
  if (!raw) return null;
  let asset: any = null;
  try { asset = JSON.parse(raw); } catch { return getBase64ImageFromUrl(raw); }
  if (!asset || asset.provider !== 'cloudinary') return null;
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in again to securely retrieve the candidate photograph.');
  const token = await user.getIdToken();
  const isAssetOwner = asset.ownerUid === user.uid;
  const applicationId = String((student as any).admissionApplicationId || '');
  const sourceCollection = String((student as any).admissionSourceCollection || '');
  const accessReference = applicationId
    ? (sourceCollection === 'applications'
      ? { workspaceApplicationId: applicationId, field: 'profilePhoto' }
      : { applicationId, field: 'photoBase64' })
    : { asset };
  const response = await fetch('/api/cloudinary/access', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(accessReference)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.url) throw new Error(result.error || 'The private candidate photograph could not be retrieved.');
  return getBase64ImageFromUrl(String(result.url));
}

async function fetchBlob(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.warn('Blob fetch failed for image:', url, err);
    return null;
  }
}

/**
 * Generates an official, publication-grade Student Dossier PDF
 */
export async function generateStudentDossierPdf(student: StudentProfile): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  let dossierPhotoDataUrl: string | null = null;
  try { dossierPhotoDataUrl = await resolveStudentDossierPhoto(student); }
  catch (photoError) { console.error('Unable to resolve private dossier photograph:', photoError); }

  // 1. Fetch Dynamic Academy Settings
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings for dossier PDF:', e);
  }

  // 2. Fetch Academy Logo
  const logoUrl = academy.logoUrl || '/isslogo.jpg';
  const logoBase64 = (await getBase64ImageFromUrl(logoUrl)) || ISS_LOGO_BASE64;

  // 3. Draw Header Background Banner (Rich Navy Blue RGB: 15, 28, 63)
  doc.setFillColor(15, 28, 63);
  doc.rect(0, 0, pageWidth, 32, 'F');

  let currentY = 6;

  // Academy Details & White Text
  const headerTextX = logoBase64 ? margin + 24 : margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(academy.name || 'INTEGRATED STUDY SOLUTIONS', headerTextX, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240); // Slate-200
  const addressLine = academy.address || 'Charsadda Road, Near City Center, KP, Pakistan';
  const contactLine = `Phone: ${academy.phone || '+92 300 1234567'} | Email: ${academy.email || 'info@iss.edu.pk'}`;
  doc.text(addressLine, headerTextX, currentY + 13);
  doc.text(contactLine, headerTextX, currentY + 18);

  // Draw Logo on top of dark navy background
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, 'PNG', margin, currentY + 2, 20, 20);
    } catch (e) {
      console.warn('Could not render logo in PDF:', e);
    }
  }

  // Right-aligned Document Title Badge
  doc.setFillColor(245, 158, 11); // Amber-500
  doc.roundedRect(pageWidth - margin - 48, currentY + 3, 48, 8, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42); // Slate-900
  doc.text('OFFICIAL DOSSIER', pageWidth - margin - 45, currentY + 8.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(251, 191, 36); // Amber-400
  doc.text(`ROLL NO: ${student.rollNo || 'N/A'}`, pageWidth - margin, currentY + 18, { align: 'right' });

  currentY += 28;

  // Thin separator rule
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, currentY, pageWidth - margin, currentY);

  currentY += 6;

  // 4. Student Summary Card (Photo + Key Meta)
  
  const cardHeight = 36;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, currentY, contentWidth, cardHeight, 2, 2, 'FD');

  // Student Photo (Base64)
  const photoSize = 28;
  const photoX = margin + 4;
  const photoY = currentY + 4;

  if (dossierPhotoDataUrl) {
    try {
      doc.addImage(dossierPhotoDataUrl, dossierPhotoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG', photoX, photoY, photoSize, photoSize);
      // Border around photo
      doc.setDrawColor(203, 213, 225);
      doc.rect(photoX, photoY, photoSize, photoSize, 'S');
    } catch {
      drawPhotoPlaceholder(doc, photoX, photoY, photoSize, student.fullName);
    }
  } else {
    drawPhotoPlaceholder(doc, photoX, photoY, photoSize, student.fullName);
  }

  // Student Primary Info next to Photo
  const infoX = photoX + photoSize + 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text(student.fullName || 'Student Name', infoX, currentY + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);

  const progText = student.enrolledProgram || student.courseTitle || 'N/A';
  const batchText = student.academicBatch || student.batch || 'N/A';

  doc.text(`Enrolled Program: `, infoX, currentY + 17);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 28, 63);
  doc.text(progText, infoX + 27, currentY + 17);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Academic Batch: `, infoX, currentY + 23);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(batchText, infoX + 26, currentY + 23);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Student ID: ${student.studentId || student.id || 'N/A'}   |   Admission Date: ${student.admissionDate || 'N/A'}`, infoX, currentY + 29);

  currentY += cardHeight + 8;

  // 5. Section A: Personal Information Table
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'A. PERSONAL INFORMATION', colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9.5 } }]],
    body: [
      [
        { content: 'Father / Guardian Name:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.fatherName || student.parentName || 'N/A', styles: { cellWidth: 49 } },
        { content: 'Date of Birth:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.dob || 'N/A', styles: { cellWidth: 49 } },
      ],
      [
        { content: 'Mother Name:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: (student as any).motherName || 'N/A' },
        { content: 'Father Name:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.fatherName || student.parentName || 'N/A' },
      ],
      [
        { content: 'Gender:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.gender || 'N/A' },
        { content: 'CNIC / B-Form No:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.cnic || 'N/A' },
      ],
      [
        { content: 'Blood Group:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.bloodGroup || 'N/A' },
        { content: 'Nationality:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.nationality || 'N/A' },
      ],
      [
        { content: 'Domicile (District):', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.domicile || 'N/A', colSpan: 3 },
      ],
      [
        { content: 'Permanent Address:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.permanentAddress || (student as any).address || 'N/A', colSpan: 3 },
      ],
      [
        { content: 'Current / Postal Address:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.sameAddress ? (student.permanentAddress || (student as any).address || 'Same as Permanent') : (student.currentAddress || student.permanentAddress || (student as any).address || 'N/A'), colSpan: 3 },
      ],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 6;

  // 6. Section B: Academic History Table
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'B. ACADEMIC INFORMATION & RECORD', colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9.5 } }]],
    body: [
      [
        { content: 'Previous School/College:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.previousSchool || (student as any).lastSchool || 'N/A', styles: { cellWidth: 49 } },
        { content: 'Last Examination Passed:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.lastExamPassed || (student as any).lastExam || 'N/A', styles: { cellWidth: 49 } },
      ],
      [
        { content: 'Marks Obtained / Total:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: ((student.obtainedMarks !== undefined && student.obtainedMarks !== null) || (student as any).marksObtained !== undefined) ? `${student.obtainedMarks ?? (student as any).marksObtained} / ${student.totalMarks ?? 'N/A'}` : 'N/A' },
        { content: 'Year of Passing:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.passingYear || (student as any).yearOfPassing || 'N/A' },
      ],
      [
        { content: 'Board / University:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.boardUniversity || 'N/A' },
        { content: 'Assigned Roll Number:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.rollNo || 'N/A', styles: { fontStyle: 'bold', textColor: [15, 28, 63] } },
      ],
      [
        { content: 'Enrolled Coaching Program:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.enrolledProgram || student.courseTitle || 'N/A' },
        { content: 'Designated Batch:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.academicBatch || student.batch || 'N/A' },
      ],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 6;

  // 7. Section C: Guardian & Emergency Contact Table
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'C. GUARDIAN & EMERGENCY CONTACT DETAILS', colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9.5 } }]],
    body: [
      [
        { content: 'Guardian Name:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.guardianName || student.fatherName || student.parentName || 'N/A', styles: { cellWidth: 49 } },
        { content: 'Relation to Student:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.relationToStudent || 'N/A', styles: { cellWidth: 49 } },
      ],
      [
        { content: 'Guardian Phone (WhatsApp):', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.guardianPhone || student.phone || 'N/A' },
        { content: 'Guardian CNIC:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.guardianCnic || 'N/A' },
      ],
      [
        { content: 'Emergency Contact Person:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.emergencyContactName || student.guardianName || 'N/A' },
        { content: 'Emergency Contact Phone:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: student.emergencyContactPhone || student.guardianPhone || 'N/A' },
      ],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  currentY = (doc as any).lastAutoTable.finalY + 6;

  // 8. Section D: Account & Portal Information
  autoTable(doc, {
    startY: currentY,
    margin: { left: margin, right: margin },
    theme: 'grid',
    head: [[{ content: 'D. STUDENT PORTAL CREDENTIALS & ACCOUNT', colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9.5 } }]],
    body: [
      [
        { content: 'Portal Login Email:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: student.email || 'N/A', styles: { cellWidth: 49, fontStyle: 'bold', textColor: [15, 28, 63] } },
        { content: 'Assigned Role:', styles: { fontStyle: 'bold', textColor: [51, 65, 85], cellWidth: 42 } },
        { content: 'Cadet / Enrolled Student', styles: { cellWidth: 49 } },
      ],
      [
        { content: 'Portal Access URL:', styles: { fontStyle: 'bold', textColor: [51, 65, 85] } },
        { content: 'https://iss.edu.pk/login (Student Portal)', colSpan: 3 },
      ],
    ],
    styles: {
      fontSize: 8.5,
      cellPadding: 2.4,
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
  });

  // 9. Complete original admission responses and document checklist.
  const submittedFields = (student as any).admissionApplicationFields || (student as any).applicationFields || {};
  const documents = (student as any).applicationDocuments || {};
  const labels: Record<string,string> = {
    fullName:'Candidate Full Name', studentName:'Candidate Full Name', fatherName:'Father Name',
    motherName:'Mother Name', dateOfBirth:'Date of Birth', dob:'Date of Birth',
    desiredEntryLevel:'Desired Entry Level / Class', gender:'Gender', bloodGroup:'Blood Group',
    cnicBFormNumber:'CNIC / B-Form Number', identityNumber:'Identity Number', nationality:'Nationality',
    domicileProvince:'Domicile Province', domicileDistrict:'Domicile District', domicile:'Domicile',
    lastSchoolName:'Last School Attended', lastClassPassed:'Last Class Passed',
    obtainedMarks:'Obtained Marks', totalMarks:'Total Marks', percentage:'Academic Percentage',
    preferredCadetColleges:'Preferred Cadet Colleges', fatherCnic:'Father CNIC',
    fatherOccupation:'Father Occupation', mobileNumber:'Mobile Number', whatsappNumber:'WhatsApp Number',
    landlineNumber:'Landline Number', emergencyContactNumber:'Emergency Contact Number',
    emergencyContactPersonName:'Emergency Contact Person', residentialAddress:'Residential Address',
    permanentAddress:'Permanent Address', guardianName:'Guardian Name', guardianRelationship:'Guardian Relationship',
    guardianOccupation:'Guardian Occupation', guardianContact:'Guardian Contact', guardianWhatsapp:'Guardian WhatsApp',
    medicalConditions:'Known Medical Conditions', allergies:'Allergies', physicalDisabilities:'Physical Disabilities',
    previousDisciplinaryAction:'Previous Disciplinary Action', previousAttempt:'Previous Attempt',
    previousAttemptDetails:'Previous Attempt Details', undertakingAccepted:'Undertaking Accepted',
    currentClass:'Current Class / Grade', schoolBoardName:'School / Board Name', group:'Group',
    subjects:'Subjects to be coached', preferredBatchTiming:'Preferred Batch Timing',
    targetExam:'Target Examination', otherExam:'Other Examination', email:'Email Address',
    contactNumber:'Candidate Mobile Number', currentAddress:'Current Address',
    hsscResultStatus:'HSSC Result Status', hsscYearOfPassing:'HSSC Year of Passing',
    hsscObtainedMarks:'HSSC Obtained Marks', hsscTotalMarks:'HSSC Total Marks',
    hsscPercentage:'HSSC Percentage', matricObtainedMarks:'Matric Obtained Marks',
    matricTotalMarks:'Matric Total Marks', matricBoardName:'Matric Board Name',
    englishProficiency:'English Proficiency', purpose:'Purpose of Study',
    scholarshipType:'Scholarship Type', monthlyFamilyIncome:'Monthly Family Income',
  };
  const formatValue = (value: any): string => {
    if (value === undefined || value === null || value === '') return 'Not provided';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.map(item => typeof item === 'object' ? JSON.stringify(item) : String(item)).join(' • ');
    if (typeof value === 'object') return Object.entries(value).map(([key, item]) => `${labels[key] || key}: ${formatValue(item)}`).join('; ');
    return String(value);
  };
  const excluded = new Set(['profilePhoto','photoBase64','createdAt','updatedAt','submittedAt','applicantUid','applicantEmail','applicantDisplayName']);
  const applicationRows: any[] = [];
  const seenLabels = new Set<string>();
  Object.entries(submittedFields).forEach(([key, value]) => {
    if (excluded.has(key) || value === undefined || value === null || value === '') return;
    const label = labels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, x => x.toUpperCase());
    if (seenLabels.has(label)) return;
    seenLabels.add(label);
    applicationRows.push([
      { content: label, styles: { fontStyle: 'bold' as const, textColor: [30, 58, 95] } },
      { content: formatValue(value), colSpan: 3 }
    ]);
  });
  const documentLabels: Record<string,string> = {
    profilePhoto:'Candidate Profile Photograph', candidateCnicDoc:'Candidate CNIC / B-Form',
    parentCnicDoc:'Parent / Guardian CNIC', lastExamDmcDoc:'Last Examination DMC',
    slcDoc:'School Leaving Certificate', feeChallanDoc:'Fee Challan', nocEquivalenceDoc:'NOC / Equivalence'
  };
  Object.entries(documents).forEach(([key, value]) => {
    if (typeof value !== 'string' || !value) return;
    const label = documentLabels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, x => x.toUpperCase());
    if (seenLabels.has(label)) return;
    seenLabels.add(label);
    applicationRows.push([
      { content: label, styles: { fontStyle: 'bold' as const, textColor: [30, 58, 95] } },
      { content: 'Document securely retained in the original application record', colSpan: 3 }
    ]);
  });
  if (applicationRows.length) {
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 7,
      margin: { left: margin, right: margin, bottom: 18 },
      theme: 'grid',
      head: [[{ content: `E. ORIGINAL ADMISSION APPLICATION • ${String((student as any).applicationKind || 'SUBMITTED DETAILS').replace(/_/g,' ').toUpperCase()}`, colSpan: 4, styles: { fillColor: [15, 28, 63], textColor: 255, fontStyle: 'bold', fontSize: 9.5, cellPadding: 3 } }]],
      body: applicationRows,
      styles: { fontSize: 8, cellPadding: 2.6, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle' },
      columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold' }, 1: { cellWidth: 'auto' } },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      rowPageBreak: 'avoid',
    });
  }

  // 10. Signatures Block
  const sigY = pageHeight - 28;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  doc.line(margin, sigY, margin + 45, sigY);
  doc.text('Student / Guardian Signature', margin, sigY + 4);

  doc.line(pageWidth - margin - 45, sigY, pageWidth - margin, sigY);
  doc.text('Authorized Academy Registrar', pageWidth - margin - 45, sigY + 4);

  // 11. Footer Note
  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  const footerText = `Generated on ${todayStr} by Integrated Study Solutions ERP • Official Cadet & Entrance Coaching Dossier`;
  doc.text(footerText, pageWidth / 2, pageHeight - 8, { align: 'center' });

  // Download PDF
  const safeName = (student.fullName || 'Student').replace(/[^a-zA-Z0-9]/g, '_');
  const safeRoll = (student.rollNo || 'Dossier').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`Student_Dossier_${safeRoll}_${safeName}.pdf`);
}

function drawPhotoPlaceholder(doc: jsPDF, x: number, y: number, size: number, name: string) {
  doc.setFillColor(241, 245, 249);
  doc.rect(x, y, size, size, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(x, y, size, size, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(100, 116, 139);
  const initial = (name || 'S').charAt(0).toUpperCase();
  doc.text(initial, x + size / 2, y + size / 2 + 5, { align: 'center' });
}


/** Generates a complete application PDF for pending or admitted applicants. */
export async function generateAdmissionApplicationPdf(application: any): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  let y = 18;
  const navy = [18, 42, 76] as [number, number, number];
  const addSection = (title: string, rows: Array<[string, any]>) => {
    if (y > 255) { doc.addPage(); y = 18; }
    doc.setFillColor(...navy);
    doc.roundedRect(margin, y, pageWidth - margin * 2, 8, 1.5, 1.5, 'F');
    doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(9);
    doc.text(title.toUpperCase(), margin + 3, y + 5.5); y += 11;
    autoTable(doc, {
      startY: y,
      head: [['Particular', 'Submitted Information']],
      body: rows.map(([label, value]) => [label, value === undefined || value === null || value === '' ? 'Not provided' : (typeof value === 'string' && /^https:\/\//i.test(value) ? 'Open uploaded file (click to view)' : String(value))]),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.4, overflow: 'linebreak', textColor: [35,45,60] },
      headStyles: { fillColor: [235,241,248], textColor: navy, fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 55, fontStyle: 'bold' }, 1: { cellWidth: pageWidth - margin * 2 - 55 } },
      margin: { left: margin, right: margin },
      didDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 1) {
          const original = rows[data.row.index]?.[1];
          if (typeof original === 'string' && /^https:\/\//i.test(original)) {
            doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, { url: original });
          }
        }
      }
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  };
  doc.setFillColor(...navy); doc.rect(0,0,pageWidth,35,'F');
  doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(17);
  doc.text('INTEGRATED STUDY SOLUTIONS', margin, 15);
  doc.setFontSize(10); doc.text('ADMISSION APPLICATION FORM', margin, 23);
  doc.setFont('helvetica','normal'); doc.setFontSize(8);
  doc.text('Official applicant record · Confidential', margin, 29);
  y = 43;
  doc.setTextColor(...navy); doc.setFont('helvetica','bold'); doc.setFontSize(10);
  doc.text(`Applicant: ${application.fullName || application.name || 'Applicant'}`, margin, y);
  doc.setFont('helvetica','normal'); doc.setFontSize(8);
  doc.text(`Docket: ${application.docketNumber || application.id || 'N/A'}    Status: ${application.status || 'Pending'}`, margin, y+6);
  if (typeof application.photoBase64 === 'string' && /^https:\/\//i.test(application.photoBase64)) {
    try {
      const response = await fetch(application.photoBase64);
      if (!response.ok) throw new Error('Photo fetch failed');
      const blob = await response.blob();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      const format = blob.type.toLowerCase().includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(dataUrl, format, pageWidth - margin - 27, 39, 27, 32);
    } catch (error) {
      console.warn('Could not embed applicant photograph in PDF; download link remains available.', error);
    }
  }
  y += 13;
  addSection('A. Personal Information', [
    ['Full Name', application.fullName || application.name], ['Father Name', application.fatherName],
    ['Father unavailable / deceased', application.fatherUnavailable ? 'Yes' : 'No'], ['Mother Name', application.motherName],
    ['Date of Birth', application.dob], ['CNIC / B-Form', application.cnic], ['Gender', application.gender],
    ['Email', application.email], ['Applicant Phone', application.phone], ['Landline', application.landline],
    ['Father Contact', application.fatherContact], ['Father WhatsApp', application.fatherWhatsApp],
    ['Mother Contact', application.motherContact], ['Mother WhatsApp', application.motherWhatsApp],
    ['Current Address', application.currentAddress], ['Permanent Address', application.permanentAddress]
  ]);
  addSection('B. Academic Information', [
    ['Last / Current School or College', application.lastCurrentSchool || application.previousSchool || application.lastSchool],
    ['Last / Current Class', application.lastCurrentClass || application.lastClassPassed],
    ['Last Exam Percentage', application.lastExamPercentage], ['English Proficiency', application.englishProficiency],
    ['Last Passing Year', application.lastPassingYear], ['Board / University', application.boardUniversity],
    ['Academic Records', Array.isArray(application.academicRecords) ? application.academicRecords.map((r:any)=>`${r.exam}: ${r.obtainedMarks}/${r.totalMarks} (${r.passingYear})`).join('; ') : '']
  ]);
  addSection('C. Program and Guardian Information', [
    ['Program', application.course || application.enrolledProgram], ['Campus / Division', application.campusDivision],
    ['Shift', application.shiftPreference], ['Guardian Name', application.guardianName],
    ['Guardian Relationship', application.relationToStudent], ['Guardian Contact', application.guardianPhone], ['Guardian WhatsApp', application.guardianWhatsApp],
    ['Emergency Contact Name', application.emergencyContactName],
    ['Emergency Relationship', application.emergencyContactRelation], ['Emergency Phone', application.emergencyContactPhone]
  ]);
  addSection('D. Personal and Health Details', [
    ['Social Media Accounts', application.socialMediaAccounts], ['Hobbies', application.hobbies],
    ['Allergies', application.allergies], ['Medical Condition', application.medicalCondition || application.medicalHistory],
    ['Sibling Information', application.siblingInfo], ['Applicant Remarks', application.message]
  ]);
  addSection('E. Uploaded Documents and Additional Form Responses', [
    ['Passport Photograph', application.photoBase64],
    ['Candidate CNIC / B-Form', application.candidateCnicDoc],
    ['Parent / Guardian CNIC', application.parentCnicDoc],
    ['Father CNIC — Front Side', application.fatherCnicFrontDoc || application.dynamicDocuments?.fatherCnicFrontDoc],
    ['Father CNIC — Back Side', application.fatherCnicBackDoc || application.dynamicDocuments?.fatherCnicBackDoc],
    ['Mother CNIC — Front Side', application.motherCnicFrontDoc || application.dynamicDocuments?.motherCnicFrontDoc],
    ['Mother CNIC — Back Side', application.motherCnicBackDoc || application.dynamicDocuments?.motherCnicBackDoc],
    ['Student B-Form / CRC', application.studentBFormDoc || application.dynamicDocuments?.studentBFormDoc],
    ['Last Exam DMC', application.lastExamDmcDoc],
    ['School Leaving Certificate', application.slcDoc],
    ['Fee Challan Receipt', application.feeChallanDoc],
    ['NOC / Equivalence', application.nocEquivalenceDoc],
    ['Other Dynamic Documents', application.dynamicDocuments ? JSON.stringify(application.dynamicDocuments) : ''],
    ['Other Custom Responses', application.customFields ? JSON.stringify(application.customFields) : '']
  ]);
  if (y > 190) { doc.addPage(); y = 18; }
  doc.setFillColor(255,247,225); doc.setDrawColor(220,170,65);
  const undertaking = 'I, Mr. / Miss / Mrs. _____________________________ s/d/w of _____________________________; hereby, solemnly declare that I shall abide by all the rules and statutes of the institute. I understand that by signing this undertaking, I lawfully acknowledge the legitimate right of the institute to discipline my conduct as may be deemed mandatory by the institute for the discharge of better academic and ethical practices. I also acknowledge that the institute reserves the right of my expulsion in case of any mischief that stands contrary to the established code of conduct of the institute. I, hereby, pledge to abstain from using cell phone and smoking at the institute’s premises. I also pledge to comply by the set standards of the operating procedure of the institute. I understand that this undertaking can be used in a competent court of law as evidence if needed.';
  const wrapped = doc.splitTextToSize(undertaking, pageWidth - margin * 2 - 10);
  const boxHeight = Math.min(105, 28 + wrapped.length * 4);
  doc.roundedRect(margin, y, pageWidth - margin*2, boxHeight, 2, 2, 'FD');
  doc.setTextColor(120,75,10); doc.setFont('helvetica','bold'); doc.setFontSize(10);
  doc.text('UNDERTAKING', margin+5, y+8);
  doc.setTextColor(45,45,45); doc.setFont('helvetica','normal'); doc.setFontSize(8);
  doc.text(wrapped, margin+5, y+15);
  y += boxHeight + 8;
  if (y > 260) { doc.addPage(); y = 18; }
  doc.setFont('helvetica','bold'); doc.setFontSize(9);
  doc.text(`Parent / Guardian Acceptance: ${application.parentUndertakingAccepted ? 'READ & ACCEPTED BY PARENT / GUARDIAN' : 'NOT ACCEPTED'}`, margin, y);
  doc.setFont('helvetica','normal'); doc.setFontSize(8);
  doc.text(`Parent / Guardian Name: ${application.parentUndertakingParentName || 'Not provided'}`, margin, y+7);
  doc.text(`Acceptance Date (MM-DD-YYYY): ${application.parentUndertakingDate || 'Not accepted'}`, margin, y+14);
  doc.text('Electronic acceptance is recorded by checkbox and is not a handwritten signature.', margin, y+21);
  doc.setFontSize(7); doc.setTextColor(110,110,110);
  doc.text(`Generated ${new Date().toLocaleString()}`, margin, 287);
  doc.save(`ISS-Admission-${String(application.docketNumber || application.id || 'Application').replace(/[^a-zA-Z0-9_-]/g,'_')}.pdf`);
}
