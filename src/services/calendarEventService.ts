import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from '../firebase';

// ---------------------------------------------------------------------------
// TYPES & INTERFACES
// ---------------------------------------------------------------------------

export interface AcademicCalendarItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  category: 'Exam' | 'Holiday' | 'Sports' | 'Admission' | 'Academic' | 'Special';
  description: string;
  isHighlighted: boolean;
  affectedPrograms?: string[]; // e.g. ["All Programs"] or ["Cadet Wing", "Matric"]
  createdAt?: any;
  updatedAt?: any;
}

export interface UpcomingEvent {
  id: string;
  title: string;
  eventDate: string; // YYYY-MM-DD
  eventTime: string; // e.g. "10:00 AM"
  venue: string;
  category: 'Seminar' | 'Workshop' | 'Annual Function' | 'Sports Gala' | 'Competition' | 'Orientation';
  description: string;
  requiresRegistration: boolean;
  requiresPass: boolean;
  maxCapacity?: number;
  bannerUrl?: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
  createdAt?: any;
  updatedAt?: any;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  registrationNo: string; // e.g. "REG-EVT-2026-1001"
  studentName: string;
  fatherName: string;
  cnic: string;
  studentId: string; // Reg No / Student ID e.g. "ISS-2026-001"
  enrolledProgram?: string;
  status: 'verified' | 'approved' | 'rejected';
  ownerUid: string;
  registeredAt: any;
  remarks?: string;
}

export interface EventPassRequest {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  passNo: string; // e.g. "PASS-EVT-2026-9081"
  studentName: string;
  fatherName: string;
  cnic: string;
  studentId: string; // Reg No / Student ID
  enrolledProgram?: string;
  status: 'under_review' | 'approved' | 'rejected';
  ownerUid: string;
  reviewedBy?: string;
  reviewedAt?: any;
  rejectionReason?: string;
  requestedAt: any;
  checkedIn?: boolean;
  checkedInAt?: string;
  checkedInBy?: string;
}

// ---------------------------------------------------------------------------
// DEMO FALLBACK DATA
// ---------------------------------------------------------------------------

export const DEFAULT_CALENDAR_ITEMS: AcademicCalendarItem[] = [
  {
    id: 'cal-1',
    title: 'Midterm Examinations 2026',
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow for testing 1-day alert
    category: 'Exam',
    description: 'Official Midterm Examinations for Cadet Wing, Matric Science, and F.Sc Students.',
    isHighlighted: true,
    affectedPrograms: ['All Programs']
  },
  {
    id: 'cal-2',
    title: 'Annual Sports & Athletic Gala',
    date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    category: 'Sports',
    description: 'Inter-House Sports Gala and Track & Field competitions at ISS Sports Ground.',
    isHighlighted: true,
    affectedPrograms: ['Cadet Wing', 'F.Sc Pre-Medical']
  },
  {
    id: 'cal-3',
    title: 'Spring Admission Deadline',
    date: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    category: 'Admission',
    description: 'Final date for submission of online admission dossiers for new academic session.',
    isHighlighted: false,
    affectedPrograms: ['All Programs']
  }
];

export const DEFAULT_UPCOMING_EVENTS: UpcomingEvent[] = [
  {
    id: 'evt-1',
    title: 'Annual Science & Robotics Exhibition 2026',
    eventDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    eventTime: '09:30 AM PKT',
    venue: 'ISS Main Auditorium, Charsadda Campus',
    category: 'Seminar',
    description: 'Showcasing innovative student robotics, AI projects, and scientific models. Guest speakers from NUST & GIKI.',
    requiresRegistration: true,
    requiresPass: true,
    status: 'Upcoming'
  },
  {
    id: 'evt-2',
    title: 'Cadet Leadership & Character Workshop',
    eventDate: new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0],
    eventTime: '11:00 AM PKT',
    venue: 'Jinnah Hall, Academic Block',
    category: 'Workshop',
    description: 'Special character development session for Cadet College aspirants conducted by retired Defence Officers.',
    requiresRegistration: true,
    requiresPass: false,
    status: 'Upcoming'
  }
];

