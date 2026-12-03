import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp,
  getDoc,
  where
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ScholarshipApplication } from '../types';

const COLLECTION_NAME = 'scholarship_applications';

/**
 * Submit a new scholarship application from the public portal
 */
export async function submitScholarshipApplication(
  data: Omit<ScholarshipApplication, 'id' | 'status' | 'reviewerNotes' | 'reviewedBy' | 'reviewedAt' | 'createdAt'>
): Promise<string> {
  const applicant = auth.currentUser;
  if (!applicant) throw new Error('Please sign in before submitting a scholarship application.');
  const docRef = await addDoc(collection(db, COLLECTION_NAME), {
    ...data,
    ownerUid: applicant.uid,
    status: 'pending',
    reviewerNotes: '',
    createdAt: serverTimestamp()
  });
  return docRef.id;
}

/**
 * Fetch all scholarship applications for the admin dashboard
 */
export async function getScholarshipApplications(): Promise<ScholarshipApplication[]> {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    const legacy = snapshot.docs.map(d => ({ id: d.id, ...d.data(), _sourceCollection: COLLECTION_NAME })) as unknown as ScholarshipApplication[];
    const workspaceSnapshot = await getDocs(query(collection(db, 'applications'), where('applicationKind', '==', 'scholarship')));
    const workspace = workspaceSnapshot.docs.filter(d => d.data().status !== 'draft').map(d => {
      const record: any = d.data();
      const fields = record.fields || {};
      const documents = record.documents || {};
      const academic = Array.isArray(fields.academicHistory) ? fields.academicHistory : [];
      const firstAcademic = academic[0] || {};
      return {
        id: d.id,
        _sourceCollection: 'applications',
        ownerUid: record.applicantUid || '',
        applicantName: fields.fullName || record.applicantDisplayName || 'Applicant',
        fatherName: fields.fatherName || fields.guardianName || '',
        cnic: fields.cnicBFormNumber || '',
        dob: fields.dateOfBirth || '',
        phone: fields.contactNumber || '',
        email: fields.email || record.applicantEmail || '',
        address: fields.presentAddress || '',
        currentSchool: firstAcademic.institutionName || '',
        lastExam: firstAcademic.examinationPassed || '',
        obtainedMarks: Number(firstAcademic.obtainedMarks) || 0,
        totalMarks: Number(firstAcademic.totalMarks) || 0,
        percentage: firstAcademic.totalMarks && Number(firstAcademic.totalMarks) > 0 ? Number(((Number(firstAcademic.obtainedMarks) / Number(firstAcademic.totalMarks)) * 100).toFixed(1)) : 0,
        _workspaceAcademicHistory: academic,
        programAppliedFor: record.title || 'Scholarship Application',
        scholarshipType: fields.scholarshipCategory || 'Need-Based',
        reason: fields.statementOfPurpose || '',
        householdIncome: fields.totalMonthlyHouseholdIncome || '',
        applicantPhotoBase64: documents.profilePhoto || '',
        candidateCnicDoc: documents.applicantIdentity || '',
        parentCnicDoc: documents.guardianCnic || '',
        lastExamDmcDoc: documents.academicResults || '',
        incomeProofDoc: documents.incomeProof || '',
        customFields: { ...fields, academicHistory: academic, documents },
        status: record.status === 'submitted' || record.status === 'under_review' ? 'pending' : record.status === 'documents_requested' ? 'under_review' : record.status || 'pending',
        reviewerNotes: record.reviewerNotes || record.adminRemarks || '',
        createdAt: record.createdAt,
      } as any;
    });
    return [...legacy, ...workspace] as ScholarshipApplication[];
  } catch (error) {
    console.error('Error fetching scholarship applications:', error);
    // Fallback if index not ready
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    return snapshot.docs.map(d => ({
      id: d.id,
      ...d.data()
    })) as ScholarshipApplication[];
  }
}

/**
 * Get single scholarship application by ID
 */
export async function getScholarshipApplicationById(id: string): Promise<ScholarshipApplication | null> {
  const docSnap = await getDoc(doc(db, COLLECTION_NAME, id));
  if (!docSnap.exists()) return null;
  return {
    id: docSnap.id,
    ...docSnap.data()
  } as ScholarshipApplication;
}

/**
 * Update scholarship application status and review notes
 */
export async function updateScholarshipStatus(
  id: string,
  status: 'pending' | 'under_review' | 'approved' | 'rejected',
  reviewerNotes: string,
  reviewedBy: string,
  sourceCollection: string = COLLECTION_NAME
): Promise<void> {
  await updateDoc(doc(db, sourceCollection, id), {
    status,
    reviewerNotes: reviewerNotes || '',
    reviewedBy: reviewedBy || 'Admin',
    reviewedAt: serverTimestamp()
  });
}

/**
 * Delete a scholarship application
 */
export async function deleteScholarshipApplication(id: string, sourceCollection: string = COLLECTION_NAME): Promise<void> {
  await deleteDoc(doc(db, sourceCollection, id));
}
