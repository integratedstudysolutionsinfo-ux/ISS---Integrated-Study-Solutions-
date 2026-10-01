import React, { useEffect, useState } from 'react';
import { 
  Award, 
  Plus, 
  Trash2, 
  Edit, 
  Star, 
  Check, 
  X, 
  Loader2, 
  Sparkles,
  Calendar,
  User,
  Quote
} from 'lucide-react';
import { StudentOfMonth } from '../../types';
import { 
  getStudentsOfMonth, 
  addStudentOfMonth, 
  updateStudentOfMonth, 
  deleteStudentOfMonth, 
  setFeaturedStudentOfMonth 
} from '../../services/studentOfMonthService';
import { adminFetchStudents } from '../../services/adminService';
import { StudentProfile } from '../../services/studentService';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManageStudentOfMonth() {
  const [entries, setEntries] = useState<StudentOfMonth[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StudentOfMonth | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    studentId: '',
    studentName: '',
    studentPhotoBase64: '',
    rollNo: '',
    program: '',
    batch: '',
    month: 'October 2026',
    year: new Date().getFullYear(),
    achievement: '',
    quote: '',
    isFeatured: true
  });
  const [saving, setSaving] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [entriesList, studentsList] = await Promise.all([
        getStudentsOfMonth(),
        adminFetchStudents()
      ]);
      setEntries(entriesList);
      setStudents(studentsList);
    } catch (err) {
      console.error('Error fetching data:', err);
      setToast({ type: 'error', text: 'Failed to load Student of the Month records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingEntry(null);
    setFormData({
      studentId: '',
      studentName: '',
      studentPhotoBase64: '',
      rollNo: '',
      program: '',
      batch: '',
      month: 'October 2026',
      year: new Date().getFullYear(),
      achievement: '',
      quote: '',
      isFeatured: true
    });
    setModalOpen(true);
  };

  const openEditModal = (entry: StudentOfMonth) => {
    setEditingEntry(entry);
    setFormData({
      studentId: entry.studentId || '',
      studentName: entry.studentName || '',
      studentPhotoBase64: entry.studentPhotoBase64 || '',
      rollNo: entry.rollNo || '',
      program: entry.program || '',
      batch: entry.batch || '',
      month: entry.month || 'October 2026',
      year: entry.year || new Date().getFullYear(),
      achievement: entry.achievement || '',
      quote: entry.quote || '',
      isFeatured: Boolean(entry.isFeatured)
    });
    setModalOpen(true);
  };

  const handleStudentSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sId = e.target.value;
    const selected = students.find(s => s.id === sId || s.studentId === sId);
    if (selected) {
      setFormData(prev => ({
        ...prev,
        studentId: selected.id || selected.studentId,
        studentName: selected.fullName || selected.studentId,
        studentPhotoBase64: selected.photoBase64 || '',
        rollNo: selected.rollNo || '',
        program: selected.enrolledProgram || selected.courseTitle || 'Cadet Wing',
        batch: selected.academicBatch || selected.batch || '2026'
      }));
    } else {
      setFormData(prev => ({ ...prev, studentId: sId }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName.trim() || !formData.achievement.trim()) {
      setToast({ type: 'error', text: 'Please provide student name and achievement summary.' });
      return;
    }

    try {
      setSaving(true);
      if (editingEntry?.id) {
        await updateStudentOfMonth(editingEntry.id, formData);
        setToast({ type: 'success', text: 'Student of the Month updated successfully.' });
      } else {
        await addStudentOfMonth(formData);
        setToast({ type: 'success', text: 'New Student of the Month recognized!' });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to save record.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeatured = async (entry: StudentOfMonth) => {
    if (!entry.id) return;
    try {
      await setFeaturedStudentOfMonth(entry.id);
      setToast({ type: 'success', text: `${entry.studentName} is now the featured Student of the Month.` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update featured winner.' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteStudentOfMonth(deleteTarget.id);
      setToast({ type: 'success', text: 'Record deleted.' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete record.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>Honors & Merit</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Student of the Month
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Recognize and feature top-performing cadets and students on the public homepage and recognition wall.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-amber-500/20 inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Recognize New Student</span>
        </button>
      </div>

      {/* Table of Honorees */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading recognitions...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No Student of the Month entries recorded yet.</p>
            <button
              onClick={openAddModal}
              className="mt-3 text-xs text-amber-600 font-bold hover:underline cursor-pointer"
            >
              Add the first featured student
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Roll No & Program</th>
                  <th className="py-3.5 px-4">Recognition Month</th>
                  <th className="py-3.5 px-4 text-center">Featured Spotlight</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Student Photo & Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-amber-100 border border-amber-300 shrink-0">
                          {entry.studentPhotoBase64 ? (
                            <img
                              src={entry.studentPhotoBase64}
                              alt={entry.studentName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold font-serif text-amber-800">
                              {entry.studentName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{entry.studentName}</div>
                          <div className="text-[11px] text-slate-400">Batch: {entry.batch || '2026'}</div>
                        </div>
                      </div>
                    </td>

                    {/* Program */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-800">{entry.program}</div>
                      <div className="text-[11px] text-sky-600 font-mono font-bold">{entry.rollNo}</div>
                    </td>

                    {/* Month */}
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {entry.month}
                    </td>

                    {/* Featured Status Toggle */}
                    <td className="py-3.5 px-4 text-center">
                      {entry.isFeatured ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold rounded-full">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>Active Featured</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleToggleFeatured(entry)}
                          className="px-2.5 py-1 text-[11px] text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors font-medium border border-slate-200 cursor-pointer"
                        >
                          Set as Featured
                        </button>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditModal(entry)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: entry.id!, name: entry.studentName })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  {editingEntry ? 'Edit Student of the Month' : 'Recognize Student of the Month'}
                </h3>
                <p className="text-xs text-slate-500">
                  Select an enrolled student or input details manually.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              
              {/* Student Dropdown */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Enrolled Student (Auto-populates details)
                </label>
                <select
                  value={formData.studentId}
                  onChange={handleStudentSelect}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Choose from Students Directory or Custom --</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.fullName || 'Student'} ({s.rollNo || 'No Roll'}) - {s.enrolledProgram || s.courseTitle || 'Program'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentName}
                    onChange={(e) => setFormData(p => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Roll Number
                  </label>
                  <input
                    type="text"
                    value={formData.rollNo}
                    onChange={(e) => setFormData(p => ({ ...p, rollNo: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Program / Wing
                  </label>
                  <input
                    type="text"
                    value={formData.program}
                    onChange={(e) => setFormData(p => ({ ...p, program: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Batch
                  </label>
                  <input
                    type="text"
                    value={formData.batch}
                    onChange={(e) => setFormData(p => ({ ...p, batch: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Recognition Month & Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.month}
                    onChange={(e) => setFormData(p => ({ ...p, month: e.target.value }))}
                    placeholder="e.g. October 2026"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Year (for filtering)
                  </label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData(p => ({ ...p, year: parseInt(e.target.value) || 2026 }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Achievement Summary * (1-2 lines detailing the distinction)
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.achievement}
                  onChange={(e) => setFormData(p => ({ ...p, achievement: e.target.value }))}
                  placeholder="e.g. Secured 1st Position in Cadet Entrance Mock with 98.4% aggregate..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Student Quote (Optional)
                </label>
                <input
                  type="text"
                  value={formData.quote}
                  onChange={(e) => setFormData(p => ({ ...p, quote: e.target.value }))}
                  placeholder="A short inspirational reflection..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                />
              </div>

              {/* Set as Featured Toggle */}
              <div className="pt-2">
                <label className="flex items-center gap-3 p-3 bg-amber-50/70 border border-amber-200 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFeatured}
                    onChange={(e) => setFormData(p => ({ ...p, isFeatured: e.target.checked }))}
                    className="w-4 h-4 text-amber-500 rounded focus:ring-amber-400"
                  />
                  <div>
                    <span className="font-bold text-xs text-amber-900 block">
                      Feature on Homepage Spotlight
                    </span>
                    <span className="text-[11px] text-amber-700">
                      Only one entry is featured at a time. This will automatically un-feature the previous winner.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{editingEntry ? 'Save Changes' : 'Confirm Recognition'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="Student of the Month Record"
          onConfirm={confirmDelete}
          onClose={() => setDeleteTarget(null)}
          isDeleting={isDeleting}
        />
      )}

      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

    </div>
  );
}