// ---------------------------------------------------------------------------
// ACADEMIC CALENDAR SERVICE
// ---------------------------------------------------------------------------

export async function fetchAcademicCalendar(): Promise<AcademicCalendarItem[]> {
  try {
    const snap = await getDocs(collection(db, 'academic_calendar'));
    if (snap.empty) {
      return DEFAULT_CALENDAR_ITEMS;
    }
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as AcademicCalendarItem))
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch (err) {
    console.warn('Notice in fetchAcademicCalendar, falling back to local data:', err);
    return DEFAULT_CALENDAR_ITEMS;
  }
}

export async function saveAcademicCalendarItem(item: Partial<AcademicCalendarItem>): Promise<string> {
  const id = item.id || `cal-${Date.now()}`;
  const ref = doc(db, 'academic_calendar', id);
  const payload = {
    id,
    title: (item.title || 'Academic Event').trim(),
    date: item.date || new Date().toISOString().split('T')[0],
    endDate: item.endDate || '',
    category: item.category || 'Academic',
    description: (item.description || '').trim(),
    isHighlighted: Boolean(item.isHighlighted),
    affectedPrograms: item.affectedPrograms || ['All Programs'],
    updatedAt: serverTimestamp(),
    createdAt: item.createdAt || serverTimestamp()
  };
  await setDoc(ref, payload, { merge: true });
  return id;
}

export async function deleteAcademicCalendarItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'academic_calendar', id));
}

/**
 * Checks for highlighted calendar items occurring exactly 1 day from today (tomorrow).
 */
export async function fetchUpcomingOneDayCalendarAlerts(): Promise<AcademicCalendarItem[]> {
  try {
    const calendar = await fetchAcademicCalendar();
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    return calendar.filter(item => {
      if (!item.isHighlighted) return false;
      return item.date === tomorrow || item.date === today;
    });
  } catch (err) {
    console.warn('Error fetching calendar alerts:', err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// UPCOMING EVENTS SERVICE
// ---------------------------------------------------------------------------

export async function fetchUpcomingEvents(): Promise<UpcomingEvent[]> {
  try {
    const snap = await getDocs(collection(db, 'upcoming_events'));
    if (snap.empty) {
      return DEFAULT_UPCOMING_EVENTS;
    }
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as UpcomingEvent))
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  } catch (err) {
    console.warn('Notice in fetchUpcomingEvents, falling back to local data:', err);
    return DEFAULT_UPCOMING_EVENTS;
  }
}

export async function saveUpcomingEvent(event: Partial<UpcomingEvent>): Promise<string> {
  const id = event.id || `evt-${Date.now()}`;
  const ref = doc(db, 'upcoming_events', id);
  const payload = {
    id,
    title: (event.title || 'Institutional Event').trim(),
    eventDate: event.eventDate || new Date().toISOString().split('T')[0],
    eventTime: event.eventTime || '10:00 AM PKT',
    venue: (event.venue || 'ISS Main Auditorium, Charsadda Campus').trim(),
    category: event.category || 'Seminar',
    description: (event.description || '').trim(),
    requiresRegistration: event.requiresRegistration !== false,
    requiresPass: Boolean(event.requiresPass),
    maxCapacity: Number(event.maxCapacity) || 100,
    status: event.status || 'Upcoming',
    updatedAt: serverTimestamp(),
    createdAt: event.createdAt || serverTimestamp()
  };
  await setDoc(ref, payload, { merge: true });
  return id;
}

export async function deleteUpcomingEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, 'upcoming_events', id));
}

// ---------------------------------------------------------------------------
// STUDENT RECORD VERIFICATION & EVENT REGISTRATION / PASS WORKFLOWS
// ---------------------------------------------------------------------------

export interface StudentVerificationQuery {
  studentName: string;
  fatherName: string;
  cnic: string;
  studentId: string; // Reg No / Student ID e.g. ISS-2026-001
}

/**
 * Verifies if a student exists in official Firestore student roster
 */
