import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { fetchPaperExams, fetchPrivatePaperQuestions, getPaperQuestionImageUrl, PaperExam, PaperQuestion } from '../../services/paperExamService';
import { approvePaperResult, fetchPaperAttempts, PaperAttemptRecord, savePaperMarks } from '../../services/paperMarkingService';
import { getPaperAnswerSheetUrl } from '../../services/paperAnswerSheetService';
import PaperAnswerPreview from '../../components/exams/PaperAnswerPreview';
import { ArrowLeft, CheckCircle2, ClipboardCheck, Loader2, Save, ShieldCheck, UserRound } from 'lucide-react';

export default function PaperMarkingWorkspace() {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const { userData } = useAuth();
  const [exam, setExam] = useState<PaperExam | null>(null);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [attempts, setAttempts] = useState<PaperAttemptRecord[]>([]);
  const [selected, setSelected] = useState<PaperAttemptRecord | null>(null);
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [questionFeedback, setQuestionFeedback] = useState<Record<string, string>>({});
  const [sheetUrls, setSheetUrls] = useState<Record<string, string>>({});
  const [openingSheet, setOpeningSheet] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const list = await fetchPaperExams(true);
      const found = list.find(item => item.id === examId);
      if (!found) throw new Error('Examination not found or you do not have permission to mark it.');
      const [rawQuestions, submissions] = await Promise.all([
        fetchPrivatePaperQuestions(found.id, Number(found.publishedVersion)),
        fetchPaperAttempts(found.id)
      ]);
      const paperQuestions = await Promise.all(rawQuestions.map(async item => item.imageAsset
        ? { ...item, imageUrl: await getPaperQuestionImageUrl(found.id, item.id, Number(found.publishedVersion)) }
        : item));
      setExam(found); setQuestions(paperQuestions);
      setAttempts(submissions.filter(item => item.status === 'SUBMITTED'));
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load marking workspace.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [examId]);

  function chooseAttempt(attempt: PaperAttemptRecord) {
    setSelected(attempt);
    setMarks(attempt.manualMarks || {});
    setQuestionFeedback(attempt.questionFeedback || Object.fromEntries((attempt.responseSummary || []).map(item => [item.questionId, item.teacherFeedback || ''])));
    setSheetUrls({});
    setNotice(''); setError('');
  }
  async function openAnswerSheet(publicId: string) {
    if (!selected) return;
    setOpeningSheet(publicId); setError('');
    try {
      const result = await getPaperAnswerSheetUrl(selected.id, publicId);
      setSheetUrls(previous => ({ ...previous, [publicId]: result.url }));
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not open this answer sheet.'); }
    finally { setOpeningSheet(null); }
  }
  async function saveMarks() {
    if (!selected) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await savePaperMarks(selected.id, marks, questionFeedback);
      setNotice(`Marks saved: ${result.marksAwarded} / ${result.totalMarks}. Result status: ${result.resultStatus.replaceAll('_',' ')}.`);
      await load();
      const refreshed = (await fetchPaperAttempts(examId)).find(item => item.id === selected.id);
      if (refreshed) chooseAttempt(refreshed);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save marks.'); }
    finally { setBusy(false); }
  }
  async function approve() {
    if (!selected || !confirm('Approve and publish this student result?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await approvePaperResult(selected.id);
      setNotice('Result approved and published successfully.');
      await load();
      setSelected(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not approve this result.'); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="flex min-h-80 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-900"/></div>;
  if (!exam) return <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{error || 'Examination unavailable.'}</div>;
  const isAdmin = userData?.role === 'admin';

  return <div className="mx-auto max-w-7xl space-y-5 pb-12">
    <header className="rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-lg"><button onClick={()=>navigate(-1)} className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-blue-100"><ArrowLeft className="h-4 w-4"/>Back</button><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Assessment & Moderation</p><h1 className="mt-1 text-2xl font-bold">{exam.title}</h1><p className="mt-1 text-sm text-blue-100">{exam.subject} · {exam.totalMarks} marks · Version {exam.publishedVersion}</p></header>
    {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>}
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_1fr]">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="font-bold text-slate-900">Student submissions</h2><p className="mt-1 text-xs text-slate-500">{attempts.length} submitted attempt(s)</p><div className="mt-4 space-y-2">{attempts.length===0?<p className="py-6 text-center text-sm text-slate-500">No students have submitted this paper yet.</p>:attempts.map(attempt=><button key={attempt.id} onClick={()=>chooseAttempt(attempt)} className={`w-full rounded-xl border p-3 text-left ${selected?.id===attempt.id?'border-blue-900 bg-blue-50':'border-slate-200 hover:bg-slate-50'}`}><div className="flex items-center gap-2"><UserRound className="h-4 w-4 text-blue-900"/><span className="text-sm font-bold text-slate-900">{attempt.studentName || 'Student'}</span></div><p className="mt-1 text-xs text-slate-500">{attempt.rollNo || attempt.studentId} · {attempt.batchId || 'Batch N/A'}</p><div className="mt-2 flex flex-wrap gap-1"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold">{attempt.resultStatus?.replaceAll('_',' ') || 'PENDING MARKING'}</span>{attempt.manualMarksPending>0&&<span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900">{attempt.manualMarksPending} marks pending</span>}</div></button>)}</div></aside>
      <main className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        {!selected?<div className="flex min-h-80 flex-col items-center justify-center text-center"><ClipboardCheck className="h-12 w-12 text-slate-300"/><h2 className="mt-3 font-bold text-slate-800">Select a submission to review</h2><p className="mt-1 max-w-md text-sm text-slate-500">Review every answer, award marks, and leave question-by-question feedback. Teachers and administrators can approve completed results.</p></div>:<>
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-bold text-slate-950">{selected.studentName}</h2><p className="text-xs text-slate-500">{selected.rollNo} · {selected.studentId}</p></div><div className="rounded-xl bg-blue-50 px-4 py-2 text-sm font-bold text-blue-950">Auto marks: {selected.autoMarks} / {selected.autoMarksPossible}</div></div>
          {selected.answerSheets?.length ? <section className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <h3 className="font-bold text-slate-900">Handwritten answer sheets</h3>
            <p className="mt-1 text-xs text-slate-500">Files are private. Each viewing link is generated for authorized staff and expires after five minutes.</p>
            <div className="mt-3 space-y-3">{selected.answerSheets.map((sheet,index)=><div key={sheet.publicId} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-semibold text-slate-800">File {index+1}: {sheet.originalName || 'Answer sheet'}</p><p className="text-[10px] uppercase text-slate-500">{sheet.format}</p></div><button disabled={openingSheet===sheet.publicId} onClick={()=>void openAnswerSheet(sheet.publicId)} className="rounded-lg bg-blue-950 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{openingSheet===sheet.publicId?'Preparing secure link…':sheetUrls[sheet.publicId]?'Refresh secure view':'View answer sheet'}</button></div>
              {sheetUrls[sheet.publicId] && (sheet.format==='pdf' ? <iframe title={sheet.originalName || 'Student answer sheet'} src={sheetUrls[sheet.publicId]} className="mt-3 h-[560px] w-full rounded-lg border border-slate-200"/> : <img src={sheetUrls[sheet.publicId]} alt={sheet.originalName || 'Student answer sheet'} className="mt-3 max-h-[700px] w-full rounded-lg border border-slate-200 object-contain"/>)}
            </div>)}</div>
          </section> : null}
          <div className="mt-5 space-y-4">{questions.map((question,index)=>{
            const response=selected.answers?.[question.id];
            const isMcq=question.type==='MCQ' && selected.deliveryMode !== 'PRINTED';
            const currentMark=Number(marks[question.id] ?? selected.manualMarks?.[question.id] ?? 0);
            return <section key={question.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">Q{index+1} · {question.type.replaceAll('_',' ')}</span><span className="text-xs font-bold text-slate-500">{question.marks} marks</span></div>
              <p className="mt-3 whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900">{question.prompt}</p>
              {question.imageUrl&&<img src={question.imageUrl} alt="Question reference" className="mt-3 max-h-64 rounded-lg object-contain"/>}
              <div className="mt-3 rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Student response</p><PaperAnswerPreview type={question.type} imageUrl={question.imageUrl} answer={response}/></div>
              {isMcq?<p className="mt-3 text-xs font-bold text-emerald-700">Automatically marked: {Number(response)===question.correctOptionIndex?'Correct':'Incorrect / unanswered'} · {Number(response)===question.correctOptionIndex?question.marks:0} marks</p>:<div className="mt-3 flex items-center gap-3"><label className="text-xs font-bold text-slate-700">Marks awarded</label><input type="number" min="0" max={question.marks} step="0.5" value={marks[question.id] ?? currentMark} onChange={e=>setMarks(prev=>({...prev,[question.id]:Number(e.target.value)}))} className="w-28 rounded-lg border border-slate-300 p-2.5 text-sm font-bold"/><span className="text-xs text-slate-500">out of {question.marks}</span></div>}
              <label className="mt-3 block text-xs font-bold text-slate-700">Feedback / mistake noted for this question<textarea rows={2} maxLength={1200} value={questionFeedback[question.id] || ''} onChange={e=>setQuestionFeedback(prev=>({...prev,[question.id]:e.target.value}))} placeholder="Explain the student's mistake, missing point, or how to improve..." className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm font-normal"/></label>
              {question.markingPoints?.length ? <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 p-3"><p className="text-[10px] font-bold uppercase text-amber-900">Marking guidance</p><ul className="mt-1 list-disc pl-5 text-xs text-amber-950">{question.markingPoints.map((point,i)=><li key={i}>{point}</li>)}</ul></div>:null}
            </section>;
          })}</div>
          <div className="mt-6 flex flex-col gap-2 border-t border-slate-200 pt-5 sm:flex-row"><button disabled={busy||selected.resultStatus==='PUBLISHED'} onClick={()=>void saveMarks()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-40"><Save className="h-4 w-4"/>Save marking</button>{selected.resultStatus==='PENDING_APPROVAL'&&<button disabled={busy} onClick={()=>void approve()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><ShieldCheck className="h-4 w-4"/>Approve & publish result</button>}</div>
          {selected.resultStatus==='PUBLISHED'&&<p className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 className="h-4 w-4"/>Result published</p>}
        </>}
      </main>
    </div>
  </div>;
}
