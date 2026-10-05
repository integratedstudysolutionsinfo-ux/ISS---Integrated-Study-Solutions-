import express from 'express';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import os from 'os';
import dotenv from 'dotenv';
import { adminDb } from './firebaseAdmin.js';

dotenv.config();

const router = express.Router();

/**
 * ----------------------------------------------------------------------------
 * 1. Nodemailer Transporter Configuration (Gmail)
 * ----------------------------------------------------------------------------
 */
const getEmailCredentials = () => {
  const emailUser = process.env.EMAIL_USER || 'integratedstudysolutionsinfo@gmail.com';
  const rawPass = process.env.EMAIL_PASS || 'hogsvevznduituyn';
  const emailPass = rawPass.replace(/\s+/g, ''); // Strip any spaces from the 16-char app password

  return { emailUser, emailPass };
};

export const createTransporter = () => {
  const { emailUser, emailPass } = getEmailCredentials();

  return nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: emailUser,
      pass: emailPass,
    },
  });
};

/**
 * Helper: Email Format Validation
 */
const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === 'string' && re.test(email.trim().toLowerCase());
};

/**
 * ----------------------------------------------------------------------------
 * 2. PDF Generation Logic (PDFKit)
 * ----------------------------------------------------------------------------
 * Generates an institutional monthly newsletter PDF publication.
 *
 * @param {Object} data - { title?, updates: string | string[], events: string | string[], monthYear? }
 * @returns {Promise<string>} - Resolves with the absolute path of the generated PDF
 */
