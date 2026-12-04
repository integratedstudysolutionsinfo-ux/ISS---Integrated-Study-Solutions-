import { 
  collection, 
  getDocs, 
  addDoc, 
  setDoc, 
  deleteDoc, 
  getDoc,
  doc,
  query,
  where,
  serverTimestamp
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { StudentProfile, Course, Announcement, Inquiry } from './studentService';
import { createStudentWithSecondaryApp } from './secondaryAuth';
import { createIssStudentRollNumber, isOfficialIssStudentRollNumber, reserveIssStudentRollNumber } from '../utils/rollNumber';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'Admissions' | 'Faculty' | 'Schedules' | 'Platform';
}

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Admissions',
    question: 'What are the admission procedures and entry requirements?',
    answer: 'Admission involves submitting online academic transcripts, completing our foundational diagnostic test, and participating in a personal interview with our academic board. Applications are evaluated on academic rigor, discipline, and dedication to our core tenets: Fides, Veritas, Ingenium.'
  },
  {
    id: 'faq-2',
    category: 'Admissions',
    question: 'Are there scholarship or financial aid opportunities available?',
    answer: 'Yes, Integrated Study Solutions offers merit-based scholarships and need-based tuition grants for exceptional scholars. Eligible candidates can submit their financial assistance requests during the final admissions review stage.'
  },
  {
    id: 'faq-3',
    category: 'Faculty',
    question: 'Who makes up the Integrated Study Solutions faculty?',
    answer: 'Our faculty comprises veteran military educators, doctoral scholars, and elite industry practitioners with decades of combined experience. Every mentor undergoes rigorous pedagogical training to foster intellectual discipline and practical mastery.'
  },
  {
    id: 'faq-4',
    category: 'Faculty',
    question: 'Can students book 1-on-1 mentorship sessions with instructors?',
    answer: 'Absolutely. Enrolled scholars have weekly office hours and booking slots available in their student portal to connect directly with subject matter experts, receive personalized feedback, and review advanced problem sets.'
  },
  {
    id: 'faq-5',
    category: 'Schedules',
    question: 'How are course schedules structured for active scholars?',
    answer: 'We offer structured cohort schedules featuring immersive daytime lectures as well as flexible evening and weekend modular formats. All live sessions are recorded and archived in the portal for lifetime reference.'
  },
  {
    id: 'faq-6',
    category: 'Schedules',
    question: 'Can I switch between cohort paces if my schedule changes?',
    answer: 'Yes, our modular curriculum allows scholars to adjust their pacing between intensive track and steady professional track upon consultation with their academic advisor.'
  },
  {
    id: 'faq-7',
    category: 'Platform',
    question: 'How does the diagnostic evaluation and AI roadmap work?',
    answer: 'Upon enrollment, students take an adaptive diagnostic evaluation that establishes their baseline proficiency. Our smart learning engine and faculty then curate a personalized milestone roadmap tailored to your specific academic goals.'
  }
];

export interface FacultyMember {
  id?: string;
  name: string;
  subject: string;
  qualification: string;
  experience: string;
  bio: string;
  photoUrl: string;
}

export interface GalleryItem {
  id?: string;
  title: string;
  category: string;
  imageUrl: string;
  date: string;
}

export interface AdmissionApplication {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  course: string;
  message: string;
  status: 'Pending' | 'Contacted' | 'Enrolled';
  createdAt: any;
}

export interface AcademySettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  logoUrl: string;
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
  iban?: string;
  jazzCashNumber?: string;
  supportEmail?: string;
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
  aboutIntro?: string;
  aboutHistory?: string;
  aboutMission?: string;
  aboutVision?: string;
  history?: {
    badge: string;
    heading: string;
    paragraph: string;
    statCard1: { value: string; label: string };
    statCard2: { value: string; label: string };
    campusImageUrl?: string;
    campusCaptionTitle?: string;
    campusCaptionText?: string;
  };
  infrastructure?: {
    badge: string;
    heading: string;
    items: Array<{
      id: string;
      title: string;
      description: string;
      color: 'blue' | 'amber' | 'green' | 'red' | 'purple' | string;
    }>;
  };
}

