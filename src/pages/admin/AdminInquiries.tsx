import React, { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { adminFetchInquiries, adminResolveInquiry } from '../../services/adminService';
import { Inquiry } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { HelpCircle, CheckCircle2, Loader2, Send, Trash2, MessageSquare } from 'lucide-react';

export default function AdminInquiries() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function loadData() {
    try {
      const data = await adminFetchInquiries();
      setInquiries(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry || !replyText.trim()) return;
    setIsSubmitting(true);
    try {
      await adminResolveInquiry(selectedInquiry.id!, replyText);
      setSelectedInquiry(null);
      setReplyText('');
      setSuccessMsg('Response sent to student portal and inquiry marked as Resolved!');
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
      await deleteDoc(doc(db, 'inquiries', deleteTarget.id));
      setInquiries(prev => prev.filter(i => i.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Delete inquiry error:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { 
      header: 'Subject / Topic', 
      accessor: (row: Inquiry) => (
        <div>
          <div className="font-bold text-slate-900">{row.subject}</div>
          <div className="text-xs text-slate-500">Student ID: {row.studentId || 'Anonymous'}</div>
        </div>
      ) 
    },
    { header: 'Message', accessor: (row: Inquiry) => <span className="line-clamp-1 max-w-md text-slate-700">{row.message}</span> },
    { header: 'Date', accessor: 'createdAt' as keyof Inquiry },
    { 
      header: 'Status', 
      accessor: (row: Inquiry) => row.status === 'Resolved' ? (
        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">Resolved</span>
      ) : (
        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">Pending Review</span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: Inquiry) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => {
              setSelectedInquiry(row);
              setReplyText(row.response || '');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{row.status === 'Resolved' ? 'View Reply' : 'Reply & Resolve'}</span>
          </button>
          <button
            onClick={() => setDeleteTarget({ id: row.id!, name: row.subject })}
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Ticket"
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
            <HelpCircle className="w-7 h-7 text-blue-900" />
            <span>Student Inquiries & Academic Helpdesk</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Review student academic questions, mentorship requests, and admission queries.</p>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-semibold">
          {successMsg}
        </div>
      )}

      <DataTable
        data={inquiries}
        columns={columns}
        searchKey="subject"
        searchPlaceholder="Search inquiry subject..."
        pageSize={6}
      />

      {/* Reply Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Helpdesk Resolution</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedInquiry.subject}</h3>
              </div>
              <button 
                onClick={() => setSelectedInquiry(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Student Message:</span>
              <p className="text-sm text-slate-800 leading-relaxed">{selectedInquiry.message}</p>
            </div>

            <form onSubmit={handleReplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Official Response to Student
                </label>
                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Provide resolution details..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex justify-center items-center gap-2 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Save & Mark Resolved</span>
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
        itemType="inquiry ticket"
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
