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
  Check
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

  // Result State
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
          handleFinishExam(true); // Auto submit on timeout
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

  const handleFinishExam = async (isAutoTimeout = false) => {
    if (!guestData || !test) return;
    if (!isAutoTimeout && !window.confirm('Are you sure you want to finish and submit your scholarship exam?')) {
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg('');

      const res = await submitScholarshipExam({
        testId: guestData.testId,
        studentName: guestData.studentName,
        fatherName: guestData.fatherName,
        cnic: guestData.cnic,
        selectedAnswers
      });

      setResultData({
        score: res.score,
        totalMarks: res.totalMarks,
        percentage: res.percentage,
        isPassed: res.isPassed,
        passingPercentage: res.passingPercentage
      });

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

  // Result View (Minimalist Pass/Fail & Marks)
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

  return (
    <div className="min-h-screen bg-slate-900 text-white font-['Poppins',sans-serif] flex flex-col">
      {/* Top Bar */}
      <header className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <div>
          <h1 className="text-sm font-bold text-slate-200 truncate max-w-md">{test?.title}</h1>
          <p className="text-[11px] text-slate-400">Candidate: <strong className="text-amber-400">{guestData?.studentName}</strong> ({guestData?.cnic})</p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 text-xs font-mono font-bold">
            <Clock className="w-4 h-4" />
            <span>{formatTime(timeLeft)}</span>
          </div>

          <button
            onClick={() => handleFinishExam(false)}
            disabled={submitting}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Finish & Submit'}
          </button>
        </div>
      </header>

      {/* Main Examination Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 md:p-8 flex flex-col justify-between">
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {currentQ && (
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3">
              <span>Question {currentIndex + 1} of {questions.length}</span>
              <span>Marks: {test?.marksPerQuestion || 1}</span>
            </div>

            <div className="text-base md:text-lg font-semibold text-slate-100 leading-relaxed">
              {currentQ.questionText}
            </div>

            <div className="space-y-3 pt-2">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[qId] === optIdx;
                return (
                  <button
                    key={optIdx}
                    onClick={() => handleSelectOption(qId, optIdx)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-4 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 border-amber-400 text-white shadow-lg'
                        : 'bg-slate-800/60 border-slate-700/80 text-slate-300 hover:bg-slate-800'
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

        {/* Question Navigation Footer */}
        <div className="pt-8 mt-8 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Previous
          </button>

          <div className="flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
            {questions.map((q, idx) => {
              const answered = selectedAnswers[q.id || ''] !== undefined;
              const active = currentIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                    active 
                      ? 'bg-amber-500 text-slate-950 shadow-md' 
                      : answered 
                      ? 'bg-emerald-600/30 border border-emerald-500 text-emerald-300' 
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
            disabled={currentIndex === questions.length - 1}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-slate-300 transition-colors cursor-pointer"
          >
            Next <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>
    </div>
  );
}