export interface AdminTopper {
  id: string;
  studentName: string;
  exam: string;
  year: string;
  marks: string;
  rank: string;
  photoUrl: string;
  successStory: string;
}

export interface AdminTestDoc {
  id: string;
  testName: string;
  subject: string;
  batch: string;
  date: string;
  totalMarks: number;
  status?: string;
}

// Students CRUD
export async function adminFetchStudents(): Promise<StudentProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'students'));
    if (!snap.empty) {
      return snap.docs.map(d => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          studentId: d.id,
          rollNo: data.rollNo || data.rollNumber || (data.studentId !== d.id ? data.studentId : ''),
          userId: data.userId || d.id,
        } as StudentProfile;
      });
    }
    return [];
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'students');
    return [];
  }
}

export async function adminCreateStudent(data: Omit<StudentProfile, 'studentId'>): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'students'), data);
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'students');
    throw err;
  }
}

export async function adminSaveStudent(data: Partial<StudentProfile>, id?: string): Promise<void> {
  const docId = id || data.studentId || `st-${Date.now()}`;
  try {
    await setDoc(doc(db, 'students', docId), { ...data, studentId: docId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `students/${docId}`);
    throw err;
  }
}

export async function adminDeleteStudent(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
    throw err;
  }
}

// Toppers / Results CRUD (Feeds public /results page)
export async function adminFetchToppers(): Promise<AdminTopper[]> {
  try {
    const snap = await getDocs(collection(db, 'results'));
    if (!snap.empty) {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
      const toppers = all.filter((r: any) => r.isTopper || r.rank || r.exam || r.successStory);
      if (toppers.length > 0) {
        return toppers.map(t => ({
          id: t.id,
          studentName: t.studentName || 'Student',
          exam: t.exam || t.course || 'Academy Examination',
          year: t.year || '2026',
          marks: t.marks || (t.obtainedMarks ? `${t.obtainedMarks} Marks` : 'Distinction'),
          rank: t.rank || 'Position Holder',
          photoUrl: t.photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600',
          successStory: t.successStory || t.quote || t.testimonial || ''
        }));
      }
    }

    const topperSnap = await getDocs(collection(db, 'toppers'));
    if (!topperSnap.empty) {
      return topperSnap.docs.map(d => ({ id: d.id, ...d.data() } as AdminTopper));
    }

    return [];
  } catch (err) {
    console.error('Error fetching toppers:', err);
    return [];
  }
}

export async function adminSaveTopper(topper: Omit<AdminTopper, 'id'>, id?: string): Promise<string> {
  const docId = id || `topper-${Date.now()}`;
  try {
    const payload = {
      ...topper,
      id: docId,
      isTopper: true,
      quote: topper.successStory,
      updatedAt: new Date().toISOString()
    };
    await setDoc(doc(db, 'results', docId), payload, { merge: true });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `results/${docId}`);
    throw err;
  }
}

export async function adminDeleteTopper(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'results', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `results/${id}`);
    throw err;
  }
}

