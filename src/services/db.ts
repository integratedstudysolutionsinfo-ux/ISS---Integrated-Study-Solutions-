import { 
  collection, getDocs, getDoc, doc, addDoc, query, orderBy, serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { 
  Course, FacultyMember, TopperResult, GalleryItem, Announcement, 
  AcademySettings, AdmissionEnquiry, ContactEnquiry, CoachingProgram 
} from '../types';

export const DEFAULT_ACADEMY_SETTINGS: AcademySettings = {
  name: 'INTEGRATED STUDY SOLUTIONS (ISS)',
  tagline: 'Integrated Study Solutions — Fides, Veritas, Ingenium',
  address: 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda',
  phone: '+92 300 5020980',
  email: 'integratedstudysolutionsinfo@gmail.com',
  logoUrl: '/isslogo.jpg',
  bankName: 'Bank Al Habib Limited',
  accountTitle: 'Integrated Study Solutions',
  accountNumber: '00920084329101',
  iban: 'PK65BAHL00920084329101',
  jazzCashNumber: '03005020980',
  supportEmail: 'integratedstudysolutionsinfo@gmail.com',
  facebook: 'https://facebook.com/IntegratedStudySolutions',
  instagram: 'https://instagram.com/iss_academy',
  whatsapp: '+923005020980'
};


/**
 * Keep the previous built-in academy contact number from appearing when it is
 * still stored in legacy settings documents. Custom numbers remain untouched.
 */
export function normalizeAcademySettings(settings?: Partial<AcademySettings> | null): AcademySettings {
  const merged = { ...DEFAULT_ACADEMY_SETTINGS, ...(settings || {}) };
  const legacyContactDigits = '923005491203';
  const phoneDigits = String(merged.phone || '').replace(/[^0-9]/g, '');
  const whatsappDigits = String(merged.whatsapp || '').replace(/[^0-9]/g, '');

  if (phoneDigits === legacyContactDigits) merged.phone = DEFAULT_ACADEMY_SETTINGS.phone;
  if (whatsappDigits === legacyContactDigits) merged.whatsapp = DEFAULT_ACADEMY_SETTINGS.whatsapp;

  return merged;
}

// Programs & Courses
export async function getCourses(): Promise<Course[]> {
  try {
    // Check both programs and legacy courses collections
    const programsSnap = await getDocs(collection(db, 'programs'));
    if (!programsSnap.empty) {
      return programsSnap.docs.map(d => {
        const data = d.data() as CoachingProgram;
        return {
          id: d.id,
          title: data.title,
          slug: data.slug || d.id,
          category: data.categoryName || 'Coaching Program',
          description: data.description,
          duration: data.duration,
          fee: data.totalFee,
          instructor: (data.facultyNames && data.facultyNames.length > 0) ? data.facultyNames.join(', ') : 'Distinguished Faculty',
          features: data.features || [],
          syllabus: data.syllabus || [],
          featured: data.isFeatured || false,
          image: data.imageUrl || 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800'
        } as Course;
      });
    }

    const snap = await getDocs(collection(db, 'courses'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
    }
    return [];
  } catch (err) {
    console.error("Firestore programs fetch error:", err);
    return [];
  }
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  try {
    const courses = await getCourses();
    return courses.find(c => c.slug === slug || c.id === slug) || null;
  } catch (err) {
    console.error("Error fetching course by slug:", err);
    return null;
  }
}

// Faculty
export async function getFaculty(): Promise<FacultyMember[]> {
  try {
    const snap = await getDocs(collection(db, 'faculty'));
    if (snap.empty) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FacultyMember));
  } catch (err) {
    console.error("Firestore faculty fetch error:", err);
    return [];
  }
}

// Results / Toppers
export async function getResults(): Promise<TopperResult[]> {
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
      return topperSnap.docs.map(d => ({ id: d.id, ...d.data() } as TopperResult));
    }

    return [];
  } catch (err) {
    console.error("Firestore results fetch error:", err);
    return [];
  }
}

// Gallery
export async function getGallery(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(collection(db, 'gallery'));
    if (snap.empty) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as GalleryItem));
  } catch (err) {
    console.error("Firestore gallery fetch error:", err);
    return [];
  }
}

// Announcements
export async function getAnnouncements(): Promise<Announcement[]> {
  try {
    const snap = await getDocs(collection(db, 'announcements'));
    if (snap.empty) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement));
  } catch (err) {
    console.error("Firestore announcements fetch error:", err);
    return [];
  }
}

export async function getAnnouncementBySlug(slug: string): Promise<Announcement | null> {
  const announcements = await getAnnouncements();
  return announcements.find(a => a.slug === slug || a.id === slug) || null;
}

// Settings
export async function getSettings(): Promise<AcademySettings> {
  try {
    const snapAcademy = await getDoc(doc(db, 'settings', 'academy'));
    const snapMain = await getDoc(doc(db, 'settings', 'main'));
    let res = DEFAULT_ACADEMY_SETTINGS;
    if (snapAcademy.exists()) {
      res = { ...DEFAULT_ACADEMY_SETTINGS, ...(snapAcademy.data() as AcademySettings) };
    } else if (snapMain.exists()) {
      res = { ...DEFAULT_ACADEMY_SETTINGS, ...(snapMain.data() as AcademySettings) };
    }
    if (!res.logoUrl || res.logoUrl.includes('AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE')) {
      res.logoUrl = '/isslogo.jpg';
    }
    return res;
  } catch (err) {
    console.error("Firestore settings fetch error:", err);
    return DEFAULT_ACADEMY_SETTINGS;
  }
}

// Submissions
export async function submitAdmissionEnquiry(enquiry: AdmissionEnquiry): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'admission_enquiries'), {
      ...enquiry,
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'admission_enquiries');
    throw error;
  }
}

export async function submitContactEnquiry(enquiry: ContactEnquiry): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'contact_enquiries'), {
      ...enquiry,
      createdAt: new Date().toISOString(),
      timestamp: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'contact_enquiries');
    throw error;
  }
}