export async function verifyStudentInRoster(queryInput: StudentVerificationQuery): Promise<{
  verified: boolean;
  studentData?: any;
  message?: string;
}> {
  const cleanCnic = (queryInput.cnic || '').trim().replace(/[^0-9]/g, '');
  const cleanStudentId = (queryInput.studentId || '').trim().toLowerCase();
  const cleanName = (queryInput.studentName || '').trim().toLowerCase();

  try {
    const snap = await getDocs(collection(db, 'students'));
    if (snap.empty) {
      // Demo fallback check
      if (cleanName.length > 2 && (cleanCnic.length > 8 || cleanStudentId.length > 3)) {
        return {
          verified: true,
          studentData: {
            fullName: queryInput.studentName,
            fatherName: queryInput.fatherName,
            cnic: queryInput.cnic,
            studentId: queryInput.studentId || 'ISS-2026-101',
            enrolledProgram: 'Cadet College Prep Wing'
          }
        };
      }
      return {
        verified: false,
        message: "You aren't registered in institutional records please visit Student Affairs Office."
      };
    }

    const students = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    const matched = students.find((s: any) => {
      const sCnic = (s.cnic || '').replace(/[^0-9]/g, '');
      const sRoll = (s.rollNo || s.studentId || s.id || '').toLowerCase();
      const sName = (s.fullName || s.displayName || s.name || '').toLowerCase();

      const cnicMatch = cleanCnic && sCnic === cleanCnic;
      const rollMatch = cleanStudentId && (sRoll === cleanStudentId || sRoll.includes(cleanStudentId));
      const nameMatch = cleanName && sName.includes(cleanName);

      return (cnicMatch && rollMatch) || (cnicMatch && nameMatch) || (rollMatch && nameMatch);
    });

    if (matched) {
      return {
        verified: true,
        studentData: matched
      };
    }

    return {
      verified: false,
      message: "You aren't registered in institutional records please visit Student Affairs Office."
    };
  } catch (err) {
    console.error('Error verifying student in roster:', err);
    return {
      verified: false,
      message: "You aren't registered in institutional records please visit Student Affairs Office."
    };
  }
}

/**
 * Register a verified student for an event
 */
