import { 
  collection, 
  query, 
  where, 
  getDocs, 
  addDoc, 
  orderBy, 
  Timestamp,
  doc,
  getDoc,
  documentId,
  limit
} from 'firebase/firestore';
import { db, auth } from '../firebase';

export interface StudentProfile {
  id?: string;
  studentId: string;
  userId: string;
  rollNo: string;
  fullName: string;
  email: string;
  photoBase64?: string;
  fatherName?: string;
  dob?: string;
  gender?: 'Male' | 'Female' | 'Other' | string;
  cnic?: string;
  bloodGroup?: string;
  applicationKind?: string;
  admissionApplicationFields?: Record<string, any>;
  admissionApplicationId?: string;
  admissionSourceCollection?: string;
  registrationNumber?: string;
  applicationDocuments?: Record<string, string>;
  preferredCadetColleges?: string[];
  nationality?: string;
  domicile?: string;
  permanentAddress?: string;
  currentAddress?: string;
  sameAddress?: boolean;

  // Academic Information
  previousSchool?: string;
  lastExamPassed?: string;
  obtainedMarks?: number | string;
  totalMarks?: number | string;
  passingYear?: string;
  boardUniversity?: string;
  programId?: string;
  enrolledProgram?: string;
  batchId?: string;
  academicBatch?: string;
  admissionDate?: string;
  group?: string;

  // Guardian & Emergency Contact
  guardianName?: string;
  relationToStudent?: string;
  guardianPhone?: string;
  guardianCnic?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;

  // Backward Compatibility Fields
  courseIds: string[];
  courseTitle?: string;
  batch: string;
  phone: string;
  parentName: string;
  examEligible?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  schedule: string;
  category: string;
  description: string;
  fee?: number;
}

export interface TestItem {
  id: string;
  testName: string;
  subject: string;
  date: string;
  status: 'Upcoming' | 'Completed';
  totalMarks: number;
  obtainedMarks?: number;
  grade?: string;
}

export interface FeeRecord {
  totalFee: number;
  paidAmount: number;
  balance: number;
  dueDate: string;
  history: {
    id: string;
    date: string;
    amount: number;
    method: string;
    receiptNo: string;
  }[];
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: string;
  category: string;
}

export interface Inquiry {
  id?: string;
  studentId: string;
  studentName?: string;
  courseTitle?: string;
  courseId?: string;
  ownerUid?: string;
  subject: string;
  message: string;
  status: 'Pending' | 'Resolved';
  createdAt: any;
  response?: string;
}

/** Load the most recent submitted admission application for a student. */
export async function fetchOriginalAdmissionDetails(student: Partial<StudentProfile> & Record<string, any>): Promise<Record<string, any>> {
  const uid = String(student.userId || student.uid || '').trim();
  const existingFields = student.admissionApplicationFields || student.applicationFields || {};
  const existingDocuments = student.applicationDocuments || {};
  const presentFields = Object.keys(existingFields).length ? existingFields : null;
  const presentDocuments = Object.keys(existingDocuments).length ? existingDocuments : null;
  const knownApplicationId = String(student.admissionApplicationId || '').trim();
  const knownCollection = String(student.admissionSourceCollection || '').trim();
  if (knownApplicationId && ['applications','admission_applications'].includes(knownCollection)) {
    try {
      const direct = await getDoc(doc(db, knownCollection, knownApplicationId));
      if (direct.exists()) {
        const data = direct.data() as any;
        return {
          admissionApplicationFields: presentFields || data.fields || data.formData || data.applicationFields || data,
          applicationDocuments: presentDocuments || data.documents || data.provisionUploads || data.applicationDocuments || {},
          applicationKind: student.applicationKind || data.applicationKind || data.formType || '',
          photoBase64: student.photoBase64 || data.photoBase64 || data.applicantPhotoUrl || (data.documents || data.provisionUploads || {}).profilePhoto || '',
          admissionApplicationId: direct.id,
          admissionSourceCollection: knownCollection,
        };
      }
    } catch (error) { console.warn('Direct original application lookup failed:', error); }
  }
  if (!uid) return {};
  for (const collectionName of ['applications', 'admission_applications']) {
    try {
      let snap = await getDocs(query(collection(db, collectionName), where('applicantUid', '==', uid), limit(10)));
      if (snap.empty) snap = await getDocs(query(collection(db, collectionName), where('ownerUid', '==', uid), limit(10)));
      if (snap.empty) snap = await getDocs(query(collection(db, collectionName), where('userId', '==', uid), limit(10)));
      if (snap.empty) continue;
      const records = snap.docs.map(item => ({ id: item.id, ...item.data() } as any));
      const stamp = (v: any) => v?.toMillis?.() || 0;
      records.sort((a,b) => stamp(b.submittedAt || b.updatedAt || b.createdAt) - stamp(a.submittedAt || a.updatedAt || a.createdAt));
      const record = records.find(item => item.status !== 'draft') || records[0];
      return {
        admissionApplicationFields: presentFields || record.fields || record.formData || record.applicationFields || (collectionName === 'admission_applications' ? record : {}),
        applicationDocuments: presentDocuments || record.documents || record.provisionUploads || record.applicationDocuments || {},
        applicationKind: student.applicationKind || record.applicationKind || record.formType || '',
        photoBase64: student.photoBase64 || record.photoBase64 || record.applicantPhotoUrl || (record.documents || record.provisionUploads || {}).profilePhoto || '',
        admissionApplicationId: record.id,
        admissionSourceCollection: collectionName,
      };
    } catch (error) {
      console.warn('Original application lookup failed:', collectionName, error);
    }
  }
  return {};
}

