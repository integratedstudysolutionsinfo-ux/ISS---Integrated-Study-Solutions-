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
  serverTimestamp 
} from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { AdmissionApplication } from '../types';
import { ScholarshipRegistration } from './scholarshipTestService';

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
  name: string;
  fatherName: string;
  cnic: string;
  dob: string;
  phone: string;
  email: string;
  password?: string;
  course: string;
  programId?: string;
  shiftPreference?: 'Morning' | 'Evening' | 'Weekend';
  message?: string;
  photoBase64?: string;
  candidateCnicDoc?: string;
  parentCnicDoc?: string;
  lastExamDmcDoc?: string;
  customFields?: Record<string, any>;
  dynamicDocuments?: Record<string, string>;
}

/**
 * 1. Creates applicant account and records admission application
 */
export async function registerApplicantAndSubmitAdmission(
  payload: ApplicantRegistrationPayload,
  existingUid?: string
): Promise<{ uid: string; applicationId: string }> {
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

  // 2. Set/Update user profile in users/{uid} as applicant
  const userRef = doc(db, 'users', uid);
  const existingUserDoc = await getDoc(userRef);
  const existingRole = existingUserDoc.data()?.role;

  // Preserve existing role if already admitted student or admin, else set applicant
  const roleToSet = (existingRole === 'student' || existingRole === 'admin' || existingRole === 'teacher')
    ? existingRole
    : 'applicant';

  await setDoc(userRef, {
    uid,
    email: cleanEmail,
    role: roleToSet,
    applicantStatus: 'verification_pending',
    enrollmentStatus: roleToSet === 'student' ? 'admitted' : 'applicant',
    displayName: payload.name.trim(),
    fullName: payload.name.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    photoBase64: payload.photoBase64 || '',
    programApplied: payload.course,
    updatedAt: serverTimestamp(),
    ...(existingUserDoc.exists() ? {} : { createdAt: serverTimestamp() })
  }, { merge: true });

  // 3. Save official admission application
  const appRef = doc(collection(db, 'admission_applications'));
  const applicationData: AdmissionApplication = {
    id: appRef.id,
    applicantUid: uid,
    fullName: payload.name.trim(),
    name: payload.name.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    email: cleanEmail,
    course: payload.course,
    enrolledProgram: payload.course,
    programId: payload.programId || '',
    shiftPreference: payload.shiftPreference || 'Morning',
    message: payload.message?.trim() || '',
    photoBase64: payload.photoBase64 || '',
    candidateCnicDoc: payload.candidateCnicDoc || '',
    parentCnicDoc: payload.parentCnicDoc || '',
    lastExamDmcDoc: payload.lastExamDmcDoc || '',
    customFields: payload.customFields || {},
    dynamicDocuments: payload.dynamicDocuments || {},
    status: 'verification_pending',
    submittedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(appRef, applicationData);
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
      photoBase64: payload.photoBase64 || '',
      status: 'verification_pending',
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp()
    });
  } catch (e) {
    console.warn("admission_enquiries sync warning:", e);
  }

  return { uid, applicationId: appRef.id };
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
  const colRef = collection(db, 'admission_applications');
  const cleanEmail = (applicantEmail || '').toLowerCase().trim();
  const cleanCnic = formatCnic(applicantCnic || '');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const all = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as AdmissionApplication));

      const filtered = all.filter(a => {
        if (applicantUid && a.applicantUid === applicantUid) return true;
        if (cleanEmail && a.email?.toLowerCase().trim() === cleanEmail) return true;
        if (cleanCnic && a.cnic && cleanCnicDigits(a.cnic) === cleanCnicDigits(cleanCnic)) return true;
        return false;
      });

      // Sort by submittedAt desc
      filtered.sort((a, b) => {
        const tA = a.submittedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
        const tB = b.submittedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
        return tB - tA;
      });

      callback(filtered);
    },
    (err) => {
      console.error("Applicant admissions subscription error:", err);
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
  const colRef = collection(db, 'scholarship_registrations');
  const cleanEmail = (applicantEmail || '').toLowerCase().trim();
  const cleanCnic = formatCnic(applicantCnic || '');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const all = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      } as ScholarshipRegistration));

      const filtered = all.filter(r => {
        if (applicantUid && (r as any).applicantUid === applicantUid) return true;
        if (cleanEmail && r.email?.toLowerCase().trim() === cleanEmail) return true;
        if (cleanCnic && r.cnic && cleanCnicDigits(r.cnic) === cleanCnicDigits(cleanCnic)) return true;
        return false;
      });

      // Sort by appliedAt desc
      filtered.sort((a, b) => {
        const tA = a.appliedAt?.toMillis?.() || 0;
        const tB = b.appliedAt?.toMillis?.() || 0;
        return tB - tA;
      });

      callback(filtered);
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

  // 2. Set/Update user profile in users/{uid} as applicant
  const userRef = doc(db, 'users', uid);
  const existingUserDoc = await getDoc(userRef);
  const existingRole = existingUserDoc.data()?.role;

  const roleToSet = (existingRole === 'student' || existingRole === 'admin' || existingRole === 'teacher')
    ? existingRole
    : 'applicant';

  await setDoc(userRef, {
    uid,
    email: cleanEmail,
    role: roleToSet,
    applicantStatus: 'pending',
    enrollmentStatus: roleToSet === 'student' ? 'admitted' : 'applicant',
    displayName: payload.studentName.trim(),
    fullName: payload.studentName.trim(),
    fatherName: payload.fatherName.trim(),
    cnic: cleanCnic,
    dob: payload.dob,
    phone: payload.phone.trim(),
    photoBase64: payload.photoBase64 || '',
    updatedAt: serverTimestamp(),
    ...(existingUserDoc.exists() ? {} : { createdAt: serverTimestamp() })
  }, { merge: true });

  // 3. Create Scholarship Registration in scholarship_registrations
  const regRef = doc(collection(db, 'scholarship_registrations'));
  const randomTrackingSuffix = Math.floor(100000 + Math.random() * 900000);
  const trackingId = `ISS-SCH-${randomTrackingSuffix}`;

  const regData = {
    ...payload.scholarshipData,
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
    applicantPhotoUrl: payload.photoBase64 || payload.scholarshipData.applicantPhotoUrl || '',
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
  adminName: string = 'Admissions Officer'
): Promise<void> {
  const appRef = doc(db, 'admission_applications', applicationId);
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
  studentNote?: string
): Promise<void> {
  const appRef = doc(db, 'admission_applications', applicationId);
  const snap = await getDoc(appRef);
  if (!snap.exists()) {
    throw new Error('Application document not found.');
  }

  const existingData = snap.data();
  const currentRequested = Array.isArray(existingData.provisionRequestedDocs) 
    ? [...existingData.provisionRequestedDocs] 
    : [];

  const existingDynamic = existingData.dynamicDocuments || {};
  const mergedDynamic = { ...existingDynamic, ...uploadedDocs };

  // Update requested docs statuses
  const nowIso = new Date().toISOString();
  const updatedRequested = currentRequested.map(req => {
    if (uploadedDocs[req.id]) {
      return {
        ...req,
        status: 'uploaded' as const,
        fileUrl: uploadedDocs[req.id],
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
  if (uploadedDocs['photo']) updates.photoBase64 = uploadedDocs['photo'];
  if (uploadedDocs['candidateCnicDoc']) updates.candidateCnicDoc = uploadedDocs['candidateCnicDoc'];
  if (uploadedDocs['parentCnicDoc']) updates.parentCnicDoc = uploadedDocs['parentCnicDoc'];
  if (uploadedDocs['lastExamDmcDoc']) updates.lastExamDmcDoc = uploadedDocs['lastExamDmcDoc'];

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
  adminName: string = 'Admissions Desk'
): Promise<void> {
  const appRef = doc(db, 'admission_applications', applicationId);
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

