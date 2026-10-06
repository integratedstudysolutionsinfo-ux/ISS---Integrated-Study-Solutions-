import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { EventPassRequest, UpcomingEvent } from '../services/calendarEventService';
import { ISS_LOGO_BASE64 } from '../assets/logoBase64';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../services/db';

export async function generateEventPassPdf(
  pass: EventPassRequest,
  event?: UpcomingEvent
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5' // A5 Size for Event Pass
  });

  const pageWidth = 148;
  const pageHeight = 210;
  const margin = 10;
  const contentWidth = pageWidth - (margin * 2);

  // 1. Fetch Academy Settings
  let academy = DEFAULT_ACADEMY_SETTINGS;
  try {
    const fetched = await getSettings();
    if (fetched) {
      academy = { ...DEFAULT_ACADEMY_SETTINGS, ...fetched };
    }
  } catch (e) {
    console.warn('Using default academy settings:', e);
  }

  // 2. Security QR Code
  let qrDataUrl = '';
  try {
    const qrPayload = JSON.stringify({
      docType: 'INSTITUTIONAL_EVENT_PASS',
      passNo: pass.passNo,
      eventTitle: pass.eventTitle,
      eventDate: pass.eventDate,
      venue: pass.venue,
      studentName: pass.studentName,
      cnic: pass.cnic,
      studentId: pass.studentId,
      status: pass.status,
      verifiedAt: new Date().toISOString()
    });
    qrDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 120,
      color: { dark: '#0f1c3f', light: '#ffffff' }
    });
  } catch (err) {
    console.warn('QR code generation error:', err);
  }

  // 3. Top Header Background (Deep Navy)
  const headerHeight = 28;
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, margin, contentWidth, headerHeight, 'F');

  // Accent Gold Line
  doc.setFillColor(245, 158, 11);
  doc.rect(margin, margin + headerHeight - 1.5, contentWidth, 1.5, 'F');

  // Academy Logo
  if (ISS_LOGO_BASE64) {
    try {
      doc.addImage(ISS_LOGO_BASE64, 'PNG', margin + 3, margin + 3, 22, 22);
    } catch (e) {
      console.warn('Could not draw logo:', e);
    }
  }

  // Academy Title
  doc.setTextColor(255, 215, 0); // Gold
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    (academy.name || 'INTEGRATED STUDY SOLUTIONS (ISS)').toUpperCase(),
    margin + 28,
    margin + 8
  );

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('OFFICIAL INSTITUTIONAL EVENT ENTRY PASS', margin + 28, margin + 14);

  doc.setFontSize(6.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${academy.address || 'Yousaf Plaza, Mardan Road, Charsadda, KP'} • Ph: ${academy.phone || '+92 300 5491203'}`,
    margin + 28,
    margin + 19
  );

  // 4. Pass Number & Status Badge
  let y = margin + headerHeight + 5;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentWidth, 16, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('OFFICIAL PASS NO:', margin + 4, y + 6);
  doc.setTextColor(30, 64, 175);
  doc.setFontSize(10);
  doc.text(pass.passNo, margin + 38, y + 6);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`Issued To: Registered Student (${pass.studentId})`, margin + 4, y + 12);

  // Approved Stamp Box
  doc.setFillColor(16, 185, 129);
  doc.roundedRect(margin + contentWidth - 36, y + 3, 32, 10, 1, 1, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('ENTRY APPROVED', margin + contentWidth - 20, y + 9, { align: 'center' });

  // 5. Event Details Card
  y += 20;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('EVENT DETAILS & TIMINGS', margin + 4, y + 4.2);

  y += 9;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const eventTitleLines = doc.splitTextToSize(pass.eventTitle.toUpperCase(), contentWidth - 8);
  doc.text(eventTitleLines, margin + 4, y);

  y += (eventTitleLines.length * 4) + 2;

  const eventMeta = [
    { label: 'Event Date:', val: pass.eventDate },
    { label: 'Event Time:', val: pass.eventTime },
    { label: 'Venue Location:', val: pass.venue }
  ];

  eventMeta.forEach(meta => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(meta.label, margin + 4, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.text(meta.val, margin + 32, y);
    y += 4.5;
  });

  // 6. Attendee Bio-Data Card
  y += 3;
  doc.setFillColor(238, 242, 246);
  doc.rect(margin, y, contentWidth, 6, 'F');
  doc.setTextColor(10, 30, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('VERIFIED ATTENDEE DATA', margin + 4, y + 4.2);

  y += 8;
  const attendeeMeta = [
    { label: 'Student Name:', val: pass.studentName.toUpperCase() },
    { label: "Father's Name:", val: pass.fatherName.toUpperCase() },
    { label: 'Student ID / Reg:', val: pass.studentId },
    { label: 'CNIC / B-Form:', val: pass.cnic },
    { label: 'Enrolled Program:', val: pass.enrolledProgram || 'Academic Coaching' }
  ];

  attendeeMeta.forEach(meta => {
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(meta.label, margin + 4, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(meta.val, margin + 34, y);
    y += 4.5;
  });

  // 7. Verification QR Code & Entry Rules
  y += 4;
  if (qrDataUrl) {
    try {
      doc.addImage(qrDataUrl, 'PNG', margin + 4, y, 22, 22);
    } catch (e) {
      console.warn('Error adding QR code image:', e);
    }
  }

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  const rules = [
    '• Present this official pass along with student ID card at hall entry.',
    '• Pass is non-transferable and valid only for the named attendee.',
    '• Entry gates close 10 minutes prior to event commencement time.',
    '• Scan QR code at entrance for automated gate validation.'
  ];

  let ruleY = y + 3;
  rules.forEach(rule => {
    doc.text(rule, margin + 30, ruleY);
    ruleY += 3.8;
  });

  // 8. Footer Bar
  doc.setFillColor(10, 30, 60);
  doc.rect(margin, pageHeight - margin - 8, contentWidth, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(6);
  doc.setFont('helvetica', 'bold');
  doc.text(
    `Official Entry Pass Ref: ${pass.passNo} • Verified Student: ${pass.studentId} • www.iss.edu.pk`,
    pageWidth / 2,
    pageHeight - margin - 3,
    { align: 'center' }
  );

  return doc;
}

export async function downloadEventPassPdf(
  pass: EventPassRequest,
  event?: UpcomingEvent
): Promise<void> {
  const doc = await generateEventPassPdf(pass, event);
  doc.save(`Event_Pass_${pass.passNo}.pdf`);
}