export async function fetchStudentProfile(userId: string): Promise<StudentProfile | null> {
  if (!userId) return null;
  try {
    const studentQuery = query(collection(db, 'students'), where('userId', '==', userId));
    const snapshot = await getDocs(studentQuery);
    if (!snapshot.empty) {
      const docData = snapshot.docs[0];
      return { studentId: docData.id, ...docData.data() } as StudentProfile;
    }

    // Direct doc lookup by userId
    const directDoc = await getDoc(doc(db, 'students', userId));
    if (directDoc.exists()) {
      return { studentId: directDoc.id, ...directDoc.data() } as StudentProfile;
    }

    return null;
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return null;
  }
}

export async function fetchStudentCourses(courseIds: string[] = [], programId?: string): Promise<Course[]> {
  try {
    let programDocs: any[] = [];

    // If the student has assigned program IDs, fetch only those documents.
    // Keep the previous all-program fallback when no IDs match legacy data.
    const uniqueIds = [...new Set([...courseIds, programId || ''].filter(Boolean))];
    if (uniqueIds.length > 0) {
      for (let i = 0; i < uniqueIds.length; i += 30) {
        const ids = uniqueIds.slice(i, i + 30);
        const snap = await getDocs(query(collection(db, 'programs'), where(documentId(), 'in', ids)));
        programDocs.push(...snap.docs);
      }
    }

    // Do not expose the full programme catalogue as a student's enrolments.
    if (programDocs.length > 0) {
      return programDocs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title || 'Coaching Program',
          instructor: (data.facultyNames && data.facultyNames.length > 0) ? data.facultyNames.join(', ') : 'Faculty Mentor',
          schedule: data.schedule || 'Scheduled Classes',
          category: data.categoryName || 'Coaching',
          description: data.description || '',
          fee: data.totalFee || 0
        } as Course;
      });
    }

    // Legacy course records are also restricted to explicitly assigned IDs.
    if (uniqueIds.length > 0) {
      const legacyDocs: any[] = [];
      for (let i = 0; i < uniqueIds.length; i += 30) {
        const ids = uniqueIds.slice(i, i + 30);
        const snap = await getDocs(query(collection(db, 'courses'), where(documentId(), 'in', ids)));
        legacyDocs.push(...snap.docs);
      }
      return legacyDocs.map(d => ({ id: d.id, ...d.data() } as Course));
    }
    return [];
  } catch (error) {
    console.error("Error fetching student courses:", error);
    return [];
  }
}

