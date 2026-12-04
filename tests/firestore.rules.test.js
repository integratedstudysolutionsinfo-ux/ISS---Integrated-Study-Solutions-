import { readFileSync } from 'node:fs';
import { before, after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';

const PROJECT_ID = 'demo-iss-security';
const APP_DATABASE_ID = 'ai-studio-55c5a423-8238-402c-b418-4ed57aca72ab';
let testEnv;

test('Firebase deploy configuration attaches the security rules to the app database', () => {
  const config = JSON.parse(readFileSync('firebase.json', 'utf8'));
  const firestoreTargets = Array.isArray(config.firestore) ? config.firestore : [config.firestore];
  assert.ok(
    firestoreTargets.some(target => target?.database === APP_DATABASE_ID && target?.rules === 'firestore.rules'),
    `firebase.json must deploy firestore.rules to named database ${APP_DATABASE_ID}`
  );
});

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8')
    }
  });
});

after(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/student-a'), {
      uid: 'student-a', role: 'student', status: 'active'
    });
    await setDoc(doc(db, 'users/student-b'), {
      uid: 'student-b', role: 'student', status: 'active'
    });
    await setDoc(doc(db, 'users/applicant-a'), {
      uid: 'applicant-a', role: 'applicant', status: 'active'
    });
    await setDoc(doc(db, 'users/teacher-a'), {
      uid: 'teacher-a', role: 'teacher', status: 'active',
      assignedCourseIds: ['course-a']
    });
    await setDoc(doc(db, 'users/admin-a'), {
      uid: 'admin-a', role: 'admin', status: 'active'
    });
    await setDoc(doc(db, 'users/admin-legacy'), {
      uid: 'admin-legacy', role: 'admin'
    });

    await setDoc(doc(db, 'students/student-a'), {
      uid: 'student-a', courseIds: ['course-a']
    });
    await setDoc(doc(db, 'students/student-b'), {
      uid: 'student-b', courseIds: ['course-b']
    });
    await setDoc(doc(db, 'invoices/invoice-a'), {
      uid: 'student-a', amount: 100
    });
    await setDoc(doc(db, 'invoices/invoice-b'), {
      uid: 'student-b', amount: 200
    });
    await setDoc(doc(db, 'tests/published-test'), {
      status: 'PUBLISHED'
    });
    await setDoc(doc(db, 'tests/draft-test'), {
      status: 'DRAFT', createdByTeacherId: 'teacher-a'
    });
    await setDoc(doc(db, 'tests/published-test/questions/q1'), {
      prompt: 'Question', correctOptionIndex: 1
    });
    await setDoc(doc(db, 'paper_exams/paper-published'), {
      title: 'Written Biology', status: 'PUBLISHED', createdBy: 'teacher-a', publishedVersion: 1
    });
    await setDoc(doc(db, 'paper_exams/paper-published/versions/1/questions/q1'), {
      prompt: 'Explain osmosis', correctOptionIndex: 2, expectedAnswer: 'Movement of water'
    });
    await setDoc(doc(db, 'paper_exams/paper-published/student_versions/1/questions/q1'), {
      prompt: 'Explain osmosis'
    });
    await setDoc(doc(db, 'paper_exams/paper-draft'), {
      title: 'Private draft', status: 'DRAFT', createdBy: 'teacher-a'
    });
    await setDoc(doc(db, 'paper_attempts/attempt-student-a'), {
      examId: 'paper-published', studentUid: 'student-a', status: 'IN_PROGRESS', answers: {}
    });
    await setDoc(doc(db, 'paper_attempts/attempt-pending-result'), {
      examId: 'paper-published', studentUid: 'student-a', status: 'SUBMITTED', resultStatus: 'PENDING_APPROVAL', marksAwarded: 12
    });
    await setDoc(doc(db, 'programs/public-program'), {
      name: 'Public programme'
    });
    await setDoc(doc(db, 'admission_applications/draft-a'), {
      applicantUid: 'applicant-a', status: 'draft', fullName: 'Applicant A', currentStep: 1
    });
    await setDoc(doc(db, 'admission_applications/submitted-a'), {
      applicantUid: 'applicant-a', status: 'verification_pending', fullName: 'Applicant A'
    });
  });
});

