import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile } from '../../services/studentService';
import { fetchStudentSubmissions, CbtSubmission } from '../../services/testService';
import { fetchExamEligibility, ExamEligibility } from '../../services/feeService';
import { 
  Award, 
  TrendingUp, 
  CheckCircle, 
  Loader2, 
  ShieldAlert, 
  Eye, 
  FileDown, 
  Clock, 
  Calendar 
} from 'lucide-react';
import DataTable from '../../components/DataTable';
import { generateResultCardPdf } from '../../utils/resultCardPdfGenerator';

export default function StudentResults() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState<CbtSubmission[]>([]);
  const [eligibility, setEligibility] = useState<ExamEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!userData) return;
      try {
        setLoading(true);
        const p = await fetchStudentProfile(userData.uid);
        const sId = p?.studentId || userData.uid;

        const [elig, subs] = await Promise.all([
          fetchExamEligibility(sId),
          fetchStudentSubmissions(sId)
        ]);

        setSubmissions(subs);
        if (elig && elig.length > 0) {
          setEligibility(elig[0]);
        }
      } catch (err) {
        console.error('Error loading student results:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [userData]);

  const handleDownloadPdf = async (e: React.MouseEvent, sub: CbtSubmission) => {
    e.stopPropagation();
    setDownloadingId(sub.id);
    try {
      await generateResultCardPdf(sub);
    } catch (err) {
      console.error('PDF error:', err);
      alert('Could not generate PDF result card.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const isBlocked = eligibility && !eligibility.isEligible;
  const totalObtained = submissions.reduce((acc, t) => acc + (t.score || 0), 0);
  const totalPossible = submissions.reduce((acc, t) => acc + (t.totalMarks || 0), 0);
  const overallPercentage = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;

  const columns = [
    {
      header: 'Test Name & Subject',
      accessor: (row: CbtSubmission) => (
        <div>
          <div className="font-bold text-slate-900 leading-snug">{row.testTitle}</div>
          <div className="text-xs text-slate-500 font-medium">
            <span className="text-blue-900 font-semibold">{row.subject}</span> • {row.batchId || 'Academic Batch'}
          </div>
        </div>
      )
    },
    {
      header: 'Date',
      accessor: (row: CbtSubmission) => {
        const d = row.submittedAt?.toDate ? row.submittedAt.toDate() : new Date();
        return (
          <span className="text-xs text-slate-600 font-medium">
            {d.toLocaleDateString('en-GB')}
          </span>
        );
      }
    },
    {
      header: 'Score',
      accessor: (row: CbtSubmission) => (
        <span className="font-bold font-mono text-slate-900 text-sm">
          {row.score} / {row.totalMarks}
        </span>
      )
    },
    {
      header: 'Percentage',
      accessor: (row: CbtSubmission) => {
        const isPassed = row.percentage >= 50;
        return (
          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
            isPassed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}>
            {row.percentage}%
          </span>
        );
      }
    },
    {
      header: 'Status',
      accessor: (row: CbtSubmission) => (
        <span className={`inline-block text-xs font-bold ${row.percentage >= 50 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {row.percentage >= 50 ? 'Passed' : 'Needs Review'}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: (row: CbtSubmission) => {
        const isDownloading = downloadingId === row.id;
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => navigate(`/student/results/${row.id}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Review</span>
            </button>

            <button
              onClick={(e) => handleDownloadPdf(e, row)}
              disabled={isDownloading}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
              title="Download Result Card PDF"
            >
              {isDownloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      },
      className: 'text-right'
    }
  ];

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">Academic Results &amp; Performance</h1>
        <p className="text-sm text-slate-500 mt-1">Detailed evaluation history, marks breakdowns, and review solutions for all completed tests.</p>
      </div>

      {/* Exam Block Banner */}
      {isBlocked ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Official Grade Sheet Access Suspended
            </h3>
            <p className="text-sm text-red-800 leading-relaxed mt-1">
              Your official academic transcripts are locked due to pending fees (Reason: <strong>{eligibility.blockReason}</strong>). Clear dues to unlock all test records.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cumulative Average</p>
                <h3 className="text-3xl font-extrabold text-blue-900 mt-1">{overallPercentage}%</h3>
                <p className="text-xs text-slate-500 mt-1">Across all evaluated mock tests</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Completed Tests</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{submissions.length}</h3>
                <p className="text-xs text-slate-500 mt-1">CBT Exams Attempted</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Marks Secured</p>
                <h3 className="text-3xl font-extrabold text-amber-500 mt-1">{totalObtained} / {totalPossible}</h3>
                <p className="text-xs text-slate-500 mt-1">Overall aggregate score</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <Award className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 font-serif">Completed Test Submissions</h2>
            {submissions.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
                <Award className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-800">No Tests Attempted Yet</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  When you take scheduled mock exams in the My Tests portal, your evaluated scorecards and solutions will appear here.
                </p>
                <button
                  onClick={() => navigate('/student/tests')}
                  className="bg-blue-900 text-white font-bold px-5 py-2.5 rounded-xl text-xs"
                >
                  View Available Tests
                </button>
              </div>
            ) : (
              <DataTable
                data={submissions}
                columns={columns}
                searchKey="testTitle"
                searchPlaceholder="Search results by test title..."
                pageSize={6}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
