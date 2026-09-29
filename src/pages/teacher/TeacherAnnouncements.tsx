import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  teacherFetchAnnouncements, 
  teacherSaveAnnouncement, 
  teacherDeleteAnnouncement, 
  teacherFetchAssignedCourses, 
  TeacherAnnouncement 
} from '../../services/teacherService';
import { Course } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import { Bell, Plus, Trash2, Loader2, CheckCircle2, BookOpen } from 'lucide-react';

export default function TeacherAnnouncements() {
  const { userData } = useAuth();

  const [announcements, setAnnouncements] = useState<TeacherAnnouncement[]>([]);
  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courseId, setCourseId] = useState('ALL');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState('');

  const teacherId = userData?.uid || 'teacher-default';
  const assignedIds = (userData as any)?.assignedCourseIds || ['c1', 'c2'];

  async function loadData() {
    try {
      const [allAnnouncements, courses] = await Promise.all([
        teacherFetchAnnouncements(teacherId),
        teacherFetchAssignedCourses(assignedIds)
      ]);
      setAnnouncements(allAnnouncements);
      setAssignedCourses(courses);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [userData]);

  const handleOpenCreate = () => {
    setTitle('');
    setContent('');
    setCourseId('ALL');
    setIsModalOpen(true);
  };

  const handleDelete = async (announcement: TeacherAnnouncement) => {
    if (confirm(`Delete circular "${announcement.title}"?`)) {
      await teacherDeleteAnnouncement(announcement.id);
      setNotification('Announcement removed.');
      setTimeout(() => setNotification(''), 3000);
      await loadData();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      let targetTitle = 'All My Assigned Courses';
      if (courseId !== 'ALL') {
        const found = assignedCourses.find(c => c.id === courseId);
        if (found) targetTitle = found.title;
      }

      await teacherSaveAnnouncement({
        title,
        content,
        courseId,
        courseTitle: targetTitle,
        date: new Date().toISOString().split('T')[0],
        teacherId
      });

      setIsModalOpen(false);
      setNotification('Course announcement successfully published to enrolled students!');
      setTimeout(() => setNotification(''), 3000);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { 
      header: 'Announcement Title', 
      accessor: (row: TeacherAnnouncement) => (
        <div>
          <div className="font-bold text-slate-900">{row.title}</div>
          <div className="text-xs text-sky-700 font-semibold">{row.courseTitle || 'All Assigned Courses'}</div>
        </div>
      ) 
    },
    { header: 'Date Posted', accessor: 'date' as keyof TeacherAnnouncement },
    { 
      header: 'Message Content', 
      accessor: (row: TeacherAnnouncement) => (
        <span className="line-clamp-1 max-w-md text-slate-600">{row.content}</span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: TeacherAnnouncement) => (
        <div className="flex items-center justify-end">
          <button
            onClick={() => handleDelete(row)}
            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer"
            title="Delete Circular"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-7 h-7 text-sky-700" />
            <span>Course Announcements & Notices</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Broadcast class announcements, assignment reminders, and schedule updates to your assigned courses.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Post Announcement</span>
        </button>
      </div>

      {notification && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{notification}</p>
        </div>
      )}

      {/* Scope Info Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-3">
        <BookOpen className="w-5 h-5 text-sky-700 shrink-0" />
        <p className="text-xs text-slate-600 leading-relaxed">
          Faculty announcements are scoped strictly to students enrolled in your assigned courses: <strong className="text-slate-900">{assignedCourses.map(c => c.title).join(', ')}</strong>.
        </p>
      </div>

      <DataTable
        data={announcements}
        columns={columns}
        searchKey="title"
        searchPlaceholder="Search announcements..."
        pageSize={5}
      />

      {/* Create Announcement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Faculty Portal</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">Post Course Announcement</h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Circular Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Mathematics Diagnostic Syllabus & Kit List"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Target Course Scope
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none bg-white"
                >
                  <option value="ALL">All My Assigned Courses</option>
                  {assignedCourses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">Faculty can only target their own assigned academy courses.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Announcement Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write message to students..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Posting...' : 'Post Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
