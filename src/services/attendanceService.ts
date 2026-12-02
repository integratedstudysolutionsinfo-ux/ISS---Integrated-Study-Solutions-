import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp, 
  updateDoc, 
  addDoc,
  onSnapshot
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { StudentProfile } from './studentService';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

export interface AttendanceRecord {
  id: string; // Document ID: {date}_{studentId}
  date: string; // YYYY-MM-DD
  studentId: string;
  userId?: string;
  studentName: string;
  rollNo: string;
  batchId: string;
  programId: string;
  status: AttendanceStatus;
  remarks: string;
  markedBy: string;
  markedByName: string;
  markedByRole: 'admin' | 'teacher';
  createdAt?: any;
  updatedAt?: any;
}

export interface AuthorInfo {
  uid: string;
  name: string;
  role: 'admin' | 'teacher';
}

export interface AuditLogRecord {
  id?: string;
  action: string;
  entityId: string;
  performedBy: string;
  performedByName: string;
  performedByRole: string;
  details: any;
  timestamp: any;
}

export interface AttendanceStats {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  percentage: number;
  isEligible: boolean;
}

export interface DefaulterStudent {
  studentId: string;
  studentName: string;
  rollNo: string;
  batch: string;
  percentage: number;
  totalDays: number;
  presentDays: number;
  absentDays: number;
}

/**
 * Creates an in-app notification for a student (e.g. when marked absent)
 */
