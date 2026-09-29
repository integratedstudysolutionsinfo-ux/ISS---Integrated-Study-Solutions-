import { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  adminFetchToppers, 
  adminSaveTopper, 
  AdminTopper 
} from '../../services/adminService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { Award, Plus, Trash2, Edit, Loader2, CheckCircle2, Star, Eye } from 'lucide-react';

export default function ManageToppers() {
  const [toppers, setToppers] = useState<AdminTopper[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Form states
  const [studentName, setStudentName] = useState('');
  const [exam, setExam] = useState('');
  const [year, setYear] = useState('2026');
  const [marks, setMarks] = useState('');
  const [rank, setRank] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [testimonial, setTestimonial] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  async function loadData() {
    try {
      const data = await adminFetchToppers();
      setToppers(data);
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
    setStudentName('');
    setExam('');
    setYear('2026');
    setMarks('');
    setRank('1st Position');
    setPhotoUrl('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600');
    setTestimonial('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (topper: AdminTopper) => {
    setEditingId(topper.id);
    setStudentName(topper.studentName || '');
    setExam(topper.exam || '');
    setYear(topper.year || '2026');
    setMarks(topper.marks || '');
    setRank(topper.rank || '1st Position');
    setPhotoUrl(topper.photoUrl || '');
    setTestimonial(topper.successStory || '');
    setIsModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'results', deleteTarget.id));
      try {
        await deleteDoc(doc(db, 'toppers', deleteTarget.id));
      } catch (e) {
        // ignore if not present in toppers sub-alias
      }
      setToppers(prev => prev.filter(t => t.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Delete topper error:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await adminSaveTopper({
        studentName,
        exam,
        year,
        marks,
        rank,
        photoUrl: photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600',
        successStory: testimonial
      }, editingId || undefined);

      setIsModalOpen(false);
      setSuccessMsg(`Topper "${studentName}" successfully ${editingId ? 'updated' : 'added and published to the public website'}!`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { 
      header: 'Topper / Student', 
      accessor: (row: AdminTopper) => (
        <div className="flex items-center gap-3">
          <img 
            src={row.photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600'} 
            alt={row.studentName} 
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-xs shrink-0" 
          />
          <div>
            <div className="font-bold text-slate-900">{row.studentName}</div>
            <div className="text-xs text-amber-700 font-semibold flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              <span>{row.rank}</span>
            </div>
          </div>
        </div>
      ) 
    },
    { 
      header: 'Exam / Course', 
      accessor: 'exam' as keyof AdminTopper, 
      className: 'font-semibold text-blue-900' 
    },
    { 
      header: 'Year', 
      accessor: (row: AdminTopper) => (
        <span className="inline-block bg-slate-100 text-slate-800 font-bold px-2.5 py-1 rounded-md text-xs">
          {row.year}
        </span>
      ) 
    },
    { 
      header: 'Score / Marks', 
      accessor: 'marks' as keyof AdminTopper, 
      className: 'font-bold text-slate-800' 
    },
    { 
      header: 'Success Story / Quote', 
      accessor: (row: AdminTopper) => (
        <span className="line-clamp-2 max-w-xs text-xs text-slate-600 italic">
          "{row.successStory}"
        </span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: AdminTopper) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row)} 
            className="p-2 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Topper"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.studentName })} 
            className="p-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Topper"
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
      {/* Top Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-7 h-7 text-amber-600" />
            <span>Manage Toppers & Hall of Fame</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish and manage top position holders. Additions and edits immediately display on the public Results & Toppers page.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/results"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>View Public /results</span>
          </a>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>Add New Topper</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMsg}</p>
        </div>
      )}

      {/* Info Strip */}
      <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-900 flex items-center justify-center font-bold">
            ★
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Live Website Synchronization</h4>
            <p className="text-xs text-slate-600">Students listed here are showcased with photo, badge, marks, and testimonial on the public website.</p>
          </div>
        </div>
        <span className="text-xs font-bold text-amber-900 bg-amber-200/70 px-3 py-1 rounded-full">
          {toppers.length} Toppers Listed
        </span>
      </div>

      {/* Data Table */}
      <DataTable
        data={toppers}
        columns={columns}
        searchKey="studentName"
        searchPlaceholder="Search by student name..."
        pageSize={6}
      />

      {/* Add / Edit Topper Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6 my-8">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Hall of Fame</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {editingId ? 'Edit Topper Profile' : 'Add New Position Holder'}
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Student Name *
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="e.g., Muhammad Hamza Khan"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Exam / Course *
                  </label>
                  <input
                    type="text"
                    required
                    value={exam}
                    onChange={(e) => setExam(e.target.value)}
                    placeholder="e.g., Cadet College Entry, MDCAT 2025"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Passing Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="e.g., 2026, 2025, 2024"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Marks / Percentage *
                  </label>
                  <input
                    type="text"
                    required
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    placeholder="e.g., 98% Score, 194 / 200 Marks"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Rank / Distinction *
                  </label>
                  <input
                    type="text"
                    required
                    value={rank}
                    onChange={(e) => setRank(e.target.value)}
                    placeholder="e.g., 1st Position, Distinction in Punjab"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Photo URL
                </label>
                <input
                  type="url"
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">Provide direct image link for student portrait photograph.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Testimonial / Success Quote *
                </label>
                <textarea
                  rows={3}
                  required
                  value={testimonial}
                  onChange={(e) => setTestimonial(e.target.value)}
                  placeholder="Short student feedback or faculty endorsement of the student's achievement..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none resize-none"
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
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : (editingId ? 'Update Topper' : 'Save & Publish')}
                </button>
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
        itemType="topper record"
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