export const generateMonthlyPDF = (data = {}) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 45,
        info: {
          Title: data.title || 'Integrated Study Solutions — Monthly Gazette & Newsletter',
          Author: 'INTEGRATED STUDY SOLUTIONS (ISS ACADEMY)',
        },
      });

      const fileName = `newsletter_${Date.now()}_${Math.random().toString(36).substring(7)}.pdf`;
      const tempFilePath = path.join(os.tmpdir(), fileName);
      const writeStream = fs.createWriteStream(tempFilePath);

      doc.pipe(writeStream);

      const currentDate = data.monthYear || new Date().toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });

      // --- Header Banner (Navy #0f172a with Amber Stripe) ---
      doc
        .rect(0, 0, doc.page.width, 105)
        .fill('#0f1c3f');

      doc
        .rect(0, 105, doc.page.width, 3)
        .fill('#f59e0b');

      doc
        .fontSize(18)
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .text(data.title || 'INTEGRATED STUDY SOLUTIONS (ISS)', 45, 32, {
          align: 'left',
        });

      doc
        .fontSize(10)
        .fillColor('#f59e0b')
        .font('Helvetica-Oblique')
        .text('Fides, Veritas, Ingenium • Monthly Academic Gazette & Newsletter', 45, 56);

      doc
        .fontSize(9)
        .fillColor('#cbd5e1')
        .font('Helvetica')
        .text(`EDITION: ${currentDate.toUpperCase()} | MAIN CAMPUS: CHARSADDA | HELPLINE: +92 300 5491203`, 45, 75);

      doc.moveDown(4.5);

      // --- Section 1: Latest Academy Updates ---
      doc
        .fontSize(14)
        .fillColor('#0f1c3f')
        .font('Helvetica-Bold')
        .text('📢 Latest Academy Updates & Milestones', 45, 135);

      doc
        .moveTo(45, 155)
        .lineTo(550, 155)
        .strokeColor('#e2e8f0')
        .lineWidth(1.5)
        .stroke();

      const defaultUpdates = [
        'Curriculum Architecture: Upgraded test series problem sets and digital smart-board concept workshops launched for MDCAT, Cadet College, and Tuition batches.',
        'High-Scorers Spotlight: Congratulations to our recent students who secured top positions across KPK Board and cadet entrance examinations.',
        'Study Kit Distribution: Official 4-Volume Study Guides, chapter-wise formula summaries, and mind-maps are now available at the administrative desk.',
        'Merit Scholarship Openings: Applications for up to 50% academic merit fee waivers are currently being evaluated for the upcoming term.',
      ];

      const rawUpdates = data.updates || defaultUpdates;
      const updatesList = Array.isArray(rawUpdates) ? rawUpdates : [rawUpdates];

      let currentY = 170;
      doc.font('Helvetica').fontSize(10).fillColor('#334155');

      updatesList.forEach((updateText) => {
        doc.fillColor('#0284c7').text('•', 45, currentY);
        doc.fillColor('#334155').text(updateText, 60, currentY, {
          width: 490,
          align: 'justify',
          lineGap: 4,
        });
        currentY = doc.y + 10;
      });

      // --- Section 2: Upcoming Events & Schedules ---
      currentY += 10;
      doc
        .fontSize(14)
        .fillColor('#0f1c3f')
        .font('Helvetica-Bold')
        .text('🗓️ Upcoming Grand Mock Exams & Key Events', 45, currentY);

      currentY += 20;
      doc
        .moveTo(45, currentY)
        .lineTo(550, currentY)
        .strokeColor('#e2e8f0')
        .lineWidth(1.5)
        .stroke();

      currentY += 15;

      const defaultEvents = [
        'Weekly Grand Mock Examination: Sunday (09:00 AM - 12:30 PM) structured on official board & entrance testing criteria.',
        'Subject Masterclass & Doubt-Clearing Clinic: Wednesday (04:00 PM - 06:30 PM) with senior faculty examiners.',
        'Parent-Teacher Academic Review Meeting: Last Saturday of the month. Progress reports & biometric attendance cards will be presented.',
      ];

      const rawEvents = data.events || defaultEvents;
      const eventsList = Array.isArray(rawEvents) ? rawEvents : [rawEvents];

      doc.font('Helvetica').fontSize(10).fillColor('#334155');

      eventsList.forEach((eventText) => {
        doc.fillColor('#f59e0b').text('★', 45, currentY);
        doc.fillColor('#334155').text(eventText, 60, currentY, {
          width: 490,
          align: 'justify',
          lineGap: 4,
        });
        currentY = doc.y + 10;
      });

      // --- Footer ---
      const footerY = doc.page.height - 65;
      doc
        .moveTo(45, footerY - 10)
        .lineTo(550, footerY - 10)
        .strokeColor('#cbd5e1')
        .lineWidth(0.8)
        .stroke();

      doc
        .fontSize(8)
        .fillColor('#64748b')
        .font('Helvetica')
        .text('INTEGRATED STUDY SOLUTIONS (ISS) • Yousaf Plaza Mardan Road Charsadda • +92 300 5491203', 45, footerY, {
          align: 'center',
          width: 505,
        });
      doc
        .fontSize(7.5)
        .fillColor('#94a3b8')
        .text('Official Website: issacademy.edu.pk | Email: integratedstudysolutionsinfo@gmail.com', 45, footerY + 12, {
          align: 'center',
          width: 505,
        });

      doc.end();

      writeStream.on('finish', () => {
        resolve(tempFilePath);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
};

/**
 * ----------------------------------------------------------------------------
 * 3. Subscription Endpoint: POST /api/newsletter/subscribe
 * ----------------------------------------------------------------------------
 */
router.post('/subscribe', async (req, res) => {
  const { email } = req.body || {};

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { emailUser } = getEmailCredentials();

  try {
    // 1. Save to Firestore (collection: "subscribers")
    if (adminDb) {
      const subscriberRef = adminDb.collection('subscribers').doc(normalizedEmail);
      const docSnap = await subscriberRef.get();

      if (docSnap.exists && docSnap.data().status === 'active') {
        return res.status(200).json({
          success: true,
          message: 'You are already subscribed to the ISS Academy newsletter!',
          alreadySubscribed: true,
        });
      }

      await subscriberRef.set(
        {
          email: normalizedEmail,
          status: 'active',
          subscribedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    }

    // 2. Dispatch Welcome Email via Nodemailer
    const transporter = createTransporter();

    const mailOptions = {
      from: `"Integrated Study Solutions (ISS)" <${emailUser}>`,
      to: normalizedEmail,
      subject: '🎉 Welcome to the ISS Academy Monthly Newsletter!',
      text: `Dear Student / Parent,\n\nThank you for subscribing to Integrated Study Solutions (ISS Academy) Monthly Newsletter! You will receive our monthly PDF gazette with syllabus updates, test schedules, and student spotlights.\n\nWarm regards,\nISS Academic Secretariat\nCharsadda, KPK\n+92 300 5491203`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <div style="background: #0f1c3f; padding: 24px; text-align: center; color: #ffffff; border-bottom: 4px solid #f59e0b;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.5px;">INTEGRATED STUDY SOLUTIONS (ISS)</h1>
            <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 12px; font-style: italic;">Fides, Veritas, Ingenium • Charsadda, KPK</p>
          </div>
          <div style="padding: 28px 24px; color: #334155; line-height: 1.6; font-size: 14px;">
            <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 0;">Welcome aboard! 🎉</p>
            <p>Thank you for subscribing to our official newsletter. You are now registered to receive our curated monthly PDF gazettes, high-yield examination tips, grand test series schedules, and merit scholarship alerts.</p>
            <div style="background: #f8fafc; border-left: 4px solid #f59e0b; padding: 14px 16px; margin: 20px 0; border-radius: 6px;">
              <p style="margin: 0; font-size: 13px; color: #0f172a; font-weight: bold;">What you will receive every month:</p>
              <ul style="margin: 8px 0 0 0; padding-left: 20px; font-size: 13px; color: #475569;">
                <li>Official Monthly PDF Newsletter attachment</li>
                <li>MDCAT, Cadet College &amp; Commission exam alerts</li>
                <li>Exclusive faculty study techniques and model answer keys</li>
              </ul>
            </div>
            <p>If you have any questions, feel free to contact us at <strong>+92 300 5491203</strong> or visit our campus office at Yousaf Plaza, Mardan Road, Charsadda.</p>
            <p style="margin-bottom: 0;">Warm regards,<br><strong>Directorate of Admissions &amp; Academics</strong><br>Integrated Study Solutions</p>
          </div>
          <div style="background: #f1f5f9; padding: 14px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            You received this email because ${normalizedEmail} subscribed to updates from Integrated Study Solutions.
          </div>
        </div>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
    } catch (mailErr) {
      console.warn('Welcome email delivery note:', mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Thank you for subscribing! Check your inbox for a welcome email.',
    });
  } catch (error) {
    console.error('Newsletter subscribe error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to complete subscription. Please try again later.',
      error: error.message,
    });
  }
});

/**
 * ----------------------------------------------------------------------------
 * 4. Dispatch Endpoint: POST /api/newsletter/send
 * ----------------------------------------------------------------------------
 */
router.post('/send', async (req, res) => {
  const { customTitle, updates, events } = req.body || {};
  let tempPdfPath = null;
  const { emailUser } = getEmailCredentials();

  try {
    // 1. Fetch all active subscriber emails
    let recipientEmails = [];

    if (adminDb) {
      const snap = await adminDb.collection('subscribers').where('status', '==', 'active').get();
      if (!snap.empty) {
        recipientEmails = snap.docs.map((doc) => doc.data().email).filter(Boolean);
      }
    }

    if (recipientEmails.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No active subscribers found to send newsletter to.',
      });
    }

    // 2. Generate PDF Newsletter
    tempPdfPath = await generateMonthlyPDF({
      title: customTitle || 'INTEGRATED STUDY SOLUTIONS (ISS) — Monthly Gazette',
      updates,
      events,
    });

    // 3. Dispatch Emails with PDF Attachment
    const transporter = createTransporter();
    const monthName = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const mailOptions = {
      from: `"Integrated Study Solutions" <${emailUser}>`,
      bcc: recipientEmails,
      subject: `📰 ISS Academy Monthly Gazette & Newsletter – ${monthName}`,
      text: `Dear Student & Parent,\n\nPlease find attached the official Integrated Study Solutions Monthly Newsletter for ${monthName}.\n\nBest regards,\nISS Academic Secretariat\nCharsadda, KPK\n+92 300 5491203`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
          <div style="background: #0f1c3f; padding: 24px; text-align: center; color: #ffffff; border-bottom: 4px solid #f59e0b;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 800;">INTEGRATED STUDY SOLUTIONS (ISS)</h1>
            <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 12px; font-style: italic;">Monthly Academic Gazette • ${monthName}</p>
          </div>
          <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
            <p>Dear Student &amp; Parent,</p>
            <p>We are delighted to share the official <strong>ISS Monthly Gazette &amp; Newsletter for ${monthName}</strong>. The complete high-resolution PDF publication is attached to this email.</p>
            <p>Highlights inside this edition:</p>
            <ul style="color: #475569; font-size: 13px;">
              <li>Key academic announcements, tests, and faculty updates</li>
              <li>Upcoming grand mock examinations &amp; doubt clinic timings</li>
              <li>Student achievements and curriculum milestones</li>
            </ul>
            <p>We wish you an inspired and focused month of learning.</p>
            <p style="margin-bottom: 0;">Warm regards,<br><strong>Academic Secretariat</strong><br>Integrated Study Solutions (ISS Academy)<br>Charsadda, KPK</p>
          </div>
        </div>
      `,
      attachments: [
        {
          filename: `ISS_Academy_Newsletter_${monthName.replace(/\s+/g, '_')}.pdf`,
          path: tempPdfPath,
          contentType: 'application/pdf',
        },
      ],
    };

    await transporter.sendMail(mailOptions);

    // 4. Delete temporary PDF file
    if (tempPdfPath && fs.existsSync(tempPdfPath)) {
      try {
        fs.unlinkSync(tempPdfPath);
      } catch (cleanErr) {
        console.warn('Could not delete temp PDF:', cleanErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: `Newsletter successfully dispatched to ${recipientEmails.length} subscriber(s).`,
      recipientCount: recipientEmails.length,
    });
  } catch (error) {
    if (tempPdfPath && fs.existsSync(tempPdfPath)) {
      try {
        fs.unlinkSync(tempPdfPath);
      } catch (e) {}
    }

    console.error('Newsletter dispatch error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to dispatch newsletter.',
      error: error.message,
    });
  }
});

/**
 * ----------------------------------------------------------------------------
 * 5. Subscribers List Endpoint: GET /api/newsletter/subscribers
 * ----------------------------------------------------------------------------
 */
router.get('/subscribers', async (req, res) => {
  try {
    if (!adminDb) {
      return res.status(200).json({ subscribers: [] });
    }
    const snap = await adminDb.collection('subscribers').get();
    const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    return res.status(200).json({ subscribers: list });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