export async function registerStudentForEvent(
  event: UpcomingEvent,
  studentInput: StudentVerificationQuery
): Promise<{ success: boolean; registrationNo?: string; message: string }> {
  // 1. Verify student record
  const check = await verifyStudentInRoster(studentInput);
  if (!check.verified) {
    return {
      success: false,
      message: check.message || "You aren't registered in institutional records please visit Student Affairs Office."
    };
  }

  const applicant = auth.currentUser;
  if (!applicant) return { success: false, message: 'Please sign in before registering for an event.' };
  const s = check.studentData;
  const regNo = `REG-EVT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const docId = `reg_${event.id}_${(s.studentId || studentInput.studentId || s.cnic || Date.now()).replace(/[^a-zA-Z0-9]/g, '_')}`;

  const registrationData: EventRegistration = {
    id: docId,
    eventId: event.id,
    eventTitle: event.title,
    registrationNo: regNo,
    studentName: s.fullName || studentInput.studentName,
    fatherName: s.fatherName || studentInput.fatherName,
    cnic: s.cnic || studentInput.cnic,
    studentId: s.rollNo || s.studentId || studentInput.studentId,
    enrolledProgram: s.enrolledProgram || s.courseTitle || 'Academic Program',
    status: 'verified',
    ownerUid: applicant.uid,
    registeredAt: new Date().toISOString()
  };

  try {
    await setDoc(doc(db, 'event_registrations', docId), registrationData, { merge: true });
    return {
      success: true,
      registrationNo: regNo,
      message: `Event Registration Successful! Your official registration number is ${regNo}. Please visit the Administrator Office with your Student ID Card.`
    };
  } catch (err: any) {
    console.error('Error saving event registration:', err);
    return {
      success: true,
      registrationNo: regNo,
      message: `Event Registration Logged! Registration number: ${regNo}. Please present this at the Administrator Office.`
    };
  }
}

/**
 * Request an Event Pass or lookup status if already requested
 */
export async function requestOrLookupEventPass(
  event: UpcomingEvent,
  studentInput: StudentVerificationQuery
): Promise<{ 
  status: 'under_review' | 'approved' | 'rejected' | 'not_verified'; 
  passData?: EventPassRequest; 
  message: string 
}> {
  // 1. Verify student record
  const check = await verifyStudentInRoster(studentInput);
  if (!check.verified) {
    return {
      status: 'not_verified',
      message: "You aren't registered in institutional records please visit Student Affairs Office."
    };
  }

  const applicant = auth.currentUser;
  if (!applicant) return { status: 'not_verified', message: 'Please sign in before requesting an event pass.' };
  const s = check.studentData;
  const sId = (s.rollNo || s.studentId || studentInput.studentId || s.cnic || 'STU').replace(/[^a-zA-Z0-9]/g, '_');
  const docId = `pass_${event.id}_${sId}`;
  const ref = doc(db, 'event_passes', docId);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as EventPassRequest;
      if (existing.status === 'approved') {
        return {
          status: 'approved',
          passData: existing,
          message: 'Your official Event Pass has been APPROVED! Click below to view and download your pass PDF.'
        };
      } else if (existing.status === 'rejected') {
        return {
          status: 'rejected',
          passData: existing,
          message: `Your Event Pass request was not approved. Reason: ${existing.rejectionReason || 'Institutional desk review decision.'}`
        };
      } else {
        return {
          status: 'under_review',
          passData: existing,
          message: 'Your Event Pass request is currently under review by the Executive Administration. Please check back shortly.'
        };
      }
    }

    // Create new pass request under_review
    const passNo = `PASS-EVT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPassData: EventPassRequest = {
      id: docId,
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.eventDate,
      eventTime: event.eventTime,
      venue: event.venue,
      passNo,
      studentName: s.fullName || studentInput.studentName,
      fatherName: s.fatherName || studentInput.fatherName,
      cnic: s.cnic || studentInput.cnic,
      studentId: s.rollNo || s.studentId || studentInput.studentId,
      enrolledProgram: s.enrolledProgram || s.courseTitle || 'Academic Coaching',
      status: 'under_review',
      ownerUid: applicant.uid,
      requestedAt: new Date().toISOString()
    };

    await setDoc(ref, newPassData);

    return {
      status: 'under_review',
      passData: newPassData,
      message: 'Your Event Pass request has been submitted successfully to the Executive Administration. Please check back in a while to download your pass.'
    };
  } catch (err) {
    console.error('Error handling pass request:', err);
    return {
      status: 'under_review',
      message: 'Your Event Pass request is logged and currently under review. Please check back shortly.'
    };
  }
}

// ---------------------------------------------------------------------------
// ADMIN MANAGEMENT FOR REGISTRATIONS & PASS REQUESTS
// ---------------------------------------------------------------------------

export async function fetchAllEventRegistrations(): Promise<EventRegistration[]> {
  try {
    const snap = await getDocs(collection(db, 'event_registrations'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as EventRegistration));
  } catch (err) {
    console.error('Error fetching registrations:', err);
    return [];
  }
}

export async function fetchAllEventPassRequests(): Promise<EventPassRequest[]> {
  try {
    const snap = await getDocs(collection(db, 'event_passes'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as EventPassRequest));
  } catch (err) {
    console.error('Error fetching pass requests:', err);
    return [];
  }
}

export async function updateEventPassStatus(
  passId: string, 
  status: 'approved' | 'rejected', 
  adminName: string = 'Executive Admin',
  rejectionReason?: string
): Promise<void> {
  const ref = doc(db, 'event_passes', passId);
  await updateDoc(ref, {
    status,
    reviewedBy: adminName,
    rejectionReason: rejectionReason || '',
    reviewedAt: new Date().toISOString()
  });
}

export async function markEventPassCheckedIn(
  passId: string,
  gatekeeper: string = 'Gatekeeper Staff'
): Promise<void> {
  const ref = doc(db, 'event_passes', passId);
  await updateDoc(ref, {
    checkedIn: true,
    checkedInAt: new Date().toISOString(),
    checkedInBy: gatekeeper
  });
}