export async function createStudentNotification(
  studentId: string, 
  title: string, 
  message: string, 
  type: 'attendance' | 'exam' | 'general' = 'attendance'
) {
  try {
    const notifRef = collection(db, 'notifications');
    await addDoc(notifRef, {
      studentId,
      title,
      message,
      type,
      read: false,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('Failed to send notification to student:', err);
  }
}

/**
 * Checks and updates exam eligibility for a student based on 75% attendance threshold
 */
export async function checkAndUpdateExamEligibility(studentId: string): Promise<boolean> {
  try {
    const stats = await calculateStudentAttendanceStats(studentId);
    const isEligible = stats.totalDays === 0 || stats.percentage >= 75;

    // Update student document in 'students' collection
    const studentRef = doc(db, 'students', studentId);
    await updateDoc(studentRef, {
      examEligible: isEligible,
      updatedAt: serverTimestamp()
    }).catch(() => {});

    // Update or create document in 'exam_eligibility' collection
    const eligibilityDocRef = doc(db, 'exam_eligibility', studentId);
    const existingSnap = await getDoc(eligibilityDocRef);

    if (!isEligible) {
      await setDoc(eligibilityDocRef, {
        studentId,
        eligible: false,
        blockReason: 'Low Attendance',
        attendancePercentage: stats.percentage,
        updatedAt: serverTimestamp()
      }, { merge: true });
    } else if (existingSnap.exists()) {
      const data = existingSnap.data();
      // If blocked solely due to low attendance, restore eligibility
      if (data.blockReason === 'Low Attendance') {
        await setDoc(eligibilityDocRef, {
          studentId,
          eligible: true,
          blockReason: null,
          attendancePercentage: stats.percentage,
          updatedAt: serverTimestamp()
        }, { merge: true });
      }
    }

    return isEligible;
  } catch (err) {
    console.warn('Error updating exam eligibility for student:', studentId, err);
    return true;
  }
}

/**
 * Primary Attendance Method: Mark attendance for a single student
 */
export async function markIndividualAttendance(input: {
  date: string;
  student: StudentProfile;
  status: AttendanceStatus;
  remarks?: string;
  author: AuthorInfo;
}): Promise<AttendanceRecord> {
  const { date, student, status, remarks = '', author } = input;
  const docId = `${date}_${student.studentId || student.id}`;

  const recordRef = doc(db, 'attendance_records', docId);
  const existingSnap = await getDoc(recordRef);

  const payload: AttendanceRecord = {
    id: docId,
    date,
    studentId: student.studentId || student.id || '',
    ...((student.userId || (student as any).uid) ? { userId: student.userId || (student as any).uid } : {}),
    studentName: student.fullName || 'Unknown Student',
    rollNo: student.rollNo || 'N/A',
    batchId: student.batchId || student.academicBatch || student.batch || 'General',
    programId: student.programId || student.enrolledProgram || 'General',
    status,
    remarks,
    markedBy: author.uid,
    markedByName: author.name,
    markedByRole: author.role,
    updatedAt: serverTimestamp(),
  };

  if (!existingSnap.exists()) {
    payload.createdAt = serverTimestamp();
  } else {
    payload.createdAt = existingSnap.data()?.createdAt || serverTimestamp();
  }

  try {
    await setDoc(recordRef, payload, { merge: true });

    // Audit log
    await addDoc(collection(db, 'audit_logs'), {
      action: existingSnap.exists() ? 'ATTENDANCE_UPDATED' : 'ATTENDANCE_MARKED',
      entityId: docId,
      performedBy: author.uid,
      performedByName: author.name,
      performedByRole: author.role,
      details: {
        studentId: payload.studentId,
        studentName: payload.studentName,
        studentRollNo: payload.rollNo,
        date,
        status,
        previousStatus: existingSnap.exists() ? existingSnap.data()?.status : null,
        remarks
      },
      timestamp: serverTimestamp()
    });

    // Send absent notification
    if (status === 'absent') {
      await createStudentNotification(
        payload.studentId,
        'Attendance Alert: Marked Absent',
        `You were marked ABSENT on ${date}. ${remarks ? 'Remarks: ' + remarks : 'Please report to administration if this is an error.'}`
      );
    }

    // Update Exam Eligibility
    await checkAndUpdateExamEligibility(payload.studentId);

    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'attendance_records');
    throw error;
  }
}

/**
 * Secondary Method: Batch Attendance Quick Marking
 */
export async function markBatchAttendance(input: {
  batchId: string;
  date: string;
  records: Array<{
    student: StudentProfile;
    status: AttendanceStatus;
    remarks?: string;
  }>;
  author: AuthorInfo;
}): Promise<{ updatedCount: number; overwrittenCount: number }> {
  const { date, records, author } = input;
  let updatedCount = 0;
  let overwrittenCount = 0;

  for (const item of records) {
    const docId = `${date}_${item.student.studentId || item.student.id}`;
    const recordRef = doc(db, 'attendance_records', docId);
    const existingSnap = await getDoc(recordRef);

    if (existingSnap.exists()) {
      overwrittenCount++;
    } else {
      updatedCount++;
    }

    await markIndividualAttendance({
      date,
      student: item.student,
      status: item.status,
      remarks: item.remarks || '',
      author
    });
  }

  return { updatedCount, overwrittenCount };
}

/**
 * Fetch all attendance records for a specific student
 */
export async function fetchAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
  if (!studentId) return [];
  try {
    const q = query(
      collection(db, 'attendance_records'),
      where('studentId', '==', studentId)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord));
    // Sort client-side by date descending
    return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch (error) {
    console.error('Error fetching attendance by student:', error);
    return [];
  }
}

/**
 * Subscribe to a student's attendance records. This keeps the student portal
 * synchronized immediately when an administrator or teacher marks/updates attendance.
 * The studentId remains the institutional student document ID for compatibility
 * with existing attendance records.
 */
export function subscribeToAttendanceByStudent(
  studentId: string,
  onRecords: (records: AttendanceRecord[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (!studentId) {
    onRecords([]);
    return () => {};
  }

  const recordsQuery = query(
    collection(db, 'attendance_records'),
    where('studentId', '==', studentId)
  );

  return onSnapshot(
    recordsQuery,
    (snapshot) => {
      const records = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as AttendanceRecord))
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      onRecords(records);
    },
    (error) => {
      console.error('Live attendance subscription failed:', error);
      onError?.(error);
    }
  );
}

/**
 * Subscribe using the authenticated Firebase UID. This matches Firestore's
 * isRecordOwner rule and avoids relying on institutional IDs for ownership.
 */
export function subscribeToAttendanceByUser(
  userId: string,
  onRecords: (records: AttendanceRecord[]) => void,
  onError?: (error: Error) => void
): () => void {
  if (!userId) {
    onRecords([]);
    return () => {};
  }

  const userQuery = query(
    collection(db, 'attendance_records'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    userQuery,
    (snapshot) => {
      const records = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as AttendanceRecord))
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      onRecords(records);
    },
    (error) => {
      console.error('Live attendance subscription by user failed:', error);
      onError?.(error);
    }
  );
}