test('scholarship applications require an authenticated owner and cannot self-approve', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'scholarship_applications/app-a'), {
    ownerUid: 'applicant-a',
    applicantName: 'Applicant A',
    fatherName: 'Parent A',
    cnic: '12345-1234567-1',
    email: 'a@example.com',
    phone: '03001234567',
    programAppliedFor: 'MDCAT',
    scholarshipType: 'Need-Based',
    status: 'pending'
  }));
  await assertFails(setDoc(doc(db, 'scholarship_applications/spoofed'), {
    ownerUid: 'student-b',
    applicantName: 'Applicant A',
    fatherName: 'Parent A',
    cnic: '12345-1234567-1',
    email: 'a@example.com',
    phone: '03001234567',
    programAppliedFor: 'MDCAT',
    scholarshipType: 'Need-Based',
    status: 'pending'
  }));
});

test('event registrations and passes are restricted to their authenticated owner', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'event_registrations/reg-a'), {
    ownerUid: 'student-a',
    eventId: 'event-a',
    eventTitle: 'Open Day',
    registrationNo: 'REG-001',
    studentName: 'Student A',
    fatherName: 'Parent A',
    cnic: '12345-1234567-1',
    studentId: 'ISS-001',
    status: 'verified',
    registeredAt: new Date().toISOString()
  }));
  await assertFails(setDoc(doc(db, 'event_registrations/reg-spoofed'), {
    ownerUid: 'student-b',
    eventId: 'event-a',
    eventTitle: 'Open Day',
    registrationNo: 'REG-002',
    studentName: 'Student A',
    fatherName: 'Parent A',
    cnic: '12345-1234567-1',
    studentId: 'ISS-001',
    status: 'verified'
  }));
  await assertSucceeds(setDoc(doc(db, 'event_passes/pass-a'), {
    ownerUid: 'student-a',
    eventId: 'event-a',
    eventTitle: 'Open Day',
    eventDate: '2026-12-10',
    eventTime: '10:00 AM',
    venue: 'Campus',
    passNo: 'PASS-001',
    studentName: 'Student A',
    fatherName: 'Parent A',
    cnic: '12345-1234567-1',
    studentId: 'ISS-001',
    status: 'under_review',
    requestedAt: new Date().toISOString()
  }));
});

test('reviews require an authenticated owner and bounded content', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'reviews/review-a'), {
    ownerUid: 'student-a',
    name: 'Student A',
    program: 'MDCAT',
    review: 'The teaching and support were excellent.',
    isApproved: true,
    createdAt: new Date()
  }));
  await assertFails(setDoc(doc(db, 'reviews/review-spoofed'), {
    ownerUid: 'student-b',
    name: 'Student A',
    program: 'MDCAT',
    review: 'The teaching and support were excellent.',
    isApproved: true
  }));
});

test('inquiries and parent meeting requests cannot be submitted for another user', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'inquiries/inquiry-a'), {
    ownerUid: 'student-a',
    studentId: 'student-a',
    courseId: 'course-a',
    subject: 'Physics question',
    message: 'Please explain the concept in chapter four.',
    status: 'Pending',
    createdAt: new Date()
  }));
  await assertFails(setDoc(doc(db, 'inquiries/inquiry-spoofed'), {
    ownerUid: 'student-b',
    studentId: 'student-b',
    subject: 'Physics question',
    message: 'Please explain the concept in chapter four.',
    status: 'Pending'
  }));
  await assertSucceeds(setDoc(doc(db, 'parent_meeting_requests/meeting-a'), {
    ownerUid: 'student-a',
    studentName: 'Student A',
    guardianName: 'Parent A',
    rollNo: 'ISS-001',
    phone: '03001234567',
    preferredDate: '2026-12-10',
    preferredTime: 'Morning',
    reason: 'Academic progress discussion',
    status: 'pending'
  }));
  await assertFails(setDoc(doc(db, 'parent_meeting_requests/meeting-spoofed'), {
    ownerUid: 'student-b',
    studentName: 'Student B',
    guardianName: 'Parent B',
    rollNo: 'ISS-002',
    phone: '03001234567',
    preferredDate: '2026-12-10',
    preferredTime: 'Morning',
    reason: 'Academic progress discussion',
    status: 'pending'
  }));
});

