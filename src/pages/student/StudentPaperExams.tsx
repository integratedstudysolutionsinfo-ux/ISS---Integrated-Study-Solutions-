import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile } from '../../services/studentService';
import { fetchPaperExams, fetchPublishedPaperQuestions, PaperExam, PaperQuestion } from '../../services/paperExamService';
import { generatePaperExamPdf } from '../../utils/paperExamPdfGenerator';
import { fetchStudentPublishedPaperResults, PaperAttemptRecord } from '../../services/paperMarkingService';
import { BookOpen, Download, Loader2, CalendarClock, Printer, Monitor, AlertCircle, UploadCloud, Trophy } from 'lucide-react';

export default function StudentPaperExams() {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<PaperExam[]>([]);
  const [results, setResults] = useState<PaperAttemptRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [expandedResult, setExpandedResult] = useState<string | null>(null);
  const [resultQuestions, setResultQuestions] = useState<Record<string, PaperQuestion[]>>({});
  const [loadingResult, setLoadingResult] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!userData?.uid) return;
      setLoading(true); setError('');
      try {
        const [profile, published, publishedResults] = await Promise.all([
          fetchStudentProfile(userData.uid),
          fetchPaperExams(false),
          fetchStudentPublishedPaperResults(userData.uid)
        ]);
        const batchId = String(profile?.batchId || '').trim();
        const batchName = String(profile?.academicBatch || profile?.batch || '').trim().toLowerCase();
        const courseIds = Array.isArray(profile?.courseIds) ? profile.courseIds.map(String) : [];
        const visible = published.filter(exam => {
          if (!exam.batchId || exam.batchId.toUpperCase() === 'ALL') return true;
          if (batchId && exam.batchId === batchId) return true;
          if (courseIds.includes(String(exam.batchId || '')) || (exam.courseId && courseIds.includes(String(exam.courseId)))) return true;
          return Boolean(batchName && exam.batchName?.trim().toLowerCase() === batchName);
        });
        if (active) { setExams(visible); setResults(publishedResults); }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load your paper examinations.');
      } finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, [userData?.uid]);

  async function download(exam: PaperExam) {
    if (!exam.publishedVersion) { setError('This examination has no published question-paper version.'); return; }
    setDownloading(exam.id); setError('');
    try {
      const questions = await fetchPublishedPaperQuestions(exam.id, exam.publishedVersion);
      await generatePaperExamPdf(exam, questions);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not prepare the question paper.'); }
    finally { setDownloading(null); }
  }

  return <div className="mx-auto max-w-6xl space-y-6 pb-12">
    <header className="rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 p-6 sm:p-8 text-white shadow-lg">
      <div className="flex items-center gap-3"><div className="rounded-2xl bg-white/10 p-3"><BookOpen className="h-7 w-7 text-amber-300"/></div><div><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">ISS Assessment Suite</p><h1 className="mt-1 text-2xl sm:text-3xl font-bold">Written Examinations</h1></div></div>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100">View published written examinations assigned to your batch. Download and print your official question paper when printed mode is enabled.</p>
    </header>
    {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0"/>{error}</div>}
    {results.length>0 && <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Trophy className="h-5 w-5 text-amber-500"/><h2 className="font-bold text-slate-950">Published examination results</h2></div><p className="mt-1 text-xs text-slate-500">Open any result to review every question, your answer, marks and teacher feedback.</p><div className="mt-4 space-y-3">{results.map(result=><article key={result.id} className="overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50/40"><button type="button" onClick={async()=>{if(expandedResult===result.id){setExpandedResult(null);return;}setExpandedResult(result.id);if(!resultQuestions[result.id]){setLoadingResult(result.id);try{const qs=await fetchPublishedPaperQuestions(result.examId,Number(result.examVersion||1));setResultQuestions(prev=>({...prev,[result.id]:qs}));}catch(e){setError(e instanceof Error?e.message:'Could not load result details.');}finally{setLoadingResult(null);}}}} className="w-full p-4 text-left"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold text-slate-900">{result.examTitle || 'Written examination'}</p><p className="mt-1 text-xs text-slate-500">{result.subject || 'Subject'} · {result.rollNo || result.studentId} · Attempt {result.attemptNumber || 1}</p></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">{Number(result.percentage||0).toFixed(1)}%</span></div><div className="mt-3 flex items-end justify-between"><div><p className="text-2xl font-bold text-emerald-800">{Number(result.marksAwarded||0)} <span className="text-sm font-medium text-slate-500">/ {Number(result.totalMarks||0)}</span></p><p className="text-[10px] font-semibold uppercase text-slate-500">Final score · Tap to view details</p></div><span className="text-xs font-bold text-blue-900">{expandedResult===result.id?'Hide details':'View full result'}</span></div></button>{expandedResult===result.id&&<div className="space-y-3 border-t border-emerald-100 bg-white p-4">{loadingResult===result.id?<div className="py-5 text-center text-sm text-slate-500">Loading question-by-question result…</div>:(resultQuestions[result.id]||[]).map((question,index)=>{const marked=(result.responseSummary||[]).find(item=>item.questionId===question.id);const answer=marked?.answer;const answerText=answer===null||answer===undefined||answer===''?'Not answered':typeof answer==='string'?answer:typeof answer==='number'&&question.type==='MCQ'?'Option '+String.fromCharCode(65+answer):JSON.stringify(answer);return <div key={question.id} className="rounded-xl border border-slate-200 p-3"><div className="flex items-start justify-between gap-3"><p className="text-sm font-bold text-slate-900">Q{index+1}. {question.prompt}</p><span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold">{marked?.marksAwarded===null||marked?.marksAwarded===undefined?'Pending':marked.marksAwarded} / {question.marks}</span></div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700"><span className="font-semibold">Your answer: </span>{answerText}</p>{marked?.correctAnswer&&<p className="mt-1 whitespace-pre-wrap text-sm text-emerald-800"><span className="font-semibold">Expected answer: </span>{marked.correctAnswer}</p>}{typeof marked?.isCorrect==='boolean'&&<p className={marked.isCorrect?'mt-1 text-xs font-bold text-emerald-700':'mt-1 text-xs font-bold text-red-700'}>{marked.isCorrect?'Correct answer':'Incorrect answer'}</p>}{marked?.teacherFeedback&&<div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-amber-900">Teacher's feedback / mistake</p><p className="mt-1 whitespace-pre-wrap text-sm text-amber-950">{marked.teacherFeedback}</p></div>}</div>;})}</div>}</article>)}</div></section>}
    {loading ? <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-blue-900"/></div> :
      exams.length===0 ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center"><BookOpen className="mx-auto h-12 w-12 text-slate-300"/><h2 className="mt-3 font-bold text-slate-800">No written examinations available</h2><p className="mt-1 text-sm text-slate-500">Your teachers have not published a paper for your batch yet.</p></div> :
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{exams.map(exam=><article key={exam.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3"><div><span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-900">{exam.subject}</span><h2 className="mt-3 text-lg font-bold text-slate-950">{exam.title}</h2><p className="mt-1 text-xs text-slate-500">{exam.batchName || 'Assigned batch'}</p></div><BookOpen className="h-6 w-6 shrink-0 text-amber-500"/></div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900">{exam.totalMarks}</p><p className="text-[10px] text-slate-500">Marks</p></div><div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900">{exam.durationMinutes}</p><p className="text-[10px] text-slate-500">Minutes</p></div><div className="rounded-xl bg-slate-50 p-2"><p className="text-lg font-bold text-slate-900">{exam.questionCount}</p><p className="text-[10px] text-slate-500">Questions</p></div></div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600"><span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1"><Printer className="h-3.5 w-3.5"/> {exam.deliveryMode==='ONLINE'?'Online only':exam.deliveryMode==='PRINTED'?'Printed paper':'Online + printed'}</span>{exam.startAt && <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5"/>{new Date(exam.startAt).toLocaleString()}</span>}</div>
        {exam.deliveryMode!=='ONLINE' && <button disabled={downloading===exam.id} onClick={()=>void download(exam)} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Download className="h-4 w-4"/>{downloading===exam.id?'Preparing PDF...':'Download / Print Question Paper'}</button>}
        {exam.deliveryMode!=='ONLINE' && <button onClick={()=>navigate(`/student/paper-exams/${exam.id}/printed-submit`)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 px-4 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50"><UploadCloud className="h-4 w-4"/>Upload handwritten answer sheets</button>}
        {exam.deliveryMode!=='PRINTED' && <button onClick={()=>navigate(`/student/paper-exams/${exam.id}/attempt`)} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-900 px-4 py-3 text-sm font-bold text-blue-950 hover:bg-blue-50"><Monitor className="h-4 w-4"/>Start online examination</button>}
      </article>)}</div>}
  </div>;
}
