import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

admin.initializeApp();
const db = admin.firestore();

/**
 * Scheduled Cloud Function running weekly (every Sunday at 2:00 AM)
 * to clean up draft admission applications inactive for 30+ days
 * and send warning emails at 27 days.
 */
export const cleanupStaleDraftsCron = onSchedule(
  {
    schedule: '0 2 * * 0', // Every Sunday at 2 AM
    timeZone: 'UTC',
  },
  async (event) => {
    console.log('[StaleDraftCleanup] Starting weekly stale draft cleanup job...');
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const twentySevenDaysAgo = now - (27 * DAY_MS);
    const thirtyDaysAgo = now - (30 * DAY_MS);

    try {
      const snapshot = await db.collection('admission_applications')
        .where('status', '==', 'draft')
        .get();

      console.log(`[StaleDraftCleanup] Found ${snapshot.size} draft applications to evaluate.`);

      let transporter: nodemailer.Transporter | null = null;
      const smtpHost = process.env.SMTP_HOST;
      const smtpUser = process.env.SMTP_USER;
      if (smtpHost && smtpUser) {
        transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(process.env.SMTP_PORT || '587', 10),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: smtpUser,
            pass: process.env.SMTP_PASS || '',
          },
        });
      }

      let deletedCount = 0;
      let warnedCount = 0;

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        const updatedAt = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : (data.createdAt?.toMillis ? data.createdAt.toMillis() : now);
        const warningSent = data.warningSent === true;
        const applicantEmail = data.email || data.applicantEmail;

        if (updatedAt <= thirtyDaysAgo) {
          await docSnap.ref.delete();
          deletedCount++;
          console.log(`[StaleDraftCleanup] Deleted expired draft ${docSnap.id}`);
          continue;
        }

        if (updatedAt <= twentySevenDaysAgo && !warningSent) {
          if (applicantEmail && transporter) {
            try {
              await transporter.sendMail({
                from: process.env.SMTP_FROM || 'no-reply@iss-academy.edu',
                to: applicantEmail,
                subject: 'Action Required: Your Admission Application Draft is Expiring Soon',
                html: `
                  <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
                    <h2 style="color: #1e3a8a; margin-top: 0;">Incomplete Admission Application Reminder</h2>
                    <p>Dear Candidate,</p>
                    <p>We noticed that you have an unsubmitted admission application draft for <strong>${data.programName || 'our program'}</strong>.</p>
                    <p>Draft applications that remain inactive for 30 days are automatically removed to save storage. <strong>Your draft is scheduled for deletion in 3 days.</strong></p>
                    <div style="margin: 30px 0; text-align: center;">
                      <a href="${process.env.APP_URL || 'https://ais-dev-qrpq5453mk6ibxrwghnadl-577886037565.asia-southeast1.run.app'}/applicant-dashboard" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Resume Application</a>
                    </div>
                    <p>Best regards,<br>ISS Academy Admissions Team</p>
                  </div>
                `
              });
              warnedCount++;
            } catch (mailErr: any) {
              console.error(`[StaleDraftCleanup] Failed to send warning email to ${applicantEmail}:`, mailErr.message);
            }
          }
          await docSnap.ref.update({ warningSent: true });
        }
      }

      console.log(`[StaleDraftCleanup] Finished. Warned: ${warnedCount}, Deleted: ${deletedCount}`);
    } catch (error: any) {
      console.error('[StaleDraftCleanup] Error during execution:', error.message);
      throw error;
    }
  }
);

/**
 * HTTP endpoint to manually trigger stale draft cleanup for testing or admin dashboard
 */
export const triggerStaleDraftCleanup = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }
    const decoded = await admin.auth().verifyIdToken(match[1]);
    const owner = ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com']
      .includes(String(decoded.email || '').toLowerCase());
    if (!owner && decoded.admin !== true) {
      res.status(403).json({ success: false, error: 'Administrator access required.' });
      return;
    }
    const { processStaleDrafts } = await import('./staleDraftCleanupLogic');
    const result = await processStaleDrafts(db);
    res.status(200).json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});


/**
 * Assign trusted staff custom claims after an owner verifies an account.
 * Client-editable Firestore role fields alone never grant staff permissions.
 */
export const setStaffRoleClaims = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }

  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }

    const actor = await admin.auth().verifyIdToken(match[1]);
    const ownerEmails = ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com'];
    if (!actor.email_verified || !ownerEmails.includes(String(actor.email || '').toLowerCase())) {
      res.status(403).json({ success: false, error: 'Only a verified primary owner may change staff access.' });
      return;
    }

    const uid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
    const role = req.body?.role;
    if (!uid || !['admin', 'teacher', 'revoke'].includes(role)) {
      res.status(400).json({ success: false, error: 'A valid uid and role (admin, teacher, revoke) are required.' });
      return;
    }

    const profile = await db.collection('users').doc(uid).get();
    if (role !== 'revoke' && (!profile.exists || profile.data()?.role !== role || profile.data()?.status === 'suspended')) {
      res.status(409).json({ success: false, error: 'The staff profile is missing, suspended, or has a mismatched role.' });
      return;
    }

    const target = await admin.auth().getUser(uid);
    const claims = { ...(target.customClaims || {}) };
    delete claims.admin;
    delete claims.teacher;
    if (role === 'admin') claims.admin = true;
    if (role === 'teacher') claims.teacher = true;

    await admin.auth().setCustomUserClaims(uid, claims);
    await admin.auth().revokeRefreshTokens(uid);
    res.status(200).json({ success: true, uid, role });
  } catch (error: any) {
    console.error('[StaffClaims] Failed to update staff claims:', error.message);
    res.status(401).json({ success: false, error: 'Could not verify the owner or update staff access.' });
  }
});