/**
 * Calculates attendance statistics from an already-loaded record list.
 */
export function calculateAttendanceStatsFromRecords(
  records: AttendanceRecord[],
  monthFilter?: string
): AttendanceStats {
  const filtered = monthFilter && monthFilter !== 'ALL'
    ? records.filter(r => r.date && r.date.startsWith(monthFilter))
    : records;

  const totalDays = filtered.length;
  if (totalDays === 0) {
    return {
      totalDays: 0,
      presentDays: 0,
      absentDays: 0,
      lateDays: 0,
      leaveDays: 0,
      percentage: 100,
      isEligible: true
    };
  }

  const presentDays = filtered.filter(r => r.status === 'present').length;
  const lateDays = filtered.filter(r => r.status === 'late').length;
  const absentDays = filtered.filter(r => r.status === 'absent').length;
  const leaveDays = filtered.filter(r => r.status === 'leave').length;
  const percentage = Math.round(((presentDays + lateDays) / totalDays) * 100);

  return {
    totalDays,
    presentDays,
    absentDays,
    lateDays,
    leaveDays,
    percentage,
    isEligible: percentage >= 75
  };
}

/**
 * Fetch attendance records for a batch on a specific date
 */
export async function fetchAttendanceByBatchAndDate(batchId: string, date: string): Promise<AttendanceRecord[]> {
  try {
    const q = query(
      collection(db, 'attendance_records'),
      where('date', '==', date)
    );
    const snap = await getDocs(q);
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord));
    if (batchId && batchId !== 'ALL') {
      list = list.filter(r => r.batchId === batchId || r.batchId.toLowerCase() === batchId.toLowerCase());
    }
    return list;
  } catch (error) {
    console.error('Error fetching batch attendance:', error);
    return [];
  }
}

/**
 * Flexible history fetch with filter options
 */
export async function fetchAttendanceHistory(filters: {
  date?: string;
  batchId?: string;
  studentId?: string;
  markedBy?: string;
}): Promise<AttendanceRecord[]> {
  try {
    const constraints: any[] = [];
    if (filters.studentId) constraints.push(where('studentId', '==', filters.studentId));
    if (filters.date) constraints.push(where('date', '==', filters.date));
    if (filters.batchId && filters.batchId !== 'ALL') constraints.push(where('batchId', '==', filters.batchId));
    if (filters.markedBy) constraints.push(where('markedBy', '==', filters.markedBy));

    const recordsRef = collection(db, 'attendance_records');
    const source = constraints.length ? query(recordsRef, ...constraints) : recordsRef;
    const snap = await getDocs(source);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord));
    return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch (error) {
    console.error('Error fetching attendance history:', error);
    return [];
  }
}
/**
 * Calculates student attendance stats (Overall or for a specific YYYY-MM month)
 */
export async function calculateStudentAttendanceStats(
  studentId: string,
  monthFilter?: string
): Promise<AttendanceStats> {
  const records = await fetchAttendanceByStudent(studentId);
  return calculateAttendanceStatsFromRecords(records, monthFilter);
}

/**
 * Today's attendance summary for Admin analytics
 */
export async function calculateTodayAttendanceSummary(todayDateString?: string) {
  const date = todayDateString || new Date().toISOString().split('T')[0];
  const records = await fetchAttendanceHistory({ date });

  const totalMarked = records.length;
  const presentCount = records.filter(r => r.status === 'present').length;
  const absentCount = records.filter(r => r.status === 'absent').length;
  const lateCount = records.filter(r => r.status === 'late').length;
  const leaveCount = records.filter(r => r.status === 'leave').length;

  const attended = presentCount + lateCount;
  const overallPercentage = totalMarked > 0 ? Math.round((attended / totalMarked) * 100) : 0;

  return {
    date,
    totalMarked,
    presentCount,
    absentCount,
    lateCount,
    leaveCount,
    overallPercentage
  };
}

/**
 * Fetches all students with attendance percentage < 75%
 */
