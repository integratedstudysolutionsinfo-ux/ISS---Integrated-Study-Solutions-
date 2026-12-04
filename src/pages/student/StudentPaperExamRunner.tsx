import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock3, Loader2, Send, ShieldCheck } from 'lucide-react';
import { PaperExam, PaperQuestion, fetchPaperExams, fetchPublishedPaperQuestions } from '../../services/paperExamService';
import PaperDrawingCanvas, { DrawingStroke } from '../../components/exams/PaperDrawingCanvas';
import { savePaperAttempt, startPaperAttempt, submitPaperAttempt, PaperAttemptStart } from '../../services/paperAttemptService';

function formatTime(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${String(Math.floor(seconds / 3600)).padStart(2,'0')}:${String(Math.floor((seconds % 3600) / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
}

export default function StudentPaperExamRunner() {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState<PaperExam | null>(null);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [attempt, setAttempt] = useState<PaperAttemptStart | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [labelDraft, setLabelDraft] = useState('A');
  const autoSubmitStarted = useRef(false);
  const answersRef = useRef<Record<string, unknown>>({});

  useEffect(() => { answersRef.current = answers; }, [answers]);

  useEffect(() => {
    let active = true;
    async function initialize() {
      setLoading(true); setError('');
      try {
        const list = await fetchPaperExams(false);
        const selected = list.find(item => item.id === examId);
        if (!selected) throw new Error('This published examination could not be found.');
        const started = await startPaperAttempt(examId);
        const paperQuestions = await fetchPublishedPaperQuestions(examId, started.version);
        if (!active) return;
        setExam(selected);
        setAttempt(started);
        setAnswers(started.answers || {});
        answersRef.current = started.answers || {};
        setQuestions(paperQuestions);
        setRemaining(Math.max(0, Date.parse(started.deadlineAt) - Date.now()));
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not open this examination.');
      } finally { if (active) setLoading(false); }
    }
    void initialize();
    return () => { active = false; };
  }, [examId]);

  const save = useCallback(async (silent = false) => {
    if (!attempt || submitted) return;
    setSaving(true);
    try {
      await savePaperAttempt(attempt.attemptId, answersRef.current);
      if (!silent) setNotice('All answers saved securely.');
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Autosave failed. Check your connection.');
    } finally { setSaving(false); }
  }, [attempt, submitted]);

  useEffect(() => {
    if (!attempt || submitted || loading) return;
    const timer = window.setTimeout(() => { void save(true); }, 1600);
    return () => window.clearTimeout(timer);
  }, [answers, attempt, submitted, loading, save]);

  useEffect(() => {
    if (!attempt || submitted) return;
    const tick = () => {
      const left = Math.max(0, Date.parse(attempt.deadlineAt) - Date.now());
      setRemaining(left);
      if (left <= 0 && !autoSubmitStarted.current) {
        autoSubmitStarted.current = true;
        void handleSubmit(true);
      }
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [attempt, submitted]);

  const setAnswer = (key: string, value: unknown) => setAnswers(previous => ({ ...previous, [key]: value }));

  async function handleSubmit(automatic = false) {
    if (!attempt || submitting || submitted) return;
    if (!automatic && !confirm('Submit your examination now? You will not be able to change your answers afterward.')) return;
    setSubmitting(true); setError(''); setNotice('');
    try {
      if (Date.parse(attempt.deadlineAt) > Date.now()) await savePaperAttempt(attempt.attemptId, answersRef.current);
      const result = await submitPaperAttempt(attempt.attemptId);
      setSubmitted(true);
      setNotice(result.resultStatus === 'PUBLISHED'
        ? `Submitted and marked. Your final result is ${result.marksAwarded} / ${result.totalMarks}.`
        : result.manualMarksPending > 0
          ? `Submitted. ${result.manualMarksPending} written marks are awaiting teacher assessment.`
          : 'Submitted. Your result is awaiting the required administrator approval.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submission failed. Please contact your teacher.');
      autoSubmitStarted.current = false;
    } finally { setSubmitting(false); }
  }

  if (loading) return <div className="flex min-h-80 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-900"/></div>;
  if (error && !attempt) return <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900"><AlertCircle className="h-7 w-7"/><h2 className="mt-3 font-bold">Unable to open examination</h2><p className="mt-1 text-sm">{error}</p><button onClick={()=>navigate('/student/paper-exams')} className="mt-4 rounded-xl bg-blue-950 px-4 py-2 text-sm font-bold text-white">Back to examinations</button></div>;
  if (!exam || !attempt) return null;

  if (submitted) return <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600"/><h1 className="mt-4 text-2xl font-bold text-slate-950">Examination submitted</h1><p className="mt-2 text-sm text-slate-600">{notice}</p><p className="mt-2 text-xs text-slate-500">Your teacher will complete written marking and result approval where required.</p><button onClick={()=>navigate('/student/paper-exams')} className="mt-6 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white">Return to examinations</button></div>;

  return <div className="mx-auto max-w-4xl space-y-5 pb-16">
    <header className="sticky top-0 z-20 rounded-2xl bg-slate-950 p-4 text-white shadow-lg sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-amber-300">ISS Secure Paper Attempt</p><h1 className="mt-1 text-lg font-bold sm:text-xl">{exam.title}</h1><p className="mt-1 text-xs text-slate-300">{exam.subject} · {exam.totalMarks} marks · {questions.length} questions</p></div><div className={`flex items-center gap-2 self-start rounded-xl px-4 py-2 font-mono text-lg font-bold ${remaining<300000?'bg-red-600':'bg-white/10'}`}><Clock3 className="h-5 w-5"/>{formatTime(remaining)}</div></div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-300"><span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5"/>Autosave enabled</span><span>{saving?'Saving...':'Changes are saved automatically'}</span></div>
    </header>
    {error && <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertCircle className="h-5 w-5 shrink-0"/>{error}</div>}
    {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-xs leading-5 text-blue-950">Your answers are saved to your secure attempt. Do not close the examination until you submit. MCQs are marked automatically; written answers are reviewed by your teacher.</div>
    {questions.map((question,index)=><section key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-blue-950 px-3 py-1.5 text-xs font-bold text-white">Q{index+1}</span><span className="text-xs font-bold text-slate-500">{question.marks} marks</span></div>
      <h2 className="mt-4 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900">{question.prompt}</h2>
      {question.imageUrl && <img src={question.imageUrl} alt="Question reference" className="mt-4 max-h-80 max-w-full rounded-xl border border-slate-200 object-contain"/>}
      {question.type==='MCQ' ? <div className="mt-4 space-y-2">{(question.options||[]).map((option,i)=><label key={i} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${Number(answers[question.id])===i?'border-blue-900 bg-blue-50':'border-slate-200 hover:bg-slate-50'}`}><input type="radio" name={question.id} checked={Number(answers[question.id])===i} onChange={()=>setAnswer(question.id,i)} className="h-4 w-4"/><span className="font-bold text-slate-500">{String.fromCharCode(65+i)}.</span><span>{option}</span></label>)}</div> :
        question.type==='STRUCTURED' && question.parts?.length ? <div className="mt-4 space-y-4">{question.parts.map(part=><label key={part.id} className="block"><span className="text-xs font-bold text-slate-700">{part.label} · {part.marks} marks — {part.prompt}</span><textarea rows={Math.min(12,Math.max(3,part.answerLines||4))} value={String((answers[question.id] as Record<string,unknown> | undefined)?.[part.id]||'')} onChange={e=>setAnswer(question.id,{...((answers[question.id] as Record<string,unknown>)||{}),[part.id]:e.target.value})} className="mt-2 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-800 focus:outline-none"/></label>)}</div> :
        question.type==='DRAWING' ? <PaperDrawingCanvas value={(Array.isArray(answers[question.id])?answers[question.id]:[]) as DrawingStroke[]} onChange={value=>setAnswer(question.id,value)}/> :
        question.type==='DIAGRAM_LABEL' && question.imageUrl ? <div className="mt-4"><label className="block text-xs font-semibold text-slate-700">Label to place<input value={labelDraft} onChange={e=>setLabelDraft(e.target.value)} maxLength={12} className="mt-1 w-28 rounded-lg border border-slate-300 p-2 text-sm"/></label><p className="mt-2 text-[11px] text-slate-500">Tap the diagram to place the current label. You can add multiple labels.</p><div onClick={event=>{const rect=event.currentTarget.getBoundingClientRect();const marker={x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height,label:labelDraft.trim()||'Label'};setAnswer(question.id,[...((Array.isArray(answers[question.id])?answers[question.id]:[]) as Array<{x:number;y:number;label:string}>),marker]);}} className="relative mt-2 inline-block max-w-full cursor-crosshair"><img src={question.imageUrl} alt="Diagram to label" className="block max-h-96 max-w-full rounded-xl border border-slate-200 object-contain"/>{((Array.isArray(answers[question.id])?answers[question.id]:[]) as Array<{x:number;y:number;label:string}>).map((marker,index)=><span key={index} style={{left:`${marker.x*100}%`,top:`${marker.y*100}%`}} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 px-2 py-1 text-xs font-bold text-white shadow">{marker.label}</span>)}</div><p className="mt-2 text-xs text-slate-500">{Array.isArray(answers[question.id])?(answers[question.id] as unknown[]).length:0} label(s) placed.</p></div> :
        <textarea rows={Math.min(18,Math.max(4,question.answerLines||8))} value={String(answers[question.id]||'')} onChange={e=>setAnswer(question.id,e.target.value)} placeholder="Type your answer here..." className="mt-4 w-full rounded-xl border border-slate-300 p-3 text-sm leading-6 focus:border-blue-800 focus:outline-none"/>}
    </section>)}
    <div className="sticky bottom-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur sm:p-4"><div className="flex flex-col items-center justify-between gap-3 sm:flex-row"><p className="text-xs text-slate-500">{Object.keys(answers).length} of {questions.length} questions have responses</p><div className="flex w-full gap-2 sm:w-auto"><button disabled={saving||submitting} onClick={()=>void save(false)} className="flex-1 rounded-xl border border-blue-900 px-4 py-3 text-xs font-bold text-blue-950 disabled:opacity-50 sm:flex-none">Save now</button><button disabled={submitting} onClick={()=>void handleSubmit(false)} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white disabled:opacity-50 sm:flex-none"><Send className="h-4 w-4"/>{submitting?'Submitting...':'Submit examination'}</button></div></div></div>
  </div>;
}
