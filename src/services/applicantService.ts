import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  deleteDoc 
} from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { uploadFileToCloudinary, serializeCloudinaryAsset, parseCloudinaryAsset } from './cloudinaryUploadService';
import { AdmissionApplication } from '../types';
import { ScholarshipRegistration } from './scholarshipTestService';
import { sanitizeFirestorePayload, validateDocumentUrls } from '../utils/firestoreSanitizer';
import { generateDocketNumber } from '../utils/docketIdFormatter';

export async function uploadBase64IfNeeded(base64Str: string | undefined, pathPrefix: string, docName: string, category: 'admission' | 'scholarship' = 'admission'): Promise<string> {
  if (!base64Str) return '';
  if (parseCloudinaryAsset(base64Str)) return base64Str;
  if (!base64Str.startsWith('data:')) return base64Str;
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in before uploading admission documents.');
  if (pathPrefix !== user.uid) throw new Error('The signed-in account does not own this document upload.');

  try {
    const response = await fetch(base64Str);
    const blob = await response.blob();
    const extension = blob.type === 'application/pdf' ? 'pdf'
      : blob.type === 'image/png' ? 'png'
      : blob.type === 'image/webp' ? 'webp'
      : blob.type === 'application/msword' ? 'doc'
      : blob.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ? 'docx'
      : 'jpg';
    const file = new File([blob], `${docName.replace(/[^a-zA-Z0-9_-]/g, '_')}.${extension}`, { type: blob.type || 'image/jpeg' });
    const asset = await uploadFileToCloudinary(file, category, user.uid, undefined, 10);
    return serializeCloudinaryAsset(asset);
  } catch (err) {
    console.error(`Failed to upload ${docName} to Cloudinary:`, err);
    throw new Error(`Failed to upload document (${docName}). Please check your connection and try again.`);
  }
}
export function formatCnic(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function cleanCnicDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export interface ApplicantRegistrationPayload {
  admissionPathway?: 'cadet_college' | 'regular_coaching';
  admissionType?: 'cadet_college' | 'regular_coaching';
  name: string;
  fatherName: string;
  motherName?: string;
  cnic: string;
  dob: string;
  phone: string;
  landline?: string;
  fatherUnavailable?: boolean;
  fatherContact?: string;
  fatherWhatsApp?: string;
  motherContact?: string;
  motherWhatsApp?: string;
  guardianWhatsApp?: string;
  lastCurrentSchool?: string;
  lastCurrentClass?: string;
  lastExamPercentage?: string;
  englishProficiency?: string;
  socialMediaAccounts?: string;
  hobbies?: string;
  allergies?: string;
  medicalCondition?: string;
  parentUndertakingAccepted?: boolean;
  parentUndertakingParentName?: string;
  parentUndertakingDate?: string;
  parentUndertakingAcceptedAt?: string;
  email: string;
  password?: string;
  gender?: string;
  religion?: string;
  nationality?: string;
  domicile?: string;
  permanentAddress?: string;
  currentAddress?: string;

  // Academic Information
  previousSchool?: string;
  lastClassPassed?: string;
  lastPassingYear?: string;
  academicRecords?: Array<{
    exam: string;
    boardUniversity: string;
    rollNumber: string;
    passingYear: string;
    totalMarks: number | string;
    obtainedMarks: number | string;
    gradeDivision: string;
  }>;

  // Program Selection
  campusDivision?: string;
  degreeLevel?: string;
  course: string;
  programId?: string;
  shiftPreference?: 'Morning' | 'Evening' | 'Weekend';

  // Guardian & Emergency Information
  guardianName?: string;
  guardianCnic?: string;
  relationToStudent?: string;
  guardianOccupation?: string;
  guardianIncome?: string;
  guardianPhone?: string;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyContactPhone?: string;

  // Additional Required Fields
  declarationAgreed?: boolean;
  applicantSignature?: string;
  parentSignature?: string;
  feeChallanNo?: string;
  feeBankName?: string;
  feeDepositDate?: string;
  feeAmount?: number | string;
  medicalHistory?: string;
  siblingInfo?: string;

  // Uploaded Documents
  photoBase64?: string;
  candidateCnicDoc?: string;
  parentCnicDoc?: string;
  lastExamDmcDoc?: string;
  slcDoc?: string;
  feeChallanDoc?: string;
  nocEquivalenceDoc?: string;
  fatherCnicFrontDoc?: string;
  fatherCnicBackDoc?: string;
  motherCnicFrontDoc?: string;
  motherCnicBackDoc?: string;
  studentBFormDoc?: string;

  docketNumber?: string;
  message?: string;
  draftId?: string;
  customFields?: Record<string, any>;
  dynamicDocuments?: Record<string, string>;
}

/**
 * 1. Creates applicant account and records admission application
 */
export async function registerApplicantAndSubmitAdmission(
  payload: ApplicantRegistrationPayload,
  existingUid?: string
): Promise<{ uid: string; applicationId: string; docketNumber: string }> {
  const cleanEmail = payload.email.toLowerCase().trim();
  const cleanCnic = formatCnic(payload.cnic);
  let uid = existingUid;

  // 1. Create Firebase Auth account if not already logged in
  if (!uid) {
    if (!payload.password || payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    try {
      const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
      uid = userCred.user.uid;
      await updateProfile(userCred.user, {
        displayName: payload.name.trim()
      });
    } catch (authErr: any) {
      if (authErr?.code === 'auth/email-already-in-use') {
        // Try sign-in if credentials match
        try {
          const signCred = await signInWithEmailAndPassword(auth, cleanEmail, payload.password);
          uid = signCred.user.uid;
        } catch {
          throw new Error('An account with this email already exists. Please log in or use another email.');
        }
      } else {
        throw authErr;
      }
    }
  }

  if (!uid) {
    throw new Error('Failed to resolve applicant authentication.');
  }

  // 1.5. Upload base64 documents and images to authenticated Cloudinary storage in parallel
  const storageFolder = uid || cleanCnic || 'applicant_' + Date.now();
  const [
    photoUrl,
    candidateCnicUrl,
    parentCnicUrl,
    lastExamDmcUrl,
    slcUrl,
    feeChallanUrl,
    nocEquivalenceUrl
  ] = await Promise.all([
    uploadBase64IfNeeded(payload.photoBase64, storageFolder, 'photo'),
    uploadBase64IfNeeded(payload.candidateCnicDoc, storageFolder, 'candidateCnic'),
    uploadBase64IfNeeded(payload.parentCnicDoc, storageFolder, 'parentCnic'),
    uploadBase64IfNeeded(payload.lastExamDmcDoc, storageFolder, 'lastExamDmc'),
    uploadBase64IfNeeded(payload.slcDoc, storageFolder, 'slc'),
    uploadBase64IfNeeded(payload.feeChallanDoc, storageFolder, 'feeChallan'),
    uploadBase64IfNeeded(payload.nocEquivalenceDoc, storageFolder, 'nocEquivalence')
  ]);

  const processedDynamicDocs: Record<string, string> = {};
  if (payload.dynamicDocuments && Object.keys(payload.dynamicDocuments).length > 0) {
    const dynamicKeys = Object.keys(payload.dynamicDocuments);
    const dynamicUrls = await Promise.all(
      dynamicKeys.map(key => uploadBase64IfNeeded(payload.dynamicDocuments![key], storageFolder, `dynamic_${key}`))
    );
    dynamicKeys.forEach((key, idx) => {
      processedDynamicDocs[key] = dynamicUrls[idx];
    });
  }

  // 2. Set/Update user profile in users/{uid} as applicant
  const userRef = doc(db, 'users', uid);
  const existingUserDoc = await getDoc(userRef);
  const applicantProfileUpdate: Record<string, any> = {
    displayName: payload.name.trim(),
    fullName: payload.name.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    photoBase64: photoUrl,
    programApplied: payload.course,
    updatedAt: serverTimestamp()
  };

  // Role, email, UID, and application/enrollment status are immutable to the
  // applicant after account creation. Only initialize them for a new profile.
  if (!existingUserDoc.exists()) {
    Object.assign(applicantProfileUpdate, {
      uid,
      email: cleanEmail,
      role: 'applicant',
      applicantStatus: 'verification_pending',
      enrollmentStatus: 'applicant',
      createdAt: serverTimestamp(),
      admissionPathway: payload.admissionPathway || payload.admissionType || 'cadet_college',
      admissionType: payload.admissionPathway || payload.admissionType || 'cadet_college'
    });
  } else {
    const existingProfile = existingUserDoc.data();
    if (!existingProfile.admissionPathway && !existingProfile.admissionType) {
      applicantProfileUpdate.admissionPathway = payload.admissionPathway || payload.admissionType || 'cadet_college';
      applicantProfileUpdate.admissionType = applicantProfileUpdate.admissionPathway;
    }
  }

  await setDoc(userRef, applicantProfileUpdate, { merge: true });

  // 3. Save official admission application (update existing draft doc or create new doc)
  const appRef = payload.draftId 
    ? doc(db, 'admission_applications', payload.draftId)
    : doc(collection(db, 'admission_applications'));

  // Generate official academic docket number (ISS-YYYY-XXXXX)
  const docketNumber = payload.docketNumber || generateDocketNumber();

  const applicationData: AdmissionApplication = {
    id: appRef.id,
    admissionPathway: payload.admissionPathway || payload.admissionType || 'cadet_college',
    admissionType: payload.admissionPathway || payload.admissionType || 'cadet_college',
    docketNumber: docketNumber,
    applicantUid: uid,
    fullName: payload.name.trim(),
    name: payload.name.trim(),
    fatherName: payload.fatherName.trim(),
    motherName: payload.motherName?.trim() || '',
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    landline: payload.landline?.trim() || '',
    fatherUnavailable: Boolean(payload.fatherUnavailable),
    fatherContact: payload.fatherContact || '',
    fatherWhatsApp: payload.fatherWhatsApp || '',
    motherContact: payload.motherContact || '',
    motherWhatsApp: payload.motherWhatsApp || '',
    guardianWhatsApp: payload.guardianWhatsApp || '',
    lastCurrentSchool: payload.lastCurrentSchool || '',
    lastCurrentClass: payload.lastCurrentClass || '',
    lastExamPercentage: payload.lastExamPercentage || '',
    englishProficiency: payload.englishProficiency || '',
    socialMediaAccounts: payload.socialMediaAccounts || '',
    hobbies: payload.hobbies || '',
    allergies: payload.allergies || '',
    medicalCondition: payload.medicalCondition || '',
    parentUndertakingAccepted: Boolean(payload.parentUndertakingAccepted),
    parentUndertakingParentName: payload.parentUndertakingParentName || '',
    parentUndertakingDate: payload.parentUndertakingDate || '',
    parentUndertakingAcceptedAt: payload.parentUndertakingAcceptedAt || '',
    email: cleanEmail,
    gender: payload.gender || 'Male',
    religion: payload.religion || 'Islam',
    nationality: payload.nationality || 'Pakistani',
    domicile: payload.domicile || '',
    permanentAddress: payload.permanentAddress || '',
    currentAddress: payload.currentAddress || '',

    // Academic Information
    previousSchool: payload.previousSchool || '',
    lastClassPassed: payload.lastClassPassed || '',
    lastPassingYear: payload.lastPassingYear || '',
    academicRecords: payload.academicRecords || [],

    // Program Selection
    campusDivision: payload.campusDivision || 'Main Campus',
    degreeLevel: payload.degreeLevel || 'Coaching Program',
    course: payload.course,
    enrolledProgram: payload.course,
    programId: payload.programId || '',
    shiftPreference: payload.shiftPreference || 'Morning',

    // Guardian & Emergency Information
    guardianName: payload.guardianName || payload.fatherName.trim(),
    guardianCnic: payload.guardianCnic ? formatCnic(payload.guardianCnic) : '',
    relationToStudent: payload.relationToStudent || 'Father',
    guardianOccupation: payload.guardianOccupation || '',
    guardianIncome: payload.guardianIncome || '',
    guardianPhone: payload.guardianPhone || '',
    emergencyContactName: payload.emergencyContactName || '',
    emergencyContactRelation: payload.emergencyContactRelation || '',
    emergencyContactPhone: payload.emergencyContactPhone || '',

    // Additional Required Fields
    declarationAgreed: payload.declarationAgreed ?? true,
    applicantSignature: payload.applicantSignature || payload.name.trim(),
    parentSignature: payload.parentSignature || payload.fatherName.trim(),
    feeChallanNo: payload.feeChallanNo || '',
    feeBankName: payload.feeBankName || '',
    feeDepositDate: payload.feeDepositDate || '',
    feeAmount: payload.feeAmount || '',
    medicalHistory: payload.medicalHistory || 'None',
    siblingInfo: payload.siblingInfo || '',

    // Uploaded Documents (authenticated Cloudinary asset references)
    photoBase64: photoUrl,
    candidateCnicDoc: candidateCnicUrl,
    parentCnicDoc: parentCnicUrl,
    lastExamDmcDoc: lastExamDmcUrl,
    slcDoc: slcUrl,
    feeChallanDoc: feeChallanUrl,
    nocEquivalenceDoc: nocEquivalenceUrl,
    fatherCnicFrontDoc: processedDynamicDocs.fatherCnicFrontDoc || payload.fatherCnicFrontDoc || '',
    fatherCnicBackDoc: processedDynamicDocs.fatherCnicBackDoc || payload.fatherCnicBackDoc || '',
    motherCnicFrontDoc: processedDynamicDocs.motherCnicFrontDoc || payload.motherCnicFrontDoc || '',
    motherCnicBackDoc: processedDynamicDocs.motherCnicBackDoc || payload.motherCnicBackDoc || '',
    studentBFormDoc: processedDynamicDocs.studentBFormDoc || payload.studentBFormDoc || '',

    message: payload.message?.trim() || '',
    customFields: payload.customFields || {},
    dynamicDocuments: processedDynamicDocs,
    status: 'verification_pending',
    submittedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // Guard: validate that all attached documents are valid HTTPS URLs and never raw File/Blob objects
  validateDocumentUrls({
    photo: photoUrl,
    candidateCnic: candidateCnicUrl,
    parentCnic: parentCnicUrl,
    lastExamDmc: lastExamDmcUrl,
    slc: slcUrl,
    feeChallan: feeChallanUrl,
    nocEquivalence: nocEquivalenceUrl,
    fatherCnicFront: processedDynamicDocs.fatherCnicFrontDoc || payload.fatherCnicFrontDoc || '',
    fatherCnicBack: processedDynamicDocs.fatherCnicBackDoc || payload.fatherCnicBackDoc || '',
    motherCnicFront: processedDynamicDocs.motherCnicFrontDoc || payload.motherCnicFrontDoc || '',
    motherCnicBack: processedDynamicDocs.motherCnicBackDoc || payload.motherCnicBackDoc || '',
    studentBForm: processedDynamicDocs.studentBFormDoc || payload.studentBFormDoc || '',
    ...processedDynamicDocs
  }, 'Admission Document');

  const sanitizedApplicationData = sanitizeFirestorePayload(applicationData);

  try {
    await setDoc(appRef, sanitizedApplicationData);
  } catch (err: any) {
    if (err?.code === 'invalid-argument' || err?.message?.includes('exceeds') || err?.message?.includes('maximum size')) {
      throw new Error('Uploaded documents exceed Firestore document size limit (1MB). Please upload smaller or compressed photos.');
    }
    handleFirestoreError(err, OperationType.CREATE, `admission_applications/${appRef.id}`);
  }

  // 4. Also store in admission_enquiries for backward compatibility
  try {
    await addDoc(collection(db, 'admission_enquiries'), {
      id: appRef.id,
      applicationId: appRef.id,
      docketNumber: docketNumber,
      applicantUid: uid,
      name: payload.name.trim(),
      fullName: payload.name.trim(),
      fatherName: payload.fatherName.trim(),
      cnic: cleanCnic,
      dob: payload.dob,
      email: cleanEmail,
      phone: payload.phone.trim(),
      course: payload.course,
      message: payload.message?.trim() || '',
      photoBase64: photoUrl || '',
      photoUrl: photoUrl || '',
      status: 'verification_pending',
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp()
    });
  } catch (e) {
    console.warn("admission_enquiries sync warning:", e);
  }

  // 5. Clean up any remaining draft applications for this applicant so the "Resume Application" status is immediately removed
  try {
    if (uid) {
      const qDraftsUid = query(
        collection(db, 'admission_applications'),
        where('applicantUid', '==', uid),
        where('status', '==', 'draft')
      );
      const snapDraftsUid = await getDocs(qDraftsUid);
      for (const d of snapDraftsUid.docs) {
        if (d.id !== appRef.id) {
          await deleteDoc(d.ref);
        }
      }
    }
  } catch (cleanErr) {
    console.warn("Draft cleanup warning:", cleanErr);
  }

  return { uid, applicationId: appRef.id, docketNumber };
}

/**
 * 2. Subscribe to candidate's admission applications
 */
export function subscribeToApplicantAdmissions(
  applicantUid: string,
  applicantEmail: string,
  applicantCnic: string,
  callback: (apps: AdmissionApplication[]) => void
): () => void {
  // Never subscribe to the entire private admissions collection and filter in the browser.
  // Firestore rules cannot authorize client-side filtering of other applicants' records.
  if (!applicantUid) {
    callback([]);
    return () => undefined;
  }

  const q = query(
    collection(db, 'admission_applications'),
    where('applicantUid', '==', applicantUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const applications = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as AdmissionApplication));
      applications.sort((a, b) => {
        const tA = a.submittedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
        const tB = b.submittedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
        return tB - tA;
      });
      callback(applications);
    },
    (err) => {
      console.error('Applicant admissions subscription error:', err);
      callback([]);
    }
  );
}

/**
 * 3. Subscribe to candidate's scholarship registrations
 */
export function subscribeToApplicantScholarships(
  applicantUid: string,
  applicantEmail: string,
  applicantCnic: string,
  callback: (regs: ScholarshipRegistration[]) => void
): () => void {
  // Scope the Firestore query itself to the authenticated applicant. Never download
  // every applicant's private scholarship record and filter by email/CNIC in the browser.
  if (!applicantUid) {
    callback([]);
    return () => undefined;
  }

  const q = query(
    collection(db, 'scholarship_registrations'),
    where('applicantUid', '==', applicantUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const registrations = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as ScholarshipRegistration));
      registrations.sort((a, b) => {
        const tA = a.appliedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
        const tB = b.appliedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
        return tB - tA;
      });
      callback(registrations);
    },
    (err) => {
      console.error("Applicant scholarships subscription error:", err);
      callback([]);
    }
  );
}

