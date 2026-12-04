import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile } from '../../services/studentService';
import { fetchExamEligibility, ExamEligibility } from '../../services/feeService';
import { 
  fetchCbtTests, 
  fetchStudentSubmissions, 
  CbtTest, 
  CbtSubmission 
} from '../../services/testService';
import TestCountdownTimer from '../../components/common/TestCountdownTimer';
import { 
  FileText, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Loader2, 
  Award, 
  ShieldAlert, 
  Play, 
  Sparkles,
  HelpCircle,
  Eye,
  Lock,
  Zap,
  Timer
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function StudentTests() {
  const { userData } = useAuth();
  const [cbtTests, setCbtTests] = useState<CbtTest[]>([]);
  const [submissions, setSubmissions] = useState<CbtSubmission[]>([]);
  const [eligibility, setEligibility] = useState<ExamEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlockedTests, setUnlockedTests] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const isTestUnlocked = (test: CbtTest): boolean => {
    if (!test.isScheduled || !test.scheduledStartDateTime) return true;
    if (unlockedTests[test.id]) return true;
    const startMs = new Date(test.scheduledStartDateTime).getTime();
    return !isNaN(startMs) && Date.now() >= startMs;
  };

  useEffect(() => {
    async function load() {
      if (!userData) return;
      try {
        setLoading(true);
        const p = await fetchStudentProfile(userData.uid);
        const sId = p?.studentId || userData.uid;
        
        const [elig, testsList, subsList] = await Promise.all([
          fetchExamEligibility(sId),
          fetchCbtTests({ status: 'PUBLISHED' }),
          fetchStudentSubmissions(sId)
        ]);

        // Show only tests assigned to the student's batch; ALL is universal.
        const assignedBatchId = String(p?.batchId || '').trim();
        const assignedBatchName = String(p?.academicBatch || p?.batch || '').trim().toLowerCase();
        const visibleTests = testsList.filter(test => {
          const targetBatchId = String(test.batchId || '').trim();
          if (!targetBatchId || targetBatchId.toUpperCase() === 'ALL') return true;
          if (assignedBatchId && targetBatchId === assignedBatchId) return true;
          const targetBatchName = String(test.batchName || '').trim().toLowerCase();
          return Boolean(assignedBatchName && targetBatchName && assignedBatchName === targetBatchName);
        });
        setCbtTests(visibleTests);
        setSubmissions(subsList);
        if (elig && elig.length > 0) {
          setEligibility(elig[0]);
        }
      } catch (err) {
        console.error('Error loading student tests:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const isBlocked = eligibility && !eligibility.isEligible;

  // Map of completed submissions by testId
  const submissionMap = new Map<string, CbtSubmission>();
  submissions.forEach(s => {
    submissionMap.set(s.testId, s);
  });

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-blue-900" />
            <span>Computer-Based Testing (CBT)</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Attempt live entrance mock tests, timed MCQ assessments, and review graded submissions.
          </p>
        </div>

        <button
          onClick={() => navigate('/student/results')}
          className="inline-flex items-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Award className="w-4 h-4" />
          <span>My Results History</span>
        </button>
      </div>

      {/* Exam Block Banner */}
      {isBlocked && (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Examination Access Blocked
            </h3>
            <p className="text-sm text-red-800 leading-relaxed mt-1">
              You are currently restricted from starting online mock tests or accessing paper questions due to pending fee dues (Reason: <strong>{eligibility.blockReason}</strong>). Please navigate to the <button onClick={() => navigate('/student/fees')} className="underline font-bold hover:text-red-950 cursor-pointer">Fee Portal</button> to settle your balance.
            </p>
          </div>
        </div>
      )}

      {/* Available CBT Tests Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 font-serif">Scheduled CBT Examinations</h2>

        {cbtTests.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
            <HelpCircle className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Tests Currently Scheduled</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your instructors will publish new Cadet College and MDCAT mock tests here once the testing window opens.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {cbtTests.map((t) => {
              const prevSub = submissionMap.get(t.id);
              const isAttempted = Boolean(prevSub);

              return (
                <div 
                  key={t.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1">
                        {(t.subjects && t.subjects.length > 0 
                          ? t.subjects 
                          : (t.subject || '').split(',').map(s => s.trim()).filter(Boolean)
                        ).map((sub, idx) => (
                          <span key={idx} className="bg-blue-100 text-blue-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                            {sub}
                          </span>
                        ))}
                      </div>

                      {isAttempted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                          <Clock className="w-3.5 h-3.5" /> Ready to Take
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {t.title}
                    </h3>

                    <p className="text-xs text-slate-500">
                      {t.programTitle || 'Cadet College & Entry Preparation'} • {t.batchName || 'Active Batch'}
                    </p>

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Duration</span>
                        <span className="font-bold text-slate-800">{t.durationMinutes} Mins</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Questions</span>
                        <span className="font-bold text-slate-800">{t.questionCount || 10} MCQs</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Marks</span>
                        <span className="font-bold text-slate-800">{t.totalMarks} Marks</span>
                      </div>
                    </div>

                    {/* Live Scheduled Countdown Timer */}
                    {t.isScheduled && t.scheduledStartDateTime && (
                      <div className="pt-2 border-t border-slate-100 space-y-1">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Timer className="w-3 h-3 text-amber-600" />
                            <span>Live Scheduled Countdown</span>
                          </span>
                          {isTestUnlocked(t) ? (
                            <span className="text-emerald-700 font-bold flex items-center gap-1 text-[10px]">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span> Live &amp; Unlocked
                            </span>
                          ) : (
                            <span className="text-amber-700 font-bold text-[10px]">Locked</span>
                          )}
                        </div>
                        <TestCountdownTimer
                          targetDateTime={t.scheduledStartDateTime}
                          endDateTime={t.scheduledEndDateTime}
                          onZero={() => setUnlockedTests(prev => ({ ...prev, [t.id]: true }))}
                          compact={true}
                          className="w-full justify-center"
                        />
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    {isAttempted ? (
                      <div className="text-xs">
                        <span className="text-slate-400 block text-[10px]">Your Score</span>
                        <span className="font-bold text-emerald-700 font-mono text-sm">
                          {prevSub?.score} / {prevSub?.totalMarks} ({prevSub?.percentage}%)
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 font-medium">
                        {isTestUnlocked(t) ? 'Exam Window Active' : 'Scheduled Lock Active'}
                      </span>
                    )}

                    {isAttempted ? (
                      <button
                        onClick={() => navigate(`/student/results/${prevSub?.id}`)}
                        className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-900" />
                        <span>Review Solutions</span>
                      </button>
                    ) : isBlocked ? (
                      <button
                        disabled
                        className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-400 font-bold px-4 py-2 rounded-xl text-xs cursor-not-allowed"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Fee Blocked</span>
                      </button>
                    ) : !isTestUnlocked(t) ? (
                      <button
                        disabled
                        className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-400 border border-slate-200 font-bold px-4 py-2 rounded-xl text-xs cursor-not-allowed opacity-80"
                        title="Exam is scheduled. Start button will automatically unlock when countdown hits 0"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Locked Until Start Time</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate(`/student/tests/${t.id}`)}
                        className={`inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-600 hover:to-amber-600 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer ${
                          t.isScheduled && t.scheduledStartDateTime
                            ? 'animate-unlock-fade-scale'
                            : ''
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 text-slate-950" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