test('unauthenticated users cannot read private invoices', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'invoices/invoice-a')));
});

test('a student can read their own invoice but not another student invoice', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(getDoc(doc(db, 'invoices/invoice-a')));
  await assertFails(getDoc(doc(db, 'invoices/invoice-b')));
});

test('students cannot promote themselves to administrator', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertFails(updateDoc(doc(db, 'users/student-a'), {
    role: 'admin'
  }));
  await assertFails(updateDoc(doc(db, 'users/student-a'), {
    isSuperAdmin: true
  }));
  await assertFails(updateDoc(doc(db, 'users/student-a'), {
    enrollmentStatus: 'admitted'
  }));
  await assertFails(updateDoc(doc(db, 'users/student-a'), {
    assignedCourseIds: ['course-a']
  }));
});

test('students can read published tests but not drafts or answer-key documents', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(getDoc(doc(db, 'tests/published-test')));
  await assertFails(getDoc(doc(db, 'tests/draft-test')));
  await assertFails(getDoc(doc(db, 'tests/published-test/questions/q1')));
});

test('teachers can access students in assigned courses only', async () => {
  const db = testEnv.authenticatedContext('teacher-a', {
    teacher: true
  }).firestore();
  await assertSucceeds(getDoc(doc(db, 'students/student-a')));
  await assertFails(getDoc(doc(db, 'students/student-b')));
});

test('teachers can manage only their own tests', async () => {
  const db = testEnv.authenticatedContext('teacher-a', {
    teacher: true
  }).firestore();
  await assertSucceeds(getDoc(doc(db, 'tests/draft-test')));
  await assertFails(setDoc(doc(db, 'tests/other-teacher-test'), {
    status: 'DRAFT', createdByTeacherId: 'teacher-b'
  }));
});

test('administrators with trusted claims can read private records', async () => {
  const db = testEnv.authenticatedContext('admin-a', {
    admin: true
  }).firestore();
  await assertSucceeds(getDoc(doc(db, 'invoices/invoice-a')));
});

test('public catalogue is readable but not writable by anonymous users', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(getDoc(doc(db, 'programs/public-program')));
  await assertFails(setDoc(doc(db, 'programs/unauthorized-program'), {
    name: 'Injected programme'
  }));
});


test('applicants can list only their own drafts using the applicantUid query', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const ownDrafts = query(
    collection(db, 'admission_applications'),
    where('applicantUid', '==', 'applicant-a'),
    where('status', '==', 'draft')
  );
  const results = await assertSucceeds(getDocs(ownDrafts));
  assert.equal(results.size, 1);
  assert.equal(results.docs[0].id, 'draft-a');
});

