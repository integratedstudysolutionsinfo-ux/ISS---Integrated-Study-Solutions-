import React, { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { adminSaveAnnouncement } from '../../services/adminService';
import { fetchAnnouncements, Announcement } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { Bell, Plus, Trash2, Edit, Loader2 } from 'lucide-react';

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Exam');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    try {
      const data = await fetchAnnouncements();
      setAnnouncements(data);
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
    setContent('');
    setCategory('Exam');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title || '');
    setContent(ann.content || '');
    setCategory(ann.category || 'Exam');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await adminSaveAnnouncement({ 
        id: editingId || `a-${Date.now()}`, 
        title, 
        content, 
        category, 
        date: new Date().toISOString().split('T')[0] 
      }, editingId || undefined);

      setIsModalOpen(false);
      setSuccessMsg(`Announcement successfully ${editingId ? 'updated' : 'published across student portals and public website'}!`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'announcements', deleteTarget.id));
      setAnnouncements(prev => prev.filter(a => a.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Delete announcement error:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { header: 'Title', accessor: 'title' as keyof Announcement, className: 'font-bold text-slate-900' },
    { header: 'Category', accessor: 'category' as keyof Announcement, className: 'font-semibold text-blue-900' },
    { header: 'Date', accessor: 'date' as keyof Announcement },
    { header: 'Content Preview', accessor: (row: Announcement) => <span className="line-clamp-1 max-w-md">{row.content}</span> },
    {
      header: 'Actions',
      accessor: (row: Announcement) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row)} 
            className="p-1.5 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Announcement"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.title })} 
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Announcement"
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
            <Bell className="w-7 h-7 text-blue-900" />
            <span>Manage Announcements & Circulars</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Publish notices that sync instantly to student portal dashboards and public website.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>New Announcement</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-semibold">
          {successMsg}
        </div>
      )}

      <DataTable
        data={announcements}
        columns={columns}
        searchKey="title"
        searchPlaceholder="Search announcement title..."
        pageSize={5}
      />

      {/* Announcement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Campus Broadcast</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{editingId ? 'Edit Circular' : 'New Circular / Notice'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cadet College Hasan Abdal Mock Schedule"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Target Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="Exam">Exam / Test Series Notice</option>
                  <option value="Admission">Admissions Alert</option>
                  <option value="Holiday">Academy Holiday / Schedule</option>
                  <option value="General">General Campus Notice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Detailed Message *</label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write announcement body..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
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
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Publishing...' : (editingId ? 'Save Changes' : 'Publish Announcement')}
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
        itemType="announcement"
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