// Faculty CRUD
export async function adminFetchFaculty(): Promise<FacultyMember[]> {
  try {
    const snap = await getDocs(collection(db, 'faculty'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as FacultyMember));
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminSaveFaculty(data: FacultyMember, id?: string): Promise<void> {
  const docId = id || data.id || `f-${Date.now()}`;
  try {
    await setDoc(doc(db, 'faculty', docId), { ...data, id: docId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `faculty/${docId}`);
    throw err;
  }
}

export async function adminDeleteFaculty(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'faculty', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `faculty/${id}`);
    throw err;
  }
}

// Courses CRUD
export async function adminFetchCourses(): Promise<Course[]> {
  try {
    const snap = await getDocs(collection(db, 'courses'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminSaveCourse(data: Course, id?: string): Promise<void> {
  const docId = id || data.id || `c-${Date.now()}`;
  try {
    const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    await setDoc(doc(db, 'courses', docId), { ...data, id: docId, slug }, { merge: true });
    
    // Also sync to programs collection
    await setDoc(doc(db, 'programs', docId), {
      id: docId,
      title: data.title,
      slug: slug || docId,
      categoryId: 'general',
      categoryName: data.category || 'Test Preparation',
      description: data.description || '',
      duration: data.schedule || 'Regular Batch',
      totalFee: data.fee || 35000,
      syllabus: data.description || '',
      facultyIds: [],
      facultyNames: data.instructor ? [data.instructor] : [],
      isActive: true,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `courses/${docId}`);
    throw err;
  }
}

export async function adminDeleteCourse(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', id));
    try {
      await deleteDoc(doc(db, 'programs', id));
    } catch (e) {
      // ignore
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `courses/${id}`);
    throw err;
  }
}

// Tests CRUD
export async function adminFetchTests(): Promise<AdminTestDoc[]> {
  try {
    const snap = await getDocs(collection(db, 'tests'));
    if (!snap.empty) {
      return snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          testName: data.testName || data.name || 'Academy Exam',
          subject: data.subject || data.courseTitle || 'Core Curriculum',
          batch: data.batch || 'Batch A',
          date: data.date || '2026-10-10',
          totalMarks: Number(data.totalMarks) || 100,
          status: data.status || 'PUBLISHED'
        };
      });
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminSaveTest(data: AdminTestDoc, id?: string): Promise<void> {
  const docId = id || data.id || `t-${Date.now()}`;
  try {
    await setDoc(doc(db, 'tests', docId), { ...data, id: docId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tests/${docId}`);
    throw err;
  }
}

export async function adminDeleteTest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tests', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tests/${id}`);
    throw err;
  }
}

// Admissions CRUD
export async function adminFetchAdmissions(): Promise<AdmissionApplication[]> {
  try {
    const snap = await getDocs(collection(db, 'admission_enquiries'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as AdmissionApplication));
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminUpdateAdmissionStatus(id: string, status: 'Pending' | 'Contacted' | 'Enrolled', extraData?: Partial<AdmissionApplication>): Promise<void> {
  try {
    await setDoc(doc(db, 'admission_enquiries', id), { ...extraData, status }, { merge: true });
  } catch (err) {
    console.warn('Could not persist status to remote Firestore:', err);
  }
}

export async function adminDeleteAdmission(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admission_enquiries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `admission_enquiries/${id}`);
  }
}

// Gallery CRUD
export async function adminFetchGallery(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(collection(db, 'gallery'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryItem));
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminSaveGallery(data: GalleryItem, id?: string): Promise<void> {
  const docId = id || data.id || `gal-${Date.now()}`;
  try {
    await setDoc(doc(db, 'gallery', docId), { ...data, id: docId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `gallery/${docId}`);
  }
}

export async function adminDeleteGallery(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gallery/${id}`);
  }
}

// Inquiries CRUD
export async function adminFetchInquiries(): Promise<Inquiry[]> {
  try {
    const snap = await getDocs(collection(db, 'inquiries'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry));
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function adminResolveInquiry(id: string, response: string): Promise<void> {
  try {
    await setDoc(doc(db, 'inquiries', id), { status: 'Resolved', response }, { merge: true });
  } catch (err) {
    console.warn('Could not persist inquiry reply:', err);
  }
}

export async function adminDeleteInquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
  }
}

// Announcements CRUD
export async function adminSaveAnnouncement(data: Announcement, id?: string): Promise<void> {
  const docId = id || data.id || `ann-${Date.now()}`;
  try {
    await setDoc(doc(db, 'announcements', docId), { 
      ...data, 
      id: docId,
      date: data.date || new Date().toISOString().split('T')[0] 
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `announcements/${docId}`);
  }
}

export async function adminDeleteAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
  }
}

// Settings CRUD
export const DEFAULT_ACADEMY_SETTINGS: AcademySettings = {
  name: 'INTEGRATED STUDY SOLUTIONS (ISS)',
  tagline: 'Integrated Study Solutions — Fides, Veritas, Ingenium',
  phone: '+92 300 5491203',
  email: 'integratedstudysolutionsinfo@gmail.com',
  address: 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda',
  logoUrl: '/isslogo.jpg',
  bankName: 'Bank Al Habib Limited',
  accountTitle: 'Integrated Study Solutions',
  accountNumber: '00920084329101',
  iban: 'PK65BAHL00920084329101',
  jazzCashNumber: '03005020980',
  supportEmail: 'integratedstudysolutionsinfo@gmail.com',
  facebook: 'https://facebook.com/IntegratedStudySolutions',
  instagram: 'https://instagram.com/iss_academy',
  whatsapp: '+92 300 5491203',
  aboutIntro: 'Integrated Study Solutions (ISS) is a premier coaching academy dedicated to guiding students toward excellence in Cadet College entry tests, medical & dental college entrance exams (MDCAT), and engineering aptitude assessments. Through rigorous academic coaching and disciplined character building, we empower youth to achieve their highest potentials.',
  aboutHistory: "Founded with the visionary objective of making top-tier preparatory education accessible and impactful, Integrated Study Solutions was established in Charsadda by veteran academic mentors. Over the years, ISS has grown into an esteemed preparatory institution with an exceptional track record of sending students to renowned military colleges and universities across Pakistan.",
  aboutMission: 'Our mission is to foster academic mastery, analytical inquiry, and unwavering ethical discipline in every learner. We achieve this through structured computer-based test engines, comprehensive study materials, and individualized mentoring from top university educators.',
  aboutVision: 'To be recognized nationally as the leading center of academic excellence and preparatory training, transforming ambitious learners into capable future leaders, doctors, engineers, and defense officers who serve with integrity.',
  history: {
    badge: "OUR HISTORY & ESTABLISHMENT",
    heading: "Excellence Grounded in Dedication & Proven Pedagogy",
    paragraph: "Founded with the visionary objective of making top-tier preparatory education accessible and impactful, Integrated Study Solutions was established in Charsadda by veteran academic mentors. Over the years, ISS has grown into an esteemed preparatory institution with an exceptional track record of sending students to renowned military colleges and universities across Pakistan.",
    statCard1: { value: "3,500+", label: "Students Mentored" },
    statCard2: { value: "Top 1%", label: "Selection Rate" },
    campusImageUrl: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800",
    campusCaptionTitle: "Integrated Study Solutions — Fides, Veritas, Ingenium",
    campusCaptionText: "Guiding principles of academic rigor and character building."
  },
  infrastructure: {
    badge: "CAMPUS INFRASTRUCTURE",
    heading: "Modern Facilities Built for Purpose",
    items: [
      { id: "1", title: "Computer-Based Testing Lab", description: "Equipped with computerized testing terminals for MDCAT, Cadet College, and intelligence mock tests simulating official examination conditions.", color: "blue" },
      { id: "2", title: "Air-Conditioned Lecture Theatres", description: "Smart interactive lecture rooms with audiovisual aids, comfortable ergonomic seating, and distraction-free academic focus.", color: "amber" },
      { id: "3", title: "Personalized Doubt Counters", description: "Dedicated mentor consultation desks where students resolve complex problem-solving questions one-on-one with faculty.", color: "green" }
    ]
  }
};

export async function adminFetchSettings(): Promise<AcademySettings> {
  try {
    const snapAcademy = await getDoc(doc(db, 'settings', 'academy'));
    const snapMain = await getDoc(doc(db, 'settings', 'main'));
    let res = DEFAULT_ACADEMY_SETTINGS;
    if (snapAcademy.exists()) {
      res = { ...DEFAULT_ACADEMY_SETTINGS, ...snapAcademy.data() } as AcademySettings;
    } else if (snapMain.exists()) {
      res = { ...DEFAULT_ACADEMY_SETTINGS, ...snapMain.data() } as AcademySettings;
    }
    if (!res.logoUrl || res.logoUrl.includes('AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE')) {
      res.logoUrl = '/isslogo.jpg';
    }
    return res;
  } catch (err) {
    return DEFAULT_ACADEMY_SETTINGS;
  }
}

export async function seedAcademyAboutSettings(): Promise<void> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'academy'));
    if (!snap.exists()) {
      await setDoc(doc(db, 'settings', 'academy'), DEFAULT_ACADEMY_SETTINGS, { merge: true });
    } else {
      const data = snap.data();
      const updates: Partial<AcademySettings> = {};
      if (!data.aboutIntro) updates.aboutIntro = DEFAULT_ACADEMY_SETTINGS.aboutIntro;
      if (!data.aboutHistory) updates.aboutHistory = DEFAULT_ACADEMY_SETTINGS.aboutHistory;
      if (!data.aboutMission) updates.aboutMission = DEFAULT_ACADEMY_SETTINGS.aboutMission;
      if (!data.aboutVision) updates.aboutVision = DEFAULT_ACADEMY_SETTINGS.aboutVision;
      if (!data.history) updates.history = DEFAULT_ACADEMY_SETTINGS.history;
      if (!data.infrastructure) updates.infrastructure = DEFAULT_ACADEMY_SETTINGS.infrastructure;
      if (Object.keys(updates).length > 0) {
        await setDoc(doc(db, 'settings', 'academy'), updates, { merge: true });
      }
    }
  } catch (err) {
    console.warn('Could not seed about settings:', err);
  }
}

export async function adminSaveSettings(settings: AcademySettings): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'academy'), settings, { merge: true });
    await setDoc(doc(db, 'settings', 'main'), settings, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/academy');
    throw err;
  }
}

// FAQ CRUD
export async function adminFetchFaqs(): Promise<FaqItem[]> {
  try {
    const snap = await getDocs(collection(db, 'faqs'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as FaqItem));
    }
    return DEFAULT_FAQS;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'faqs');
    return DEFAULT_FAQS;
  }
}

export async function adminSaveFaq(data: FaqItem, id?: string): Promise<void> {
  const docId = id || data.id || `faq-${Date.now()}`;
  try {
    await setDoc(doc(db, 'faqs', docId), { ...data, id: docId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `faqs/${docId}`);
    throw err;
  }
}

/**
 * Approves an online admission application and provisions a student account.
/**
 * Approves an online admission application and provisions/promotes student account.
 * Synchronizes 100% of the application fields to students/{uid} and users/{uid}
 * so the Student Dossier PDF renders all personal, academic, and guardian data.
 * If candidate already created an account during application submission, their
 * existing credentials remain untouched while student portal access unlocks immediately.
 */
export async function approveAdmissionAndCreateStudent(
  app: any,
  loginEmail?: string,
  loginPassword?: string,
  assignedRollNo?: string
): Promise<{ uid: string; rollNo: string }> {
  const email = (loginEmail || app.email || app.applicantEmail || '').trim().toLowerCase();
  const existingOfficialRoll = isOfficialIssStudentRollNumber(app.rollNo) ? String(app.rollNo).trim().toUpperCase() : '';
  const requestedRollNo = String(assignedRollNo || existingOfficialRoll || '').trim().toUpperCase();
  const sourceCollection: 'admission_applications' | 'applications' = app._sourceCollection === 'applications' ? 'applications' : 'admission_applications';

  if (!email) {
    throw new Error('Student email is required for portal account creation.');
  }

  let uid = app.applicantUid || app.userId || (app.studentId && !isOfficialIssStudentRollNumber(app.studentId) ? app.studentId : '');

  // 1. If UID not already resolved, check if an existing user doc exists with this email
  if (!uid) {
    try {
      const q = query(collection(db, 'users'), where('email', '==', email));
      const userSnap = await getDocs(q);
      if (!userSnap.empty) {
        uid = userSnap.docs[0].id;
      }
    } catch (e) {
      console.warn('User lookup warning:', e);
    }
  }

  // 2. If still no account, create student authentication via Secondary App
  if (!uid) {
    const password = (loginPassword || 'ISS@2026!').trim();
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    try {
      const user = await createStudentWithSecondaryApp(email, password);
      uid = user.uid;
    } catch (authErr: any) {
      if (authErr?.code === 'auth/email-already-in-use') {
        const q = query(collection(db, 'users'), where('email', '==', email));
        const userSnap = await getDocs(q);
        if (!userSnap.empty) {
          uid = userSnap.docs[0].id;
        } else {
          throw new Error('Account with this email exists in Firebase Auth. Please verify user record.');
        }
      } else {
        throw authErr;
      }
    }
  }

  if (!uid) {
    throw new Error('Could not resolve or create user authentication ID.');
  }

  const applicationFieldsForIdentity = app._newFormFields || app.fields || {};
  const identityNumber = String(
    app.cnic || app.bFormNumber || app.bForm || app.studentCnic ||
    applicationFieldsForIdentity.cnic || applicationFieldsForIdentity.bFormNumber ||
    applicationFieldsForIdentity.bForm || applicationFieldsForIdentity.studentCnic || ''
  ).replace(/\D/g, '');
  if (identityNumber.length < 3) {
    throw new Error('Cannot approve this admission yet: the student CNIC/B-Form number is missing or has fewer than 3 digits. Verify the identity document first.');
  }
  const admissionDateForId = app.admissionDate || app.approvedAt || app.submittedAt || app.createdAt || new Date();
  const admissionYearDate = admissionDateForId?.toDate ? admissionDateForId.toDate() : new Date(admissionDateForId);
  const validAdmissionDate = Number.isNaN(admissionYearDate.getTime()) ? new Date() : admissionYearDate;
  const rollNo = requestedRollNo || createIssStudentRollNumber(identityNumber, validAdmissionDate.toISOString());
  if (!isOfficialIssStudentRollNumber(rollNo)) {
    throw new Error('The assigned student number is invalid. Expected format: YYISSXXX.');
  }
  await reserveIssStudentRollNumber(rollNo, uid, uid);


  // 3. Prepare the student dossier. New-form submissions must not receive
  // fabricated legacy defaults for marks, boards, gender, or blood group.
  const isNewFormApplication = Boolean(app._applicationKind);
  const firstAcademicRecord = Array.isArray(app.academicRecords) ? app.academicRecords[0] : null;
  const rawApplicationFields = app._newFormFields || app.fields || Object.fromEntries(
    Object.entries(app).filter(([key]) => ![
      'id','_sourceCollection','_applicationKind','_newFormFields','_newFormDocuments',
      'applicantUid','applicantEmail','applicantDisplayName','status','createdAt',
      'updatedAt','submittedAt','reviewedAt','reviewedBy','portalUnlocked',
      'studentId','_timestamp','submittedAtStr','dynamicDocuments','documents'
    ].includes(key))
  );
  const rawApplicationDocuments = app._newFormDocuments || app.documents || app.dynamicDocuments || {};
  const studentData: Record<string, any> = {
    id: uid,
    studentId: uid,
    userId: uid,
    uid,
    fullName: (app.fullName || app.name || '').trim(),
    name: (app.fullName || app.name || '').trim(),
    fatherName: (app.fatherName || app.guardianName || '').trim(),
    motherName: String(app.motherName || rawApplicationFields.motherName || rawApplicationFields.motherFullName || rawApplicationFields.nameOfMother || '').trim(),
    parentName: (app.fatherName || app.guardianName || '').trim(),
    dob: app.dob || '',
    gender: app.gender || (isNewFormApplication ? '' : 'Male'),
    cnic: (app.cnic || '').trim(),
    bloodGroup: app.bloodGroup || (isNewFormApplication ? '' : 'A+'),
    nationality: (app.nationality || (isNewFormApplication ? '' : 'Pakistani')).trim(),
    domicile: (app.domicile || '').trim(),
    permanentAddress: (app.permanentAddress || app.address || '').trim(),
    currentAddress: app.sameAddress
      ? (app.permanentAddress || app.address || '').trim()
      : (app.currentAddress || app.permanentAddress || app.address || '').trim(),
    sameAddress: app.sameAddress !== false,
    photoBase64: app.photoBase64 || rawApplicationDocuments.profilePhoto || rawApplicationDocuments.applicantPhoto || '',
    applicationKind: app._applicationKind || app.applicationKind || app.admissionPathway || '',
    admissionApplicationFields: rawApplicationFields,
    applicationFields: rawApplicationFields,
    applicationDocuments: rawApplicationDocuments,
    admissionApplicationId: app.id || '',
    admissionSourceCollection: sourceCollection,

    // Academic Information
    previousSchool: (app.previousSchool || app.lastSchool || '').trim(),
    lastExamPassed: (app.lastExamPassed || app.lastExam || firstAcademicRecord?.exam || (isNewFormApplication ? '' : 'Matric (Science)')).trim(),
    obtainedMarks: Number(app.obtainedMarks) || Number(app.marksObtained) || 0,
    marksObtained: Number(app.obtainedMarks) || Number(app.marksObtained) || 0,
    totalMarks: Number(app.totalMarks) || (isNewFormApplication ? 0 : 1100),
    passingYear: String(app.passingYear || app.yearOfPassing || firstAcademicRecord?.passingYear || (isNewFormApplication ? '' : '2025')),
    yearOfPassing: String(app.passingYear || app.yearOfPassing || firstAcademicRecord?.passingYear || (isNewFormApplication ? '' : '2025')),
    boardUniversity: (app.boardUniversity || firstAcademicRecord?.boardUniversity || (isNewFormApplication ? '' : 'BISE Peshawar')).trim(),
    programId: app.programId || '',
    enrolledProgram: app.enrolledProgram || app.course || app.courseTitle || 'General Academic Coaching',
    courseTitle: app.enrolledProgram || app.course || app.courseTitle || 'General Academic Coaching',
    batchId: app.batchId || '',
    academicBatch: app.academicBatch || app.batch || 'Current Batch',
    batch: app.academicBatch || app.batch || 'Current Batch',
    courseIds: app.programId ? [app.programId] : [],
    ...(isNewFormApplication ? { academicRecords: app.academicRecords || [] } : {}),
    rollNo,
    admissionDate: validAdmissionDate.toISOString().split('T')[0],
    registrationNumber: rollNo,

    // Guardian Information
    guardianName: (app.guardianName || app.fatherName || '').trim(),
    relationToStudent: (app.relationToStudent || 'Father').trim(),
    guardianPhone: (app.guardianPhone || app.phone || '').trim(),
    guardianCnic: (app.guardianCnic || '').trim(),
    emergencyContactName: (app.emergencyContactName || app.guardianName || app.fatherName || '').trim(),
    emergencyContactPhone: (app.emergencyContactPhone || app.guardianPhone || app.phone || '').trim(),

    // Account & Credentials
    email,
    phone: (app.phone || app.guardianPhone || '').trim(),
    role: 'student',
    applicantStatus: 'admitted',
    enrollmentStatus: 'admitted',
    isActive: true,
    status: 'active',
    examEligible: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // 4. Save/Update users/{uid} collection (upgrade role from applicant to student)
  await setDoc(doc(db, 'users', uid), {
    uid,
    email,
    role: 'student',
    applicantStatus: 'admitted',
    enrollmentStatus: 'admitted',
    displayName: (app.fullName || app.name || '').trim(),
    fullName: (app.fullName || app.name || '').trim(),
    fatherName: (app.fatherName || app.guardianName || '').trim(),
    cnic: (app.cnic || '').trim(),
    dob: app.dob || '',
    phone: (app.phone || '').trim(),
    rollNo,
    registrationNumber: rollNo,
    photoBase64: app.photoBase64 || '',
    updatedAt: serverTimestamp(),
  }, { merge: true });

  // 5. Save/Update students/{uid} collection
  await setDoc(doc(db, 'students', uid), studentData, { merge: true });

  // 6. Update admission_applications document to 'approved'
  if (app.id) {
    await setDoc(doc(db, sourceCollection, app.id), {
      status: 'approved',
      studentId: uid,
      rollNo,
      reviewedAt: serverTimestamp(),
      reviewedBy: 'Admin',
      portalUnlocked: true
    }, { merge: true });
  }

  return { uid, rollNo };
}

/**
 * 1-Click Register Student from Admission Application
 */
export async function oneClickRegisterStudent(
  app: any,
  overrideRollNo?: string
): Promise<{ uid: string; rollNo: string }> {
  return approveAdmissionAndCreateStudent(app, app.email, 'ISS@2026!', overrideRollNo);
}