test('applicants can create Cloudinary-backed Regular Coaching applications but raw base64 is rejected', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'users/applicant-a'), {
      uid: 'applicant-a',
      role: 'applicant',
      status: 'active',
      admissionPathway: 'regular_coaching',
      admissionType: 'regular_coaching'
    });
  });

  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const photoAsset = JSON.stringify({
    provider: 'cloudinary',
    publicId: 'admission/applicant-a/photo',
    resourceType: 'image',
    format: 'jpg',
    version: 123,
    bytes: 12000,
    originalName: 'photo.jpg',
    ownerUid: 'applicant-a',
    category: 'admission',
    deliveryType: 'authenticated'
  });

  await assertSucceeds(setDoc(doc(db, 'admission_applications/cloudinary-regular'), {
    applicantUid: 'applicant-a',
    admissionPathway: 'regular_coaching',
    admissionType: 'regular_coaching',
    status: 'verification_pending',
    fullName: 'Applicant A',
    name: 'Applicant A',
    fatherName: 'Parent A',
    email: 'applicant@example.com',
    phone: '03001234567',
    course: 'MDCAT Preparation',
    photoBase64: photoAsset,
    submittedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date()
  }));

  await assertFails(setDoc(doc(db, 'admission_applications/raw-base64-regular'), {
    applicantUid: 'applicant-a',
    admissionPathway: 'regular_coaching',
    admissionType: 'regular_coaching',
    status: 'verification_pending',
    fullName: 'Applicant A',
    email: 'applicant@example.com',
    course: 'MDCAT Preparation',
    photoBase64: 'data:image/jpeg;base64,AAAA',
    submittedAt: new Date()
  }));
});

test('Cadet College requires five applicant-owned authenticated Cloudinary identity assets', async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'users/applicant-a'), {
      uid: 'applicant-a',
      role: 'applicant',
      status: 'active',
      admissionPathway: 'cadet_college',
      admissionType: 'cadet_college'
    });
  });

  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const asset = (name, ownerUid = 'applicant-a') => JSON.stringify({
    provider: 'cloudinary',
    publicId: `admission/${ownerUid}/${name}`,
    resourceType: 'image',
    format: 'jpg',
    version: 123,
    bytes: 12000,
    originalName: `${name}.jpg`,
    ownerUid,
    category: 'admission',
    deliveryType: 'authenticated'
  });
  const base = {
    applicantUid: 'applicant-a',
    admissionPathway: 'cadet_college',
    admissionType: 'cadet_college',
    status: 'verification_pending',
    fullName: 'Applicant A',
    email: 'applicant@example.com',
    course: 'Cadet College',
    photoBase64: asset('photo'),
    fatherCnicFrontDoc: asset('father-front'),
    fatherCnicBackDoc: asset('father-back'),
    motherCnicFrontDoc: asset('mother-front'),
    motherCnicBackDoc: asset('mother-back'),
    studentBFormDoc: asset('student-bform'),
    submittedAt: new Date()
  };

  await assertSucceeds(setDoc(doc(db, 'admission_applications/cadet-cloudinary'), base));
  await assertFails(setDoc(doc(db, 'admission_applications/cadet-missing-doc'), {
    ...base,
    studentBFormDoc: ''
  }));
  await assertFails(setDoc(doc(db, 'admission_applications/cadet-foreign-asset'), {
    ...base,
    studentBFormDoc: asset('student-bform', 'student-b')
  }));
});

test('applicants can update their own draft but cannot approve themselves', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(updateDoc(doc(db, 'admission_applications/draft-a'), {
    fullName: 'Updated Applicant A', currentStep: 2
  }));
  await assertFails(updateDoc(doc(db, 'admission_applications/draft-a'), {
    status: 'admitted'
  }));
  await assertFails(updateDoc(doc(db, 'admission_applications/draft-a'), {
    reviewedBy: 'Applicant A'
  }));
});

test('applicants cannot alter a submitted admission decision or delete a submitted application', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertFails(updateDoc(doc(db, 'admission_applications/submitted-a'), {
    status: 'admitted'
  }));
  await assertFails(updateDoc(doc(db, 'admission_applications/submitted-a'), {
    assignedRollNo: 'ISS-2026-999'
  }));
  await assertFails(setDoc(doc(db, 'admission_applications/submitted-a'), {
    status: 'rejected'
  }, { merge: true }));
  await assertFails(deleteDoc(doc(db, 'admission_applications/submitted-a')));
});

