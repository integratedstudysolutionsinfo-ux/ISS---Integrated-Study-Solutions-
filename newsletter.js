import express from 'express';
import { Resend } from 'resend';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';
import dotenv from 'dotenv';
import { adminDb, adminAuth } from './firebaseAdmin.js';

dotenv.config();

const router = express.Router();

async function requireAdmin(req, res, next) {
  try {
    if (!adminAuth) return res.status(503).json({ success: false, message: 'Authentication service unavailable.' });
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ success: false, message: 'Authentication required.' });
    const decoded = await adminAuth.verifyIdToken(match[1], true);
    const profile = await adminDb?.collection('users').doc(decoded.uid).get();
    const owner = decoded.email_verified === true && ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com']
      .includes(String(decoded.email || '').toLowerCase());
    if (!owner && (decoded.admin !== true || !profile?.exists || profile.data()?.role !== 'admin' || profile.data()?.status === 'suspended')) {
      return res.status(403).json({ success: false, message: 'Administrator access required.' });
    }
    req.authUser = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
  }
}


/**
 * ----------------------------------------------------------------------------
 * 1. Resend API Client Configuration (HTTP-based delivery for Vercel)
 * ----------------------------------------------------------------------------
 */
const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('Newsletter email service is not configured.');
  return new Resend(apiKey);
};

const getSenderEmail = () => {
  return 'Integrated Study Solutions <onboarding@resend.dev>';
};

/**
 * Helper: Email Format Validation
 */
const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === 'string' && re.test(email.trim().toLowerCase());
};

/**
 * Helper: Asynchronously download an image buffer from a URL with timeout
 */
const ALLOWED_NEWSLETTER_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'images.pexels.com',
  'res.cloudinary.com',
  'storage.googleapis.com',
  'firebasestorage.googleapis.com',
  'lh3.googleusercontent.com'
]);

const fetchImageBuffer = (url, redirectCount = 0) => {
  return new Promise((resolve) => {
    if (!url || typeof url !== 'string' || redirectCount > 3) return resolve(null);

    let parsed;
    try {
      parsed = new URL(url);
    } catch (error) {
      return resolve(null);
    }

    // Only fetch HTTPS images from known public image/CDN hosts. This blocks
    // localhost, private-network, metadata-service and arbitrary redirect SSRF.
    if (parsed.protocol !== 'https:' || !ALLOWED_NEWSLETTER_IMAGE_HOSTS.has(parsed.hostname)) {
      return resolve(null);
    }

    try {
      const request = https.get(parsed, { timeout: 4000 }, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          const nextUrl = new URL(response.headers.location, parsed).toString();
          response.resume();
          return fetchImageBuffer(nextUrl, redirectCount + 1).then(resolve);
        }

        if (response.statusCode !== 200 || !String(response.headers['content-type'] || '').toLowerCase().startsWith('image/')) {
          response.resume();
          return resolve(null);
        }

        const chunks = [];
        let totalBytes = 0;
        response.on('data', (chunk) => {
          totalBytes += chunk.length;
          if (totalBytes > 5 * 1024 * 1024) {
            request.destroy();
            resolve(null);
            return;
          }
          chunks.push(chunk);
        });
        response.on('end', () => {
          const buffer = Buffer.concat(chunks);
          resolve(buffer.length > 100 ? buffer : null);
        });
        response.on('error', () => resolve(null));
      });

      request.on('timeout', () => {
        request.destroy();
        resolve(null);
      });
      request.on('error', () => resolve(null));
    } catch (error) {
      resolve(null);
    }
  });
};

/**
 * Helper: Draw a clean running header on inner pages
 */
const drawRunningHeader = (doc, sectionTitle, editionDate) => {
  doc
    .rect(40, 30, doc.page.width - 80, 20)
    .fill('#f8fafc');

  doc
    .fontSize(8)
    .font('Helvetica-Bold')
    .fillColor('#0f1c3f')
    .text(sectionTitle.toUpperCase(), 48, 36, { lineBreak: false });

  doc
    .fontSize(8)
    .font('Helvetica')
    .fillColor('#64748b')
    .text(editionDate.toUpperCase(), doc.page.width - 160, 36, { width: 112, align: 'right' });

  doc
    .moveTo(40, 52)
    .lineTo(doc.page.width - 40, 52)
    .strokeColor('#cbd5e1')
    .lineWidth(0.8)
    .stroke();
};

/**
 * Helper: Draw a clean institutional footer on every page
 */
