import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
import * as nodemailer from 'nodemailer';

admin.initializeApp();
const db = getFirestore(admin.app(), process.env.FIRESTORE_DATABASE_ID || 'ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab');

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
    const decoded = await admin.auth().verifyIdToken(match[1], true);
    const owner = decoded.email_verified === true && ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com']
      .includes(String(decoded.email || '').toLowerCase());
    const adminProfile = await db.collection('users').doc(decoded.uid).get();
    if (!owner && (decoded.admin !== true || !adminProfile.exists ||
      adminProfile.data()?.role !== 'admin' || adminProfile.data()?.status === 'suspended')) {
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


async function requireStudentFromRequest(req: any, res: any) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ success: false, error: 'Authentication required.' });
    return null;
  }

  const decoded = await admin.auth().verifyIdToken(match[1], true);
  if (!decoded.email_verified || !decoded.uid) {
    res.status(403).json({ success: false, error: 'A verified student account is required.' });
    return null;
  }

  const userDoc = await db.collection('users').doc(decoded.uid).get();
  if (!userDoc.exists || userDoc.data()?.role !== 'student' || userDoc.data()?.status === 'suspended') {
    res.status(403).json({ success: false, error: 'An active student profile is required.' });
    return null;
  }

  let studentDoc = await db.collection('students').doc(decoded.uid).get();
  if (!studentDoc.exists) {
    const matchByUserId = await db.collection('students')
      .where('userId', '==', decoded.uid)
      .limit(1)
      .get();
    if (!matchByUserId.empty) studentDoc = matchByUserId.docs[0];
  }
  if (!studentDoc.exists && decoded.email) {
    const matchByEmail = await db.collection('students')
      .where('email', '==', String(decoded.email).toLowerCase())
      .limit(1)
      .get();
    if (!matchByEmail.empty) studentDoc = matchByEmail.docs[0];
  }

  if (!studentDoc.exists) {
    res.status(403).json({ success: false, error: 'No student profile is linked to this account.' });
    return null;
  }

  return { decoded, student: studentDoc.data() || {}, studentDocumentId: studentDoc.id };
}

async function authorizeStudentForTest(student: any, studentDocumentId: string, test: any, res: any): Promise<boolean> {
  const courseId = typeof test.courseId === 'string' ? test.courseId.trim() : '';
  const batchId = typeof test.batchId === 'string' ? test.batchId.trim() : '';
  const studentCourseIds = Array.isArray(student.courseIds) ? student.courseIds.map(String) : [];
  const studentBatchId = String(student.batchId || student.academicBatch || student.batch || '').trim();

  const programId = typeof test.programId === 'string' ? test.programId.trim() : '';
  if (courseId && !studentCourseIds.includes(courseId)) {
    res.status(403).json({ success: false, error: 'This test is not assigned to your enrolled course.' });
    return false;
  }
  if (!courseId && programId && student.programId && String(student.programId) !== programId) {
    res.status(403).json({ success: false, error: 'This test is not assigned to your enrolled programme.' });
    return false;
  }
  if (batchId && studentBatchId !== batchId && !studentCourseIds.includes(batchId)) {
    res.status(403).json({ success: false, error: 'This test is not assigned to your batch.' });
    return false;
  }
  if (student.examEligible === false) {
    res.status(403).json({ success: false, error: 'Your student profile is not currently eligible for examinations.' });
    return false;
  }

  const studentId = String(student.studentId || student.id || studentDocumentId);
  const eligibility = await db.collection('exam_eligibility').where('studentId', '==', studentId).limit(20).get();
  if (!eligibility.empty && eligibility.docs.some((record) => record.data().isEligible !== true)) {
    res.status(403).json({ success: false, error: 'Exam eligibility is restricted. Please contact the accounts office.' });
    return false;
  }
  return true;
}

/**
 * Returns CBT questions without answer keys or explanations to authenticated students.
 */