test('anonymous users cannot inject arbitrary admission application fields', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(db, 'admission_applications/malicious'), {
    status: 'admitted',
    isSuperAdmin: true,
    applicantUid: 'victim',
    fullName: 'Injected'
  }));
});


test('applicants can create a minimal owned draft but cannot create a privileged profile', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'admission_applications/new-draft'), {
    applicantUid: 'applicant-a',
    status: 'draft',
    currentStep: 1,
    updatedAt: new Date()
  }));
  await assertFails(setDoc(doc(db, 'admission_applications/forged-draft'), {
    applicantUid: 'applicant-a',
    status: 'admitted',
    isSuperAdmin: true
  }));
});


test('anonymous scholarship registrations cannot inject administrative decisions', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(db, 'scholarship_registrations/public-entry'), {
    studentName: 'Public Candidate',
    fatherName: 'Parent',
    cnic: '12345-1234567-1',
    phone: '03001234567',
    testId: 'general-scholarship',
    testTitle: 'General Scholarship',
    status: 'pending',
    isRollNumberPublished: false,
    rollNumber: ''
  }));
  await assertFails(setDoc(doc(db, 'scholarship_registrations/forged-entry'), {
    studentName: 'Attacker',
    fatherName: 'Parent',
    cnic: '12345-1234567-1',
    phone: '03001234567',
    testId: 'general-scholarship',
    testTitle: 'General Scholarship',
    status: 'approved',
    isRollNumberPublished: true,
    scholarshipDecision: 'SELECTED',
    awardPercentage: 100,
    assignedRollNo: 'ISS-001'
  }));
});

test('authenticated applicants can create only registrations linked to their UID', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(setDoc(doc(db, 'scholarship_registrations/owned-entry'), {
    applicantUid: 'applicant-a',
    studentName: 'Applicant A',
    fatherName: 'Parent',
    cnic: '12345-1234567-1',
    phone: '03001234567',
    testId: 'general-scholarship',
    testTitle: 'General Scholarship',
    status: 'pending',
    isRollNumberPublished: false,
    rollNumber: ''
  }));
  await assertFails(setDoc(doc(db, 'scholarship_registrations/other-entry'), {
    applicantUid: 'student-b',
    studentName: 'Applicant A',
    fatherName: 'Parent',
    cnic: '12345-1234567-1',
    phone: '03001234567',
    testId: 'general-scholarship',
    testTitle: 'General Scholarship',
    status: 'pending',
    isRollNumberPublished: false,
    rollNumber: ''
  }));
});


test('legacy administrators without a status field can manage program catalogue records', async () => {
  const adminDb = testEnv.authenticatedContext('admin-legacy').firestore();
  await assertSucceeds(setDoc(doc(adminDb, 'program_categories/category-a'), {
    name: 'Test Preparation'
  }));
  await assertSucceeds(setDoc(doc(adminDb, 'programs/program-a'), {
    title: 'MDCAT Preparation'
  }));

  const applicantDb = testEnv.authenticatedContext('applicant-a').firestore();
  await assertFails(setDoc(doc(applicantDb, 'program_categories/forbidden'), {
    name: 'Injected category'
  }));
  await assertFails(setDoc(doc(applicantDb, 'programs/forbidden'), {
    title: 'Injected programme'
  }));
});

test('applicant can select an admission pathway once, but cannot switch it later', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(updateDoc(doc(db, 'users/applicant-a'), {
    admissionPathway: 'regular_coaching',
    admissionType: 'regular_coaching'
  }));
  await assertFails(updateDoc(doc(db, 'users/applicant-a'), {
    admissionPathway: 'cadet_college',
    admissionType: 'cadet_college'
  }));
});

// Cloudinary-backed pathway validation is covered by the strict asset metadata tests above.

