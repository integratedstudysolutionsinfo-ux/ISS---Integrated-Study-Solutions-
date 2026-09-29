import { 
  collection, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  doc, 
  query, 
  where 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Course, StudentProfile, Inquiry } from './studentService';

export interface TeacherTest {
  id: string;
  testName: string;
  courseId: string;
  courseTitle: string;
  date: string;
  totalMarks: number;
  status: 'DRAFT' | 'PUBLISHED' | 'COMPLETED';
  createdByTeacherId: string;
  hasResults?: boolean;
}

export interface StudentScoreRow {
  studentId: string;
  studentName: string;
  rollNo: string;
  obtainedMarks: number | '';
  totalMarks: number;
  percentage: number;
  grade: string;
}

export interface TeacherAnnouncement {
  id: string;
  title: string;
  content: string;
  courseId: string;
  courseTitle: string;
  date: string;
  teacherId: string;
}

export async function teacherFetchAssignedCourses(courseIds?: string[]): Promise<Course[]> {
  try {
    const snap = await getDocs(collection(db, 'programs'));
    let allCourses: Course[] = [];
    if (!snap.empty) {
      allCourses = snap.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title || 'Coaching Program',
          instructor: (data.facultyNames && data.facultyNames.length > 0) ? data.facultyNames.join(', ') : 'Faculty Mentor',
          schedule: data.schedule || 'Scheduled',
          category: data.categoryName || 'Coaching',
          description: data.description || ''
        } as Course;
      });
    } else {
      const legSnap = await getDocs(collection(db, 'courses'));
      if (!legSnap.empty) {
        allCourses = legSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
      }
    }

    if (courseIds && courseIds.length > 0) {
      return allCourses.filter(c => courseIds.includes(c.id));
    }
    return allCourses;
  } catch (err) {
    console.error('Error fetching assigned courses:', err);
    return [];
  }
}

export async function teacherFetchTests(teacherId: string): Promise<TeacherTest[]> {
  try {
    const snap = await getDocs(collection(db, 'tests'));
    if (!snap.empty) {
      const tests = snap.docs.map(d => ({ id: d.id, ...d.data() } as TeacherTest));
      if (teacherId) {
        return tests.filter(t => !t.createdByTeacherId || t.createdByTeacherId === teacherId);
      }
      return tests;
    }
    return [];
  } catch (err) {
    console.error('Error fetching teacher tests:', err);
    return [];
  }
}

export async function teacherSaveTest(test: Partial<TeacherTest>, id?: string): Promise<void> {
  const testId = id || test.id || `test-${Date.now()}`;
  try {
    await setDoc(doc(db, 'tests', testId), {
      ...test,
      id: testId
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `tests/${testId}`);
  }
}

export async function teacherDeleteTest(testId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tests', testId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tests/${testId}`);
  }
}

export async function teacherFetchEnrolledStudents(courseId: string): Promise<StudentProfile[]> {
  try {
    const snap = await getDocs(collection(db, 'students'));
    if (!snap.empty) {
      const all = snap.docs.map(d => ({ studentId: d.id, ...d.data() } as StudentProfile));
      if (courseId) {
        return all.filter(s => !s.courseIds || s.courseIds.includes(courseId));
      }
      return all;
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function teacherSaveBatchResults(
  test: TeacherTest, 
  scores: StudentScoreRow[], 
  teacherId: string
): Promise<void> {
  try {
    for (const score of scores) {
      if (score.obtainedMarks === '') continue;
      const resultDocId = `res-${test.id}-${score.studentId}`;
      await setDoc(doc(db, 'results', resultDocId), {
        id: resultDocId,
        testId: test.id,
        testName: test.testName,
        courseId: test.courseId,
        studentId: score.studentId,
        studentName: score.studentName,
        rollNo: score.rollNo,
        obtainedMarks: Number(score.obtainedMarks),
        totalMarks: test.totalMarks,
        percentage: score.percentage,
        grade: score.grade,
        uploadedByTeacherId: teacherId,
        uploadedAt: new Date().toISOString()
      }, { merge: true });
    }

    await setDoc(doc(db, 'tests', test.id), {
      status: 'COMPLETED',
      hasResults: true
    }, { merge: true });
  } catch (err) {
    console.error('Could not save batch results to Firestore:', err);
    throw err;
  }
}

export async function teacherFetchAnnouncements(teacherId: string): Promise<TeacherAnnouncement[]> {
  try {
    const snap = await getDocs(collection(db, 'announcements'));
    if (!snap.empty) {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as TeacherAnnouncement));
      if (teacherId) {
        return all.filter(a => a.teacherId === teacherId || a.courseId);
      }
      return all;
    }
    return [];
  } catch (err) {
    return [];
  }
}

export async function teacherSaveAnnouncement(data: Omit<TeacherAnnouncement, 'id'>, id?: string): Promise<void> {
  const annId = id || `ta-${Date.now()}`;
  try {
    await setDoc(doc(db, 'announcements', annId), {
      ...data,
      id: annId
    }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `announcements/${annId}`);
  }
}

export async function teacherDeleteAnnouncement(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `announcements/${id}`);
  }
}

export async function teacherFetchInquiries(assignedCourseIds?: string[]): Promise<Inquiry[]> {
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

export async function teacherReplyInquiry(inquiryId: string, reply: string): Promise<void> {
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      status: 'Resolved',
      response: reply
    }, { merge: true });
  } catch (err) {
    console.error('Could not save inquiry reply:', err);
    throw err;
  }
}
