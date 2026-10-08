// @ts-nocheck
import { adminDb } from '../../firebaseAdmin.js';
import nodemailer from 'nodemailer';

interface StaleDraftResult {
  checkedCount: number;
  warnedCount: number;
  deletedCount: number;
  errors: string[];
}

export async function processStaleDrafts(): Promise<StaleDraftResult> {
  const result: StaleDraftResult = {
    checkedCount: 0,
    warnedCount: 0,
    deletedCount: 0,
    errors: []
  };

  if (!adminDb) {
    result.errors.push('Firebase Admin DB is not initialized.');
    return result;
  }

  try {
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const twentySevenDaysAgo = now - (27 * DAY_MS);
    const thirtyDaysAgo = now - (30 * DAY_MS);

    const snapshot = await adminDb.collection('admission_applications')
      .where('status', '==', 'draft')
      .get();

    result.checkedCount = snapshot.size;

    // Configure transporter if SMTP env vars exist
    let transporter: nodemailer.Transporter | null = null;
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587', 10),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    }

    for (const docSnap of snapshot.docs) {
      try {
        const data = docSnap.data();
        const updatedAt = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : (data.createdAt?.toMillis ? data.createdAt.toMillis() : now);
        const warningSent = data.warningSent === true;
        const applicantEmail = data.email || data.applicantEmail;

        // 30 days inactive -> Delete
        if (updatedAt <= thirtyDaysAgo) {
          await docSnap.ref.delete();
          result.deletedCount++;
          console.log(`[StaleDraftCleanup] Deleted stale draft application ${docSnap.id} inactive since ${new Date(updatedAt).toISOString()}`);
          continue;
        }

        // 27 to 30 days inactive -> Send warning email once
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
                    <p>We noticed that you have an unsubmitted admission application draft for <strong>${data.programName || 'our program'}</strong> that was last updated on ${new Date(updatedAt).toLocaleDateString()}.</p>
                    <p>To help manage our Firestore storage limits, draft applications that remain inactive for 30 days are automatically removed. <strong>Your draft is scheduled for deletion in 3 days.</strong></p>
                    <p>Please log in to your dashboard and resume your application before it expires:</p>
                    <div style="margin: 30px 0; text-align: center;">
                      <a href="${process.env.APP_URL || 'https://ais-dev-qrpq5453mk6ibxrwghnadl-577886037565.asia-southeast1.run.app'}/applicant-dashboard" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Resume Application</a>
                    </div>
                    <p>If you no longer wish to apply, you can safely ignore this email and your draft will be automatically cleaned up.</p>
                    <p style="margin-top: 40px; font-size: 12px; color: #64748b;">Best regards,<br>ISS Academy Admissions Team</p>
                  </div>
                `
              });
              result.warnedCount++;
            } catch (mailErr: any) {
              console.error(`[StaleDraftCleanup] Failed to send warning email to ${applicantEmail}:`, mailErr.message);
            }
          }

          // Mark warning sent even if mail transporter isn't configured or mail failed, to avoid repeated logging/retries
          await docSnap.ref.update({ warningSent: true });
        }
      } catch (docErr: any) {
        result.errors.push(`Error processing draft ${docSnap.id}: ${docErr.message}`);
      }
    }
  } catch (err: any) {
    result.errors.push(`Global cleanup error: ${err.message}`);
  }

  return result;
}