test('applicant cannot submit an application for a pathway different from their profile', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertSucceeds(updateDoc(doc(db, 'users/applicant-a'), {
    admissionPathway: 'cadet_college',
    admissionType: 'cadet_college'
  }));
  await assertFails(setDoc(doc(db, 'admission_applications/pathway-mismatch'), {
    applicantUid: 'applicant-a',
    status: 'verification_pending',
    fullName: 'Applicant A',
    email: 'applicant@example.com',
    course: 'IELTS Preparation',
    admissionPathway: 'regular_coaching',
    admissionType: 'regular_coaching',
    photoBase64: 'cloudinary-photo'
  }));
});


test('applicants can create drafts for any of the five independent application types', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const kinds = ['cadet_college', 'regular_coaching', 'competitive_exam', 'english_language', 'scholarship'];
  for (const kind of kinds) {
    await assertSucceeds(setDoc(doc(db, 'applications/draft-' + kind), {
      applicantUid: 'applicant-a',
      applicationKind: kind,
      title: kind,
      fields: { fullName: 'Applicant A' },
      documents: {},
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date()
    }));
  }
});

test('five-pathway application drafts cannot be created for another UID or contain public file bytes', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  await assertFails(setDoc(doc(db, 'applications/spoofed'), {
    applicantUid: 'student-b',
    applicationKind: 'english_language',
    title: 'English Language',
    fields: { fullName: 'Applicant A' },
    documents: {},
    status: 'draft'
  }));
  await assertFails(setDoc(doc(db, 'applications/invalid-document'), {
    applicantUid: 'applicant-a',
    applicationKind: 'cadet_college',
    title: 'Cadet College',
    fields: { fullName: 'Applicant A' },
    documents: { profilePhoto: 'data:image/jpeg;base64,AAAA' },
    status: 'draft'
  }));
});

test('submitted Cadet College workspace applications require applicant-owned private documents', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const asset = (name, ownerUid = 'applicant-a') => JSON.stringify({
    provider: 'cloudinary',
    publicId: 'iss/private/' + ownerUid + '/admission/' + name,
    resourceType: 'image',
    format: 'jpg',
    version: 123,
    bytes: 12000,
    originalName: name + '.jpg',
    ownerUid,
    category: 'admission',
    deliveryType: 'authenticated'
  });
  const documents = {
    studentIdentity: asset('student-id'),
    fatherCnicFront: asset('father-front'),
    fatherCnicBack: asset('father-back'),
    motherCnicFront: asset('mother-front'),
    motherCnicBack: asset('mother-back'),
    academicResult: asset('result'),
    schoolLeaving: asset('leaving'),
    characterCertificate: asset('character'),
    profilePhoto: asset('photo')
  };
  const base = {
    applicantUid: 'applicant-a',
    applicationKind: 'cadet_college',
    title: 'Cadet College Admission Test',
    fields: { fullName: 'Applicant A', desiredEntryLevel: 'Class 8' },
    documents,
    status: 'submitted',
    createdAt: new Date(),
    updatedAt: new Date(),
    submittedAt: new Date()
  };
  await assertSucceeds(setDoc(doc(db, 'applications/cadet-submitted'), base));
  await assertFails(setDoc(doc(db, 'applications/cadet-forged'), {
    ...base,
    documents: { ...documents, motherCnicBack: asset('foreign', 'student-b') }
  }));
  await assertFails(updateDoc(doc(db, 'applications/cadet-submitted'), {
    status: 'approved'
  }));
});

test('admins can review and update application workspace status', async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'applications/admin-review'), {
      applicantUid: 'applicant-a',
      applicationKind: 'english_language',
      title: 'English Language',
      fields: { fullName: 'Applicant A' },
      documents: {},
      status: 'submitted'
    });
  });
  const db = testEnv.authenticatedContext('admin-a').firestore();
  await assertSucceeds(updateDoc(doc(db, 'applications/admin-review'), {
    status: 'approved',
    reviewedAt: new Date()
  }));
});


