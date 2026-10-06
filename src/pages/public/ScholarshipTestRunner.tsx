import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCbtTestById, fetchCbtQuestions, CbtTest, CbtQuestion } from '../../services/testService';
import { submitScholarshipExam } from '../../services/scholarshipTestService';
import { 
  Award, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Loader2, 
  ArrowRight, 
  ArrowLeft, 
  ShieldCheck,
  Check,
  SkipForward,
  Send,
  X,
  FileCheck2,
  HelpCircle
} from 'lucide-react';

export default function ScholarshipTestRunner() {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();

  const [guestData, setGuestData] = useState<{
    testId: string;
    testTitle: string;
    studentName: string;
    fatherName: string;
    cnic: string;
    rollNumber?: string;
    passingPercentage: number;
  } | null>(null);

  const [test, setTest] = useState<CbtTest | null>(null);
  const [questions, setQuestions] = useState<CbtQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  // Exam Progress State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: string]: number }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Verification Modal State
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Final Result State
  const [resultData, setResultData] = useState<{
    score: number;
    totalMarks: number;
    percentage: number;
    isPassed: boolean;
    passingPercentage: number;
  } | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('iss_scholarship_guest');
    if (!raw) {
      navigate('/scholarship-tests');
      return;
    }
    const parsed = JSON.parse(raw);
    if (parsed.testId !== testId) {
      navigate('/scholarship-tests');
      return;
    }
    setGuestData(parsed);

    async function initTest() {
      try {
        setLoading(true);
        const [tObj, qList] = await Promise.all([
          fetchCbtTestById(testId || ''),
          fetchCbtQuestions(testId || '')
        ]);

        if (!tObj || qList.length === 0) {
          setErrorMsg('Test questions or details could not be loaded.');
          setLoading(false);
          return;
        }

        setTest(tObj);
        setQuestions(qList);
        setTimeLeft((tObj.durationMinutes || 45) * 60);
      } catch (err) {
        console.error(err);
        setErrorMsg('Failed to initialize exam session.');
      } finally {
        setLoading(false);
      }
    }

    initTest();
  }, [testId]);

  // Countdown timer
  useEffect(() => {
    if (loading || resultData || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          executeFinalSubmission(); // Auto submit on timeout
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, resultData, timeLeft]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSelectOption = (qId: string, optIndex: number) => {
    setSelectedAnswers(prev => ({ ...prev, [qId]: optIndex }));
  };

  const handleSkipQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handleOpenSubmitVerification = () => {
    setIsSubmitModalOpen(true);
  };

  const executeFinalSubmission = async () => {
    if (!guestData || !test) return;

    try {
      setSubmitting(true);
      setErrorMsg('');

      const res = await submitScholarshipExam({
        testId: guestData.testId,
        studentName: guestData.studentName,
        fatherName: guestData.fatherName,
        cnic: guestData.cnic,
        rollNumber: guestData.rollNumber,
        selectedAnswers
      });

      setResultData({
        score: res.score,
        totalMarks: res.totalMarks,
        percentage: res.percentage,
        isPassed: res.isPassed,
        passingPercentage: res.passingPercentage
      });

      setIsSubmitModalOpen(false);
      // Clear guest session token to prevent re-submission
      sessionStorage.removeItem('iss_scholarship_guest');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to submit exam.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
        <p className="text-xs font-bold tracking-wider uppercase text-slate-400">Loading Secure Exam Session...</p>
      </div>
    );
  }

  // Final Result View (Minimalist Pass/Fail & Marks)
  if (resultData) {
    return (
      <div className="min-h-screen bg-slate-900 py-12 px-4 flex items-center justify-center font-['Poppins',sans-serif]">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full p-8 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
          
          <div className="w-20 h-20 rounded-full mx-auto flex items-center justify-center shadow-lg">
            {resultData.isPassed ? (
              <div className="w-full h-full rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12" />
              </div>
            ) : (
              <div className="w-full h-full rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                <XCircle className="w-12 h-12" />
              </div>
            )}
          </div>

          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Official Scholarship Test Result</span>
            <h2 className="text-2xl font-black text-slate-900 mt-1">{test?.title}</h2>
          </div>

          {/* Candidate Info Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Candidate Name:</span>
              <strong className="text-slate-900">{guestData?.studentName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Father's Name:</span>
              <strong className="text-slate-900">{guestData?.fatherName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">CNIC / B-Form:</span>
              <strong className="font-mono text-slate-900">{guestData?.cnic}</strong>
            </div>
            {guestData?.rollNumber && (
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Roll Number:</span>
                <strong className="font-mono text-amber-800">{guestData.rollNumber}</strong>
              </div>
            )}
          </div>

          {/* Score & Pass/Fail Badge */}
          <div className="py-6 border-y border-slate-100 space-y-3">
            <div className="text-4xl font-black font-mono text-slate-900">
              {resultData.score} <span className="text-2xl text-slate-400">/ {resultData.totalMarks}</span>
            </div>
            <div className="text-xs font-semibold text-slate-500">
              Percentage: <strong className="text-slate-900 font-mono">{resultData.percentage}%</strong> (Passing Threshold: {resultData.passingPercentage}%)
            </div>

            <div className="pt-2">
              {resultData.isPassed ? (
                <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-emerald-500 text-white text-sm font-extrabold shadow-md uppercase tracking-wider">
                  <CheckCircle2 className="w-5 h-5" /> PASSED — QUALIFIED FOR SCHOLARSHIP
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-slate-800 text-white text-sm font-extrabold shadow-md uppercase tracking-wider">
                  <XCircle className="w-5 h-5" /> FAILED — DID NOT MEET CRITERIA
                </div>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            Your result has been securely recorded in the Integrated Study Solutions (ISS) database. You can search your official result card on the public <strong className="text-slate-800">Scholarship Results</strong> page once published by administration.
          </p>

          <button
            onClick={() => navigate('/')}
            className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const qId = currentQ?.id || '';
  const isLastQuestion = currentIndex === questions.length - 1;

  // Answered / Skipped counts for live statistics
  const answeredCount = Object.keys(selectedAnswers).filter(key => selectedAnswers[key] !== undefined && selectedAnswers[key] !== -1).length;
  const skippedCount = questions.length - answeredCount;

  return (
    <div className="min-h-screen bg-slate-900 text-white font-['Poppins',sans-serif] flex flex-col">
      {/* Top Header */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <div>
          <h1 className="text-sm font-bold text-slate-200 truncate max-w-md">{test?.title}</h1>
          <p className="text-[11px] text-slate-400">
            Candidate: <strong className="text-amber-400">{guestData?.studentName}</strong> 
            {guestData?.rollNumber && <> • Roll No: <strong className="text-amber-300 font-mono">{guestData.rollNumber}</strong></>}
            {' '}({guestData?.cnic})
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs font-mono font-bold">
            <Clock className="w-4 h-4" />
            <span>{formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={handleOpenSubmitVerification}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Submit Exam</span>
          </button>
        </div>
      </header>

      {/* Main Question & Navigation Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-8 space-y-6">
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Question Card */}
        {currentQ && (
          <div className="bg-slate-800/80 border border-slate-700/80 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-700/80 pb-3">
              <span className="font-bold text-amber-400 uppercase tracking-wider">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span>Marks: {test?.marksPerQuestion || 1}</span>
            </div>

            <div className="text-base md:text-lg font-semibold text-slate-100 leading-relaxed">
              {currentQ.questionText}
            </div>

            {/* Options List */}
            <div className="space-y-3 pt-2">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[qId] === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(qId, optIdx)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-lg ring-1 ring-amber-400/50'
                        : 'bg-slate-900/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-xl border flex items-center justify-center text-xs font-bold shrink-0 ${
                      isSelected ? 'bg-amber-500 border-amber-400 text-slate-950' : 'border-slate-600 text-slate-400'
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </div>
                    <span className="text-sm font-medium">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Navigation Action Buttons Directly Below Question Container */}
        <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl space-y-4">
          
          {/* Action Row: Back, Skip, Next / Finish */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-bold text-slate-200 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={handleSkipQuestion}
              disabled={isLastQuestion}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-xs font-bold text-amber-400 transition-all cursor-pointer"
            >
              <span>Skip</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            {isLastQuestion ? (
              <button
                onClick={handleOpenSubmitVerification}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-lg ring-2 ring-emerald-400/40 transition-all cursor-pointer uppercase tracking-wider animate-pulse"
              >
                <span>Finish & Submit Exam</span>
                <Send className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-all cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Live Progress Bar & Palette Header */}
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 pt-2 border-t border-slate-800/80">
            <span className="text-slate-300">Question Palette</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-400">{answeredCount} Answered</span>
              <span className="text-amber-400">{skippedCount} Skipped</span>
              <span>{questions.length} Total</span>
            </div>
          </div>

          {/* Question Palette Number Grid */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {questions.map((q, idx) => {
              const isAnswered = selectedAnswers[q.id || ''] !== undefined;
              const isCurrent = currentIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    isCurrent 
                      ? 'bg-amber-500 text-slate-950 font-black shadow-lg ring-2 ring-amber-300' 
                      : isAnswered 
                      ? 'bg-emerald-600/30 border border-emerald-500 text-emerald-300 font-bold' 
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                  title={`Question ${idx + 1} (${isAnswered ? 'Answered' : 'Unanswered'})`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

        </div>

      </main>

      {/* Verification Summary Modal / Toast before Final Submit */}
      {isSubmitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md text-slate-900 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileCheck2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold">Exam Submission Verification</h3>
              </div>
              <button 
                onClick={() => setIsSubmitModalOpen(false)}
                className="p-1 text-white/80 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p className="text-xs text-slate-600">
                Please review your exam statistics below before confirming your final submission:
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
                <div className="flex justify-between items-center border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Candidate Name</span>
                  <strong className="text-slate-900">{guestData?.studentName}</strong>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Total Questions</span>
                  <strong className="font-mono text-slate-900">{questions.length} Questions</strong>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200/80 pb-2">
                  <span className="text-emerald-700 font-bold">Answered Questions</span>
                  <strong className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                    {answeredCount} Answered
                  </strong>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200/80 pb-2">
                  <span className="text-amber-700 font-bold">Skipped / Unanswered</span>
                  <strong className="font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                    {skippedCount} Skipped
                  </strong>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Time Remaining</span>
                  <strong className="font-mono text-slate-900">{formatTime(timeLeft)}</strong>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                ⚠️ Once submitted, your answers will be evaluated and your official score will be recorded.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Review Questions
                </button>

                <button
                  type="button"
                  onClick={executeFinalSubmission}
                  disabled={submitting}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm & Submit Test</span>
                    </>
                  )}
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
