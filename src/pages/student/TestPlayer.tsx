import { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchCbtTestById, 
  fetchCbtQuestions, 
  submitTestAnswers, 
  CbtTest, 
  CbtQuestion,
  CbtSubmissionAnswer 
} from '../../services/testService';
import { fetchStudentProfile } from '../../services/studentService';
import { fetchExamEligibility } from '../../services/feeService';
import { 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Flag, 
  ChevronLeft, 
  ChevronRight, 
  Send, 
  Loader2, 
  ShieldAlert, 
  HelpCircle,
  X,
  LogOut,
  Sparkles,
  Eye,
  EyeOff
} from 'lucide-react';

interface TestPlayerProps {
  isPreviewMode?: boolean;
  returnUrl?: string;
}

export default function TestPlayer({ isPreviewMode = false, returnUrl }: TestPlayerProps) {
  const { testId } = useParams<{ testId: string }>();
  const { userData } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Determine if running in preview mode via prop or route
  const effectiveIsPreview = isPreviewMode || location.pathname.includes('/preview');

  // Test & Questions
  const [test, setTest] = useState<CbtTest | null>(null);
  const [questions, setQuestions] = useState<CbtQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  // Quick Answer Check toggle for teachers/admins in preview mode
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(false);

  // Student Info
  const [studentInfo, setStudentInfo] = useState<{
    studentId: string;
    studentName: string;
    rollNo: string;
    batchId: string;
  }>({
    studentId: '',
    studentName: '',
    rollNo: '',
    batchId: ''
  });

  // Test State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qIndex: number]: number }>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<{ [qIndex: number]: boolean }>({});
  
  // Timer (seconds remaining)
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  // Auto-submit guard
  const hasAutoSubmitted = useRef(false);

  // Exit preview handler
  const handleExitPreview = () => {
    if (returnUrl) {
      navigate(returnUrl);
    } else if (userData?.role === 'teacher') {
      navigate('/teacher/tests');
    } else {
      navigate('/admin/tests');
    }
  };

  // Load test details, questions, and check eligibility
  useEffect(() => {
    async function loadTestData() {
      if (!testId || !userData) return;
      try {
        setLoading(true);

        // Fetch Test & Questions for both live and preview
        const [testDoc, qList] = await Promise.all([
          fetchCbtTestById(testId),
          fetchCbtQuestions(testId, effectiveIsPreview)
        ]);

        if (!testDoc) {
          alert('Test not found.');
          if (effectiveIsPreview) {
            handleExitPreview();
          } else {
            navigate('/student/tests');
          }
          return;
        }

        setTest(testDoc);
        setQuestions(qList);
        setTimeLeft((testDoc.durationMinutes || 60) * 60);

        // In Preview Mode: Bypass student profile & fee block lookups
        if (effectiveIsPreview) {
          setStudentInfo({
            studentId: userData.uid,
            studentName: `${userData.displayName || 'Staff Evaluator'} (Preview)`,
            rollNo: 'STAFF-PREVIEW-01',
            batchId: testDoc.batchName || testDoc.batchId || 'Staff Review Batch'
          });
          setLoading(false);
          return;
        }

        // Live Student Mode: Check Student Profile and Fee Eligibility
        const p = await fetchStudentProfile(userData.uid);
        const sId = p?.studentId || userData.uid;
        const sName = p?.fullName || userData.displayName || 'Candidate Student';
        const rNo = p?.rollNo || 'ISS-2026-CANDIDATE';
        const bId = p?.academicBatch || p?.batch || 'General Batch';

        setStudentInfo({
          studentId: sId,
          studentName: sName,
          rollNo: rNo,
          batchId: bId
        });

        const elig = await fetchExamEligibility(sId);
        if (elig && elig.length > 0 && !elig[0].isEligible) {
          setIsBlocked(true);
          setBlockReason(elig[0].blockReason || 'Fee Dues Pending');
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error('Error loading CBT test:', err);
      } finally {
        setLoading(false);
      }
    }

    loadTestData();
  }, [testId, userData, effectiveIsPreview]);

  // Countdown timer ticker (Disabled in Preview Mode)
  useEffect(() => {
    if (effectiveIsPreview) return; // Do NOT count down or auto-submit in preview mode
    if (timeLeft <= 0 || isSubmitting || loading || isBlocked) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimeUp(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isSubmitting, loading, isBlocked, effectiveIsPreview]);

  // Handle Auto-submit when time expires (only in live mode)
  useEffect(() => {
    if (effectiveIsPreview) return;
    if (isTimeUp && !hasAutoSubmitted.current && !isSubmitting && questions.length > 0) {
      hasAutoSubmitted.current = true;
      executeSubmission();
    }
  }, [isTimeUp, effectiveIsPreview]);

  // Format Timer mm:ss
  const formattedTime = useMemo(() => {
    if (effectiveIsPreview) {
      const mins = test?.durationMinutes || 60;
      return `${mins}:00`;
    }
    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = timeLeft % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, [timeLeft, effectiveIsPreview, test]);

  const isLowTime = !effectiveIsPreview && timeLeft < 300 && timeLeft > 0; // Less than 5 minutes

  // Question navigation handlers
  const handleSelectOption = (optIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [currentIndex]: optIndex
    }));
  };

  const handleClearResponse = () => {
    setSelectedAnswers(prev => {
      const copy = { ...prev };
      delete copy[currentIndex];
      return copy;
    });
  };

  const handleToggleFlag = () => {
    setFlaggedQuestions(prev => ({
      ...prev,
      [currentIndex]: !prev[currentIndex]
    }));
  };

  // Submit test and compute scores (disabled in preview mode)
  const executeSubmission = async () => {
    if (effectiveIsPreview) {
      alert('You are currently in Preview Mode. Submissions are disabled.');
      setShowSubmitModal(false);
      return;
    }

    if (isSubmitting || !test) return;
    setIsSubmitting(true);
    setShowSubmitModal(false);

    try {
      let correctCount = 0;
      let incorrectCount = 0;
      let skippedCount = 0;

      const marksPerQuestion = Number(test.marksPerQuestion) || (test.totalMarks / (questions.length || 1)) || 1;

      const detailedAnswers: CbtSubmissionAnswer[] = questions.map((q, idx) => {
        const selected = selectedAnswers[idx];
        const isSkipped = selected === undefined || selected < 0;
        const isCorrect = !isSkipped && selected === q.correctOptionIndex;

        if (isSkipped) {
          skippedCount++;
        } else if (isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
        }

        return {
          questionId: q.id || `q-${idx}`,
          selectedOptionIndex: isSkipped ? -1 : selected,
          isCorrect,
          questionText: q.questionText,
          options: q.options,
          correctOptionIndex: Number(q.correctOptionIndex ?? -1),
          explanation: q.explanation || ''
        };
      });

      const totalCalculatedScore = Math.round(correctCount * marksPerQuestion);
      const percentage = Math.round((totalCalculatedScore / test.totalMarks) * 100);

      const submissionId = await submitTestAnswers({
        testId: test.id,
        testTitle: test.title,
        studentId: studentInfo.studentId,
        studentName: studentInfo.studentName,
        rollNo: studentInfo.rollNo,
        batchId: studentInfo.batchId,
        subject: test.subject,
        score: totalCalculatedScore,
        totalMarks: test.totalMarks,
        percentage,
        correctAnswers: correctCount,
        incorrectAnswers: incorrectCount,
        skippedAnswers: skippedCount,
        answers: detailedAnswers,
        submittedAt: new Date()
      });

      navigate(`/student/results/${submissionId}`);
    } catch (err: any) {
      console.error('Submission failed:', err);
      alert('Failed to submit exam answers. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] gap-3">
        <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">
          {effectiveIsPreview ? 'Loading Exam Preview Mode...' : 'Launching CBT Exam Environment...'}
        </p>
      </div>
    );
  }

  if (isBlocked && !effectiveIsPreview) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-red-50 border-2 border-red-400 rounded-3xl space-y-4 text-center">
        <ShieldAlert className="w-12 h-12 text-red-600 mx-auto" />
        <h2 className="text-xl font-bold text-red-950 font-serif">Examination Access Restricted</h2>
        <p className="text-sm text-red-800 leading-relaxed">
          You are restricted from taking this test due to: <strong>{blockReason}</strong>.
          Please resolve your fee voucher status at the Academy accounts office.
        </p>
        <Link
          to="/student/fees"
          className="inline-block bg-blue-900 text-white font-bold px-6 py-2.5 rounded-xl text-xs"
        >
          Go to Fee Portal
        </Link>
      </div>
    );
  }

  if (!test || questions.length === 0) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-4">
        <HelpCircle className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">No Questions Found</h2>
        <p className="text-xs text-slate-500">
          This test currently has no imported MCQs or is pending configuration by the faculty.
        </p>
        <button
          onClick={effectiveIsPreview ? handleExitPreview : () => navigate('/student/tests')}
          className="bg-blue-900 text-white font-bold px-5 py-2.5 rounded-xl text-xs"
        >
          {effectiveIsPreview ? 'Exit Preview' : 'Return to Tests'}
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(selectedAnswers).length;
  const flaggedCount = Object.values(flaggedQuestions).filter(Boolean).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col font-['Poppins',sans-serif] text-slate-800 select-none overflow-hidden">
      {/* =========================================================================
          PREVIEW MODE BANNER (When isPreviewMode is true)
      ========================================================================= */}
      {effectiveIsPreview && (
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 px-4 py-2 sm:px-8 text-xs font-bold flex flex-wrap items-center justify-between gap-3 border-b border-amber-600/30 shrink-0 shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 animate-ping"></span>
            <span>
              Preview Mode — This is how the test appears to students. Submissions and database writes are disabled.
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Answer Check Toggle */}
            <label className="flex items-center gap-1.5 cursor-pointer bg-slate-900/10 hover:bg-slate-900/20 px-2.5 py-1 rounded-lg text-slate-900 transition-colors">
              <input
                type="checkbox"
                checked={showCorrectAnswers}
                onChange={(e) => setShowCorrectAnswers(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-blue-900 focus:ring-0 cursor-pointer"
              />
              {showCorrectAnswers ? <Eye className="w-3.5 h-3.5 text-blue-950" /> : <EyeOff className="w-3.5 h-3.5 text-slate-700" />}
              <span className="text-[11px] font-bold">Show Correct Answers</span>
            </label>

            <button
              onClick={handleExitPreview}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1 rounded-lg text-[11px] transition-colors cursor-pointer"
            >
              <LogOut className="w-3 h-3 text-amber-400" />
              <span>Exit Preview</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOP CBT HEADER
      ========================================================================= */}
      <header className="bg-slate-950 border-b border-slate-800 h-16 sm:h-20 px-4 sm:px-8 flex items-center justify-between text-white shrink-0 shadow-md">
        {/* Left: Test Info */}
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-blue-900/60 border border-blue-600/40 flex items-center justify-center font-bold text-amber-400 shrink-0">
            {effectiveIsPreview ? 'PREVIEW' : 'CBT'}
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold truncate text-white" title={test.title}>
              {test.title}
            </h1>
            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-slate-400 font-medium">
              {/* Requirement 1: Display subjects as small badges/tags */}
              <div className="flex flex-wrap items-center gap-1">
                {(test.subjects && test.subjects.length > 0 
                  ? test.subjects 
                  : (test.subject || '').split(',').map(s => s.trim()).filter(Boolean)
                ).map((sub, idx) => (
                  <span 
                    key={idx} 
                    className="text-amber-400 bg-amber-400/15 border border-amber-400/30 text-[10px] font-bold px-2 py-0.5 rounded-md"
                  >
                    {sub}
                  </span>
                ))}
              </div>
              <span className="text-slate-600">•</span>
              <span className="hidden sm:inline">Roll No: {studentInfo.rollNo}</span>
              <span className="hidden md:inline">({studentInfo.studentName})</span>
            </div>
          </div>
        </div>

        {/* Right: Countdown Timer & End Test */}
        <div className="flex items-center gap-3 sm:gap-6 shrink-0">
          <div className={`flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl border font-mono font-bold text-sm sm:text-base ${
            effectiveIsPreview
              ? 'bg-slate-800/80 text-blue-300 border-blue-600/30'
              : isLowTime 
              ? 'bg-red-500/20 text-red-400 border-red-500 animate-pulse' 
              : 'bg-slate-800/90 text-amber-400 border-slate-700'
          }`}
          title={effectiveIsPreview ? 'Preview timer is static and does not auto-submit.' : 'Examination Timer'}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <span>{formattedTime}</span>
            {effectiveIsPreview && (
              <span className="hidden xl:inline text-[10px] text-slate-400 uppercase tracking-wider font-sans font-semibold ml-1">
                (Static)
              </span>
            )}
          </div>

          {effectiveIsPreview ? (
            <button
              onClick={handleExitPreview}
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 font-bold px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl shadow-md text-xs sm:text-sm cursor-pointer transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Preview</span>
            </button>
          ) : (
            <button
              onClick={() => setShowSubmitModal(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl shadow-md text-xs sm:text-sm cursor-pointer transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Exam</span>
            </button>
          )}
        </div>
      </header>

      {/* =========================================================================
          MAIN TEST BODY (Question Area + Question Palette)
      ========================================================================= */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-slate-100">
        {/* Left: Active Question Display */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-4xl mx-auto w-full space-y-4">
            {/* Question Header Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs sm:text-sm font-bold text-blue-900 uppercase tracking-wider">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                    {test.marksPerQuestion || 1} Mark{(test.marksPerQuestion || 1) > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleFlag}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      flaggedQuestions[currentIndex]
                        ? 'bg-purple-100 text-purple-900 border border-purple-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{flaggedQuestions[currentIndex] ? 'Flagged' : 'Flag for Review'}</span>
                  </button>

                  {selectedAnswers[currentIndex] !== undefined && (
                    <button
                      type="button"
                      onClick={handleClearResponse}
                      className="text-xs font-semibold text-slate-400 hover:text-red-600 underline cursor-pointer ml-2"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Question Text */}
              <div className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                {currentQ.questionText}
              </div>

              {/* Options List */}
              <div className="space-y-2.5 pt-1">
                {currentQ.options.map((option, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx);
                  const isSelected = selectedAnswers[currentIndex] === optIdx;
                  const isCorrectAnswer = optIdx === currentQ.correctOptionIndex;
                  const highlightCorrect = effectiveIsPreview && showCorrectAnswers && isCorrectAnswer;

                  return (
                    <div
                      key={optIdx}
                      onClick={() => handleSelectOption(optIdx)}
                      className={`flex items-start gap-3.5 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        highlightCorrect
                          ? 'bg-emerald-50/90 border-emerald-500 text-emerald-950 font-bold shadow-xs'
                          : isSelected 
                          ? 'bg-blue-50/80 border-blue-900 text-blue-950 font-bold shadow-xs' 
                          : 'bg-slate-50/60 border-slate-200 hover:bg-white hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${
                        highlightCorrect
                          ? 'bg-emerald-600 text-white'
                          : isSelected 
                          ? 'bg-blue-900 text-white' 
                          : 'bg-white border border-slate-300 text-slate-600'
                      }`}>
                        {letter}
                      </div>

                      <div className="text-sm pt-1 leading-snug flex-1">
                        {option}
                      </div>

                      {highlightCorrect && (
                        <span className="text-[10px] uppercase font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full shrink-0">
                          Correct Answer
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Explanation in Preview Mode (when Show Correct Answers is enabled) */}
              {effectiveIsPreview && showCorrectAnswers && currentQ.explanation && (
                <div className="p-3.5 bg-emerald-50/60 border border-emerald-200 rounded-2xl text-xs space-y-1 animate-in fade-in duration-150">
                  <span className="font-bold text-emerald-950 block uppercase tracking-wider text-[10px]">
                    Faculty Solution &amp; Answer Explanation:
                  </span>
                  <p className="text-emerald-900 leading-relaxed font-medium">
                    {currentQ.explanation}
                  </p>
                </div>
              )}

              {/* Requirement 3: Navigation Buttons directly integrated below options with NO large gap */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 py-2.5 rounded-xl border border-slate-200 shadow-2xs transition-all text-xs sm:text-sm cursor-pointer disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                    {answeredCount} of {questions.length} Answered
                  </span>

                  {!effectiveIsPreview && currentIndex === questions.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setShowSubmitModal(true)}
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Exam</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  disabled={currentIndex === questions.length - 1}
                  className="inline-flex items-center gap-1.5 bg-blue-900 hover:bg-blue-800 text-white font-bold px-5 py-2.5 rounded-xl shadow-xs transition-all text-xs sm:text-sm cursor-pointer disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Compact Question Palette - Placed Just Below Exam Container */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Question Palette
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    ({questions.length} Total)
                  </span>
                  {effectiveIsPreview && (
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Preview Active
                    </span>
                  )}
                </div>

                {/* Compact Status Legend */}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <div className="flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-800 rounded-md border border-emerald-150">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0"></span>
                    <span>Answered ({answeredCount})</span>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1 bg-purple-50 text-purple-800 rounded-md border border-purple-150">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-600 shrink-0"></span>
                    <span>Flagged ({flaggedCount})</span>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0"></span>
                    <span>Skipped ({unansweredCount})</span>
                  </div>
                </div>
              </div>

              {/* Reduced Size Question Number Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {questions.map((_, idx) => {
                  const isAnswered = selectedAnswers[idx] !== undefined;
                  const isFlagged = flaggedQuestions[idx];
                  const isCurrent = currentIndex === idx;

                  let btnClass = 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-200';
                  if (isFlagged) {
                    btnClass = 'bg-purple-600 text-white border-purple-700 font-bold';
                  } else if (isAnswered) {
                    btnClass = 'bg-emerald-600 text-white border-emerald-700 font-bold';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${btnClass} ${
                        isCurrent ? 'ring-2 ring-blue-900 ring-offset-1 scale-105 z-10' : ''
                      }`}
                      title={`Jump to Question ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* =========================================================================
          CONFIRM SUBMISSION MODAL (Only shown when not in preview mode)
      ========================================================================= */}
      {showSubmitModal && !effectiveIsPreview && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900 font-serif">
                Submit Examination?
              </h3>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to finish and submit your exam? Once submitted, your answers will be automatically evaluated and recorded.
            </p>

            {/* Summary statistics */}
            <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-2xl text-center text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Answered</span>
                <span className="text-base font-extrabold text-emerald-600">{answeredCount}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Flagged</span>
                <span className="text-base font-extrabold text-purple-600">{flaggedCount}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Unanswered</span>
                <span className="text-base font-extrabold text-slate-500">{unansweredCount}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 text-xs cursor-pointer"
              >
                Back to Test
              </button>
              <button
                type="button"
                onClick={executeSubmission}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Grading Exam...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm &amp; Grade Now</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
