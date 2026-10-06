import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  teacherFetchAssignedCourses, 
  teacherFetchTests, 
  teacherFetchInquiries 
} from '../../services/teacherService';
import { getAllBatches, getCoachingPrograms } from '../../services/programService';
import { ProgramBatch, CoachingProgram } from '../../types';
import { 
  BookOpen, FileText, Award, HelpCircle, Plus, Upload, Bell, 
  ArrowRight, Loader2, GraduationCap, Users, Clock, Calendar 
} from 'lucide-react';
import AcademicCalendarAlertBanner from '../../components/common/AcademicCalendarAlertBanner';

export default function TeacherDashboard() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const [assignedCoursesCount, setAssignedCoursesCount] = useState(0);
  const [testsCreatedCount, setTestsCreatedCount] = useState(0);
  const [pendingResultsCount, setPendingResultsCount] = useState(0);
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);
  const [assignedBatches, setAssignedBatches] = useState<ProgramBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const teacherId = userData?.uid || 'teacher-default';
        const assignedIds = (userData as any)?.assignedCourseIds || ['c1', 'c2'];

        const [courses, tests, inquiries, batches, progs] = await Promise.all([
          teacherFetchAssignedCourses(assignedIds),
          teacherFetchTests(teacherId),
          teacherFetchInquiries(assignedIds),
          getAllBatches(),
          getCoachingPrograms()
        ]);

        setAssignedCoursesCount(courses.length);
        setTestsCreatedCount(tests.length);
        setPendingResultsCount(tests.filter(t => !t.hasResults && t.status !== 'COMPLETED').length);
        setUnreadInquiriesCount(inquiries.filter(i => i.status === 'Pending').length);

        // Filter batches for this teacher if assigned, or show active batches
        const teacherProgs = progs.filter(p => 
          !p.facultyIds || p.facultyIds.length === 0 || 
          p.facultyIds.some(id => id.includes('teacher') || id.includes('faculty') || id === teacherId)
        );
        const progIds = teacherProgs.map(p => p.id);
        const relevantBatches = batches.filter(b => progIds.includes(b.programId));
        setAssignedBatches(relevantBatches.length > 0 ? relevantBatches : batches.slice(0, 4));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* 1-Day Advance Academic Calendar Alert Banner */}
      <AcademicCalendarAlertBanner />

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-sky-950 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden border border-slate-700">
        <div className="absolute right-0 top-0 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-sky-500/20 border border-sky-400/30 px-3 py-1 rounded-full text-xs font-semibold text-sky-300">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            <span>Faculty Command Portal</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold">
            Welcome back, {userData?.displayName || 'Faculty Instructor'}!
          </h1>
          <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
            Manage your assigned coaching batches, author upcoming test papers, evaluate student mock scorecards, and resolve academic queries.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          onClick={() => navigate('/teacher/tests')}
          className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-sky-400 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center group-hover:bg-blue-900 group-hover:text-white transition-colors">
              <Calendar className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">Active</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assigned Batches</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{assignedBatches.length}</h3>
        </div>

        <div 
          onClick={() => navigate('/teacher/tests')}
          className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-sky-400 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center group-hover:bg-sky-600 group-hover:text-white transition-colors">
              <FileText className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded">Authored</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Scheduled Tests</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{testsCreatedCount}</h3>
        </div>

        <div 
          onClick={() => navigate('/teacher/results')}
          className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-sky-400 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Award className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">To Grade</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Results</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{pendingResultsCount}</h3>
        </div>

        <div 
          onClick={() => navigate('/teacher/inquiries')}
          className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-sky-400 transition-all group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <HelpCircle className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">Unresolved</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Student Inquiries</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{unreadInquiriesCount}</h3>
        </div>
      </div>

      {/* Assigned Batches Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">My Assigned Batches &amp; Coaching Programs</h3>
            <p className="text-xs text-slate-500 mt-0.5">Schedules you are currently allocated to teach and evaluate.</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-200">
            Academic Term 2026
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignedBatches.map(batch => {
            const count = batch.enrolledStudentIds?.length || 0;
            return (
              <div 
                key={batch.id}
                className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4 hover:border-sky-400 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-100 text-sky-900 px-2.5 py-0.5 rounded-full">
                      {batch.programTitle || 'Coaching Program'}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Active
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900">{batch.name}</h4>
                  
                  <div className="space-y-1 pt-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{batch.schedule}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span>{count} / {batch.capacity} Students Enrolled</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between gap-2">
                  <button
                    onClick={() => navigate('/teacher/tests')}
                    className="flex-1 py-2 text-xs font-bold text-center bg-white hover:bg-sky-50 text-sky-900 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    Draft Test
                  </button>
                  <button
                    onClick={() => navigate('/teacher/results')}
                    className="flex-1 py-2 text-xs font-bold text-center bg-sky-600 hover:bg-sky-500 text-white rounded-xl transition-colors cursor-pointer"
                  >
                    Enter Marks
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
        <h3 className="text-lg font-bold text-slate-900">Faculty Quick Actions</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/teacher/tests')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/40 transition-all group text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Create New Test</h4>
                <p className="text-xs text-slate-500">Draft quiz or mock exam</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600" />
          </button>

          <button
            onClick={() => navigate('/teacher/results')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 transition-all group text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Upload Results</h4>
                <p className="text-xs text-slate-500">Enter marks for batch</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600" />
          </button>

          <button
            onClick={() => navigate('/teacher/announcements')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-all group text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">Post Announcement</h4>
                <p className="text-xs text-slate-500">Notify course batches</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