export const getStudentTestQuestions = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }
  try {
    const studentContext = await requireStudentFromRequest(req, res);
    if (!studentContext) return;

    const testId = typeof req.body?.testId === 'string' ? req.body.testId.trim() : '';
    if (!testId) {
      res.status(400).json({ success: false, error: 'Test ID is required.' });
      return;
    }

    const testDoc = await db.collection('tests').doc(testId).get();
    if (!testDoc.exists || testDoc.data()?.status !== 'PUBLISHED') {
      res.status(404).json({ success: false, error: 'Published test not found.' });
      return;
    }
    const test = testDoc.data() || {};
    if (!(await authorizeStudentForTest(studentContext.student, studentContext.studentDocumentId, test, res))) return;
    if (test.isScheduled) {
      const toMillis = (value: any): number => {
        if (value && typeof value.toMillis === 'function') return value.toMillis();
        if (value instanceof Date) return value.getTime();
        if (typeof value === 'number') return value;
        return typeof value === 'string' ? Date.parse(value) : NaN;
      };
      const start = toMillis(test.scheduledStartDateTime);
      const end = test.scheduledEndDateTime ? toMillis(test.scheduledEndDateTime) : null;
      const now = Date.now();
      if (!Number.isFinite(start)) {
        res.status(403).json({ success: false, error: 'This scheduled test has an invalid start time. Please contact an administrator.' });
        return;
      }
      if (now < start) {
        res.status(403).json({ success: false, error: 'This test has not started yet.' });
        return;
      }
      if (end !== null && (!Number.isFinite(end) || now > end)) {
        res.status(403).json({ success: false, error: 'The test access window has closed.' });
        return;
      }
    }

    const questionSnap = await db.collection('tests').doc(testId).collection('questions').orderBy('order').limit(500).get();
    const questions = questionSnap.docs.map((question) => {
      const data = question.data();
      return {
        id: question.id,
        questionText: data.questionText || '',
        options: Array.isArray(data.options) ? data.options : [],
        order: data.order || 0
      };
    });

    res.status(200).json({ success: true, questions });
  } catch (error: any) {
    console.error('[CBT] Failed to load sanitized questions:', error.message);
    res.status(500).json({ success: false, error: 'Could not load test questions.' });
  }
});

/**
 * Grades CBT answers on the server. The client never receives or submits answer keys/scores.
 */