export async function fetchDefaultersList(threshold = 75): Promise<DefaulterStudent[]> {
  try {
    const studentsSnap = await getDocs(collection(db, 'students'));
    const allStudents = studentsSnap.docs.map(d => ({ id: d.id, studentId: d.id, ...d.data() } as StudentProfile));

    const defaulters: DefaulterStudent[] = [];

    for (const student of allStudents) {
      const sId = student.studentId || student.id || '';
      if (!sId) continue;
      const stats = await calculateStudentAttendanceStats(sId);
      if (stats.totalDays > 0 && stats.percentage < threshold) {
        defaulters.push({
          studentId: sId,
          studentName: student.fullName || 'Unknown Student',
          rollNo: student.rollNo || 'N/A',
          batch: student.academicBatch || student.batch || student.enrolledProgram || 'General',
          percentage: stats.percentage,
          totalDays: stats.totalDays,
          presentDays: stats.presentDays + stats.lateDays,
          absentDays: stats.absentDays
        });
      }
    }

    return defaulters.sort((a, b) => a.percentage - b.percentage);
  } catch (err) {
    console.error('Error fetching defaulters list:', err);
    return [];
  }
}

/**
 * Admin Manual Override of an attendance record with reason & audit logging
 */
export async function adminOverrideAttendance(input: {
  docId: string;
  newStatus: AttendanceStatus;
  remarks?: string;
  reason: string;
  adminUser: AuthorInfo;
}): Promise<void> {
  const { docId, newStatus, remarks, reason, adminUser } = input;
  const ref = doc(db, 'attendance_records', docId);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    throw new Error(`Attendance record ${docId} not found.`);
  }

  const previousData = snap.data() as AttendanceRecord;

  await updateDoc(ref, {
    status: newStatus,
    remarks: remarks !== undefined ? remarks : previousData.remarks,
    updatedAt: serverTimestamp()
  });

  // Log in audit_logs
  await addDoc(collection(db, 'audit_logs'), {
    action: 'ADMIN_ATTENDANCE_OVERRIDE',
    entityId: docId,
    performedBy: adminUser.uid,
    performedByName: adminUser.name,
    performedByRole: adminUser.role,
    details: {
      studentId: previousData.studentId,
      studentName: previousData.studentName,
      studentRollNo: previousData.rollNo || '',
      date: previousData.date,
      oldStatus: previousData.status,
      newStatus,
      overrideReason: reason
    },
    timestamp: serverTimestamp()
  });

  // Re-check student exam eligibility
  if (previousData.studentId) {
    await checkAndUpdateExamEligibility(previousData.studentId);
  }
}

/**
 * Fetch audit logs for Admin Audit Trail tab
 */
export async function fetchAttendanceAuditLogs(): Promise<AuditLogRecord[]> {
  try {
    const studentsSnap = await getDocs(collection(db, 'students'));
    const studentMap: { [id: string]: { fullName: string; rollNo: string } } = {};
    studentsSnap.docs.forEach(doc => {
      const data = doc.data();
      studentMap[doc.id] = {
        fullName: data.fullName || 'Unknown Student',
        rollNo: data.rollNo || 'N/A'
      };
    });

    const snap = await getDocs(collection(db, 'audit_logs'));
    const logs = snap.docs.map(d => {
      const data = d.data();
      let detailsObj = data.details;
      if (typeof detailsObj === 'string') {
        try {
          detailsObj = JSON.parse(detailsObj);
        } catch (e) {
          detailsObj = {};
        }
      }

      // Dynamic lookup fallback to prevent blank name fields for historical logs
      if (detailsObj && detailsObj.studentId) {
        const stud = studentMap[detailsObj.studentId];
        if (stud) {
          if (!detailsObj.studentName) {
            detailsObj.studentName = stud.fullName;
          }
          if (!detailsObj.studentRollNo) {
            detailsObj.studentRollNo = stud.rollNo;
          }
        }
      }

      return { 
        id: d.id, 
        ...data, 
        details: detailsObj 
      } as AuditLogRecord;
    });

    return logs.sort((a, b) => {
      const timeA = a.timestamp?.seconds || 0;
      const timeB = b.timestamp?.seconds || 0;
      return timeB - timeA;
    });
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    return [];
  }
}
