import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchStudentProfile, 
  fetchStudentCourses, 
  fetchStudentTests, 
  fetchAnnouncements, 
  StudentProfile, 
  Course, 
  TestItem, 
  Announcement 
} from '../../services/studentService';
import { 
  BookOpen, 
  FileText, 
  CreditCard, 
  Bell, 
  Calendar, 
  ArrowRight, 
  Loader2, 
  CheckCircle2, 
  ShieldAlert,
  AlertTriangle,
  Building2,
  Clock,
  ClipboardCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, auth } from '../../firebase';

import AcademicCalendarAlertBanner from '../../components/common/AcademicCalendarAlertBanner';
import StudentPerformanceOverview from '../../components/student/StudentPerformanceOverview';
import { fetchStudentSubmissions, CbtSubmission } from '../../services/testService';
import { subscribeToAttendanceByUser, calculateAttendanceStatsFromRecords, AttendanceStats } from '../../services/attendanceService';
import { fetchStudentPortalAdmitCards, InstitutionalAdmitCard, InstitutionalExam } from '../../services/examAdmitCardService';

export default function StudentDashboard() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [resolvedProfilePhoto, setResolvedProfilePhoto] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [submissions, setSubmissions] = useState<CbtSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  // Synchronized Financial & Eligibility State
  const [calculatedBalance, setCalculatedBalance] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>('2026-10-15');
  const [isEligible, setIsEligible] = useState<boolean>(true);
  const [blockReason, setBlockReason] = useState<string>('');
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats>({ totalDays: 0, presentDays: 0, absentDays: 0, lateDays: 0, leaveDays: 0, percentage: 100, isEligible: true });
  const [admissionNotice, setAdmissionNotice] = useState<any | null>(null);
  const [institutionalCards, setInstitutionalCards] = useState<Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }>>([]);
  const [admitCardError, setAdmitCardError] = useState('');

  useEffect(() => {
    let active = true;
    const photoCandidate: any = profile?.photoBase64 || (profile as any)?.applicantPhotoBase64 || (profile as any)?.applicantPhotoUrl || (profile as any)?.profilePhoto || (profile as any)?.applicationDocuments?.profilePhoto || '';
    const rawPhoto = typeof photoCandidate === 'string' ? photoCandidate : String(photoCandidate?.url || photoCandidate?.secureUrl || '');
    if (!rawPhoto) { setResolvedProfilePhoto(''); return () => { active = false; }; }
    const resolvePhoto = async () => {
      try {
        let asset: any = null;
        try { asset = JSON.parse(rawPhoto); } catch { /* Legacy data URL or public URL */ }
        if (!asset?.provider) { if (active) setResolvedProfilePhoto(rawPhoto); return; }
        const user = auth.currentUser;
        if (!user) throw new Error('Student authentication is required to load the private profile photograph.');
        const token = await user.getIdToken();
        const response = await fetch('/api/cloudinary/access', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ asset })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.url) throw new Error(result.error || 'Profile photograph could not be retrieved.');
        if (active) setResolvedProfilePhoto(String(result.url));
      } catch (error) {
        console.warn('Student dashboard profile photograph could not be resolved:', error);
        if (active) setResolvedProfilePhoto('');
      }
    };
    resolvePhoto();
    return () => { active = false; };
  }, [profile?.photoBase64, (profile as any)?.applicantPhotoBase64, (profile as any)?.applicantPhotoUrl, (profile as any)?.profilePhoto, (profile as any)?.applicationDocuments?.profilePhoto]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribeInvoices: (() => void) | undefined;
    let unsubscribeElig: (() => void) | undefined;
    let unsubscribeAdmissions: (() => void) | undefined;
    let unsubscribeAttendance: (() => void) | undefined;

    async function loadData() {
      if (!userData) return;
      try {
        const p = await fetchStudentProfile(userData.uid);
        if (cancelled) return;
        setProfile(p);
        try {
          const cards = await fetchStudentPortalAdmitCards(p?.studentId || userData.uid);
          if (cancelled) return;
          setInstitutionalCards(cards);
          setAdmitCardError('');
        } catch (cardError) {
          if (cancelled) return;
          console.error('Student admit-card retrieval failed:', cardError);
          setInstitutionalCards([]);
          setAdmitCardError('Your admit cards could not be loaded. Please refresh or contact the academy office.');
        }
        const ownerUid = userData.uid;
        const targetStudentId = p?.studentId || userData.uid;

        if (cancelled) return;

        // Live attendance summary: admin changes appear on the dashboard immediately.
        if (p) {
          unsubscribeAttendance = subscribeToAttendanceByUser(
            userData.uid,
            (records) => setAttendanceStats(calculateAttendanceStatsFromRecords(records)),
            (error) => console.error('Student dashboard attendance listener failed:', error)
          );
        } else {
          setAttendanceStats(calculateAttendanceStatsFromRecords([]));
        }

        // Fetch courses, tests, announcements, and mock test submissions
        const [c, t, a, subs] = await Promise.all([
          fetchStudentCourses(p?.courseIds || [], p?.programId),
          fetchStudentTests(targetStudentId),
          fetchAnnouncements(20),
          fetchStudentSubmissions(targetStudentId)
        ]);
        if (cancelled) return;
        setCourses(c);
        setTests(t);
        setAnnouncements(a);
        setSubmissions(subs);

        // Real-time listener for invoices collection
        unsubscribeInvoices = onSnapshot(query(collection(db, 'invoices'), where('userId', '==', ownerUid)), (snapshot) => {
          const studentInvoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));

          // Calculate balance dynamically: sum balance field from invoices where status is NOT 'PAID' or 'WAIVED'
          const activeUnpaidInvoices = studentInvoices.filter(i => i.status !== 'PAID' && i.status !== 'WAIVED');
          const totalBal = activeUnpaidInvoices.reduce((acc, i) => acc + (Number(i.balance) || 0), 0);
          
          const nextDue = activeUnpaidInvoices.length > 0 && activeUnpaidInvoices[0].dueDate 
            ? activeUnpaidInvoices[0].dueDate 
            : '2026-10-15';

          setCalculatedBalance(totalBal);
          setDueDate(nextDue);
        });

        // Real-time listener for exam_eligibility collection
        unsubscribeElig = onSnapshot(query(collection(db, 'exam_eligibility'), where('studentId', '==', targetStudentId)), (snapshot) => {
          const myElig = snapshot.docs.length ? ({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as any) : null;

          if (myElig) {
            setIsEligible(Boolean(myElig.isEligible));
            setBlockReason(myElig.blockReason || '');
          } else {
            // Default: if no doc exists or balance is 0, student is eligible
            setIsEligible(true);
            setBlockReason('');
          }
        });

        // Real-time listener for admission_applications to keep student portal synchronized with provision/verification
        unsubscribeAdmissions = onSnapshot(query(collection(db, 'admission_applications'), where('applicantUid', '==', userData.uid)), (snapshot) => {
          const myApp = snapshot.docs.length ? ({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as any) : null;

          if (myApp && (myApp.status === 'provision' || myApp.status === 'office_visit_scheduled' || myApp.status === 'verification_pending')) {
            setAdmissionNotice(myApp);
          } else {
            setAdmissionNotice(null);
          }
        });

      } catch (err) {
        if (!cancelled) console.error('Error loading student dashboard data:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
      if (unsubscribeInvoices) unsubscribeInvoices();
      if (unsubscribeElig) unsubscribeElig();
      if (unsubscribeAdmissions) unsubscribeAdmissions();
      if (unsubscribeAttendance) unsubscribeAttendance();
    };
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const upcomingTests = tests.filter(t => t.status === 'Upcoming');

  // Format student display string for announcement replacement
  const studentName = profile?.fullName || userData?.displayName || 'Muhammad Yaseen Shahid';
  const rollNumber = profile?.rollNo || profile?.registrationNumber || 'Pending Assignment';
  const studentFormattedLabel = `${studentName} (${rollNumber})`;

  // Determine effective eligibility (zero balance always grants clearance)
  const effectiveIsEligible = calculatedBalance === 0 ? true : isEligible;

  // Filter and format announcements dynamically using real student data
  const formattedAnnouncements = announcements
    .filter(a => {
      // Exclude auto-generated payment/financial circulars from Campus Announcements feed
      if (a.category === 'Financial Circular' || a.title?.startsWith('Payment Received:') || a.title?.startsWith('New Fee Invoice') || a.title?.startsWith('Bulk Invoices')) {
        return false;
      }
      // Hide exam blockage notices if student is currently eligible / cleared
      if (effectiveIsEligible && (
        a.title?.includes('Exam Sitting Blocked') || 
        a.content?.includes('restricted from examination modules')
      )) {
        return false;
      }
      return true;
    })
    .map(a => {
      let cleanContent = a.content || '';
      let cleanTitle = a.title || '';

      // Replace generic / hardcoded test strings with actual student name and roll number
      cleanContent = cleanContent
        .replace(/ISS-3726/g, rollNumber)
        .replace(/Student st-\d+/gi, studentFormattedLabel)
        .replace(/Student st-1/gi, studentFormattedLabel)
        .replace(/st-1/gi, rollNumber);

      cleanTitle = cleanTitle
        .replace(/ISS-3726/g, rollNumber)
        .replace(/Student st-\d+/gi, studentFormattedLabel)
        .replace(/Student st-1/gi, studentFormattedLabel)
        .replace(/st-1/gi, rollNumber);

      return {
        ...a,
        title: cleanTitle,
        content: cleanContent
      };
    });

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* 1-Day Advance Academic Calendar Alert Banner */}
      <AcademicCalendarAlertBanner />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-6">
            {/* Prominent Profile Picture */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 border-2 border-amber-400/60 overflow-hidden shrink-0 shadow-lg flex items-center justify-center">
              {resolvedProfilePhoto ? (
                <img 
                  src={resolvedProfilePhoto} 
                  alt={studentName} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <div className="w-full h-full bg-blue-900 flex items-center justify-center text-amber-400 font-bold text-3xl font-serif">
                  {studentName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="inline-flex flex-wrap items-center gap-2 bg-blue-800/60 border border-blue-600/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-400">
                <span>Student Registration / Roll No: {rollNumber}</span>
                <span>•</span>
                <span>{profile?.enrolledProgram || profile?.courseTitle || profile?.batch || 'Cadet College Prep'}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold">
                Welcome back, {studentName}!
              </h1>
              <p className="text-blue-100 text-xs sm:text-sm max-w-xl leading-relaxed">
                Fides, Veritas, Ingenium. Real-time access to your academic scorecards, test schedules, fee records, and campus announcements.
              </p>
            </div>
          </div>

          {profile && (
            <button
              onClick={async () => {
                const { generateStudentDossierPdf } = await import('../../utils/studentDossierPdfGenerator');
                generateStudentDossierPdf(profile);
              }}
              className="self-start md:self-center inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer shrink-0"
              title="Download your official Cadet Dossier PDF"
            >
              <FileText className="w-4 h-4" />
              <span>Official Dossier PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Institutional examination admit cards and assigned examination roll numbers */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-900" />
              Examination Admit Cards
            </h2>
            <p className="text-xs text-slate-500 mt-1">Your published institutional examination cards and assigned roll numbers.</p>
          </div>
          <span className="text-xs font-semibold text-slate-500">{institutionalCards.length} published card(s)</span>
        </div>
        {admitCardError ? (
          <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm text-rose-800">{admitCardError}</p>
        ) : institutionalCards.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {institutionalCards.map(({ card, exam }) => (
              <div key={card.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-slate-900">{exam.title || card.examTitle}</h3>
                  <p className="text-xs text-slate-500">{exam.academicYear} · {exam.sessionTerm}</p>
                </div>
                <div className="rounded-lg bg-blue-950 text-white p-3">
                  <p className="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">Examination Roll Number</p>
                  <p className="text-lg font-extrabold tracking-wide">{card.rollNo}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><p className="text-slate-500">Student ID</p><p className="font-semibold text-slate-800">{card.studentId}</p></div>
                  <div><p className="text-slate-500">Exam starts</p><p className="font-semibold text-slate-800">{exam.startDate}</p></div>
                  <div><p className="text-slate-500">Venue</p><p className="font-semibold text-slate-800">{exam.venue}</p></div>
                  <div><p className="text-slate-500">Eligibility</p><p className="font-semibold text-slate-800">{card.eligibilityStatus.replaceAll('_', ' ')}</p></div>
                </div>
                <p className="text-xs text-slate-600">{exam.subjects?.length || 0} scheduled subject(s) · Reporting: {exam.reportingTime}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-5 text-center">
            <p className="text-sm font-semibold text-slate-700">No published examination admit cards yet</p>
            <p className="text-xs text-slate-500 mt-1">When the academy publishes your card, your examination roll number will appear here.</p>
          </div>
        )}
      </section>

      {/* Synchronized Admission Verification / Provision Alert */}
      {admissionNotice && (
        <div className={`p-5 rounded-2xl border-2 shadow-sm space-y-2 ${
          admissionNotice.status === 'provision' 
            ? 'bg-amber-50 border-amber-400 text-amber-950'
            : admissionNotice.status === 'office_visit_scheduled'
            ? 'bg-sky-50 border-sky-400 text-sky-950'
            : 'bg-blue-50 border-blue-300 text-blue-950'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {admissionNotice.status === 'provision' ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              ) : admissionNotice.status === 'office_visit_scheduled' ? (
                <Building2 className="w-5 h-5 text-sky-600 shrink-0" />
              ) : (
                <Clock className="w-5 h-5 text-blue-600 shrink-0 animate-pulse" />
              )}
              <h4 className="font-bold text-sm">
                {admissionNotice.status === 'provision'
                  ? 'Administrative Provision Alert — Document Clarification Required'
                  : admissionNotice.status === 'office_visit_scheduled'
                  ? 'Campus Office Visit Scheduled'
                  : 'Admission Application Verification in Progress'}
              </h4>
            </div>

            {admissionNotice.status === 'provision' && (
              <Link
                to="/applicant"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 self-start sm:self-center"
              >
                <span>Upload Provision Documents</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            {admissionNotice.status === 'provision' ? (
              <>
                <strong>Remarks from Admissions Board:</strong> {admissionNotice.provisionRemarks || 'Please upload the requested documents to complete your verification file.'}
              </>
            ) : admissionNotice.status === 'office_visit_scheduled' ? (
              <>
                <strong>Reporting Details:</strong> {admissionNotice.officeVisitDetails?.scheduledDate || admissionNotice.officeVisitDate} at {admissionNotice.officeVisitDetails?.scheduledTime || '10:00 AM'} ({admissionNotice.officeVisitDetails?.venue || 'ISS Admissions Office, Main Campus'}). Bring original CNIC and Matric/FSc marksheets.
              </>
            ) : (
              <>
                Your application for <strong>{admissionNotice.enrolledProgram || admissionNotice.course}</strong> is under formal review by the Admissions Office.
              </>
            )}
          </p>
        </div>
      )}

      {/* Exam Eligibility Status Banner */}
      {!effectiveIsEligible ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-5 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Examination Sitting &amp; Scorecard Access Restricted
            </h3>
            <p className="text-sm text-red-800 leading-relaxed">
              You are currently restricted from taking scheduled tests due to an outstanding fee balance of <strong>PKR {calculatedBalance.toLocaleString()}</strong>. Reason: <em>{blockReason || 'Unpaid Tuition Dues'}</em>. Please clear your dues or visit the Accounts Office.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs text-emerald-900 font-semibold leading-relaxed">
            Examination Eligibility Status: <strong>Cleared &amp; Active</strong>. All dues cleared. You are in good standing.
          </p>
        </div>
      )}

      {/* Dynamic Outstanding Balance Banner */}
      {calculatedBalance > 0 ? (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block bg-amber-200/80 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">Payment Due Notice</span>
                <span className="text-xs font-semibold text-slate-600">Due Date: {dueDate}</span>
              </div>
              <h4 className="font-serif font-bold text-slate-900 text-lg mt-0.5">
                Outstanding Balance: PKR {calculatedBalance.toLocaleString()}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Please clear your tuition dues to maintain active examination eligibility and scorecard access.
              </p>
            </div>
          </div>
          <Link
            to="/student/fees"
            className="inline-flex items-center gap-2 bg-slate-950 hover:bg-slate-900 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-colors shadow-xs shrink-0"
          >
            <span>View Ledger &amp; Pay</span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </Link>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 text-sm">Fee Status: Fully Cleared (PKR 0 Balance)</h4>
              <p className="text-xs text-emerald-800">All dues cleared. You are in good standing.</p>
            </div>
          </div>
          <Link
            to="/student/fees"
            className="text-xs font-bold text-emerald-900 hover:text-emerald-950 underline shrink-0"
          >
            View Fee History →
          </Link>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Enrolled Courses</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{courses.length}</h3>
            <Link to="/student/courses" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1">
              View details <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center">
            <BookOpen className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Upcoming Tests</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{upcomingTests.length}</h3>
            <Link to="/student/tests" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1">
              View schedule <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileText className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Attendance</p>
            <h3 className={`text-3xl font-extrabold ${attendanceStats.percentage >= 75 ? 'text-emerald-700' : 'text-rose-700'}`}>{attendanceStats.percentage}%</h3>
            <p className="text-[11px] text-slate-500">{attendanceStats.presentDays + attendanceStats.lateDays} attended · {attendanceStats.totalDays} marked days</p>
            <Link to="/student/attendance" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1">
              View attendance <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center">
            <ClipboardCheck className="w-7 h-7" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Fee Dues</p>
            <h3 className="text-3xl font-extrabold text-slate-900">
              PKR {calculatedBalance.toLocaleString()}
            </h3>
            <Link to="/student/fees" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 pt-1">
              View vouchers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-7 h-7" />
          </div>
        </div>
      </div>

      {/* Recharts Performance Momentum Overview */}
      <StudentPerformanceOverview 
        submissions={submissions} 
        variant="compact" 
        loading={loading} 
        studentName={studentName}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Upcoming Tests Schedule */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-900" />
              <span>Upcoming Test Schedule</span>
            </h3>
            <Link to="/student/tests" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
              View All →
            </Link>
          </div>

          <div className="space-y-3">
            {upcomingTests.length > 0 ? (
              upcomingTests.map((t) => (
                <div key={t.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900">{t.testName}</h4>
                    <p className="text-xs text-slate-500">{t.subject} · Total Marks: {t.totalMarks}</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-lg">
                      {t.date}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 py-4 text-center">No upcoming tests scheduled at the moment.</p>
            )}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-blue-900" />
              <span>Campus Announcements</span>
            </h3>
            <Link to="/student/announcements" className="text-xs font-semibold text-blue-600 hover:text-blue-800">
              View All →
            </Link>
          </div>

          <div className="space-y-4">
            {formattedAnnouncements.length > 0 ? (
              formattedAnnouncements.slice(0, 4).map((a) => (
                <div key={a.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-blue-900 uppercase tracking-wider">{a.category}</span>
                    <span>{a.date}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">{a.title}</h4>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{a.content}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">No active campus announcements.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
