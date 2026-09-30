import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchStudentProfile, 
  fetchStudentCourses, 
  fetchStudentTests, 
  fetchStudentFees, 
  fetchAnnouncements, 
  StudentProfile, 
  Course, 
  TestItem, 
  FeeRecord, 
  Announcement 
} from '../../services/studentService';
import { BookOpen, FileText, CreditCard, Bell, Calendar, ArrowRight, Loader2, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function StudentDashboard() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [fees, setFees] = useState<FeeRecord | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!userData) return;
      try {
        const p = await fetchStudentProfile(userData.uid);
        setProfile(p);
        if (p) {
          const [c, t, f, a] = await Promise.all([
            fetchStudentCourses(p.courseIds),
            fetchStudentTests(p.studentId),
            fetchStudentFees(p.studentId),
            fetchAnnouncements()
          ]);
          setCourses(c);
          setTests(t);
          setFees(f);
          setAnnouncements(a);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const upcomingTests = tests.filter(t => t.status === 'Upcoming');

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-6">
            {/* Prominent Profile Picture */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 border-2 border-amber-400/60 overflow-hidden shrink-0 shadow-lg flex items-center justify-center">
              {profile?.photoBase64 ? (
                <img 
                  src={profile.photoBase64} 
                  alt={userData?.displayName || 'Student'} 
                  className="w-full h-full object-cover" 
                />
              ) : (
                <div className="w-full h-full bg-blue-900 flex items-center justify-center text-amber-400 font-bold text-3xl font-serif">
                  {(userData?.displayName || 'S').charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="inline-flex flex-wrap items-center gap-2 bg-blue-800/60 border border-blue-600/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-400">
                <span>Roll No: {profile?.rollNo || 'ISS-2026-409'}</span>
                <span>•</span>
                <span>{profile?.enrolledProgram || profile?.courseTitle || profile?.batch || 'Cadet Preparation'}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold">
                Welcome back, {userData?.displayName || 'Student'}!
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

      {/* Fee Due Notification Banner */}
      {fees && fees.balance > 0 ? (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 text-slate-950 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block bg-amber-200/80 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider">Payment Due Notice</span>
                <span className="text-xs font-semibold text-slate-600">Due Date: {fees.dueDate}</span>
              </div>
              <h4 className="font-serif font-bold text-slate-900 text-lg mt-0.5">
                Outstanding Balance: PKR {fees.balance.toLocaleString()}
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
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 text-sm">Fee Status: Fully Cleared (0 Balance)</h4>
              <p className="text-xs text-emerald-800">Your account is in good standing with zero pending dues.</p>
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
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
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Fee Dues</p>
            <h3 className="text-3xl font-extrabold text-slate-900">
              Rs. {fees?.balance.toLocaleString() || '15,000'}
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
            {announcements.slice(0, 3).map((a) => (
              <div key={a.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-blue-900 uppercase tracking-wider">{a.category}</span>
                  <span>{a.date}</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{a.title}</h4>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{a.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
