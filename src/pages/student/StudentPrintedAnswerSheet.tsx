import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, FileImage, FileText, Loader2, Send, UploadCloud } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchPaperExams, PaperExam } from '../../services/paperExamService';
import { startPrintedPaperSubmission, submitPaperAttempt, PaperAttemptStart } from '../../services/paperAttemptService';
import { uploadPaperAnswerSheet } from '../../services/paperAnswerSheetService';

export default function StudentPrintedAnswerSheet() {
  const { examId = '' } = useParams();
  const navigate = useNavigate();
  const { userData } = useAuth();
  const [exam, setExam] = useState<PaperExam | null>(null);
  const [attempt, setAttempt] = useState<PaperAttemptStart | null>(null);
  const [files, setFiles] = useState<Array<{ name: string; publicId: string; format: string }>>([]);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const list = await fetchPaperExams(false);
        const found = list.find(item => item.id === examId && ['PRINTED', 'BOTH'].includes(item.deliveryMode));
        if (!found) throw new Error('This examination does not accept printed answer sheets.');
        const started = await startPrintedPaperSubmission(examId);
        if (!active) return;
        setExam(found); setAttempt(started);
        setFiles((started.answerSheets || []).map((asset: any) => ({ name: String(asset.originalName || 'Answer sheet'), publicId: String(asset.publicId), format: String(asset.format || '') })));
      } catch (e) { if (active) setError(e instanceof Error ? e.message : 'Could not open the printed submission.'); }
    }
    void initialize();
    return () => { active = false; };
  }, [examId]);

  async function uploadSelected(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!attempt || !userData?.uid || !selected.length) return;
    if (files.length + selected.length > 20) { setError('You can attach up to 20 files.'); return; }
    setUploading(true); setError(''); setNotice('');
    try {
      for (const file of selected) {
        const asset = await uploadPaperAnswerSheet(attempt.attemptId, file, userData.uid, setProgress);
        setFiles(previous => [...previous, { name: asset.originalName, publicId: asset.publicId, format: asset.format }]);
      }
      setNotice('Your answer-sheet file(s) have been uploaded securely.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not upload the answer sheet.'); }
    finally { setUploading(false); setProgress(0); }
  }

  async function submit() {
    if (!attempt || files.length === 0 || submitting) return;
    if (!confirm('Submit these handwritten answer sheets for marking? You cannot add more files after submission.')) return;
    setSubmitting(true); setError('');
    try {
      const result = await submitPaperAttempt(attempt.attemptId);
      setSubmitted(true);
      setNotice(result.manualMarksPending > 0
        ? 'Your handwritten paper has been submitted. Your teacher will mark all questions, including MCQs.'
        : 'Your paper has been submitted.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not submit your answer sheets.'); }
    finally { setSubmitting(false); }
  }

  if (submitted) return <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600"/><h1 className="mt-4 text-2xl font-bold text-slate-950">Answer sheets submitted</h1><p className="mt-2 text-sm text-slate-600">{notice}</p><p className="mt-2 text-xs text-slate-500">Your teacher can now review your uploaded pages and mark your complete paper.</p><button onClick={()=>navigate('/student/paper-exams')} className="mt-6 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white">Return to examinations</button></div>;

  return <div className="mx-auto max-w-3xl space-y-5 pb-12">
    <header className="rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 p-6 text-white shadow-lg"><button onClick={()=>navigate('/student/paper-exams')} className="mb-4 inline-flex items-center gap-2 text-xs font-semibold text-blue-100"><ArrowLeft className="h-4 w-4"/>Back to examinations</button><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">Handwritten submission</p><h1 className="mt-1 text-2xl font-bold">{exam?.title || 'Printed answer sheets'}</h1><p className="mt-2 text-sm text-blue-100">Upload clear scans or photographs of every page in the correct order. Accepted formats: PDF, JPG, PNG and WEBP.</p></header>
    {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0"/>{error}</div>}
    {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-bold text-slate-950">Upload answer sheets</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">Use one combined PDF where possible, or upload separate page images in order. Maximum 15 MB per file and 20 files per submission.</p>
      <label className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/60 px-5 py-10 text-center ${uploading?'pointer-events-none opacity-60':'hover:bg-blue-50'}`}><UploadCloud className="h-10 w-10 text-blue-900"/><span className="mt-3 text-sm font-bold text-blue-950">{uploading?'Uploading securely…':'Choose PDF or page images'}</span><span className="mt-1 text-xs text-slate-500">Private, encrypted delivery · up to 20 files</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" multiple disabled={uploading||!attempt} onChange={uploadSelected} className="sr-only"/></label>
      {uploading && <div className="mt-4"><div className="flex justify-between text-xs font-semibold text-slate-600"><span>Upload progress</span><span>{progress}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-900 transition-all" style={{width:`${progress}%`}}/></div></div>}
      <div className="mt-5 space-y-2">{files.map((file,index)=><div key={file.publicId} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"><div className="rounded-lg bg-slate-100 p-2">{file.format==='pdf'?<FileText className="h-5 w-5 text-red-700"/>:<FileImage className="h-5 w-5 text-blue-800"/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">Page file {index+1}: {file.name}</p><p className="text-[10px] uppercase text-slate-500">{file.format} · uploaded privately</p></div><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600"/></div>)}</div>
      <button disabled={!attempt||files.length===0||uploading||submitting} onClick={()=>void submit()} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-bold text-white disabled:opacity-40"><Send className="h-4 w-4"/>{submitting?'Submitting…':'Submit answer sheets for marking'}</button>
    </section>
    <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-950">Before submitting, check that every page is readable, correctly oriented and included. Once submitted, the files are locked for marking.</div>
  </div>;
}
