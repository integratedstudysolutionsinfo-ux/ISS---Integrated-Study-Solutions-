import React, { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { adminFetchCourses, adminSaveCourse, adminDeleteCourse } from '../../services/adminService';
import { Course } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { BookOpen, Plus, Trash2, Edit, Loader2 } from 'lucide-react';

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [title, setTitle] = useState('');
  const [instructor, setInstructor] = useState('');
  const [schedule, setSchedule] = useState('');
  const [category, setCategory] = useState('Test Preparation');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    try {
      const data = await adminFetchCourses();
      setCourses(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setInstructor('');
    setSchedule('');
    setCategory('Test Preparation');
    setDescription('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: Course) => {
    setEditingId(item.id);
    setTitle(item.title || '');
    setInstructor(item.instructor || '');
    setSchedule(item.schedule || '');
    setCategory(item.category || 'Test Preparation');
    setDescription(item.description || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await adminSaveCourse({ id: editingId || `c-${Date.now()}`, title, instructor, schedule, category, description }, editingId || undefined);
      setIsModalOpen(false);
      setToast({ type: 'success', text: `Course successfully ${editingId ? 'updated' : 'created and published'}!` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to save course. Check permissions.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await adminDeleteCourse(deleteTarget.id);
      setCourses(prev => prev.filter(c => c.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Course deleted successfully.' });
    } catch (err) {
      console.error("Delete course error:", err);
      setToast({ type: 'error', text: 'Failed to delete course. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { header: 'Course Title', accessor: 'title' as keyof Course, className: 'font-bold text-slate-900' },
    { header: 'Category', accessor: 'category' as keyof Course, className: 'font-semibold text-blue-900' },
    { header: 'Instructor', accessor: 'instructor' as keyof Course },
    { header: 'Schedule', accessor: 'schedule' as keyof Course },
    {
      header: 'Actions',
      accessor: (row: Course) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row)} 
            className="p-1.5 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Course"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.title })} 
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Course"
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
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-blue-900" />
            <span>Manage Courses</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Configure course offerings, schedules, categories, and instructors.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Add New Course</span>
        </button>
      </div>

      <DataTable
        data={courses}
        columns={columns}
        searchKey="title"
        searchPlaceholder="Search courses..."
        pageSize={5}
      />

      {/* Course Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Admin Portal</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{editingId ? 'Edit Course' : 'Create Course'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Course Title</label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="MDCAT Elite Pre-Medical" className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white">
                    <option value="Test Preparation">Test Preparation</option>
                    <option value="School & College Tuition">School & College Tuition</option>
                    <option value="Languages & Skills">Languages & Skills</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Instructor</label>
                  <input type="text" required value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="Dr. Shahzad" className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Schedule / Timings</label>
                <input type="text" required value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Mon - Sat (04:00 PM - 07:00 PM)" className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Course Description</label>
                <textarea rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Detailed syllabus overview..." className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer">{isSubmitting ? 'Saving...' : 'Save Course'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.name || ''}
        itemType="course"
        isDeleting={isDeleting}
      />

      {/* Toast Notification */}
      <ToastNotification
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
