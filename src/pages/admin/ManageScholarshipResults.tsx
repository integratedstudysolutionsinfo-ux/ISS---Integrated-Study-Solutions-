import React, { useEffect, useState } from 'react';
import { 
  fetchScholarshipSubmissions, 
  setSubmissionPublishedStatus, 
  bulkSetSubmissionsPublished, 
  deleteScholarshipSubmission, 
  updateScholarshipAwardDecision,
  bulkUpdateScholarshipAwardDecisions,
  ScholarshipSubmission 
} from '../../services/scholarshipTestService';
import { fetchPublicScholarshipTests } from '../../services/scholarshipTestService';
import { generateScholarshipResultsPdf } from '../../utils/scholarshipResultPdfGenerator';
import { 
  Award, 
  Search, 
  Download, 
  CheckCircle2, 
  XCircle, 
  Globe, 
  Trash2, 
  Loader2, 
  Filter, 
  CheckSquare, 
  Square,
  ShieldCheck,
  Calendar,
  Edit2,
  X,
  Percent,
  Sparkles,
  Clock
} from 'lucide-react';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';

export default function ManageScholarshipResults() {
  const [submissions, setSubmissions] = useState<ScholarshipSubmission[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedTestId, setSelectedTestId] = useState('ALL');
  const [selectedMonthYear, setSelectedMonthYear] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL');
  const [selectedDecisionFilter, setSelectedDecisionFilter] = useState<'ALL' | 'SELECTED' | 'REJECTED' | 'PENDING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Award Decision Modal State
  const [editingSubmission, setEditingSubmission] = useState<ScholarshipSubmission | null>(null);
  const [isDecisionModalOpen, setIsDecisionModalOpen] = useState(false);
  const [isBulkDecision, setIsBulkDecision] = useState(false);
  const [decision, setDecision] = useState<'PENDING' | 'SELECTED' | 'REJECTED'>('SELECTED');
  const [awardPct, setAwardPct] = useState(50);
  const [awardNotes, setAwardNotes] = useState('');
  const [isSavingDecision, setIsSavingDecision] = useState(false);

  // Modals & Toast
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subs, tList] = await Promise.all([
        fetchScholarshipSubmissions({
          testId: selectedTestId,
          monthYear: selectedMonthYear,
          status: selectedStatus,
          search: searchQuery
        }),
        fetchPublicScholarshipTests()
      ]);

      let filteredSubs = subs;
      if (selectedDecisionFilter !== 'ALL') {
        filteredSubs = subs.filter(s => (s.scholarshipDecision || 'PENDING') === selectedDecisionFilter);
      }

      setSubmissions(filteredSubs);
      setTests(tList);
    } catch (err) {
      console.error('Error loading scholarship results:', err);
      setToast({ type: 'error', text: 'Failed to load scholarship test results.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedTestId, selectedMonthYear, selectedStatus, selectedDecisionFilter, searchQuery]);

  // Unique month/years available
  const availableMonths = Array.from(new Set(submissions.map(s => s.monthYear).filter(Boolean))).sort().reverse();

  const handleOpenDecisionModal = (sub: ScholarshipSubmission) => {
    setEditingSubmission(sub);
    setIsBulkDecision(false);
    setDecision(sub.scholarshipDecision || 'SELECTED');
    setAwardPct(sub.awardPercentage !== undefined ? sub.awardPercentage : (sub.isPassed ? 50 : 0));
    setAwardNotes(sub.awardNotes || '');
    setIsDecisionModalOpen(true);
  };

  const handleOpenBulkDecisionModal = () => {
    if (selectedIds.length === 0) return;
    setEditingSubmission(null);
    setIsBulkDecision(true);
    setDecision('SELECTED');
    setAwardPct(50);
    setAwardNotes('Granted after academic review.');
    setIsDecisionModalOpen(true);
  };

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingDecision(true);

      if (isBulkDecision) {
        await bulkUpdateScholarshipAwardDecisions(selectedIds, {
          scholarshipDecision: decision,
          awardPercentage: decision === 'SELECTED' ? Number(awardPct) || 0 : 0,
          awardNotes
        });

        setSubmissions(prev => prev.map(s => selectedIds.includes(s.id) ? {
          ...s,
          scholarshipDecision: decision,
          awardPercentage: decision === 'SELECTED' ? Number(awardPct) || 0 : 0,
          awardNotes
        } : s));

        setToast({ type: 'success', text: `Scholarship decisions updated for ${selectedIds.length} candidates.` });
        setSelectedIds([]);
      } else if (editingSubmission) {
        await updateScholarshipAwardDecision(editingSubmission.id, {
          scholarshipDecision: decision,
          awardPercentage: decision === 'SELECTED' ? Number(awardPct) || 0 : 0,
          awardNotes
        });

        setSubmissions(prev => prev.map(s => s.id === editingSubmission.id ? {
          ...s,
          scholarshipDecision: decision,
          awardPercentage: decision === 'SELECTED' ? Number(awardPct) || 0 : 0,
          awardNotes
        } : s));

        setToast({ 
          type: 'success', 
          text: `Scholarship decision updated for ${editingSubmission.studentName}: ${decision} (${decision === 'SELECTED' ? awardPct + '%' : '0%'})` 
        });
      }

      setIsDecisionModalOpen(false);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update decision.' });
    } finally {
      setIsSavingDecision(false);
    }
  };

  const handleTogglePublish = async (sub: ScholarshipSubmission) => {
    try {
      const nextState = !sub.isPublished;
      await setSubmissionPublishedStatus(sub.id, nextState);
      setSubmissions(prev => prev.map(s => s.id === sub.id ? { ...s, isPublished: nextState } : s));
      setToast({ 
        type: 'success', 
        text: `Result for ${sub.studentName} is now ${nextState ? 'Published to Public Search' : 'Unpublished'}.` 
      });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update publication status.' });
    }
  };

  const handleBulkPublish = async (publish: boolean) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkSetSubmissionsPublished(selectedIds, publish);
      setSubmissions(prev => prev.map(s => selectedIds.includes(s.id) ? { ...s, isPublished: publish } : s));
      setSelectedIds([]);
      setToast({ type: 'success', text: `${selectedIds.length} result(s) successfully ${publish ? 'published' : 'unpublished'}.` });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Bulk operation failed.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteScholarshipSubmission(deleteTarget.id);
      setSubmissions(prev => prev.filter(s => s.id !== deleteTarget.id));
      setSelectedIds(prev => prev.filter(id => id !== deleteTarget.id));
      setToast({ type: 'success', text: `Result for "${deleteTarget.name}" deleted successfully.` });
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete submission.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const activeTest = tests.find(t => t.id === selectedTestId);
      const testName = activeTest ? activeTest.title : 'All Scholarship Tests';
      const filterText = `Status: ${selectedStatus} | Decision: ${selectedDecisionFilter} | Month: ${selectedMonthYear}${searchQuery ? ` | Search: "${searchQuery}"` : ''}`;
      
      await generateScholarshipResultsPdf(submissions, testName, filterText);
      setToast({ type: 'success', text: 'PDF Gazette downloaded successfully.' });
    } catch (err) {
      console.error('PDF error:', err);
      setToast({ type: 'error', text: 'Failed to generate PDF report.' });
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === submissions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(submissions.map(s => s.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        itemName={deleteTarget?.name || ''}
        itemType="submission"
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-600">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Scholarship Test Results & Awards Management</h1>
              <p className="text-xs text-slate-500 mt-0.5">Evaluate candidates, assign scholarship selection status & percentage waivers, and publish verified scorecards.</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={submissions.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Results PDF
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search candidate name, father, or CNIC..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-900 font-medium bg-slate-50/50"
          />
        </div>

        {/* Test Filter */}
        <div>
          <select
            value={selectedTestId}
            onChange={e => setSelectedTestId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium bg-slate-50/50 focus:outline-none focus:border-blue-900"
          >
            <option value="ALL">All Scholarship Tests</option>
            {tests.map(t => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </select>
        </div>

        {/* Pass/Fail Status Filter */}
        <div>
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value as any)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium bg-slate-50/50 focus:outline-none focus:border-blue-900"
          >
            <option value="ALL">All Test Marks (Pass/Fail)</option>
            <option value="PASS">Passed Exam Only</option>
            <option value="FAIL">Failed Exam Only</option>
          </select>
        </div>

        {/* Scholarship Award Decision Filter */}
        <div>
          <select
            value={selectedDecisionFilter}
            onChange={e => setSelectedDecisionFilter(e.target.value as any)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 bg-amber-50/60 border-amber-200 focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">All Scholarship Decisions</option>
            <option value="SELECTED">Selected Candidates Only</option>
            <option value="REJECTED">Rejected Candidates Only</option>
            <option value="PENDING">Pending Review Only</option>
          </select>
        </div>

        {/* Month Filter */}
        <div>
          <select
            value={selectedMonthYear}
            onChange={e => setSelectedMonthYear(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 font-medium bg-slate-50/50 focus:outline-none focus:border-blue-900"
          >
            <option value="ALL">All Months / Years</option>
            {availableMonths.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Action Bar if items selected */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-950 text-white px-6 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-md animate-in fade-in duration-150">
          <span className="text-xs font-bold">{selectedIds.length} submission(s) selected</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenBulkDecisionModal}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5" />
              Assign Bulk Scholarship Decision
            </button>
            <button
              onClick={() => handleBulkPublish(true)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Publish Selected
            </button>
            <button
              onClick={() => handleBulkPublish(false)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Unpublish Selected
            </button>
          </div>
        </div>
      )}

      {/* Submissions Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs font-bold">Loading scholarship results...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">No scholarship test submissions match current filters</h3>
            <p className="text-xs text-slate-500 mt-1">Adjust filters or search parameters above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-4 px-4 w-10 text-center">
                    <button onClick={toggleSelectAll} className="cursor-pointer">
                      {selectedIds.length === submissions.length ? (
                        <CheckSquare className="w-4 h-4 text-blue-900" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </th>
                  <th className="py-4 px-4">Candidate & Father Name</th>
                  <th className="py-4 px-4">CNIC / B-Form</th>
                  <th className="py-4 px-4">Test Title</th>
                  <th className="py-4 px-4 text-center">Score / Total</th>
                  <th className="py-4 px-4 text-center">Exam Result</th>
                  <th className="py-4 px-4 text-center">Scholarship Decision</th>
                  <th className="py-4 px-4 text-center">Public Search</th>
                  <th className="py-4 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {submissions.map((sub) => {
                  const isSelected = selectedIds.includes(sub.id);
                  const decisionStatus = sub.scholarshipDecision || 'PENDING';

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-center">
                        <button onClick={() => toggleSelectOne(sub.id)} className="cursor-pointer">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-900" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{sub.studentName}</div>
                        <div className="text-[11px] text-slate-500">F/N: {sub.fatherName}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                        {sub.cnic}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800 max-w-xs truncate" title={sub.testTitle}>
                        {sub.testTitle}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold font-mono text-slate-900">
                        {sub.score} / {sub.totalMarks} ({sub.percentage}%)
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {sub.isPassed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Pass
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-red-50 text-red-700 border border-red-200">
                            <XCircle className="w-3 h-3" /> Fail
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => handleOpenDecisionModal(sub)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer hover:scale-105"
                        >
                          {decisionStatus === 'SELECTED' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase bg-amber-500 text-slate-950 border border-amber-400 shadow-xs">
                              <Sparkles className="w-3 h-3" /> Selected ({sub.awardPercentage || 0}%)
                            </span>
                          ) : decisionStatus === 'REJECTED' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                              <XCircle className="w-3 h-3" /> Rejected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-300">
                              <Clock className="w-3 h-3" /> Pending Review
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => handleTogglePublish(sub)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            sub.isPublished
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <Globe className="w-3.5 h-3.5" />
                          {sub.isPublished ? 'Published' : 'Publish'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenDecisionModal(sub)}
                          className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-colors cursor-pointer"
                          title="Edit Decision"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: sub.id, name: sub.studentName })}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                          title="Delete submission"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Decision Assignment Modal */}
      {isDecisionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    {isBulkDecision ? `Assign Scholarship Decision (${selectedIds.length} Selected)` : `Scholarship Decision: ${editingSubmission?.studentName}`}
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {isBulkDecision ? 'Update award decision for all highlighted candidates' : `CNIC: ${editingSubmission?.cnic} | Score: ${editingSubmission?.score}/${editingSubmission?.totalMarks}`}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsDecisionModalOpen(false)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDecision} className="p-6 space-y-5">
              
              {/* Decision Radio Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Scholarship Decision Status</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setDecision('SELECTED')}
                    className={`py-3 px-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      decision === 'SELECTED' 
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-400/50' 
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" /> SELECTED
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecision('REJECTED')}
                    className={`py-3 px-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      decision === 'REJECTED' 
                        ? 'bg-red-600 text-white border-red-500 shadow-md ring-2 ring-red-500/50' 
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <XCircle className="w-4 h-4" /> REJECTED
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecision('PENDING')}
                    className={`py-3 px-3 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      decision === 'PENDING' 
                        ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-xs' 
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Clock className="w-4 h-4" /> PENDING
                  </button>
                </div>
              </div>

              {/* Award Percentage (If SELECTED) */}
              {decision === 'SELECTED' && (
                <div className="space-y-3 bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 animate-in fade-in duration-150">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                    <span>Scholarship Waiver Percentage (%)</span>
                    <span className="text-amber-800 font-mono font-black text-sm">{awardPct}% Tuition Waiver</span>
                  </label>

                  <div className="flex items-center gap-2">
                    {[100, 75, 50, 25].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setAwardPct(pct)}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                          awardPct === pct 
                            ? 'bg-amber-600 text-white border-amber-600' 
                            : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  <div>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={awardPct}
                      onChange={e => setAwardPct(Math.max(1, Math.min(100, Number(e.target.value) || 0)))}
                      className="w-full px-3.5 py-2 rounded-xl border border-amber-300 text-xs font-bold text-slate-900 bg-white outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="Custom Scholarship %"
                    />
                  </div>
                </div>
              )}

              {/* Award Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Official Decision Remarks / Notes</label>
                <textarea
                  rows={2}
                  value={awardNotes}
                  onChange={e => setAwardNotes(e.target.value)}
                  placeholder="e.g. Granted 50% tuition waiver based on top entrance score."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-900 bg-slate-50/50"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDecisionModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingDecision}
                  className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {isSavingDecision ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Saving Decision...</span>
                    </>
                  ) : (
                    <span>Save Decision</span>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