export async function fetchStudentTests(studentId: string): Promise<TestItem[]> {
  try {
    const testSnap = await getDocs(query(collection(db, 'tests'), where('status', '==', 'PUBLISHED')));
    if (testSnap.empty) return [];

    const tests = testSnap.docs.map(d => {
      const data = d.data();
      return {
        id: d.id,
        testName: data.testName || data.name || 'Academy Exam',
        subject: data.subject || 'Curriculum',
        date: data.testDate || data.date || '2026-10-15',
        status: (new Date(data.date).getTime() < Date.now() ? 'Completed' : 'Upcoming') as 'Upcoming' | 'Completed',
        totalMarks: Number(data.totalMarks) || 100
      } as TestItem;
    });

    // Check student scores in results collection
    if (studentId) {
      const resultsQuery = query(collection(db, 'results'), where('studentId', '==', studentId));
      const resSnap = await getDocs(resultsQuery);
      const resultMap = new Map<string, any>();
      resSnap.forEach(d => {
        const data = d.data();
        if (data.testId) {
          resultMap.set(data.testId, data);
        }
      });

      return tests.map(t => {
        const res = resultMap.get(t.id);
        if (res) {
          return {
            ...t,
            status: 'Completed',
            obtainedMarks: Number(res.obtainedMarks) || 0,
            grade: res.grade || (Number(res.obtainedMarks) >= 80 ? 'A+' : 'A')
          };
        }
        return t;
      });
    }

    return tests;
  } catch (error) {
    console.error("Error fetching student tests:", error);
    return [];
  }
}

export async function fetchStudentFees(studentId: string): Promise<FeeRecord> {
  try {
    if (!studentId) {
      return { totalFee: 0, paidAmount: 0, balance: 0, dueDate: '2026-10-15', history: [] };
    }

    const invoicesSnap = await getDocs(query(collection(db, 'invoices'), where('studentId', '==', studentId)));
    const paymentsSnap = await getDocs(query(collection(db, 'payments'), where('studentId', '==', studentId)));

    let total = 0;
    let paid = 0;
    let dueDate = '2026-10-15';

    invoicesSnap.forEach(doc => {
      const data = doc.data();
      total += Number(data.totalAmount || data.amount || 0);
      if (data.dueDate) dueDate = data.dueDate;
    });

    const history: any[] = [];
    paymentsSnap.forEach(doc => {
      const data = doc.data();
      const amt = Number(data.amountPaid || data.amount || 0);
      paid += amt;
      history.push({
        id: doc.id,
        date: data.paymentDate || '2026-09-01',
        amount: amt,
        method: data.paymentMethod || 'Online / Bank',
        receiptNo: data.receiptNumber || `REC-${doc.id.slice(0, 6)}`
      });
    });

    return {
      totalFee: total > 0 ? total : 45000,
      paidAmount: paid,
      balance: Math.max(0, (total > 0 ? total : 45000) - paid),
      dueDate,
      history
    };
  } catch (error) {
    console.error("Error fetching student fees:", error);
    return { totalFee: 0, paidAmount: 0, balance: 0, dueDate: '2026-10-15', history: [] };
  }
}

export async function fetchAnnouncements(maxItems?: number): Promise<Announcement[]> {
  try {
    const baseQuery = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const q = Number.isFinite(maxItems) && Number(maxItems) > 0
      ? query(collection(db, 'announcements'), orderBy('date', 'desc'), limit(Math.floor(Number(maxItems))))
      : baseQuery;
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Announcement));
    }
    return [];
  } catch (error) {
    console.error('Error fetching announcements:', error);
    return [];
  }
}

export async function fetchStudentInquiries(studentId: string): Promise<Inquiry[]> {
  try {
    if (!studentId) return [];
    const q = query(collection(db, 'inquiries'), where('studentId', '==', studentId));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry));
    }
    return [];
  } catch (error) {
    console.error("Error fetching inquiries:", error);
    return [];
  }
}

export async function createStudentInquiry(inquiry: Omit<Inquiry, 'id' | 'createdAt' | 'status'>): Promise<void> {
  try {
    const applicant = auth.currentUser;
    if (!applicant) throw new Error('Please sign in before submitting an inquiry.');
    await addDoc(collection(db, 'inquiries'), {
      ...inquiry,
      ownerUid: applicant.uid,
      status: 'Pending',
      createdAt: Timestamp.now()
    });
  } catch (error) {
    console.error('Error creating inquiry:', error);
    throw error;
  }
}
