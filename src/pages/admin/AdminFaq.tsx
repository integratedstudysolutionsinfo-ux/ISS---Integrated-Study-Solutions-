import React, { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { adminFetchFaqs, adminSaveFaq, FaqItem } from '../../services/adminService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { HelpCircle, Plus, Trash2, Edit, Loader2, Sparkles } from 'lucide-react';

export default function AdminFaq() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Form states
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState<'Admissions' | 'Faculty' | 'Schedules' | 'Platform'>('Admissions');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    try {
      const data = await adminFetchFaqs();
      setFaqs(data);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to load FAQs.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setQuestion('');
    setAnswer('');
    setCategory('Admissions');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: FaqItem) => {
    setEditingId(item.id);
    setQuestion(item.question || '');
    setAnswer(item.answer || '');
    setCategory(item.category || 'Admissions');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      setToast({ type: 'error', text: 'Please fill in both question and answer fields.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const newItem: FaqItem = {
        id: editingId || `faq-${Date.now()}`,
        question,
        answer,
        category
      };
      await adminSaveFaq(newItem, editingId || undefined);
      setIsModalOpen(false);
      setToast({ type: 'success', text: `FAQ successfully ${editingId ? 'updated' : 'created'}!` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to save FAQ item.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'faqs', deleteTarget.id));
      setFaqs(prev => prev.filter(f => f.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'FAQ item deleted successfully.' });
    } catch (err) {
      console.error("Delete FAQ error:", err);
      setToast({ type: 'error', text: 'Failed to delete FAQ item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { 
      header: 'Category', 
      accessor: (row: FaqItem) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200">
          {row.category}
        </span>
      )
    },
    { 
      header: 'Question', 
      accessor: (row: FaqItem) => (
        <span className="font-bold text-slate-900 max-w-sm truncate block" title={row.question}>
          {row.question}
        </span>
      ) 
    },
    { 
      header: 'Answer Preview', 
      accessor: (row: FaqItem) => (
        <span className="text-slate-600 text-xs line-clamp-1 max-w-md" title={row.answer}>
          {row.answer}
        </span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: FaqItem) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row)} 
            className="p-1.5 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Edit FAQ"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.question })} 
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete FAQ"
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
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        itemName={deleteTarget?.name || ''}
        itemType="FAQ item"
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-7 h-7 text-blue-900" />
            <span>Manage FAQ Section</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Add, edit, and organize frequently asked questions displayed on the public Home page.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Add New FAQ</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
        <DataTable
          columns={columns}
          data={faqs}
          searchKey="question"
          searchPlaceholder="Search FAQs by question..."
        />
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-lg">
                  {editingId ? 'Edit FAQ Item' : 'Create New FAQ Item'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
                >
                  <option value="Admissions">Admissions</option>
                  <option value="Faculty">Faculty</option>
                  <option value="Schedules">Schedules</option>
                  <option value="Platform">Platform</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Question
                </label>
                <input
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. What are the admission procedures?"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Answer
                </label>
                <textarea
                  required
                  rows={4}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Provide a detailed, clear answer..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900 font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingId ? 'Update FAQ' : 'Save FAQ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