export const submitCbtTest = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }
  try {
    const studentContext = await requireStudentFromRequest(req, res);
    if (!studentContext) return;

    const testId = typeof req.body?.testId === 'string' ? req.body.testId.trim() : '';
    const submittedAnswers = req.body?.answers;
    if (!testId || !Array.isArray(submittedAnswers) || submittedAnswers.length > 500) {
      res.status(400).json({ success: false, error: 'A valid test ID and answer list are required.' });
      return;
    }

    const testDoc = await db.collection('tests').doc(testId).get();
    if (!testDoc.exists || testDoc.data()?.status !== 'PUBLISHED') {
      res.status(404).json({ success: false, error: 'Published test not found.' });
      return;
    }

    const test = testDoc.data() || {};
    const now = Date.now();
    if (test.isScheduled) {
      const toMillis = (value: any): number => {
        if (value && typeof value.toMillis === 'function') return value.toMillis();
        if (value instanceof Date) return value.getTime();
        if (typeof value === 'number') return value;
        return typeof value === 'string' ? Date.parse(value) : NaN;
      };
      const start = toMillis(test.scheduledStartDateTime);
      const end = test.scheduledEndDateTime ? toMillis(test.scheduledEndDateTime) : null;
      if (!Number.isFinite(start)) {
        res.status(403).json({ success: false, error: 'This scheduled test has an invalid start time.' });
        return;
      }
      if (now < start) {
        res.status(403).json({ success: false, error: 'This test has not started yet.' });
        return;
      }
      if (end !== null && (!Number.isFinite(end) || now > end)) {
        res.status(403).json({ success: false, error: 'The test submission window has closed.' });
        return;
      }
    }

    if (!(await authorizeStudentForTest(studentContext.student, studentContext.studentDocumentId, test, res))) return;
    const studentId = String(studentContext.student.studentId || studentContext.student.id || studentContext.studentDocumentId);

    const questionSnap = await db.collection('tests').doc(testId).collection('questions').orderBy('order').limit(500).get();
    if (questionSnap.empty) {
      res.status(409).json({ success: false, error: 'This test has no configured questions.' });
      return;
    }

    const questionMap = new Map(questionSnap.docs.map((d) => [d.id, d.data()]));
    const seen = new Set<string>();
    let correct = 0;
    let incorrect = 0;
    let skipped = 0;

    const detailedAnswers = submittedAnswers.map((answer: any) => {
      const questionId = typeof answer?.questionId === 'string' ? answer.questionId : '';
      const selected = Number(answer?.selectedOptionIndex);
      if (!questionId || seen.has(questionId) || !questionMap.has(questionId)) {
        throw new Error('Invalid or duplicate question response.');
      }
      seen.add(questionId);
      const question: any = questionMap.get(questionId);
      const options = Array.isArray(question.options) ? question.options : [];
      if (!Number.isInteger(selected) || selected < -1 || selected >= options.length) {
        throw new Error('Invalid selected answer option.');
      }
      const isSkipped = selected === -1;
      const isCorrect = !isSkipped && selected === Number(question.correctOptionIndex);
      if (isSkipped) skipped++;
      else if (isCorrect) correct++;
      else incorrect++;
      return {
        questionId,
        selectedOptionIndex: selected,
        isCorrect,
        questionText: question.questionText || '',
        options,
        correctOptionIndex: Number(question.correctOptionIndex),
        explanation: question.explanation || ''
      };
    });

    // Count omitted questions as skipped and ensure every question is represented.
    for (const question of questionSnap.docs) {
      if (!seen.has(question.id)) {
        skipped++;
        const data = question.data();
        detailedAnswers.push({
          questionId: question.id,
          selectedOptionIndex: -1,
          isCorrect: false,
          questionText: data.questionText || '',
          options: Array.isArray(data.options) ? data.options : [],
          correctOptionIndex: Number(data.correctOptionIndex),
          explanation: data.explanation || ''
        });
      }
    }

    const marksPerQuestion = Number(test.marksPerQuestion) || (Number(test.totalMarks) / questionSnap.size) || 1;
    const score = Math.round(correct * marksPerQuestion);
    const totalMarks = Number(test.totalMarks) || questionSnap.size * marksPerQuestion;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const studentName = String(studentContext.student.fullName || studentContext.student.name || studentContext.decoded.name || 'Student');
    const rollNo = String(studentContext.student.rollNo || '');
    const batchId = String(studentContext.student.batchId || studentContext.student.academicBatch || studentContext.student.batch || '');

    const submissionRef = db.collection('test_submissions').doc(`${encodeURIComponent(testId)}_${studentContext.decoded.uid}`);
    const resultRef = db.collection('results').doc(`cbt_${encodeURIComponent(testId)}_${studentContext.decoded.uid}`);
    const submissionData = {
      testId,
      testTitle: String(test.title || 'CBT Examination'),
      studentUid: studentContext.decoded.uid,
      studentId,
      studentName,
      rollNo,
      batchId,
      subject: String(test.subject || ''),
      score,
      totalMarks,
      percentage,
      correctAnswers: correct,
      incorrectAnswers: incorrect,
      skippedAnswers: skipped,
      answers: detailedAnswers,
      submittedAt: admin.firestore.FieldValue.serverTimestamp()
    };
    const resultData = {
      testId,
      studentUid: studentContext.decoded.uid,
      studentId,
      studentName,
      rollNo,
      subject: String(test.subject || ''),
      testName: String(test.title || 'CBT Examination'),
      marks: `${score} / ${totalMarks}`,
      obtainedMarks: score,
      totalMarks,
      percentage,
      date: new Date().toISOString().split('T')[0],
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };
    await db.runTransaction(async (transaction) => {
      const existing = await transaction.get(submissionRef);
      const existingResult = await transaction.get(resultRef);
      if (existing.exists || existingResult.exists) throw new Error('already exists');
      transaction.create(submissionRef, submissionData);
      transaction.create(resultRef, resultData);
    });

    res.status(200).json({ success: true, submissionId: submissionRef.id });
  } catch (error: any) {
    const message = String(error?.message || '');
    const conflict = message.includes('already exists');
    const invalidAnswer = message === 'Invalid or duplicate question response.' ||
      message === 'Invalid selected answer option.';
    console.error('[CBT] Submission failed:', message);
    res.status(conflict ? 409 : (invalidAnswer ? 400 : 500)).json({
      success: false,
      error: conflict
        ? 'You have already submitted this test.'
        : (invalidAnswer ? message : 'Test submission failed. Please try again or contact support.')
    });
  }
});


/**
 * One-time owner-only cleanup of legacy plaintext temporary administrator passwords.
 * Run only after backing up the users collection.
 */
export const purgeLegacyPendingPasswords = onRequest({ cors: true }, async (req, res) => {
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

    const actor = await admin.auth().verifyIdToken(match[1], true);
    const ownerEmails = ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com'];
    if (!actor.email_verified || !ownerEmails.includes(String(actor.email || '').toLowerCase())) {
      res.status(403).json({ success: false, error: 'Only a verified primary owner may run this cleanup.' });
      return;
    }

    const snapshot = await db.collection('users').get();
    let batch = db.batch();
    let operations = 0;
    let removedCount = 0;

    for (const userDoc of snapshot.docs) {
      if (Object.prototype.hasOwnProperty.call(userDoc.data(), 'pending_password')) {
        batch.update(userDoc.ref, { pending_password: admin.firestore.FieldValue.delete() });
        operations++;
        removedCount++;
      }
      if (operations >= 450) {
        await batch.commit();
        batch = db.batch();
        operations = 0;
      }
    }

    if (operations > 0) await batch.commit();
    res.status(200).json({ success: true, removedCount });
  } catch (error: any) {
    console.error('[LegacyPasswordCleanup] Failed:', error.message);
    res.status(500).json({ success: false, error: 'Legacy password cleanup failed.' });
  }
});


