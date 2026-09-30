import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchSubmissionById, CbtSubmission } from '../../services/testService';
import { 
  Award, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  ArrowLeft, 
  FileDown, 
  Clock, 
  Loader2, 
  TrendingUp, 
  Calendar, 
  User 
} from 'lucide-react';
import { generateResultCardPdf } from '../../utils/resultCardPdfGenerator';

export default function TestReview() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<CbtSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    async function loadSubmission() {
      if (!submissionId) return;
      try {
        setLoading(true);
        const data = await fetchSubmissionById(submissionId);
        setSubmission(data);
      } catch (err) {
        console.error('Error fetching test review:', err);
      } finally {
        setLoading(false);
      }
    }
    loadSubmission();
  }, [submissionId]);

  const handleDownloadPdf = async () => {
    if (!submission) return;
    setIsGeneratingPdf(true);
    try {
      await generateResultCardPdf(submission);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Failed to generate result card PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading Exam Review &amp; Analysis...</p>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-4">
        <HelpCircle className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Submission Not Found</h2>
        <p className="text-xs text-slate-500">
          The requested test evaluation record could not be found or has been archived.
        </p>
        <button
          onClick={() => navigate('/student/results')}
          className="bg-blue-900 text-white font-bold px-5 py-2.5 rounded-xl text-xs"
        >
          Back to My Results
        </button>
      </div>
    );
  }

  const isPassed = submission.percentage >= 50;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16 font-['Poppins',sans-serif]">
      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <Link
            to="/student/results"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-900 transition-colors uppercase tracking-wider mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Results</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 flex items-center gap-2.5">
            <Award className="w-7 h-7 text-amber-500" />
            <span>Examination Performance Review</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {submission.testTitle} • {submission.subject} ({submission.batchId})
          </p>
        </div>

        <button
          onClick={handleDownloadPdf}
          disabled={isGeneratingPdf}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all text-xs sm:text-sm cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-auto"
        >
          {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <FileDown className="w-4 h-4 text-amber-400" />}
          <span>Download Result Card PDF</span>
        </button>
      </div>

      {/* Score Summary Dashboard Card */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Main Score Counter */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-blue-800/60 border border-blue-600/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-400">
              <span>Roll No: {submission.rollNo}</span>
              <span>•</span>
              <span>{submission.studentName}</span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl sm:text-6xl font-serif font-extrabold tracking-tight text-white">
                {submission.score}
              </span>
              <span className="text-xl sm:text-2xl text-blue-200 font-bold">
                / {submission.totalMarks} Marks
              </span>
            </div>
            <p className="text-xs sm:text-sm text-blue-100">
              {isPassed 
                ? 'Congratulations! You met the required qualifying standard for this evaluation.' 
                : 'Evaluation scored below 50%. Review the explanations below to master the conceptual weak points.'}
            </p>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shrink-0">
            <div className="text-center p-2">
              <span className="text-[10px] font-bold text-blue-200 block uppercase">Percentage</span>
              <span className={`text-xl font-extrabold ${isPassed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {submission.percentage}%
              </span>
            </div>
            <div className="text-center p-2">
              <span className="text-[10px] font-bold text-blue-200 block uppercase">Correct</span>
              <span className="text-xl font-extrabold text-emerald-400">
                {submission.correctAnswers}
              </span>
            </div>
            <div className="text-center p-2">
              <span className="text-[10px] font-bold text-blue-200 block uppercase">Incorrect</span>
              <span className="text-xl font-extrabold text-rose-400">
                {submission.incorrectAnswers}
              </span>
            </div>
            <div className="text-center p-2">
              <span className="text-[10px] font-bold text-blue-200 block uppercase">Skipped</span>
              <span className="text-xl font-extrabold text-slate-300">
                {submission.skippedAnswers}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Question by Question Review */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 font-serif">
            Detailed Question Breakdown &amp; Solutions
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {submission.answers?.length || 0} Questions Evaluated
          </span>
        </div>

        <div className="space-y-4">
          {submission.answers?.map((ans, idx) => {
            const isSkipped = ans.selectedOptionIndex < 0;
            const isCorrect = ans.isCorrect;

            let cardBorder = 'border-slate-200';
            let badgeBg = 'bg-slate-100 text-slate-700';
            let badgeText = 'Skipped';

            if (isCorrect) {
              cardBorder = 'border-emerald-200 bg-emerald-50/20';
              badgeBg = 'bg-emerald-100 text-emerald-800';
              badgeText = 'Correct Answer';
            } else if (!isSkipped) {
              cardBorder = 'border-rose-200 bg-rose-50/20';
              badgeBg = 'bg-rose-100 text-rose-800';
              badgeText = 'Incorrect Response';
            }

            return (
              <div 
                key={ans.questionId || idx}
                className={`bg-white rounded-3xl p-5 sm:p-7 border shadow-xs transition-all space-y-4 ${cardBorder}`}
              >
                {/* Question Item Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Question {idx + 1}
                    </span>
                  </div>

                  <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${badgeBg}`}>
                    {isCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : isSkipped ? (
                      <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                    )}
                    <span>{badgeText}</span>
                  </span>
                </div>

                {/* Question Statement */}
                <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
                  {ans.questionText}
                </p>

                {/* Options List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {ans.options?.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx);
                    const isUserChoice = ans.selectedOptionIndex === optIdx;
                    const isCorrectChoice = ans.correctOptionIndex === optIdx;

                    let optStyle = 'bg-slate-50 border-slate-200 text-slate-700';

                    if (isCorrectChoice) {
                      optStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-bold';
                    } else if (isUserChoice && !isCorrect) {
                      optStyle = 'bg-rose-50 border-rose-400 text-rose-950 font-bold';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`p-3 rounded-2xl border flex items-center gap-3 text-xs sm:text-sm ${optStyle}`}
                      >
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                          isCorrectChoice ? 'bg-emerald-600 text-white' :
                          isUserChoice ? 'bg-rose-600 text-white' : 'bg-white border border-slate-300 text-slate-600'
                        }`}>
                          {letter}
                        </span>
                        <span className="truncate">{opt}</span>

                        {isCorrectChoice && (
                          <span className="ml-auto text-[10px] uppercase font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0">
                            Key
                          </span>
                        )}
                        {isUserChoice && !isCorrectChoice && (
                          <span className="ml-auto text-[10px] uppercase font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full shrink-0">
                            You Chose
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Faculty Explanation */}
                {ans.explanation && (
                  <div className="p-3.5 bg-blue-50/60 border border-blue-200/80 rounded-2xl text-xs space-y-1">
                    <span className="font-bold text-blue-950 block uppercase tracking-wider text-[10px]">
                      Faculty Solution &amp; Conceptual Explanation:
                    </span>
                    <p className="text-blue-900 leading-relaxed font-medium">
                      {ans.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
