import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  fetchCbtTests, 
  deleteCbtTest, 
  updateCbtTestStatus, 
  fetchCbtQuestions,
  CbtTest 
} from '../../services/testService';
import { generateTestPdf } from '../../utils/testPdfGenerator';
import { 
  FileText, 
  Plus, 
  Upload, 
  Trash2, 
  Loader2, 
  CheckCircle2, 
  Clock, 
  BookOpen, 
  Award,
  Layers,
  Sparkles,
  Eye,
  Download,
  Edit
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import BulkImportTestModal from '../../components/admin/BulkImportTestModal';
import EditTestModal from '../../components/admin/EditTestModal';
import SubmissionsManager from '../../components/admin/SubmissionsManager';
import { useAuth } from '../../context/AuthContext';

export default function AdminTests() {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'tests' | 'submissions'>('tests');
  const [selectedSubmissionsTestId, setSelectedSubmissionsTestId] = useState<string | undefined>(undefined);

  const [tests, setTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // Edit Test states
  const [editingTest, setEditingTest] = useState<CbtTest | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchCbtTests();
      setTests(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteCbtTest(deleteTarget.id);
      setTests(prev => prev.filter(t => t.id !== deleteTarget.id));
      setToast({ type: 'success', text: `Test "${deleteTarget.name}" deleted successfully.` });
    } catch (err) {
      console.error('Delete error:', err);
      setToast({ type: 'error', text: 'Failed to delete test.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleToggleStatus = async (test: CbtTest) => {
    const nextStatus = test.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await updateCbtTestStatus(test.id, nextStatus);
      setTests(prev => prev.map(t => t.id === test.id ? { ...t, status: nextStatus } : t));
      setToast({ 
        type: 'success', 
        text: `Test "${test.title}" status updated to ${nextStatus}.` 
      });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update test status.' });
    }
  };

  const columns = [
    {
      header: 'Exam Title & Subject(s)',
      accessor: (row: CbtTest) => {
        const subjectsList = row.subjects && row.subjects.length > 0 
          ? row.subjects 
          : (row.subject || '').split(',').map(s => s.trim()).filter(Boolean);

        return (
          <div className="space-y-1.5 py-1">
            <div className="font-bold text-slate-900 leading-snug">{row.title}</div>
            <div className="flex flex-wrap items-center gap-1">
              {subjectsList.map((sub, i) => (
                <span 
                  key={i} 
                  className="inline-block bg-blue-50 text-blue-900 border border-blue-200 text-[10px] font-bold px-2 py-0.5 rounded-md"
                >
                  {sub}
                </span>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              <span>{row.programTitle || 'Entrance Prep'}</span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Batch',
      accessor: (row: CbtTest) => (
        <span className="text-xs font-semibold text-slate-700">
          {row.batchName || row.batchId || 'All Batches'}
        </span>
      )
    },
    {
      header: 'Questions & Marks',
      accessor: (row: CbtTest) => (
        <div className="text-xs">
          <span className="font-bold text-slate-900">{row.questionCount || 0} MCQs</span>
          <span className="text-slate-500 block font-mono text-[11px]">
            {row.totalMarks} Marks {row.marksPerQuestion ? `(${row.marksPerQuestion} mark/Q)` : ''}
          </span>
        </div>
      )
    },
    {
      header: 'Duration',
      accessor: (row: CbtTest) => (
        <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
          <Clock className="w-3.5 h-3.5 text-amber-500" />
          <span>{row.durationMinutes} Mins</span>
        </div>
      )
    },
    {
      header: 'Status',
      accessor: (row: CbtTest) => (
        <button
          onClick={() => handleToggleStatus(row)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
            row.status === 'PUBLISHED' 
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' 
              : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
          }`}
          title="Click to toggle between Published and Draft"
        >
          <span className={`w-2 h-2 rounded-full ${row.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
          <span>{row.status === 'PUBLISHED' ? 'Live (Published)' : 'Draft (Hidden)'}</span>
        </button>
      )
    },
    {
      header: 'Actions',
      accessor: (row: CbtTest) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => {
              setSelectedSubmissionsTestId(row.id);
              setActiveTab('submissions');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold rounded-lg text-xs transition-colors cursor-pointer"
            title="View Submissions & Export Consolidated Report"
          >
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>Results &amp; Export</span>
          </button>

          <button
            onClick={async () => {
              try {
                const questions = await fetchCbtQuestions(row.id, true);
                await generateTestPdf(row, questions);
                setToast({ type: 'success', text: `Downloaded PDF for "${row.title}"` });
              } catch (e) {
                console.error(e);
                setToast({ type: 'error', text: 'Failed to generate PDF.' });
              }
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold rounded-lg text-xs transition-colors cursor-pointer"
            title="Download Exam Paper PDF"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Download PDF</span>
          </button>

          <button
            onClick={() => {
              setEditingTest(row);
              setIsEditModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold rounded-lg text-xs transition-colors cursor-pointer"
            title="Edit Test Details & Question Bank"
          >
            <Edit className="w-3.5 h-3.5 text-sky-700" />
            <span>Edit</span>
          </button>

          <button
            onClick={() => navigate(`/admin/tests/preview/${row.id}`)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg text-xs transition-colors cursor-pointer"
            title="Preview Test in Student CBT View"
          >
            <Eye className="w-3.5 h-3.5 text-blue-900" />
            <span>Preview</span>
          </button>

          <button
            onClick={() => setDeleteTarget({ id: row.id, name: row.title })}
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Test & Questions"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

      {/* Header and Bulk Import Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-blue-900" />
            <span>CBT Examination &amp; Question Engine</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage computer-based mock tests, bulk-import MCQ question banks, and audit student submissions.
          </p>
        </div>

        {activeTab === 'tests' && (
          <button
            onClick={() => setIsBulkModalOpen(true)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all text-xs sm:text-sm cursor-pointer self-start sm:self-auto"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Create Test with Bulk Import</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('tests')}
          className={`pb-3 font-bold text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === 'tests'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Scheduled Tests ({tests.length})
        </button>
        <button
          onClick={() => setActiveTab('submissions')}
          className={`pb-3 font-bold text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === 'submissions'
              ? 'border-blue-900 text-blue-900'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Student Submissions &amp; Results
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'tests' ? (
        loading ? (
          <div className="flex justify-center items-center h-80">
            <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          </div>
        ) : (
          <DataTable
            data={tests}
            columns={columns}
            searchKey="title"
            searchPlaceholder="Search tests by title..."
            pageSize={8}
          />
        )
      ) : (
        <SubmissionsManager
          title="Student Exam Submissions & Merit Reports"
          subtitle="Real-time evaluation log of all completed CBT assessments with consolidated Excel & PDF report exports."
          initialTestId={selectedSubmissionsTestId}
        />
      )}

      {/* Edit Test Modal */}
      {isEditModalOpen && (
        <EditTestModal
          isOpen={isEditModalOpen}
          test={editingTest}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingTest(null);
          }}
          onSuccess={() => {
            loadData();
            setToast({ type: 'success', text: 'Test configuration and question bank updated successfully!' });
          }}
        />
      )}

      {/* Bulk Import Modal */}
      {isBulkModalOpen && (
        <BulkImportTestModal
          isOpen={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          onSuccess={() => {
            loadData();
            setToast({ type: 'success', text: 'New CBT test and questions imported successfully!' });
          }}
          creatorUid={userData?.uid || 'admin-director'}
        />
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="CBT Test & Question Subcollection"
          isDeleting={isDeleting}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