/**
 * Public exact-match lookup for published institutional admit cards.
 * Firestore remains private; this endpoint never returns collection-wide data.
 */
function normalizeAdmitLookup(value: unknown): string {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export const lookupInstitutionalAdmitCard = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }
  const lookup = normalizeAdmitLookup(req.body?.lookup);
  if (lookup.length < 4 || lookup.length > 32) {
    res.status(400).json({ success: false, error: 'Enter a valid Student ID, roll number, or CNIC.' });
    return;
  }
  try {
    const [cardsSnap, examsSnap] = await Promise.all([
      db.collection('institutional_admit_cards').get(),
      db.collection('institutional_exams').get()
    ]);
    const exams = new Map(examsSnap.docs.map((item) => [item.id, { id: item.id, ...item.data() }]));
    const matches = cardsSnap.docs
      .map((item) => ({ id: item.id, ...item.data() } as any))
      .filter((card) => card.isPublished === true && [
        card.studentId, card.rollNo, card.cnic
      ].some((value) => normalizeAdmitLookup(value) === lookup))
      .slice(0, 10)
      .map((card) => ({
        card,
        exam: exams.get(String(card.examId)) || null
      }))
      .filter((item) => item.exam);
    res.status(200).json({ success: true, results: matches });
  } catch (error: any) {
    console.error('[InstitutionalAdmitLookup] Failed:', error.message);
    res.status(500).json({ success: false, error: 'Unable to search admit cards right now.' });
  }
});

/**
 * Authenticated student lookup. Older cards are matched through the linked
 * student document as well as newer userId/studentDocId ownership fields.
 */
export const getMyInstitutionalAdmitCards = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'GET') {
    res.status(405).json({ success: false, error: 'Method not allowed.' });
    return;
  }
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ success: false, error: 'Authentication required.' });
      return;
    }
    const decoded = await admin.auth().verifyIdToken(match[1], true);
    const userDoc = await db.collection('users').doc(decoded.uid).get();
    if (!userDoc.exists || userDoc.data()?.role !== 'student' || userDoc.data()?.status === 'suspended') {
      res.status(403).json({ success: false, error: 'An active student account is required.' });
      return;
    }
    let studentDoc = await db.collection('students').doc(decoded.uid).get();
    if (!studentDoc.exists) {
      const linked = await db.collection('students').where('userId', '==', decoded.uid).limit(1).get();
      if (!linked.empty) studentDoc = linked.docs[0];
    }
    if (!studentDoc.exists && decoded.email) {
      const byEmail = await db.collection('students').where('email', '==', String(decoded.email).toLowerCase()).limit(1).get();
      if (!byEmail.empty && (byEmail.docs[0].data().uid === decoded.uid || byEmail.docs[0].data().userId === decoded.uid)) {
        studentDoc = byEmail.docs[0];
      }
    }
    if (!studentDoc.exists) {
      res.status(404).json({ success: false, error: 'No student profile is linked to this account.' });
      return;
    }
    const student = studentDoc.data() || {};
    const studentId = normalizeAdmitLookup(student.studentId || studentDoc.id);
    const rollNo = normalizeAdmitLookup(student.rollNo);
    const cnic = normalizeAdmitLookup(student.cnic);
    const cardsSnap = await db.collection('institutional_admit_cards').get();
    const examIds = new Set<string>();
    const cards = cardsSnap.docs
      .map((item) => ({ id: item.id, ...item.data() } as any))
      .filter((card) => card.isPublished === true && (
        card.userId === decoded.uid ||
        card.studentDocId === studentDoc.id ||
        (studentId && normalizeAdmitLookup(card.studentId) === studentId) ||
        (rollNo && normalizeAdmitLookup(card.rollNo) === rollNo) ||
        (cnic && normalizeAdmitLookup(card.cnic) === cnic)
      ));
    cards.forEach((card) => examIds.add(String(card.examId)));
    const exams = new Map<string, any>();
    await Promise.all(Array.from(examIds).map(async (id) => {
      const exam = await db.collection('institutional_exams').doc(id).get();
      if (exam.exists) exams.set(id, { id: exam.id, ...exam.data() });
    }));
    res.status(200).json({
      success: true,
      results: cards.filter((card) => exams.has(String(card.examId)))
        .map((card) => ({ card, exam: exams.get(String(card.examId)) }))
    });
  } catch (error: any) {
    console.error('[MyInstitutionalAdmitCards] Failed:', error.message);
    res.status(500).json({ success: false, error: 'Unable to load your admit cards right now.' });
  }
});
