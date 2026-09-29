import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  adminFetchTests, 
  adminSaveTest, 
  AdminTestDoc 
} from '../../services/adminService';
import { FileText, Plus, CheckCircle2, Edit, Trash2, Upload, Loader2 } from 'lucide-react';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function AdminTests() {
  const [tests, setTests] = useState<AdminTestDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [testName, setTestName] = useState('');
  const [subject, setSubject] = useState('');
  const [batch, setBatch] = useState('MDCAT Morning');
  const [date, setDate] = useState('');
  const [totalMarks, setTotalMarks] = useState(100);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  async function loadData() {
    try {
      const data = await adminFetchTests();
      setTests(data);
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
    setTestName('');
    setSubject('');
    setBatch('MDCAT Morning');
    setDate('');
    setTotalMarks(100);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (test: AdminTestDoc) => {
    setEditingId(test.id);
    setTestName(test.testName || '');
    setSubject(test.subject || '');
    setBatch(test.batch || 'MDCAT Morning');
    setDate(test.date || '');
    setTotalMarks(test.totalMarks ?? 100);
    setIsModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'tests', deleteTarget.id));
      setTests(prev => prev.filter(t => t.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Delete test error:", err);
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
      await adminSaveTest({
        id: editingId || `t-${Date.now()}`,
        testName,
        subject,
        batch,
        date,
        totalMarks: Number(totalMarks),
        status: 'PUBLISHED'
      }, editingId || undefined);

      setIsModalOpen(false);
      setSuccessMsg(`Test "${testName}" successfully ${editingId ? 'updated' : 'scheduled'}!`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { header: 'Test Name', accessor: 'testName' as keyof AdminTestDoc, className: 'font-bold text-slate-900' },
    { header: 'Subject / Course', accessor: 'subject' as keyof AdminTestDoc, className: 'font-semibold text-blue-900' },
    { header: 'Target Batch', accessor: 'batch' as keyof AdminTestDoc },
    { header: 'Exam Date', accessor: 'date' as keyof AdminTestDoc },
    { header: 'Total Marks', accessor: (row: AdminTestDoc) => `${row.totalMarks} Marks` },
    {
      header: 'Actions',
      accessor: (row: AdminTestDoc) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => navigate(`/teacher/results?testId=${row.id}`)}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
            title="Upload Student Marks"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Scores</span>
          </button>
          <button 
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
            title="Edit Test"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.testName })}
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Test"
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
            <FileText className="w-7 h-7 text-blue-900" />
            <span>Schedule & Manage Mock Tests</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Design Cadet College entrance and ISSB mock papers, set marking schemes, and allocate batches.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Schedule New Test</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-semibold">
          {successMsg}
        </div>
      )}

      <DataTable
        data={tests}
        columns={columns}
        searchKey="testName"
        searchPlaceholder="Search test by name..."
        pageSize={6}
      />

      {/* Test Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Exam Controller</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{editingId ? 'Edit Test Paper' : 'Schedule New Test'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Test Title *</label>
                <input
                  type="text"
                  required
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="e.g. Cadet College Grand Mock 01 (Math & Intelligence)"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Subject / Discipline *</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Mathematics / Physics"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Target Batch *</label>
                  <input
                    type="text"
                    required
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    placeholder="MDCAT 2026 Batch A"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Test Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Total Marks *</label>
                <input
                  type="number"
                  required
                  min={10}
                  max={500}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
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
                  {isSubmitting ? 'Saving...' : (editingId ? 'Save Changes' : 'Schedule Test')}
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
        itemType="test"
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
