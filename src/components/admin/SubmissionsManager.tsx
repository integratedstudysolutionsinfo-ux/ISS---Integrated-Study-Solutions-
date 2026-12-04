import React, { useEffect, useState, useMemo } from 'react';
import { 
  fetchAllSubmissions, 
  fetchCbtTests, 
  CbtSubmission, 
  CbtTest 
} from '../../services/testService';
import { getAllBatches } from '../../services/programService';
import { ProgramBatch } from '../../types';
import { 
  FileDown, 
  FileSpreadsheet,
  FileText,
  Eye, 
  Search, 
  Filter, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Award, 
  Calendar, 
  HelpCircle,
  X,
  TrendingUp,
  Percent,
  Users
} from 'lucide-react';
import DataTable from '../DataTable';
import { generateResultCardPdf } from '../../utils/resultCardPdfGenerator';
import { exportSubmissionsToExcel, exportSubmissionsToPdf } from '../../utils/testSubmissionsExport';

interface SubmissionsManagerProps {
  title?: string;
  subtitle?: string;
  initialTestId?: string;
}

export default function SubmissionsManager({
  title = 'CBT Exam Submissions & Results',
  subtitle = 'Evaluate student exam attempts, filter performance records, and export consolidated Excel & PDF reports.',
  initialTestId
}: SubmissionsManagerProps) {
  const [submissions, setSubmissions] = useState<CbtSubmission[]>([]);
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterSubject, setFilterSubject] = useState('ALL');
  const [filterBatch, setFilterBatch] = useState('ALL');
  const [filterTest, setFilterTest] = useState(initialTestId || 'ALL');
  
  // Export Loading States
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Modal for reviewing full answers
  const [selectedSubmission, setSelectedSubmission] = useState<CbtSubmission | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subs, tList, bList] = await Promise.all([
        fetchAllSubmissions(),
        fetchCbtTests(),
        getAllBatches()
      ]);
      setSubmissions(subs);
      setTests(tList);
      setBatches(bList);
    } catch (err) {
      console.error('Error loading submissions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (initialTestId) {
      setFilterTest(initialTestId);
    }
  }, [initialTestId]);

  const handleDownloadSinglePdf = async (sub: CbtSubmission) => {
    setDownloadingId(sub.id);
    try {
      const batchLabel = sub.batchName || batches.find(batch => batch.id === sub.batchId)?.name || (sub.batchId ? 'Batch name unavailable' : 'Regular Batch');\n      await generateResultCardPdf({ ...sub, batchName: batchLabel });
    } catch (err) {
      console.error('PDF error:', err);
      alert('Failed to generate result card PDF.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Filtered submissions
  const filteredSubmissions = useMemo(() => {
    return submissions.filter(s => {
      const matchSubj = filterSubject === 'ALL' || s.subject?.toLowerCase() === filterSubject.toLowerCase();
      const matchBatch = filterBatch === 'ALL' || s.batchId === filterBatch;
      const matchTest = filterTest === 'ALL' || s.testId === filterTest;
      return matchSubj && matchBatch && matchTest;
    });
  }, [submissions, filterSubject, filterBatch, filterTest]);

  const uniqueSubjects = useMemo(() => {
    const set = new Set<string>();
    submissions.forEach(s => {
      if (s.subject) set.add(s.subject);
    });
    return Array.from(set);
  }, [submissions]);

  const selectedTestObj = useMemo(() => {
    if (filterTest === 'ALL') return null;
    return tests.find(t => t.id === filterTest) || null;
  }, [filterTest, tests]);

  const selectedBatchName = useMemo(() => {
    if (filterBatch === 'ALL') return 'All Batches';
    const b = batches.find(item => item.id === filterBatch);
    return b ? b.name : filterBatch;
  }, [filterBatch, batches]);

  // Performance Stats Calculation
  const stats = useMemo(() => {
    const total = filteredSubmissions.length;
    if (total === 0) {
      return { total: 0, passed: 0, passRate: 0, avgScore: 0, maxScore: 0, avgPercentage: 0 };
    }
    const passed = filteredSubmissions.filter(s => s.percentage >= 50).length;
    const passRate = Math.round((passed / total) * 100);
    const avgScore = Math.round(filteredSubmissions.reduce((a, b) => a + (b.score || 0), 0) / total);
    const maxScore = Math.max(...filteredSubmissions.map(s => s.score || 0));
    const avgPercentage = Math.round(filteredSubmissions.reduce((a, b) => a + (b.percentage || 0), 0) / total);
    return { total, passed, passRate, avgScore, maxScore, avgPercentage };
  }, [filteredSubmissions]);

  // Bulk Export Handlers
  const handleExportExcel = async () => {
    if (filteredSubmissions.length === 0) {
      alert('No submissions match the current filter criteria.');
      return;
    }
    setIsExportingExcel(true);
    try {
      await exportSubmissionsToExcel({
        submissions: filteredSubmissions,
        selectedTest: selectedTestObj,
        filterBatchName: selectedBatchName,
        filterSubjectName: filterSubject === 'ALL' ? 'All Subjects' : filterSubject
      });
    } catch (err: any) {
      console.error('Excel export error:', err);
      alert('Failed to generate Excel report.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (filteredSubmissions.length === 0) {
      alert('No submissions match the current filter criteria.');
      return;
    }
    setIsExportingPdf(true);
    try {
      await exportSubmissionsToPdf({
        submissions: filteredSubmissions,
        selectedTest: selectedTestObj,
        filterBatchName: selectedBatchName,
        filterSubjectName: filterSubject === 'ALL' ? 'All Subjects' : filterSubject
      });
    } catch (err: any) {
      console.error('PDF export error:', err);
      alert('Failed to generate consolidated PDF report.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const columns = [
    {
      header: 'Student & Roll No',
      accessor: (row: CbtSubmission) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-blue-900 text-amber-400 font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs">
            {(row.studentName || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="font-bold text-slate-900 leading-snug">{row.studentName}</div>
            <div className="text-[11px] text-slate-500 font-mono font-medium">Roll: {row.rollNo || 'N/A'}</div>
          </div>
        </div>
      )
    },
    {
      header: 'Exam & Subject',
      accessor: (row: CbtSubmission) => (
        <div className="max-w-[220px]">
          <span className="font-semibold text-slate-800 text-xs block truncate" title={row.testTitle}>
            {row.testTitle}
          </span>
          <span className="text-[11px] text-blue-900 font-bold block">
            {row.subject} • {row.batchName || batches.find(batch => batch.id === row.batchId)?.name || (row.batchId ? 'Batch name unavailable' : 'Regular Batch')}
          </span>
        </div>
      )
    },
    {
      header: 'Score',
      accessor: (row: CbtSubmission) => (
        <span className="font-mono font-bold text-slate-900 text-xs sm:text-sm">
          {row.score} / {row.totalMarks}
        </span>
      )
    },
    {
      header: 'Percentage',
      accessor: (row: CbtSubmission) => {
        const isPassed = row.percentage >= 50;
        return (
          <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
            isPassed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}>
            {row.percentage}%
          </span>
        );
      }
    },
    {
      header: 'Breakdown',
      accessor: (row: CbtSubmission) => (
        <span className="text-xs text-slate-500 font-medium">
          <span className="text-emerald-600 font-bold">{row.correctAnswers} Correct</span>,{' '}
          <span className="text-rose-600">{row.incorrectAnswers} Wrong</span>
        </span>
      )
    },
    {
      header: 'Date',
      accessor: (row: CbtSubmission) => {
        const d = row.submittedAt?.toDate ? row.submittedAt.toDate() : new Date();
        return (
          <span className="text-xs text-slate-600">
            {d.toLocaleDateString('en-GB')}
          </span>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (row: CbtSubmission) => {
        const isDownloading = downloadingId === row.id;
        return (
          <div className="flex items-center justify-end gap-1.5">
            <button
              onClick={() => setSelectedSubmission(row)}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
              title="Inspect Student Answers"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleDownloadSinglePdf(row)}
              disabled={isDownloading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg transition-colors text-xs cursor-pointer disabled:opacity-50"
              title="Download Individual Result Card PDF"
            >
              {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
              <span className="hidden xl:inline">Result Card</span>
            </button>
          </div>
        );
      },
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-80">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Top Action Header with Export Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-6 h-6 text-amber-500" />
            <span>{title}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{subtitle}</p>
        </div>

        {/* Consolidated Export Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleExportExcel}
            disabled={isExportingExcel || filteredSubmissions.length === 0}
            className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all text-xs cursor-pointer disabled:opacity-50"
            title="Export full submissions table to formatted Excel spreadsheet (.xlsx)"
          >
            {isExportingExcel ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            )}
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf || filteredSubmissions.length === 0}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all text-xs cursor-pointer disabled:opacity-50"
            title="Export consolidated PDF report with exam statistics and merit table"
          >
            {isExportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            ) : (
              <FileText className="w-4 h-4 text-amber-400" />
            )}
            <span>Export PDF Report</span>
          </button>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-blue-900" />
            <span>Filter Submissions &amp; Export Scope</span>
          </div>
          <span className="text-xs text-blue-900 font-bold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
            {filteredSubmissions.length} Record{filteredSubmissions.length === 1 ? '' : 's'} Selected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Test Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Select Specific CBT Exam
            </label>
            <select
              value={filterTest}
              onChange={(e) => setFilterTest(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-900"
            >
              <option value="ALL">All CBT Tests ({tests.length})</option>
              {tests.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          {/* Subject Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Filter by Subject
            </label>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-900"
            >
              <option value="ALL">All Subjects</option>
              {uniqueSubjects.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          {/* Batch Filter */}
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Filter by Batch
            </label>
            <select
              value={filterBatch}
              onChange={(e) => setFilterBatch(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-900"
            >
              <option value="ALL">All Batches</option>
              {batches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Test Scope Banner */}
        {selectedTestObj && (
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 font-medium">
            <div className="flex items-center gap-2">
              <span className="font-bold text-blue-900">Active Test Scope:</span>
              <span>{selectedTestObj.title} ({selectedTestObj.subject})</span>
            </div>
            <div className="text-[11px] text-blue-800">
              Total Marks: <strong>{selectedTestObj.totalMarks}</strong> | Duration: <strong>{selectedTestObj.durationMinutes} Mins</strong>
            </div>
          </div>
        )}
      </div>

      {/* Aggregate Performance Highlights */}
      {stats.total > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5 text-blue-900" />
              <span>Total Appeared</span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{stats.total}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Submissions logged</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pass Rate</span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1">{stats.passRate}%</div>
            <div className="text-[10px] text-emerald-600 font-medium mt-0.5">{stats.passed} of {stats.total} passed</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              <Percent className="w-3.5 h-3.5 text-amber-500" />
              <span>Average Score</span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">{stats.avgScore} Marks</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Average: {stats.avgPercentage}%</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              <span>Top Score</span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-indigo-900 mt-1">{stats.maxScore} Marks</div>
            <div className="text-[10px] text-indigo-600 font-medium mt-0.5">Highest recorded</div>
          </div>
        </div>
      )}

      {/* Submissions Table */}
      <DataTable
        data={filteredSubmissions}
        columns={columns}
        searchKey="studentName"
        searchPlaceholder="Search submissions by student name or roll number..."
        pageSize={10}
      />

      {/* Detailed Student Answer Inspection Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-blue-900 uppercase tracking-widest block">
                  Candidate Exam Evaluation
                </span>
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedSubmission.studentName} ({selectedSubmission.rollNo})
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedSubmission.testTitle} • {selectedSubmission.subject}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadSinglePdf(selectedSubmission)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download Card</span>
                </button>

                <button
                  onClick={() => setSelectedSubmission(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Score Summary Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Final Score</span>
                <span className="text-lg font-bold text-slate-900">
                  {selectedSubmission.score} / {selectedSubmission.totalMarks}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Percentage</span>
                <span className="text-lg font-bold text-blue-900">
                  {selectedSubmission.percentage}%
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Correct Answers</span>
                <span className="text-lg font-bold text-emerald-600">
                  {selectedSubmission.correctAnswers}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Incorrect Answers</span>
                <span className="text-lg font-bold text-rose-600">
                  {selectedSubmission.incorrectAnswers}
                </span>
              </div>
            </div>

            {/* Item-by-item MCQ Breakdown */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Detailed Question Review ({selectedSubmission.answers?.length || 0} Questions)
              </h4>

              <div className="space-y-3">
                {selectedSubmission.answers?.map((ans, idx) => {
                  const isCorrect = ans.isCorrect;
                  const isSkipped = ans.selectedOptionIndex === -1;

                  return (
                    <div 
                      key={idx}
                      className={`p-4 rounded-2xl border text-xs space-y-2 ${
                        isCorrect 
                          ? 'bg-emerald-50/40 border-emerald-200' 
                          : isSkipped 
                          ? 'bg-slate-50 border-slate-200' 
                          : 'bg-rose-50/40 border-rose-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          Q{idx + 1}. {ans.questionText}
                        </span>
                        {isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                            <CheckCircle2 className="w-3 h-3" /> Correct
                          </span>
                        ) : isSkipped ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full shrink-0">
                            Skipped
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">
                            <XCircle className="w-3 h-3" /> Wrong
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                        {ans.options?.map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isStudentChoice = ans.selectedOptionIndex === optIdx;
                          const isKey = ans.correctOptionIndex === optIdx;

                          let choiceStyle = 'bg-white border-slate-200 text-slate-700';
                          if (isKey) {
                            choiceStyle = 'bg-emerald-100 border-emerald-300 text-emerald-950 font-bold';
                          } else if (isStudentChoice && !isCorrect) {
                            choiceStyle = 'bg-rose-100 border-rose-300 text-rose-950 font-bold';
                          }

                          return (
                            <div key={optIdx} className={`p-2 rounded-xl border flex items-center gap-2 ${choiceStyle}`}>
                              <span className="w-5 h-5 rounded-md bg-white/80 border flex items-center justify-center font-bold text-[10px] shrink-0">
                                {letter}
                              </span>
                              <span className="truncate">{opt}</span>
                            </div>
                          );
                        })}
                      </div>

                      {ans.explanation && (
                        <p className="text-[11px] text-slate-600 pt-1 border-t border-slate-200/60 leading-relaxed font-medium">
                          <strong>Solution Note:</strong> {ans.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