test('newly registered authenticated applicants can create and save drafts before profile provisioning', async () => {
  const db = testEnv.authenticatedContext('new-applicant-no-profile').firestore();
  const draft = doc(db, 'applications/onboarding-draft');
  await assertSucceeds(setDoc(draft, {
    applicantUid: 'new-applicant-no-profile',
    applicationKind: 'cadet_college',
    title: 'Cadet College Admission Test',
    fields: { fullName: 'New Applicant' },
    documents: {},
    status: 'draft',
    createdAt: new Date(),
    updatedAt: new Date()
  }));
  await assertSucceeds(updateDoc(draft, {
    fields: { fullName: 'New Applicant', desiredEntryLevel: 'Class 8' },
    updatedAt: new Date()
  }));
});

test('application workspace rejects suspended or existing non-applicant profiles', async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'users/suspended-applicant'), {
      uid: 'suspended-applicant', role: 'applicant', status: 'suspended'
    });
  });
  const suspendedDb = testEnv.authenticatedContext('suspended-applicant').firestore();
  await assertFails(setDoc(doc(suspendedDb, 'applications/suspended-draft'), {
    applicantUid: 'suspended-applicant',
    applicationKind: 'cadet_college',
    title: 'Cadet College',
    fields: {},
    documents: {},
    status: 'draft'
  }));
  const teacherDb = testEnv.authenticatedContext('teacher-a').firestore();
  await assertFails(setDoc(doc(teacherDb, 'applications/teacher-draft'), {
    applicantUid: 'teacher-a',
    applicationKind: 'cadet_college',
    title: 'Cadet College',
    fields: {},
    documents: {},
    status: 'draft'
  }));
});


test('Cadet College draft can be submitted with the exact Cloudinary upload-service metadata', async () => {
  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const draft = doc(db, 'applications/cadet-draft-to-submit');
  await assertSucceeds(setDoc(draft, {
    applicantUid: 'applicant-a',
    applicantEmail: 'applicant@example.com',
    applicantDisplayName: 'Applicant A',
    applicationKind: 'cadet_college',
    title: 'Cadet College Admission Test',
    fields: { fullName: 'Applicant A', desiredEntryLevel: 'Class 8' },
    documents: {},
    status: 'draft',
    createdAt: new Date(),
    updatedAt: new Date()
  }));

  // Match CloudinaryAsset property order and the API signer's private public_id.
  const asset = (name) => JSON.stringify({
    provider: 'cloudinary',
    publicId: 'iss/private/applicant-a/admission/doc_1796200000_' + name,
    resourceType: 'image',
    format: 'jpg',
    version: 123,
    bytes: 12000,
    originalName: name + '.jpg',
    ownerUid: 'applicant-a',
    category: 'admission',
    deliveryType: 'authenticated'
  });
  const documents = {
    studentIdentity: asset('student-id'),
    fatherCnicFront: asset('father-front'),
    fatherCnicBack: asset('father-back'),
    motherCnicFront: asset('mother-front'),
    motherCnicBack: asset('mother-back'),
    academicResult: asset('academic-result'),
    schoolLeaving: asset('school-leaving'),
    characterCertificate: asset('character-certificate'),
    profilePhoto: asset('profile-photo')
  };

  await assertFails(updateDoc(draft, {
    documents: { ...documents, profilePhoto: JSON.stringify({
      provider: 'cloudinary',
      publicId: 'iss/private/student-b/admission/doc_foreign',
      resourceType: 'image',
      format: 'jpg',
      version: 123,
      bytes: 12000,
      originalName: 'foreign.jpg',
      ownerUid: 'student-b',
      category: 'admission',
      deliveryType: 'authenticated'
    }) },
    updatedAt: new Date()
  }));

  await assertSucceeds(updateDoc(draft, {
    fields: { fullName: 'Applicant A', desiredEntryLevel: 'Class 8' },
    documents,
    status: 'submitted',
    submittedAt: new Date(),
    updatedAt: new Date()
  }));
});

