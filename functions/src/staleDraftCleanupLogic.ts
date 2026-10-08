import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

export async function processStaleDrafts(db: admin.firestore.Firestore) {
  const result = {
    checkedCount: 0,
    warnedCount: 0,
    deletedCount: 0,
    errors: [] as string[]
  };

  try {
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;
    const twentySevenDaysAgo = now - (27 * DAY_MS);
    const thirtyDaysAgo = now - (30 * DAY_MS);

    const snapshot = await db.collection('admission_applications')
      .where('status', '==', 'draft')
      .get();

    result.checkedCount = snapshot.size;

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

    for (const docSnap of snapshot.docs) {
      try {
        const data = docSnap.data();
        const updatedAt = data.updatedAt?.toMillis ? data.updatedAt.toMillis() : (data.createdAt?.toMillis ? data.createdAt.toMillis() : now);
        const warningSent = data.warningSent === true;
        const applicantEmail = data.email || data.applicantEmail;

        if (updatedAt <= thirtyDaysAgo) {
          await docSnap.ref.delete();
          result.deletedCount++;
          continue;
        }

        if (updatedAt <= twentySevenDaysAgo && !warningSent) {
          if (applicantEmail && transporter) {
            try {
              await transporter.sendMail({
                from: process.env.SMTP_FROM || 'no-reply@iss-academy.edu',
                to: applicantEmail,
                subject: 'Action Required: Your Admission Application Draft is Expiring Soon',
                html: `<p>Your draft admission application is scheduled for deletion in 3 days due to inactivity. Please log in and resume.</p>`
              });
              result.warnedCount++;
            } catch (mailErr: any) {
              console.error(`Mail error:`, mailErr.message);
            }
          }
          await docSnap.ref.update({ warningSent: true });
        }
      } catch (docErr: any) {
        result.errors.push(`Error on doc ${docSnap.id}: ${docErr.message}`);
      }
    }
  } catch (err: any) {
    result.errors.push(`Global error: ${err.message}`);
  }

  return result;
}