/**
 * 4. Register applicant account and record scholarship application
 */
export async function registerApplicantAndSubmitScholarship(
  payload: {
    studentName: string;
    fatherName: string;
    cnic: string;
    dob: string;
    phone: string;
    email: string;
    password?: string;
    photoBase64?: string;
    scholarshipData: any;
  },
  existingUid?: string
): Promise<{ uid: string; registrationId: string }> {
  const cleanEmail = payload.email.toLowerCase().trim();
  const cleanCnic = formatCnic(payload.cnic);
  let uid = existingUid;

  // 1. Create Firebase Auth account if not already logged in
  if (!uid) {
    if (!payload.password || payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    try {
      const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, payload.password);
      uid = userCred.user.uid;
      await updateProfile(userCred.user, {
        displayName: payload.studentName.trim()
      });
    } catch (authErr: any) {
      if (authErr?.code === 'auth/email-already-in-use') {
        try {
          const signCred = await signInWithEmailAndPassword(auth, cleanEmail, payload.password);
          uid = signCred.user.uid;
        } catch {
          throw new Error('An account with this email already exists. Please log in or use another email.');
        }
      } else {
        throw authErr;
      }
    }
  }

  if (!uid) {
    throw new Error('Failed to resolve applicant authentication.');
  }

  // 2. Upload scholarship identity documents to private Cloudinary before writing Firestore.
  const uploadedScholarshipData = { ...payload.scholarshipData };
  const scholarshipFields = ['candidateCnicDoc', 'parentCnicDoc', 'lastExamDmcDoc', 'incomeProofDoc'];
  for (const field of scholarshipFields) {
    const value = uploadedScholarshipData[field];
    if (typeof value === 'string' && value.startsWith('data:')) {
      uploadedScholarshipData[field] = await uploadBase64IfNeeded(value, uid, field, 'scholarship');
    }
  }
  const uploadedPhoto = await uploadBase64IfNeeded(payload.photoBase64 || uploadedScholarshipData.applicantPhotoUrl || '', uid, 'photo', 'scholarship');
  const supportingDocuments = scholarshipFields
    .map((field) => uploadedScholarshipData[field])
    .filter((value) => typeof value === 'string' && value.length > 0);

  // 3. Set/Update user profile in users/{uid} as applicant
  const userRef = doc(db, 'users', uid);
  const existingUserDoc = await getDoc(userRef);
  const scholarshipProfileUpdate: Record<string, any> = {
    displayName: payload.studentName.trim(),
    fullName: payload.studentName.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    photoBase64: uploadedPhoto || '',
    updatedAt: serverTimestamp()
  };
  if (!existingUserDoc.exists()) {
    Object.assign(scholarshipProfileUpdate, {
      uid,
      email: cleanEmail,
      role: 'applicant',
      applicantStatus: 'pending',
      enrollmentStatus: 'applicant',
      admissionPathway: 'scholarship',
      admissionType: 'scholarship',
      createdAt: serverTimestamp()
    });
  } else {
    const existingProfile = existingUserDoc.data();
    // Do not overwrite an established applicant pathway; initialize only unassigned profiles.
    if (!existingProfile.admissionPathway && !existingProfile.admissionType) {
      scholarshipProfileUpdate.admissionPathway = 'scholarship';
      scholarshipProfileUpdate.admissionType = 'scholarship';
    }
  }
  await setDoc(userRef, scholarshipProfileUpdate, { merge: true });

  // 4. Create Scholarship Registration in scholarship_registrations
  const regRef = doc(collection(db, 'scholarship_registrations'));
  const randomTrackingSuffix = Math.floor(100000 + Math.random() * 900000);
  const trackingId = `ISS-SCH-${randomTrackingSuffix}`;

  const regData = {
    ...uploadedScholarshipData,
    id: regRef.id,
    applicantUid: uid,
    trackingId: payload.scholarshipData.trackingId || trackingId,
    studentName: payload.studentName.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    cleanCnic: cleanCnicDigits(cleanCnic),
    phone: payload.phone.trim(),
    email: cleanEmail,
    dob: payload.dob,
    applicantPhotoUrl: uploadedPhoto || '',
    supportingDocumentsBase64: supportingDocuments,
    status: 'pending',
    isRollNumberPublished: false,
    appliedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  await setDoc(regRef, regData);

  return { uid, registrationId: regRef.id };
}

/**
 * 5. Admin passes provision on admission application
 * Updates status to 'provision' and records remarks & requested documents
 */
export async function applyAdmissionProvision(
  applicationId: string,
  remarks: string,
  requestedDocs: Array<{
    id: string;
    label: string;
    description?: string;
    required?: boolean;
    remarks?: string;
  }>,
  adminName: string = 'Admissions Officer',
  sourceCollection: 'admission_applications' | 'applications' = 'admission_applications'
): Promise<void> {
  const appRef = doc(db, sourceCollection, applicationId);
  const snap = await getDoc(appRef);
  if (!snap.exists()) {
    throw new Error('Application document not found.');
  }

  const existingData = snap.data();
  const provisionDocs = requestedDocs.map(d => ({
    id: d.id,
    label: d.label,
    description: d.description || '',
    required: d.required !== false,
    remarks: d.remarks || '',
    status: 'pending' as const
  }));

  const provisionRecord = {
    id: `prov-${Date.now()}`,
    createdAt: new Date().toISOString(),
    remarks: remarks.trim(),
    adminName,
    requestedDocs: provisionDocs,
    resolved: false
  };

  const history = Array.isArray(existingData.provisionHistory)
    ? [...existingData.provisionHistory, provisionRecord]
    : [provisionRecord];

  await setDoc(appRef, {
    status: 'provision',
    provisionRemarks: remarks.trim(),
    provisionRequestedDocs: provisionDocs,
    provisionHistory: history,
    updatedAt: serverTimestamp()
  }, { merge: true });

  // Synchronize candidate user profile status
  const applicantUid = existingData.applicantUid;
  if (applicantUid) {
    try {
      await setDoc(doc(db, 'users', applicantUid), {
        applicantStatus: 'provision',
        provisionNotice: remarks.trim(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("User profile sync error:", e);
    }
  }
}

/**
 * 6. Student/Applicant submits requested provision documents
 * Resolves pending items, updates documents, and resets status to verification_pending
 */
export async function submitProvisionDocuments(
  applicationId: string,
  uploadedDocs: Record<string, string>,
  studentNote?: string,
  sourceCollection: 'admission_applications' | 'applications' = 'admission_applications'
): Promise<void> {
  const appRef = doc(db, sourceCollection, applicationId);
  const snap = await getDoc(appRef);
  if (!snap.exists()) {
    throw new Error('Application document not found.');
  }

  const existingData = snap.data();
  const ownerUid = String(existingData.applicantUid || '');
  if (!ownerUid || auth.currentUser?.uid !== ownerUid) {
    throw new Error('Only the applicant who owns this application can submit provision documents.');
  }
  const processedUploads: Record<string, string> = {};
  for (const [key, value] of Object.entries(uploadedDocs)) {
    processedUploads[key] = await uploadBase64IfNeeded(value, ownerUid, key);
  }
  const currentRequested = Array.isArray(existingData.provisionRequestedDocs) 
    ? [...existingData.provisionRequestedDocs] 
    : [];

  const nowIso = new Date().toISOString();
  if (sourceCollection === 'applications') {
    const currentUploads = existingData.provisionUploads && typeof existingData.provisionUploads === 'object'
      ? existingData.provisionUploads : {};
    const mergedUploads = { ...currentUploads, ...processedUploads };
    const updatedRequestedNew = currentRequested.map(req => processedUploads[req.id]
      ? { ...req, status: 'uploaded', fileUrl: processedUploads[req.id], uploadedAt: nowIso }
      : req);
    // Keep the original student-submitted documents map unchanged. Additional
    // admin-requested files live in a separate field so the original form schema
    // and its document-key validation are never overwritten.
    await setDoc(appRef, {
      provisionUploads: mergedUploads,
      provisionRequestedDocs: updatedRequestedNew,
      status: 'submitted',
      studentProvisionReply: studentNote?.trim() || '',
      updatedAt: serverTimestamp(),
    }, { merge: true });
    if (existingData.applicantUid) {
      try {
        await setDoc(doc(db, 'users', existingData.applicantUid), {
          applicantStatus: 'verification_pending',
          updatedAt: serverTimestamp(),
        }, { merge: true });
      } catch (profileError) {
        console.warn('Applicant status profile sync failed; application reply was saved:', profileError);
      }
    }
    return;
  }

  const existingDynamic = existingData.dynamicDocuments || {};
  const mergedDynamic = { ...existingDynamic, ...processedUploads };

  // Update requested docs statuses
  const updatedRequested = currentRequested.map(req => {
    if (processedUploads[req.id]) {
      return {
        ...req,
        status: 'uploaded' as const,
        fileUrl: processedUploads[req.id],
        uploadedAt: nowIso
      };
    }
    return req;
  });

  const updates: Record<string, any> = {
    dynamicDocuments: mergedDynamic,
    provisionRequestedDocs: updatedRequested,
    status: 'verification_pending',
    updatedAt: serverTimestamp()
  };

  if (studentNote) {
    updates.studentProvisionReply = studentNote.trim();
  }

  // Also update standard top-level doc slots if applicable
  if (processedUploads['photo']) updates.photoBase64 = processedUploads['photo'];
  if (processedUploads['candidateCnicDoc']) updates.candidateCnicDoc = processedUploads['candidateCnicDoc'];
  if (processedUploads['parentCnicDoc']) updates.parentCnicDoc = processedUploads['parentCnicDoc'];
  if (processedUploads['lastExamDmcDoc']) updates.lastExamDmcDoc = processedUploads['lastExamDmcDoc'];

  await setDoc(appRef, updates, { merge: true });

  // Synchronize user profile
  const applicantUid = existingData.applicantUid;
  if (applicantUid) {
    try {
      await setDoc(doc(db, 'users', applicantUid), {
        applicantStatus: 'verification_pending',
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("User profile sync error:", e);
    }
  }
}

/**
 * 7. Admin calls student for campus Office Visit
 */
export async function scheduleOfficeVisit(
  applicationId: string,
  details: {
    scheduledDate: string;
    scheduledTime?: string;
    venue?: string;
    instructions?: string;
    contactPerson?: string;
    contactPhone?: string;
  },
  adminName: string = 'Admissions Desk',
  sourceCollection: 'admission_applications' | 'applications' = 'admission_applications'
): Promise<void> {
  const appRef = doc(db, sourceCollection, applicationId);
  const snap = await getDoc(appRef);
  if (!snap.exists()) {
    throw new Error('Application document not found.');
  }

  const existingData = snap.data();
  const nowIso = new Date().toISOString();

  const visitDetails = {
    ...details,
    venue: details.venue || 'ISS Admissions Office, Main Campus, Charsadda',
    instructions: details.instructions || 'Bring original CNIC / B-Form, Matric/F.Sc DMCs, and 4 passport size photographs.',
    updatedAt: nowIso
  };

  await setDoc(appRef, {
    status: 'office_visit_scheduled',
    officeVisitDetails: visitDetails,
    officeVisitDate: details.scheduledDate,
    officeVisitNotes: details.instructions || '',
    reviewedBy: adminName,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  }, { merge: true });

  // Synchronize user profile
  const applicantUid = existingData.applicantUid;
  if (applicantUid) {
    try {
      await setDoc(doc(db, 'users', applicantUid), {
        applicantStatus: 'office_visit_scheduled',
        officeVisitScheduled: visitDetails,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("User profile sync error:", e);
    }
  }
}

/**
 * 8. Admin edits any field in the admission application form
 */
export async function updateAdmissionApplication(
  applicationId: string,
  updatedData: Partial<AdmissionApplication>,
  adminName: string = 'Admissions Admin'
): Promise<void> {
  const appRef = doc(db, 'admission_applications', applicationId);
  await setDoc(appRef, {
    ...updatedData,
    lastEditedBy: adminName,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

/**
 * 9. Student or Admin re-uploads a specific document due to size/file issue
 */
export async function reuploadAdmissionDocument(
  applicationId: string,
  docKey: string,
  base64Url: string,
  applicantUid?: string
): Promise<void> {
  const appRef = doc(db, 'admission_applications', applicationId);
  const snap = await getDoc(appRef);
  if (!snap.exists()) {
    throw new Error('Application document not found.');
  }

  const existingData = snap.data();
  const ownerUid = String(existingData.applicantUid || '');
  if (!ownerUid) throw new Error('Application owner is missing; document upload was blocked.');
  if (auth.currentUser?.uid !== ownerUid) throw new Error('Only the applicant who owns this application can replace its documents.');
  const finalUrl = await uploadBase64IfNeeded(base64Url, ownerUid, docKey);
  const updatePayload: Record<string, any> = {
    updatedAt: serverTimestamp()
  };

  // Top-level standard docs
  if (docKey === 'photo' || docKey === 'photoBase64') {
    updatePayload.photoBase64 = finalUrl;
  } else if (docKey === 'candidateCnicDoc') {
    updatePayload.candidateCnicDoc = finalUrl;
  } else if (docKey === 'parentCnicDoc') {
    updatePayload.parentCnicDoc = finalUrl;
  } else if (docKey === 'lastExamDmcDoc') {
    updatePayload.lastExamDmcDoc = finalUrl;
  } else if (docKey === 'slcDoc') {
    updatePayload.slcDoc = finalUrl;
  } else if (docKey === 'feeChallanDoc') {
    updatePayload.feeChallanDoc = finalUrl;
  } else if (docKey === 'nocEquivalenceDoc') {
    updatePayload.nocEquivalenceDoc = finalUrl;
  } else {
    // Dynamic or provision docs
    updatePayload[`dynamicDocuments.${docKey}`] = finalUrl;
  }

  // Also update in provisionRequestedDocs if applicable
  if (Array.isArray(existingData.provisionRequestedDocs)) {
    const updatedDocs = existingData.provisionRequestedDocs.map((pDoc: any) => {
      if (pDoc.id === docKey) {
        return {
          ...pDoc,
          status: 'uploaded',
          fileUrl: finalUrl,
          uploadedAt: new Date().toISOString()
        };
      }
      return pDoc;
    });
    updatePayload.provisionRequestedDocs = updatedDocs;
  }

  await setDoc(appRef, updatePayload, { merge: true });

  if (applicantUid && (docKey === 'photo' || docKey === 'photoBase64')) {
    try {
      await setDoc(doc(db, 'users', applicantUid), {
        photoBase64: finalUrl,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (e) {
      console.warn("User photo sync warning:", e);
    }
  }
}

/**
 * Save or update an admission application draft
 */
export async function saveAdmissionDraft(
  payload: Partial<ApplicantRegistrationPayload>,
  currentStep: number,
  existingDraftId?: string,
  applicantUid?: string
): Promise<string> {
  const cleanEmail = (payload.email || '').toLowerCase().trim();
  const cleanCnic = payload.cnic ? formatCnic(payload.cnic) : '';
  
  let draftId = existingDraftId;
  let appRef: any;

  if (draftId) {
    appRef = doc(db, 'admission_applications', draftId);
  } else {
    // Check if a draft already exists for this user
    if (applicantUid) {
      const q = query(
        collection(db, 'admission_applications'),
        where('applicantUid', '==', applicantUid),
        where('status', '==', 'draft')
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        draftId = snap.docs[0].id;
        appRef = doc(db, 'admission_applications', draftId);
      }
    }
    
    if (!draftId) {
      appRef = doc(collection(db, 'admission_applications'));
      draftId = appRef.id;
    }
  }

  const storageFolder = applicantUid || cleanCnic || 'draft_' + draftId;

  // Keep draft pathway aligned with the applicant's immutable profile selection.
  let draftPathway = payload.admissionPathway || payload.admissionType || 'cadet_college';
  if (applicantUid) {
    const profileRef = doc(db, 'users', applicantUid);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      const profile = profileSnap.data();
      const savedPathway = profile.admissionPathway || profile.admissionType;
      if (savedPathway === 'cadet_college' || savedPathway === 'regular_coaching') {
        draftPathway = savedPathway;
      } else {
        await setDoc(profileRef, {
          admissionPathway: draftPathway,
          admissionType: draftPathway,
          updatedAt: serverTimestamp()
        }, { merge: true });
      }
    }
  }

  // Upload any base64 documents to Cloudinary so we don't exceed Firestore 1MB document size limit
  const [
    photoUrl,
    candidateCnicUrl,
    parentCnicUrl,
    lastExamDmcUrl,
    slcUrl,
    feeChallanUrl,
    nocEquivalenceUrl
  ] = await Promise.all([
    payload.photoBase64 && payload.photoBase64.startsWith('data:') ? uploadBase64IfNeeded(payload.photoBase64, storageFolder, 'photo') : Promise.resolve(payload.photoBase64 || ''),
    payload.candidateCnicDoc && payload.candidateCnicDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.candidateCnicDoc, storageFolder, 'candidateCnic') : Promise.resolve(payload.candidateCnicDoc || ''),
    payload.parentCnicDoc && payload.parentCnicDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.parentCnicDoc, storageFolder, 'parentCnic') : Promise.resolve(payload.parentCnicDoc || ''),
    payload.lastExamDmcDoc && payload.lastExamDmcDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.lastExamDmcDoc, storageFolder, 'lastExamDmc') : Promise.resolve(payload.lastExamDmcDoc || ''),
    payload.slcDoc && payload.slcDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.slcDoc, storageFolder, 'slc') : Promise.resolve(payload.slcDoc || ''),
    payload.feeChallanDoc && payload.feeChallanDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.feeChallanDoc, storageFolder, 'feeChallan') : Promise.resolve(payload.feeChallanDoc || ''),
    payload.nocEquivalenceDoc && payload.nocEquivalenceDoc.startsWith('data:') ? uploadBase64IfNeeded(payload.nocEquivalenceDoc, storageFolder, 'nocEquivalence') : Promise.resolve(payload.nocEquivalenceDoc || ''),
  ]);

  const requiredIdentityDocKeys = [
    'fatherCnicFrontDoc',
    'fatherCnicBackDoc',
    'motherCnicFrontDoc',
    'motherCnicBackDoc',
    'studentBFormDoc'
  ] as const;
  const processedIdentityDocs: Record<string, string> = {};
  await Promise.all(requiredIdentityDocKeys.map(async (key) => {
    processedIdentityDocs[key] = await uploadBase64IfNeeded(
      payload[key],
      storageFolder,
      key
    );
  }));

  // Helper: only allow valid https/http URLs into Firestore to prevent 1MB document overflows
  const ensureCloudUrl = (val: string | undefined): string => {
    if (!val) return '';
    if (val.startsWith('http://') || val.startsWith('https://') || parseCloudinaryAsset(val)) return val;
    return ''; // strip out large data: URLs if upload hasn't resolved
  };

  const draftData: Record<string, any> = {
    id: draftId,
    admissionPathway: draftPathway,
    admissionType: draftPathway,
    status: 'draft',
    currentStep,
    updatedAt: serverTimestamp(),
    ...(applicantUid ? { applicantUid } : {}),
    ...(payload.name ? { fullName: payload.name.trim(), name: payload.name.trim() } : {}),
    ...(payload.fatherName !== undefined ? { fatherName: payload.fatherName.trim() } : {}),
    ...(payload.motherName !== undefined ? { motherName: payload.motherName.trim() } : {}),
    ...(cleanCnic ? { cnic: cleanCnic } : {}),
    ...(payload.dob ? { dob: payload.dob } : {}),
    ...(payload.phone ? { phone: payload.phone.trim() } : {}),
    ...Object.fromEntries(['fatherUnavailable','fatherContact','fatherWhatsApp','motherContact','motherWhatsApp','guardianPhone','guardianWhatsApp','lastCurrentSchool','lastCurrentClass','lastExamPercentage','englishProficiency','socialMediaAccounts','hobbies','allergies','medicalCondition','parentUndertakingAccepted','parentUndertakingParentName','parentUndertakingDate','parentUndertakingAcceptedAt'].filter(key => payload[key as keyof typeof payload] !== undefined).map(key => [key, payload[key as keyof typeof payload]])),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    ...(payload.gender ? { gender: payload.gender } : {}),
    ...(payload.religion ? { religion: payload.religion } : {}),
    ...(payload.nationality ? { nationality: payload.nationality } : {}),
    ...(payload.domicile ? { domicile: payload.domicile } : {}),
    ...(payload.permanentAddress !== undefined ? { permanentAddress: payload.permanentAddress } : {}),
    ...(payload.currentAddress !== undefined ? { currentAddress: payload.currentAddress } : {}),
    ...(payload.previousSchool ? { previousSchool: payload.previousSchool } : {}),
    ...(payload.lastClassPassed ? { lastClassPassed: payload.lastClassPassed } : {}),
    ...(payload.lastPassingYear ? { lastPassingYear: payload.lastPassingYear } : {}),
    ...(payload.academicRecords ? { academicRecords: payload.academicRecords } : {}),
    ...(payload.campusDivision ? { campusDivision: payload.campusDivision } : {}),
    ...(payload.degreeLevel ? { degreeLevel: payload.degreeLevel } : {}),
    ...(payload.course ? { course: payload.course, enrolledProgram: payload.course } : {}),
    ...(payload.programId ? { programId: payload.programId } : {}),
    ...(payload.shiftPreference ? { shiftPreference: payload.shiftPreference } : {}),
    ...(payload.guardianName !== undefined ? { guardianName: payload.guardianName } : {}),
    ...(payload.guardianCnic ? { guardianCnic: formatCnic(payload.guardianCnic) } : {}),
    ...(payload.relationToStudent ? { relationToStudent: payload.relationToStudent } : {}),
    ...(payload.guardianOccupation ? { guardianOccupation: payload.guardianOccupation } : {}),
    ...(payload.guardianIncome ? { guardianIncome: payload.guardianIncome } : {}),
    ...(payload.guardianPhone !== undefined ? { guardianPhone: payload.guardianPhone } : {}),
    ...(payload.emergencyContactName !== undefined ? { emergencyContactName: payload.emergencyContactName } : {}),
    ...(payload.emergencyContactRelation !== undefined ? { emergencyContactRelation: payload.emergencyContactRelation } : {}),
    ...(payload.emergencyContactPhone !== undefined ? { emergencyContactPhone: payload.emergencyContactPhone } : {}),
    ...(payload.feeChallanNo ? { feeChallanNo: payload.feeChallanNo } : {}),
    ...(payload.feeBankName ? { feeBankName: payload.feeBankName } : {}),
    ...(payload.feeDepositDate ? { feeDepositDate: payload.feeDepositDate } : {}),
    ...(payload.feeAmount ? { feeAmount: payload.feeAmount } : {}),
    ...(payload.medicalHistory ? { medicalHistory: payload.medicalHistory } : {}),
    ...(payload.siblingInfo ? { siblingInfo: payload.siblingInfo } : {}),
    ...(ensureCloudUrl(photoUrl) ? { photoBase64: ensureCloudUrl(photoUrl) } : {}),
    ...(ensureCloudUrl(candidateCnicUrl) ? { candidateCnicDoc: ensureCloudUrl(candidateCnicUrl) } : {}),
    ...(ensureCloudUrl(parentCnicUrl) ? { parentCnicDoc: ensureCloudUrl(parentCnicUrl) } : {}),
    ...(ensureCloudUrl(lastExamDmcUrl) ? { lastExamDmcDoc: ensureCloudUrl(lastExamDmcUrl) } : {}),
    ...(ensureCloudUrl(slcUrl) ? { slcDoc: ensureCloudUrl(slcUrl) } : {}),
    ...(ensureCloudUrl(feeChallanUrl) ? { feeChallanDoc: ensureCloudUrl(feeChallanUrl) } : {}),
    ...(ensureCloudUrl(nocEquivalenceUrl) ? { nocEquivalenceDoc: ensureCloudUrl(nocEquivalenceUrl) } : {}),
    ...Object.fromEntries(requiredIdentityDocKeys
      .filter(key => ensureCloudUrl(processedIdentityDocs[key]))
      .map(key => [key, ensureCloudUrl(processedIdentityDocs[key])])),
    ...(payload.message ? { message: payload.message } : {}),
  };

  // Guard: validate that no raw File or Blob objects leaked into draft documents
  validateDocumentUrls({
    photo: photoUrl,
    candidateCnic: candidateCnicUrl,
    parentCnic: parentCnicUrl,
    lastExamDmc: lastExamDmcUrl,
    slc: slcUrl,
    feeChallan: feeChallanUrl,
    nocEquivalence: nocEquivalenceUrl,
    ...processedIdentityDocs
  }, 'Draft Document');

  const sanitizedDraftData = sanitizeFirestorePayload(draftData);

  try {
    await setDoc(appRef, sanitizedDraftData, { merge: true });
  } catch (err: any) {
    handleFirestoreError(err, OperationType.CREATE, `admission_applications/${draftId}`);
  }

  return draftId || '';
}

/**
 * Delete a specific draft application
 */
export async function deleteAdmissionDraft(draftId: string): Promise<void> {
  if (!draftId) return;
  try {
    await deleteDoc(doc(db, 'admission_applications', draftId));
  } catch (err) {
    console.warn(`Failed to delete admission draft ${draftId}:`, err);
  }
}

/**
 * Subscribe to candidate draft applications
 */
export function subscribeToApplicantDrafts(
  applicantUid: string,
  applicantEmail: string,
  callback: (drafts: AdmissionApplication[]) => void
): () => void {
  const colRef = collection(db, 'admission_applications');
  const cleanEmail = (applicantEmail || '').toLowerCase().trim();

  // Query drafts by UID
  const qUid = query(colRef, where('applicantUid', '==', applicantUid), where('status', '==', 'draft'));
  
  const unsubUid = onSnapshot(qUid, (snap) => {
    const list: AdmissionApplication[] = snap.docs.map(d => ({
      id: d.id,
      ...d.data()
    } as AdmissionApplication));
    callback(list);
  }, (err) => {
    console.warn("Drafts subscription warning:", err);
  });

  return () => {
    unsubUid();
  };
}