const drawPageFooter = (doc, pageNum, totalPages = 4) => {
  const footerY = doc.page.height - 45;
  doc
    .moveTo(40, footerY - 8)
    .lineTo(doc.page.width - 40, footerY - 8)
    .strokeColor('#e2e8f0')
    .lineWidth(0.8)
    .stroke();

  doc
    .fontSize(7.5)
    .font('Helvetica')
    .fillColor('#64748b')
    .text('INTEGRATED STUDY SOLUTIONS (ISS) | Yousaf Plaza Mardan Road Charsadda | Helpline: +92 300 5020980 | iss.pk', 40, footerY, {
      width: doc.page.width - 150,
      align: 'left',
    });

  doc
    .fontSize(8)
    .font('Helvetica-Bold')
    .fillColor('#0f1c3f')
    .text(`Page ${pageNum} of ${totalPages}`, doc.page.width - 100, footerY, {
      width: 60,
      align: 'right',
    });
};

/**
 * ----------------------------------------------------------------------------
 * 2. Professional 4-Page PDF Generation Logic (PDFKit)
 * Saves to /tmp/newsletter.pdf for Vercel serverless read-only file system
 * ----------------------------------------------------------------------------
 */
export const generateMonthlyPDF = async (data = {}) => {
  const headerData = data.header || {};
  const articleData = data.featuredArticle || {};
  const directorData = data.directorMessage || {};
  const newsList = Array.isArray(data.campusNews) ? data.campusNews : [];
  const eventsList = Array.isArray(data.upcomingEvents) ? data.upcomingEvents : [];

  const [coverImgBuf, articleImgBuf, directorImgBuf] = await Promise.all([
    fetchImageBuffer(headerData.coverImageUrl),
    fetchImageBuffer(articleData.imageUrl),
    fetchImageBuffer(directorData.imageUrl),
  ]);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        autoFirstPage: true,
        info: {
          Title: headerData.title || 'Integrated Study Solutions — Monthly Academic Gazette',
          Author: 'INTEGRATED STUDY SOLUTIONS (ISS)',
          Subject: 'Monthly Editorial Gazette & Academic Digest',
          Keywords: 'MDCAT, Cadet College, Tuition, Exam Series, Charsadda, KPK',
        },
      });

      const tempFilePath = path.join(os.tmpdir(), 'newsletter.pdf');
      const writeStream = fs.createWriteStream(tempFilePath);

      doc.pipe(writeStream);

      const editionDate = headerData.editionMonth || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const mainTitle = headerData.title || 'INTEGRATED STUDY SOLUTIONS (ISS)';
      const subTitle = headerData.subtitle || 'Fides, Veritas, Ingenium • Monthly Academic Gazette & Review';
      const volumeText = headerData.volume || 'Vol. IV, Issue 10';
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - 80;

      // =========================================================================
      // PAGE 1: COVER PAGE
      // =========================================================================
      doc
        .rect(0, 0, pageWidth, 115)
        .fill('#0f1c3f');

      doc
        .rect(0, 115, pageWidth, 4)
        .fill('#f59e0b');

      doc
        .fontSize(17)
        .font('Helvetica-Bold')
        .fillColor('#ffffff')
        .text(mainTitle, 40, 26, {
          width: contentWidth,
          align: 'center',
          characterSpacing: 0.5,
        });

      doc
        .fontSize(9.5)
        .font('Helvetica-Oblique')
        .fillColor('#f59e0b')
        .text(subTitle, 40, 52, {
          width: contentWidth,
          align: 'center',
        });

      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#94a3b8')
        .text(`${volumeText.toUpperCase()}  •  EDITION: ${editionDate.toUpperCase()}  •  CHARSADDA CAMPUS, KPK`, 40, 78, {
          width: contentWidth,
          align: 'center',
          characterSpacing: 0.8,
        });

      const coverY = 135;
      const coverHeight = 270;

      if (coverImgBuf) {
        try {
          doc.image(coverImgBuf, 40, coverY, {
            width: contentWidth,
            height: coverHeight,
            fit: [contentWidth, coverHeight],
            align: 'center',
          });
          doc
            .rect(40, coverY, contentWidth, coverHeight)
            .strokeColor('#cbd5e1')
            .lineWidth(1)
            .stroke();
        } catch (e) {
          doc
            .rect(40, coverY, contentWidth, coverHeight)
            .fillAndStroke('#1e293b', '#0f172a');
        }
      } else {
        doc
          .rect(40, coverY, contentWidth, coverHeight)
          .fillAndStroke('#0f172a', '#334155');

        doc
          .fontSize(20)
          .font('Helvetica-Bold')
          .fillColor('#ffffff')
          .text('INTEGRATED STUDY SOLUTIONS', 60, coverY + 90, { align: 'center', width: contentWidth - 40 });

        doc
          .fontSize(11)
          .font('Helvetica-Oblique')
          .fillColor('#f59e0b')
          .text('Dedicated to Conceptual Mastery & Entrance Examination Excellence', 60, coverY + 125, { align: 'center', width: contentWidth - 40 });
      }

      const teaserY = coverY + coverHeight + 20;
      doc
        .rect(40, teaserY, contentWidth, 65)
        .fillAndStroke('#f8fafc', '#e2e8f0');

      doc
        .rect(40, teaserY, 5, 65)
        .fill('#0f1c3f');

      doc
        .fontSize(8.5)
        .font('Helvetica-Bold')
        .fillColor('#0284c7')
        .text('LEAD EDITORIAL HIGHLIGHT', 55, teaserY + 10);

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#0f172a')
        .text(articleData.title || 'Mastering Entrance Examinations: Analytical Strategy', 55, teaserY + 24, {
          width: contentWidth - 30,
          ellipsis: true,
        });

      doc
        .fontSize(9)
        .font('Times-Italic')
        .fillColor('#475569')
        .text(`By ${articleData.author || 'Academic Dean'} — Turn to Page 2 for the full in-depth article`, 55, teaserY + 44);

      const tocY = teaserY + 80;
      doc
        .fontSize(10.5)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text('★ INSIDE THIS MONTH\'S EDITION', 40, tocY);

      doc
        .moveTo(40, tocY + 16)
        .lineTo(pageWidth - 40, tocY + 16)
        .strokeColor('#cbd5e1')
        .lineWidth(1)
        .stroke();

      const colWidth = (contentWidth - 15) / 2;
      
      doc
        .rect(40, tocY + 24, colWidth, 75)
        .fillAndStroke('#ffffff', '#e2e8f0');
      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text('PAGE 3: LEADERSHIP & DISPATCHES', 48, tocY + 32);
      doc
        .fontSize(8.5)
        .font('Times-Roman')
        .fillColor('#334155')
        .text(`• Director's Academic Address by Engr. Muhammad Yaseen Khan\n• ${newsList.length} Campus Dispatches & Infrastructure Milestones`, 48, tocY + 48, {
          width: colWidth - 16,
          lineGap: 3,
        });

      doc
        .rect(40 + colWidth + 15, tocY + 24, colWidth, 75)
        .fillAndStroke('#ffffff', '#e2e8f0');
      doc
        .fontSize(9)
        .font('Helvetica-Bold')
        .fillColor('#b45309')
        .text('PAGE 4: EXAM TIMETABLE & EVENTS', 48 + colWidth + 15, tocY + 32);
      doc
        .fontSize(8.5)
        .font('Times-Roman')
        .fillColor('#334155')
        .text(`• Upcoming Grand Mock Examination Timetables\n• Cadet College Mock Interview Clinic & Parent Review Schedules`, 48 + colWidth + 15, tocY + 48, {
          width: colWidth - 16,
          lineGap: 3,
        });

      if (articleData.leadSummary) {
        const quoteY = tocY + 110;
        doc
          .rect(40, quoteY, contentWidth, 42)
          .fillAndStroke('#eff6ff', '#bfdbfe');
        doc
          .fontSize(8.5)
          .font('Times-Italic')
          .fillColor('#1e3a8a')
          .text(`"${articleData.leadSummary}"`, 50, quoteY + 9, {
            width: contentWidth - 20,
            align: 'center',
          });
      }

      drawPageFooter(doc, 1, 4);

      // =========================================================================
      // PAGE 2: FEATURED EDITORIAL ARTICLE
      // =========================================================================
      doc.addPage();
      drawRunningHeader(doc, 'Academic Feature & Research Editorial', editionDate);

      let p2Y = 68;

      doc
        .fontSize(16)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text(articleData.title || 'Mastering Entrance Examinations: Analytical Strategy', 40, p2Y, {
          width: contentWidth,
          lineGap: 3,
        });

      p2Y = doc.y + 6;

      doc
        .fontSize(9.5)
        .font('Helvetica-Oblique')
        .fillColor('#b45309')
        .text(`By ${articleData.author || 'Academic Council'}  |  Published in ${editionDate} Academic Gazette`, 40, p2Y);

      p2Y += 16;
      doc
        .moveTo(40, p2Y)
        .lineTo(pageWidth - 40, p2Y)
        .strokeColor('#e2e8f0')
        .lineWidth(1)
        .stroke();

      p2Y += 14;

      if (articleImgBuf) {
        try {
          const imgH = 155;
          doc.image(articleImgBuf, 40, p2Y, {
            width: contentWidth,
            height: imgH,
            fit: [contentWidth, imgH],
            align: 'center',
          });
          doc
            .rect(40, p2Y, contentWidth, imgH)
            .strokeColor('#cbd5e1')
            .lineWidth(1)
            .stroke();

          p2Y += imgH + 5;

          if (articleData.imageCaption) {
            doc
              .fontSize(7.5)
              .font('Helvetica-Oblique')
              .fillColor('#64748b')
              .text(articleData.imageCaption, 40, p2Y, { width: contentWidth, align: 'center' });
            p2Y += 14;
          }
        } catch (e) {
          p2Y += 5;
        }
      }

      const articleText = articleData.body || 'Entrance examinations across medical, engineering, and cadet military institutions have evolved significantly...';
      const paragraphs = typeof articleText === 'string' ? articleText.split('\n\n').filter(Boolean) : [];

      doc
        .fontSize(10)
        .font('Times-Roman')
        .fillColor('#1e293b');

      paragraphs.forEach((para) => {
        if (p2Y < doc.page.height - 140) {
          doc.text(para.trim(), 40, p2Y, {
            width: contentWidth,
            align: 'justify',
            lineGap: 4,
            indent: 14,
          });
          p2Y = doc.y + 8;
        }
      });

      if (p2Y < doc.page.height - 110) {
        const boxH = 50;
        doc
          .rect(40, p2Y + 4, contentWidth, boxH)
          .fillAndStroke('#f8fafc', '#f59e0b');
        doc
          .rect(40, p2Y + 4, 4, boxH)
          .fill('#f59e0b');

        doc
          .fontSize(8)
          .font('Helvetica-Bold')
          .fillColor('#b45309')
          .text('KEY ACADEMIC TAKEAWAY', 52, p2Y + 11);

        doc
          .fontSize(9)
          .font('Times-Italic')
          .fillColor('#0f172a')
          .text('Daily timed error-log review and targeted formula classification yield a 34% higher retention rate in competitive mock series.', 52, p2Y + 24, {
            width: contentWidth - 24,
          });
      }

      drawPageFooter(doc, 2, 4);

      // =========================================================================
      // PAGE 3: DIRECTOR'S MESSAGE & CAMPUS NEWS
      // =========================================================================
      doc.addPage();
      drawRunningHeader(doc, 'Directorate Address & Campus Dispatches', editionDate);

      let p3Y = 66;

      const dirCardH = 145;
      doc
        .rect(40, p3Y, contentWidth, dirCardH)
        .fillAndStroke('#f8fafc', '#0f1c3f');

      doc
        .rect(40, p3Y, contentWidth, 22)
        .fill('#0f1c3f');

      doc
        .fontSize(9.5)
        .font('Helvetica-Bold')
        .fillColor('#ffffff')
        .text((directorData.title || "Director's Academic Address").toUpperCase(), 50, p3Y + 6);

      const dirContentY = p3Y + 30;
      let textLeft = 50;
      let textWidth = contentWidth - 20;

      if (directorImgBuf) {
        try {
          const imgSize = 75;
          doc.image(directorImgBuf, 50, dirContentY, {
            width: imgSize,
            height: imgSize,
            fit: [imgSize, imgSize],
          });
          doc
            .rect(50, dirContentY, imgSize, imgSize)
            .strokeColor('#f59e0b')
            .lineWidth(2)
            .stroke();

          textLeft = 135;
          textWidth = contentWidth - 105;
        } catch (e) {}
      }

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text(directorData.name || 'Engr. Muhammad Yaseen Khan', textLeft, dirContentY);

      doc
        .fontSize(8)
        .font('Helvetica-Bold')
        .fillColor('#b45309')
        .text((directorData.designation || 'Executive Director & Founder').toUpperCase(), textLeft, dirContentY + 14);

      doc
        .fontSize(9)
        .font('Times-Italic')
        .fillColor('#334155')
        .text(
          `"${directorData.message || 'At Integrated Study Solutions, we believe that academic excellence is a disciplined daily practice...'}"`,
          textLeft,
          dirContentY + 28,
          {
            width: textWidth,
            align: 'justify',
            lineGap: 3,
          }
        );

      p3Y += dirCardH + 18;

      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text('📢 CAMPUS NEWS & ACADEMIC ACHIEVEMENTS', 40, p3Y);

      doc
        .moveTo(40, p3Y + 16)
        .lineTo(pageWidth - 40, p3Y + 16)
        .strokeColor('#cbd5e1')
        .lineWidth(1)
        .stroke();

      p3Y += 24;

      const defaultNews = [
        {
          title: 'High-Speed Computer Based Testing (CBT) Lab Operational',
          category: 'INFRASTRUCTURE',
          body: '50 new digital testing stations installed for MDCAT and NUMS candidates with real-time biometric analysis.',
        },
        {
          title: 'Merit Fee Waiver & Talent Assessment Awards',
          category: 'SCHOLARSHIPS',
          body: 'Over 40 meritorious students received up to 50% tuition waivers for the upcoming academic session.',
        },
        {
          title: 'Senior Faculty Workshop on Elimination Strategies',
          category: 'PEDAGOGY',
          body: 'Departmental heads concluded a 3-day symposium on diagnostic question banks and conceptual shortcuts.',
        },
      ];

      const activeNews = newsList.length > 0 ? newsList : defaultNews;

      activeNews.slice(0, 3).forEach((item) => {
        const itemH = 68;
        doc
          .rect(40, p3Y, contentWidth, itemH)
          .fillAndStroke('#ffffff', '#e2e8f0');

        doc
          .rect(40, p3Y, 4, itemH)
          .fill('#0284c7');

        doc
          .fontSize(7.5)
          .font('Helvetica-Bold')
          .fillColor('#0284c7')
          .text(`[${(item.category || 'ACADEMY UPDATE').toUpperCase()}]`, 52, p3Y + 8);

        doc
          .fontSize(10)
          .font('Helvetica-Bold')
          .fillColor('#0f172a')
          .text(item.title || 'Campus Update', 52, p3Y + 20, {
            width: contentWidth - 24,
            ellipsis: true,
          });

        doc
          .fontSize(8.5)
          .font('Times-Roman')
          .fillColor('#475569')
          .text(item.body || '', 52, p3Y + 36, {
            width: contentWidth - 24,
            align: 'justify',
            lineGap: 2.5,
          });

        p3Y += itemH + 10;
      });

      drawPageFooter(doc, 3, 4);

      // =========================================================================
      // PAGE 4: UPCOMING EVENTS & ACADEMIC CALENDAR
      // =========================================================================
      doc.addPage();
      drawRunningHeader(doc, 'Calendar & Important Examination Dates', editionDate);

      let p4Y = 66;

      doc
        .fontSize(13)
        .font('Helvetica-Bold')
        .fillColor('#0f1c3f')
        .text('🗓️ UPCOMING GRAND MOCK EXAMS & KEY EVENTS', 40, p4Y);

      doc
        .fontSize(9)
        .font('Times-Italic')
        .fillColor('#64748b')
        .text('Mandatory schedules for registered students, board candidates, and parent reviews.', 40, p4Y + 16);

      doc
        .moveTo(40, p4Y + 30)
        .lineTo(pageWidth - 40, p4Y + 30)
        .strokeColor('#cbd5e1')
        .lineWidth(1)
        .stroke();

      p4Y += 40;

      const defaultEvents = [
        {
          title: 'Provincial Grand Mock Test 04 (Full Length PMDC Syllabus)',
          date: 'Sunday, Oct 18, 2026',
          time: '09:00 AM – 12:30 PM',
          location: 'Main Auditorium & Exam Hall A',
          category: 'GRAND MOCK',
          description: 'Full syllabus 200-question paper conducted strictly on official testing criteria with computerized negative marking scoring.',
        },
        {
          title: 'Cadet College Class 7 & 8 Personality Interview Workshop',
          date: 'Wednesday, Oct 21, 2026',
          time: '04:00 PM – 06:30 PM',
          location: 'Cadet Wing Seminar Room',
          category: 'CADET PREP',
          description: 'One-on-one personality grooming, verbal expression drills, and mock interviews with retired military officers.',
        },
        {
          title: 'Quarterly Parent-Teacher Academic Review & Progress Card Handover',
          date: 'Saturday, Oct 31, 2026',
          time: '10:00 AM – 02:00 PM',
          location: 'Academic Secretariat, Yousaf Plaza',
          category: 'PARENT MEET',
          description: 'Personalized evaluation review, attendance card inspection, and individual faculty consultation sessions.',
        },
      ];

      const activeEvents = eventsList.length > 0 ? eventsList : defaultEvents;

      activeEvents.slice(0, 3).forEach((ev) => {
        const cardH = 88;
        doc
          .rect(40, p4Y, contentWidth, cardH)
          .fillAndStroke('#f8fafc', '#cbd5e1');

        doc
          .rect(40, p4Y, 95, cardH)
          .fill('#0f1c3f');

        doc
          .fontSize(7.5)
          .font('Helvetica-Bold')
          .fillColor('#f59e0b')
          .text((ev.category || 'EVENT').toUpperCase(), 44, p4Y + 12, { width: 87, align: 'center' });

        doc
          .fontSize(9)
          .font('Helvetica-Bold')
          .fillColor('#ffffff')
          .text(ev.date || 'Sunday, Oct 18', 44, p4Y + 28, { width: 87, align: 'center' });

        doc
          .fontSize(7)
          .font('Helvetica')
          .fillColor('#cbd5e1')
          .text(ev.time || '09:00 AM', 44, p4Y + 58, { width: 87, align: 'center' });

        const detLeft = 148;
        const detWidth = contentWidth - 118;

        doc
          .fontSize(10.5)
          .font('Helvetica-Bold')
          .fillColor('#0f172a')
          .text(ev.title || 'Academic Event', detLeft, p4Y + 10, { width: detWidth });

        doc
          .fontSize(8)
          .font('Helvetica-Bold')
          .fillColor('#0284c7')
          .text(`📍 Venue: ${ev.location || 'Main Campus'}  |  ⏰ Timing: ${ev.time || '09:00 AM - 12:30 PM'}`, detLeft, p4Y + 28);

        doc
          .fontSize(8.5)
          .font('Times-Roman')
          .fillColor('#475569')
          .text(ev.description || 'Comprehensive review and test simulation conducted by senior examiners.', detLeft, p4Y + 44, {
            width: detWidth,
            align: 'justify',
            lineGap: 2,
          });

        p4Y += cardH + 14;
      });

      const ctaY = p4Y + 10;
      doc
        .rect(40, ctaY, contentWidth, 75)
        .fillAndStroke('#0f1c3f', '#f59e0b');

      doc
        .rect(40, ctaY, contentWidth, 3)
        .fill('#f59e0b');

      doc
        .fontSize(11)
        .font('Helvetica-Bold')
        .fillColor('#f59e0b')
        .text('ADMISSIONS OPEN FOR NEW BATCHES • INTEGRATED STUDY SOLUTIONS (ISS)', 40, ctaY + 12, {
          width: contentWidth,
          align: 'center',
        });

      doc
        .fontSize(8.5)
        .font('Helvetica')
        .fillColor('#ffffff')
        .text('MDCAT & NUMS Test Prep  •  Cadet College Wing (Class 7 & 8)  •  Matric & F.Sc Board Coaching', 40, ctaY + 28, {
          width: contentWidth,
          align: 'center',
        });

      doc
        .fontSize(8)
        .font('Helvetica')
        .fillColor('#cbd5e1')
        .text('Campus Desk: Yousaf Plaza, Mardan Road, Charsadda  |  Helpline: +92 300 5020980  |  Web: iss.pk', 40, ctaY + 46, {
          width: contentWidth,
          align: 'center',
        });

      drawPageFooter(doc, 4, 4);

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
 * Uses Resend API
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
  const resend = getResendClient();
  const fromEmail = getSenderEmail();
  const adminEmail = process.env.ADMIN_EMAIL || 'integratedstudysolutionsinfo@gmail.com';

  try {
    if (adminDb) {
      const subscriberRef = adminDb.collection('subscribers').doc(normalizedEmail);
      const docSnap = await subscriberRef.get();

      if (docSnap.exists && docSnap.data().status === 'active') {
        return res.status(200).json({
          success: true,
          message: 'You are already subscribed to the Integrated Study Solutions newsletter!',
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

    // Resend test domain check: onboarding@resend.dev only allows sending to the account owner email
    const isResendTestSender = fromEmail.includes('onboarding@resend.dev');
    const sendToEmail = (isResendTestSender && normalizedEmail !== adminEmail.toLowerCase()) ? adminEmail.toLowerCase() : normalizedEmail;

    await resend.emails.send({
      from: fromEmail,
      to: [sendToEmail],
      subject: '🎉 Welcome to Integrated Study Solutions Monthly Newsletter!',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <div style="background: #0f1c3f; padding: 24px; text-align: center; color: #ffffff; border-bottom: 4px solid #f59e0b;">
            <h1 style="margin: 0; font-size: 20px; font-weight: 800; letter-spacing: 0.5px;">INTEGRATED STUDY SOLUTIONS (ISS)</h1>
            <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 12px; font-style: italic;">Fides, Veritas, Ingenium • Charsadda, KPK</p>
          </div>
          <div style="padding: 28px 24px; color: #334155; line-height: 1.6; font-size: 14px;">
            <p style="font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 0;">Welcome aboard! 🎉</p>
            <p>Thank you for subscribing to our official newsletter. You are now registered to receive our curated 4-page monthly PDF gazettes, high-yield examination tips, grand test series schedules, and merit scholarship alerts.</p>
            <div style="background: #f8fafc; border-left: 4px solid #f59e0b; padding: 14px 16px; margin: 20px 0; border-radius: 6px;">
              <p style="margin: 0; font-size: 13px; color: #0f172a; font-weight: bold;">What you will receive every month:</p>
              <ul style="margin: 8px 0 0 0; padding-left: 20px; font-size: 13px; color: #475569;">
                <li>Official 4-Page PDF Magazine &amp; Gazette attachment</li>
                <li>MDCAT, Cadet College &amp; Commission exam alerts</li>
                <li>Exclusive faculty study techniques and model answer keys</li>
              </ul>
            </div>
            <p>If you have any questions, feel free to contact us at <strong>+92 300 5020980</strong> or visit our campus office at Yousaf Plaza, Mardan Road, Charsadda.</p>
            <p style="margin-bottom: 0;">Warm regards,<br><strong>Directorate of Admissions &amp; Academics</strong><br>Integrated Study Solutions (ISS)</p>
          </div>
          <div style="background: #f1f5f9; padding: 14px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            You received this email because ${normalizedEmail} subscribed to updates from Integrated Study Solutions.
          </div>
        </div>
      `,
    });

    return res.status(200).json({
      success: true,
      message: 'Thank you for subscribing! Check your inbox for your welcome email.',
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
 * Uses Resend API with PDF attachment from /tmp/newsletter.pdf
 * ----------------------------------------------------------------------------
 */
router.post('/send', requireAdmin, async (req, res) => {
  const payload = req.body || {};
  const { targetEmail } = payload;
  let tempPdfPath = null;
  let resend;
  const fromEmail = getSenderEmail();
  const adminEmail = process.env.ADMIN_EMAIL || 'integratedstudysolutionsinfo@gmail.com';

  try {
    resend = getResendClient();
    let recipientEmails = [];

    if (targetEmail && isValidEmail(targetEmail)) {
      const isResendTestSender = fromEmail.includes('onboarding@resend.dev');
      const inputEmail = targetEmail.trim().toLowerCase();

      // Resend onboarding@resend.dev test domain restriction check
      if (isResendTestSender && inputEmail !== adminEmail.toLowerCase()) {
        console.warn(`Resend test domain restriction: rerouting test email from ${inputEmail} to ${adminEmail}`);
        recipientEmails = [adminEmail.toLowerCase()];
      } else {
        recipientEmails = [inputEmail];
      }
    } else if (adminDb) {
      const snap = await adminDb.collection('subscribers').where('status', '==', 'active').get();
      if (!snap.empty) {
        recipientEmails = snap.docs.map((d) => d.data().email).filter(Boolean);
      }
    }

    if (recipientEmails.length === 0) {
      recipientEmails = [adminEmail.toLowerCase()];
    }

    // Generate PDF to /tmp/newsletter.pdf
    tempPdfPath = await generateMonthlyPDF(payload);

    const monthName = payload.header?.editionMonth || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const pubTitle = payload.header?.title || 'Integrated Study Solutions Monthly Gazette';

    if (!targetEmail && adminDb) {
      try {
        await adminDb.collection('newsletter_campaigns').add({
          title: pubTitle,
          editionMonth: monthName,
          recipientCount: recipientEmails.length,
          dispatchedAt: new Date().toISOString(),
          status: 'success',
          payloadSnapshot: payload,
        });
      } catch (logErr) {
        console.warn('Campaign log note:', logErr.message);
      }
    }

    let pdfBuffer = null;
    if (tempPdfPath && fs.existsSync(tempPdfPath)) {
      pdfBuffer = fs.readFileSync(tempPdfPath);
    }

    const attachments = pdfBuffer ? [
      {
        filename: `Integrated_Study_Solutions_Gazette_${monthName.replace(/\s+/g, '_')}.pdf`,
        content: pdfBuffer,
      }
    ] : [];

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <div style="background: #0f1c3f; padding: 24px; text-align: center; color: #ffffff; border-bottom: 4px solid #f59e0b;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 800;">INTEGRATED STUDY SOLUTIONS (ISS)</h1>
          <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 12px; font-style: italic;">Monthly Academic Gazette • ${monthName}</p>
        </div>
        <div style="padding: 24px; color: #334155; font-size: 14px; line-height: 1.6;">
          <p>Dear Student &amp; Parent,</p>
          <p>We are pleased to share the official <strong>Integrated Study Solutions Monthly Gazette &amp; Review for ${monthName}</strong>. The complete 4-page high-resolution PDF publication is attached to this email.</p>
          
          <div style="background: #f8fafc; border-left: 4px solid #0f1c3f; padding: 14px; margin: 18px 0; border-radius: 8px;">
            <p style="margin: 0 0 8px 0; font-weight: bold; color: #0f172a; font-size: 13px;">Inside this 4-Page Publication:</p>
            <ul style="margin: 0; padding-left: 18px; font-size: 13px; color: #475569;">
              <li><strong>Page 1:</strong> Masthead, Cover Photo &amp; Issue Highlights</li>
              <li><strong>Page 2:</strong> Lead Academic Research &amp; Exam Strategy Editorial</li>
              <li><strong>Page 3:</strong> Director's Academic Address &amp; Campus Dispatches</li>
              <li><strong>Page 4:</strong> Upcoming Grand Mock Timetables &amp; Admissions Calendar</li>
            </ul>
          </div>

          <p>We wish you an inspired and focused month of academic progress.</p>
          <p style="margin-bottom: 0;">Warm regards,<br><strong>Academic Secretariat</strong><br>Integrated Study Solutions (ISS)<br>Charsadda, KPK • +92 300 5020980 • iss.pk</p>
        </div>
      </div>
    `;

    // Strictly await resend.emails.send() for each recipient
    for (const recipient of recipientEmails) {
      const emailResult = await resend.emails.send({
        from: fromEmail,
        to: [recipient],
        subject: `📰 Integrated Study Solutions Monthly Gazette & Review – ${monthName}`,
        html: htmlContent,
        attachments,
      });

      if (emailResult.error) {
        throw new Error(emailResult.error.message || 'Resend API failed to dispatch email.');
      }
    }

    if (tempPdfPath && fs.existsSync(tempPdfPath)) {
      try {
        fs.unlinkSync(tempPdfPath);
      } catch (cleanErr) {
        console.warn('Could not delete temp PDF:', cleanErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: `Professional 4-page editorial newsletter successfully dispatched via Resend to ${recipientEmails.length} recipient(s).`,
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
      message: 'Failed to dispatch newsletter via Resend.',
      error: error.message,
    });
  }
});

/**
 * ----------------------------------------------------------------------------
 * 5. Direct PDF Preview / Download Endpoint: POST /api/newsletter/preview-pdf
 * ----------------------------------------------------------------------------
 */
router.post('/preview-pdf', requireAdmin, async (req, res) => {
  let tempPdfPath = null;
  try {
    tempPdfPath = await generateMonthlyPDF(req.body || {});
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Integrated_Study_Solutions_Preview.pdf"');
    
    const fileStream = fs.createReadStream(tempPdfPath);
    fileStream.pipe(res);
    fileStream.on('end', () => {
      if (tempPdfPath && fs.existsSync(tempPdfPath)) {
        try { fs.unlinkSync(tempPdfPath); } catch (e) {}
      }
    });
  } catch (err) {
    if (tempPdfPath && fs.existsSync(tempPdfPath)) {
      try { fs.unlinkSync(tempPdfPath); } catch (e) {}
    }
    return res.status(500).json({ error: err.message });
  }
});

/**
 * ----------------------------------------------------------------------------
 * 6. Subscribers List Endpoint: GET /api/newsletter/subscribers
 * ----------------------------------------------------------------------------
 */
router.get('/subscribers', requireAdmin, async (req, res) => {
  try {
    if (!adminDb) {
      return res.status(200).json({ subscribers: [] });
    }
    const snap = await adminDb.collection('subscribers').get();
    const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return res.status(200).json({ subscribers: list });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