test('applicants can upload only requested provision documents without changing the decision or original form', async () => {
  await testEnv.withSecurityRulesDisabled(async context => {
    await setDoc(doc(context.firestore(), 'applications/provision-a'), {
      applicantUid: 'applicant-a',
      applicationKind: 'cadet_college',
      title: 'Cadet College Admission Test',
      fields: { fullName: 'Applicant A', desiredEntryLevel: 'Class 8' },
      documents: {},
      status: 'provision',
      provisionRequestedDocs: [{ id: 'additionalResult', label: 'Additional result', status: 'pending' }]
    });
  });

  const db = testEnv.authenticatedContext('applicant-a').firestore();
  const ref = doc(db, 'applications/provision-a');
  const privateAsset = JSON.stringify({
    provider: 'cloudinary',
    publicId: 'iss/private/applicant-a/admission/additional-result',
    resourceType: 'raw',
    format: 'pdf',
    version: 123,
    bytes: 12000,
    originalName: 'additional-result.pdf',
    ownerUid: 'applicant-a',
    category: 'admission',
    deliveryType: 'authenticated'
  });

  await assertSucceeds(updateDoc(ref, {
    provisionUploads: { additionalResult: privateAsset },
    studentProvisionReply: 'I have attached the requested result.',
    updatedAt: new Date()
  }));
  await assertFails(updateDoc(ref, { status: 'approved' }));
  await assertFails(updateDoc(ref, { status: 'submitted' }));
  await assertFails(updateDoc(ref, { fields: { fullName: 'Changed name' } }));
  await assertFails(updateDoc(ref, { provisionRequestedDocs: [] }));
  await assertFails(updateDoc(ref, { reviewedBy: 'Applicant A' }));
});


test('students cannot directly read question snapshots; student paper access is mediated by the eligibility API', async () => {
  const db = testEnv.authenticatedContext('student-a').firestore();
  await assertSucceeds(getDoc(doc(db, 'paper_exams/paper-published')));
  await assertFails(getDoc(doc(db, 'paper_exams/paper-published/student_versions/1/questions/q1')));
  await assertFails(getDoc(doc(db, 'paper_exams/paper-published/versions/1/questions/q1')));
  await assertFails(getDoc(doc(db, 'paper_exams/paper-draft')));
});

test('paper exam drafts and answer keys are restricted to their owning teacher and administrators', async () => {
  const ownerDb = testEnv.authenticatedContext('teacher-a').firestore();
  const otherDb = testEnv.authenticatedContext('student-b').firestore();
  await assertSucceeds(getDoc(doc(ownerDb, 'paper_exams/paper-draft')));
  await assertSucceeds(getDoc(doc(ownerDb, 'paper_exams/paper-published/versions/1/questions/q1')));
  await assertFails(getDoc(doc(otherDb, 'paper_exams/paper-draft')));
  await assertFails(setDoc(doc(otherDb, 'paper_exams/unauthorized'), {
    title: 'Injected exam', status: 'DRAFT', createdBy: 'student-b'
  }));
});


test('paper attempt records are private to the student and assigned examination staff', async () => {
  const studentDb = testEnv.authenticatedContext('student-a').firestore();
  const otherStudentDb = testEnv.authenticatedContext('student-b').firestore();
  const teacherDb = testEnv.authenticatedContext('teacher-a').firestore();
  await assertSucceeds(getDoc(doc(studentDb, 'paper_attempts/attempt-student-a')));
  await assertFails(getDoc(doc(studentDb, 'paper_attempts/attempt-pending-result')));
  await assertFails(getDoc(doc(otherStudentDb, 'paper_attempts/attempt-student-a')));
  await assertSucceeds(getDoc(doc(teacherDb, 'paper_attempts/attempt-student-a')));
  await assertFails(updateDoc(doc(studentDb, 'paper_attempts/attempt-student-a'), { answers: { q1: 'spoofed' } }));
});
