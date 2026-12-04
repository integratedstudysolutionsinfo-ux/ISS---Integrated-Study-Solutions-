import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile, fetchStudentCourses, Course, StudentProfile } from '../../services/studentService';
import { BookOpen, UserCheck, Clock, Download, Loader2 } from 'lucide-react';

export default function StudentCourses() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    async function load() {
      if (!userData) return;
      try {
        const p = await fetchStudentProfile(userData.uid);
        setProfile(p);
        if (p) {
          const c = await fetchStudentCourses(p.courseIds || [], p.programId);
          setCourses(c);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">My Enrolled Courses</h1>
        <p className="text-sm text-slate-500 mt-1">
          Batch: <span className="font-semibold text-blue-900">{profile?.batch || 'Fall 2026 Elite Batch'}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.map((course) => (
          <div key={course.id} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex flex-col justify-between space-y-6 hover:shadow-md transition-shadow">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="bg-blue-50 text-blue-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {course.category}
                </span>
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">
                  Active Enrolled
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 leading-snug">{course.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{course.description}</p>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                <UserCheck className="w-4 h-4 text-blue-900 shrink-0" />
                <span>Instructor: <strong className="text-slate-900">{course.instructor}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                <Clock className="w-4 h-4 text-blue-900 shrink-0" />
                <span>Schedule: <strong className="text-slate-900">{course.schedule}</strong></span>
              </div>

              <button
                onClick={() => setSelectedCourse(course)}
                className="w-full mt-2 flex items-center justify-center gap-2 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>View Course Materials</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Materials Modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Course Resource Center</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedCourse.title}</h3>
              </div>
              <button 
                onClick={() => setSelectedCourse(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Available Lecture Notes & Handouts</p>
              
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center font-bold text-xs">PDF</div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Week 1-4 Comprehensive Syllabus.pdf</h4>
                    <p className="text-xs text-slate-500">Updated Sept 2026 · 4.2 MB</p>
                  </div>
                </div>
                <button onClick={() => alert('Downloading handout...')} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors">
                  <Download className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs">SOL</div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Solved Past Papers (2020-2025).pdf</h4>
                    <p className="text-xs text-slate-500">Official ISS Key · 12.8 MB</p>
                  </div>
                </div>
                <button onClick={() => alert('Downloading solved past papers...')} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors">
                  <Download className="w-5 h-5" />
                </button>
              </div>
            </div>

            <button
              onClick={() => setSelectedCourse(null)}
              className="w-full py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
