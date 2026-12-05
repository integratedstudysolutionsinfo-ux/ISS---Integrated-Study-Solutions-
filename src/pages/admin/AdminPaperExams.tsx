import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { generatePaperExamPdf } from '../../utils/paperExamPdfGenerator';
import { BookOpen, Plus, Save, Send, Loader2, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  createPaperExam, fetchPaperExams, fetchDraftPaperQuestions, saveDraftPaperQuestions,
  publishPaperExam, fetchPrivatePaperQuestions, getPaperQuestionImageUrl, PaperExam, PaperQuestion, PaperQuestionType, PaperDeliveryMode
} from '../../services/paperExamService';
import { getCoachingPrograms, getBatchesByProgram } from '../../services/programService';
import type { CoachingProgram, ProgramBatch } from '../../types';
import { fetchPaperAttempts } from '../../services/paperMarkingService';
import { uploadFileToCloudinary } from '../../services/cloudinaryUploadService';

const emptyQuestion = (): PaperQuestion => ({
  id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  type: 'SHORT_ANSWER', prompt: '', marks: 5, order: 1, answerLines: 5
});

export default function AdminPaperExams() {
  const navigate = useNavigate();
  const { userData } = useAuth();
  const [exams, setExams] = useState<PaperExam[]>([]);
  const [publishedResultCounts, setPublishedResultCounts] = useState<Record<string, number>>({});
  const [selected, setSelected] = useState<PaperExam | null>(null);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [form, setForm] = useState({
    title: '', subject: '', programId: '', batchId: 'ALL', batchName: 'All batches in selected program',
    totalMarks: 100, durationMinutes: 120, deliveryMode: 'BOTH' as PaperDeliveryMode,
    resultApprovalRequired: true
  });
  const [question, setQuestion] = useState<PaperQuestion>(emptyQuestion());
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState(0);

  async function load() {
    setLoading(true);
    try {
      const list = await fetchPaperExams(true);
      setExams(list);
      const counts = await Promise.all(list.map(async exam => {
        try {
          const attempts = await fetchPaperAttempts(exam.id);
          return [exam.id, attempts.filter(attempt => attempt.status === 'SUBMITTED' && attempt.resultStatus === 'PUBLISHED').length] as const;
        } catch { return [exam.id, 0] as const; }
      }));
      setPublishedResultCounts(Object.fromEntries(counts));
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load examinations.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  useEffect(() => {
    let active = true;
    async function loadPrograms() {
      setProgramsLoading(true);
      try {
        const all = await getCoachingPrograms(undefined, 'active');
        const role = String(userData?.role || '');
        const assigned = Array.isArray((userData as any)?.assignedProgramIds)
          ? (userData as any).assignedProgramIds
          : Array.isArray((userData as any)?.assignedCourseIds) ? (userData as any).assignedCourseIds : [];
        const available = role === 'teacher' ? all.filter(program => assigned.includes(program.id)) : all;
        if (active) {
          setPrograms(available);
          if (available.length === 1) {
            const onlyProgram = available[0];
            setForm(previous => ({ ...previous, programId: onlyProgram.id, batchId: 'ALL', batchName: `All batches in ${onlyProgram.title}` }));
            setBatchesLoading(true);
            try {
              const programBatches = await getBatchesByProgram(onlyProgram.id);
              if (active) setBatches(programBatches.filter(batch => batch.isActive !== false));
            } finally {
              if (active) setBatchesLoading(false);
            }
          }
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load available programs.');
      } finally { if (active) setProgramsLoading(false); }
    }
    void loadPrograms();
    return () => { active = false; };
  }, [userData]);

  async function handleProgramChange(programId: string) {
    const program = programs.find(item => item.id === programId);
    setForm(previous => ({ ...previous, programId, batchId: 'ALL', batchName: program ? `All batches in ${program.title}` : 'All batches in selected program' }));
    setBatches([]);
    if (!programId) return;
    setBatchesLoading(true);
    try {
      const available = await getBatchesByProgram(programId);
      setBatches(available.filter(batch => batch.isActive !== false));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load batches for this program.');
    } finally { setBatchesLoading(false); }
  }

  const allocatedMarks = useMemo(() => questions.reduce((sum, q) => sum + Number(q.marks || 0), 0), [questions]);
  const remainingMarks = Number(form.totalMarks) - allocatedMarks;

  async function openExam(exam: PaperExam) {
    setError(''); setNotice('');
    setSelected(exam);
    try {
      const draft = exam.status === 'DRAFT' ? await fetchDraftPaperQuestions(exam.id) : [];
      const withImages = await Promise.all(draft.map(async item => item.imageAsset ? { ...item, imageUrl: await getPaperQuestionImageUrl(exam.id, item.id) } : item));
      setQuestions(withImages);
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load draft questions.'); }
  }
  async function createExam(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const id = await createPaperExam({
        ...form, totalMarks: Number(form.totalMarks), durationMinutes: Number(form.durationMinutes)
      });
      await load();
      const fresh = (await fetchPaperExams(true)).find(x => x.id === id);
      if (fresh) await openExam(fresh);
      setNotice('Draft examination created. Add questions below.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create examination.'); }
    finally { setBusy(false); }
  }

  async function uploadQuestionImage(file?: File) {
    if (!file || !userData?.uid) return;
    setError(''); setNotice('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG or WEBP image.'); return;
    }
    if (file.size > 8 * 1024 * 1024) { setError('Question image must be 8 MB or smaller.'); return; }
    setImageUploading(true); setImageUploadProgress(0);
    try {
      const asset = await uploadFileToCloudinary(file, 'paper_question_image', userData.uid, setImageUploadProgress, 8);
      if (asset.resourceType !== 'image' || asset.category !== 'paper_question_image') throw new Error('The uploaded file was not recognized as a question image.');
      const previewUrl = URL.createObjectURL(file);
      setQuestion(previous => ({ ...previous, imageAsset: { ...asset, resourceType: 'image' as const, category: 'paper_question_image' as const }, imageUrl: previewUrl }));
      setNotice('Question image uploaded securely. Save the draft to attach it to this question.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload the question image.');
    } finally { setImageUploading(false); }
  }

  function addQuestion() {
    setError('');
    if (!question.prompt.trim()) { setError('Enter the question text first.'); return; }
    if (question.type === 'IMAGE_RESPONSE' && !question.imageAsset) { setError('Upload the image for this image-based question first.'); return; }
    const next = { ...question, order: questions.length + 1 };
    if (next.type === 'MCQ') {
      const options = (next.options || []).map(v => v.trim()).filter(Boolean);
      if (options.length < 2) { setError('Add at least two MCQ options.'); return; }
      next.options = options;
      if (next.correctOptionIndex === undefined || next.correctOptionIndex >= options.length) { setError('Select the correct MCQ option.'); return; }
    }
    if (next.type === 'STRUCTURED') {
      if (!next.parts?.length) { setError('Add structured parts through the question editor.'); return; }
    }
    setQuestions(prev => [...prev, next]);
    setQuestion({ ...emptyQuestion(), order: questions.length + 2 });
  }
  async function saveDraft(): Promise<boolean> {
    if (!selected) return false;
    setBusy(true); setError(''); setNotice('');
    try {
      await saveDraftPaperQuestions(selected.id, questions);
      setNotice('Draft questions saved. The marks total matches the exam.');
      await load();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save draft questions.'); return false; }
    finally { setBusy(false); }
  }
  async function downloadPublishedPaper() {
    if (!selected?.publishedVersion) return;
    setBusy(true); setError('');
    try {
      const snapshot = await fetchPrivatePaperQuestions(selected.id, selected.publishedVersion);
      const withImages = await Promise.all(snapshot.map(async item => item.imageAsset ? { ...item, imageUrl: await getPaperQuestionImageUrl(selected.id, item.id, selected.publishedVersion) } : item));
      await generatePaperExamPdf(selected, withImages);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not generate the examination PDF.'); }
    finally { setBusy(false); }
  }
  async function publish() {
    if (!selected) return;
    if (!confirm('Publish this paper? Students will see the published question paper. Its answer key will remain private.')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const version = await publishPaperExam(selected.id);
      setNotice(`Paper published successfully as version ${version}.`);
      setSelected({ ...selected, status: 'PUBLISHED', publishedVersion: version });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not publish paper.'); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-7xl space-y-6 pb-12">
    <header className="rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-slate-900 p-6 sm:p-8 text-white shadow-lg">
      <div className="flex items-center gap-3"><div className="rounded-2xl bg-white/10 p-3"><BookOpen className="h-7 w-7 text-amber-300" /></div>
        <div><p className="text-xs font-bold uppercase tracking-[.22em] text-amber-300">ISS Assessment Suite</p><h1 className="mt-1 text-2xl sm:text-3xl font-bold">Written & Paper Examinations</h1></div>
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-6 text-blue-100">Create one examination for online written attempts, printed papers, or both. Drafts remain private until published.</p>
    </header>

    {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex gap-2"><CheckCircle2 className="h-5 w-5 shrink-0"/>{notice}</div>}
    {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex gap-2"><AlertCircle className="h-5 w-5 shrink-0"/>{error}</div>}

    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[360px_1fr]">
      <aside className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Create a new paper</h2>
          <form onSubmit={createExam} className="mt-4 space-y-3">
            <label className="block text-xs font-semibold text-slate-600">Examination title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" placeholder="e.g. Biology Midterm Examination"/></label>
            <label className="block text-xs font-semibold text-slate-600">Subject<input required value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" placeholder="Biology"/></label>
            <label className="block text-xs font-semibold text-slate-600">Academic program<select required value={form.programId} onChange={e=>void handleProgramChange(e.target.value)} disabled={programsLoading} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm disabled:bg-slate-100"><option value="">{programsLoading?'Loading programs...':programs.length?'Select a program':'No programs assigned / available'}</option>{programs.map(program=><option key={program.id} value={program.id}>{program.title}</option>)}</select>{!programsLoading && programs.length===0 && <span className="mt-1 block text-[11px] font-normal text-amber-700">No active programs are assigned to this account. Ask an administrator to assign a program to the teacher.</span>}</label>
            <label className="block text-xs font-semibold text-slate-600">Batch / audience<select required value={form.batchId} disabled={!form.programId || batchesLoading} onChange={e=>{const batch=batches.find(item=>item.id===e.target.value);setForm({...form,batchId:e.target.value,batchName:e.target.value==='ALL'?`All batches in ${programs.find(p=>p.id===form.programId)?.title||'selected program'}`:batch?.name||''})}} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm disabled:bg-slate-100"><option value="ALL">{batchesLoading?'Loading batches...':'All batches in this program'}</option>{batches.map(batch=><option key={batch.id} value={batch.id}>{batch.name}{batch.schedule?` · ${batch.schedule}`:''}</option>)}</select><span className="mt-1 block text-[11px] font-normal text-slate-500">Only active batches belonging to the selected program are shown.</span></label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-semibold text-slate-600">Total marks<input type="number" min="1" required value={form.totalMarks} onChange={e=>setForm({...form,totalMarks:Number(e.target.value)})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/></label>
              <label className="text-xs font-semibold text-slate-600">Duration (min)<input type="number" min="1" required value={form.durationMinutes} onChange={e=>setForm({...form,durationMinutes:Number(e.target.value)})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/></label>
            </div>
            <label className="block text-xs font-semibold text-slate-600">Student examination mode<select value={form.deliveryMode} onChange={e=>setForm({...form,deliveryMode:e.target.value as PaperDeliveryMode})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"><option value="BOTH">Online + Printed</option><option value="ONLINE">Online only</option><option value="PRINTED">Printed only</option></select></label>
            <p className="rounded-lg bg-blue-50 p-3 text-xs font-medium text-blue-900">Every submitted paper is reviewed and must be approved by a teacher or administrator before the result is published or another attempt is allowed.</p>
            <button disabled={busy || imageUploading || !form.programId} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>Create draft</button>
          </form>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Existing examinations</h2>
          {loading ? <div className="p-5 text-center"><Loader2 className="mx-auto animate-spin"/></div> : exams.length===0 ? <p className="py-5 text-sm text-slate-500">No paper examinations created yet.</p> : <div className="mt-3 space-y-2">{exams.map(exam=><button key={exam.id} onClick={()=>void openExam(exam)} className={`w-full rounded-xl border p-3 text-left transition ${selected?.id===exam.id?'border-blue-900 bg-blue-50':'border-slate-200 hover:border-blue-300'}`}><div className="font-semibold text-sm text-slate-900">{exam.title}</div><div className="mt-1 text-xs text-slate-500">{exam.subject} · {exam.totalMarks} marks</div><span className="mt-2 inline-block rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase">{exam.status}</span><div className="mt-2 text-xs font-semibold text-emerald-800">{publishedResultCounts[exam.id] || 0} published student result(s)</div></button>)}</div>}
        </section>
      </aside>

      <main className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {!selected ? <div className="flex min-h-80 flex-col items-center justify-center text-center"><FileText className="h-12 w-12 text-slate-300"/><h2 className="mt-4 text-lg font-bold text-slate-800">Your paper workspace</h2><p className="mt-2 max-w-md text-sm text-slate-500">Create a draft or select an existing examination to build its question paper.</p></div> :
          <><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-800">{selected.subject}</p><h2 className="mt-1 text-xl font-bold text-slate-950">{selected.title}</h2><p className="mt-1 text-sm text-slate-500">{selected.totalMarks} total marks · {selected.durationMinutes} minutes · {selected.deliveryMode}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{selected.status}</span></div>
          {selected.status==='DRAFT' ? <>
            <div className="mt-6 rounded-xl bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-slate-900">Question builder</h3><div className={`text-sm font-bold ${remainingMarks<0?'text-red-600':remainingMarks===0?'text-emerald-700':'text-amber-700'}`}>{allocatedMarks} / {selected.totalMarks} marks allocated</div></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-800" style={{width:`${Math.min(100,allocatedMarks/selected.totalMarks*100)}%`}}/></div></div>
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <label className="text-xs font-semibold text-slate-600">Question type<select value={question.type} onChange={e=>setQuestion({...question,type:e.target.value as PaperQuestionType,options:e.target.value==='MCQ'?['','','','']:undefined,correctOptionIndex:e.target.value==='MCQ'?0:undefined,parts:e.target.value==='STRUCTURED'?[{id:'a',label:'(a)',prompt:'',marks:2,answerLines:3},{id:'b',label:'(b)',prompt:'',marks:3,answerLines:3}]:undefined})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"><option value="MCQ">Multiple choice</option><option value="SHORT_ANSWER">Short written answer</option><option value="LONG_ANSWER">Long written answer</option><option value="STRUCTURED">Structured question</option><option value="IMAGE_RESPONSE">Image-based response</option><option value="DIAGRAM_LABEL">Diagram labelling</option><option value="DRAWING">Drawing / labelled diagram</option></select></label>
              <label className="text-xs font-semibold text-slate-600">Marks<input type="number" min="0.5" step="0.5" value={question.marks} onChange={e=>setQuestion({...question,marks:Number(e.target.value)})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/></label>
            </div>
            <label className="mt-3 block text-xs font-semibold text-slate-600">Question / instructions<textarea rows={4} value={question.prompt} onChange={e=>setQuestion({...question,prompt:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" placeholder="Write the complete question here..."/></label>
            {question.type==='IMAGE_RESPONSE' && <section className="mt-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <label className="block text-xs font-bold text-slate-700">Upload question image <input type="file" accept="image/jpeg,image/png,image/webp" disabled={imageUploading} onChange={e=>{void uploadQuestionImage(e.target.files?.[0]);e.currentTarget.value='';}} className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"/></label>
              <p className="mt-1 text-[11px] text-slate-500">Upload a clear JPG, PNG or WEBP image (maximum 8 MB). It will be stored privately and shown only to eligible students and authorized examination staff.</p>
              {imageUploading && <div className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-blue-800" style={{width:`${imageUploadProgress}%`}}/></div><p className="mt-1 text-xs text-slate-600">Uploading image… {imageUploadProgress}%</p></div>}
              {question.imageUrl && <img src={question.imageUrl} alt="Question image preview" className="mt-3 max-h-72 w-full rounded-lg border border-slate-200 bg-white object-contain"/>}
              {question.imageAsset && <p className="mt-2 text-xs font-semibold text-emerald-700">✓ {question.imageAsset.originalName} uploaded securely</p>}
            </section>}
            {['DIAGRAM_LABEL','DRAWING'].includes(question.type) && <label className="mt-3 block text-xs font-semibold text-slate-600">Reference diagram image URL<input type="url" value={question.imageUrl||''} onChange={e=>setQuestion({...question,imageUrl:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm" placeholder="https://..."/><span className="mt-1 block text-[11px] font-normal text-slate-500">Use an accessible image URL. The image is included in the student view and printable PDF.</span></label>}
            {question.type==='STRUCTURED' && <div className="mt-3 space-y-2"><p className="text-xs font-bold text-slate-700">Structured sub-questions (marks must add up to parent question)</p>{(question.parts||[]).map((part,i)=><div key={part.id} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[1fr_90px_90px]"><label className="text-xs font-semibold text-slate-600">{part.label}<input value={part.prompt} onChange={e=>setQuestion({...question,parts:(question.parts||[]).map((v,j)=>j===i?{...v,prompt:e.target.value}:v)})} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm" placeholder="Sub-question prompt"/></label><label className="text-xs font-semibold text-slate-600">Marks<input type="number" min="0.5" step="0.5" value={part.marks} onChange={e=>setQuestion({...question,parts:(question.parts||[]).map((v,j)=>j===i?{...v,marks:Number(e.target.value)}:v)})} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"/></label><label className="text-xs font-semibold text-slate-600">Answer lines<input type="number" min="1" max="50" value={part.answerLines||3} onChange={e=>setQuestion({...question,parts:(question.parts||[]).map((v,j)=>j===i?{...v,answerLines:Number(e.target.value)}:v)})} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"/></label></div>)}<p className="text-xs text-slate-500">Sub-question marks: {(question.parts||[]).reduce((sum,p)=>sum+p.marks,0)} / {question.marks}</p></div>}
            {question.type==='MCQ' && <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{(question.options||[]).map((option,i)=><label key={i} className="text-xs font-semibold text-slate-600">Option {String.fromCharCode(65+i)}<div className="mt-1 flex gap-2"><input value={option} onChange={e=>setQuestion({...question,options:(question.options||[]).map((v,j)=>j===i?e.target.value:v)})} className="min-w-0 flex-1 rounded-xl border border-slate-300 p-2.5 text-sm"/><input type="radio" name="correct" checked={question.correctOptionIndex===i} onChange={()=>setQuestion({...question,correctOptionIndex:i})} aria-label="Correct answer"/></div></label>)}</div>}
            {['SHORT_ANSWER','LONG_ANSWER','IMAGE_RESPONSE','DIAGRAM_LABEL','DRAWING','STRUCTURED'].includes(question.type) && <label className="mt-3 block max-w-xs text-xs font-semibold text-slate-600">Suggested answer lines<input type="number" min="1" max="100" value={question.answerLines||8} onChange={e=>setQuestion({...question,answerLines:Number(e.target.value)})} className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"/></label>}
            <button disabled={imageUploading} onClick={addQuestion} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white"><Plus className="h-4 w-4"/>Add question</button>
            <div className="mt-6 space-y-2">{questions.map((q,i)=><div key={q.id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3"><span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-bold text-blue-900">Q{i+1}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{q.prompt}</p><p className="mt-1 text-xs text-slate-500">{q.type.replaceAll('_',' ')} · {q.marks} marks</p></div><button onClick={()=>setQuestions(prev=>prev.filter(x=>x.id!==q.id).map((x,j)=>({...x,order:j+1})))} className="text-xs font-bold text-red-600">Remove</button></div>)}</div>
            <div className="mt-6 flex flex-col gap-2 border-t border-slate-200 pt-5 sm:flex-row"><button disabled={busy||imageUploading||remainingMarks!==0||questions.length===0} onClick={()=>void saveDraft()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-blue-900 px-4 py-3 text-sm font-bold text-blue-950 disabled:opacity-40"><Save className="h-4 w-4"/>Save draft</button><button disabled={busy||remainingMarks!==0||questions.length===0} onClick={()=>void (async()=>{const saved=await saveDraft(); if(saved) await publish();})()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-40"><Send className="h-4 w-4"/>Publish examination</button></div>
          </> : <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><CheckCircle2 className="h-8 w-8 text-emerald-700"/><h3 className="mt-2 font-bold text-emerald-950">Published paper · Version {selected.publishedVersion}</h3><p className="mt-1 text-sm text-emerald-800">This published snapshot is locked. Future edits to the draft question bank will not change this version.</p><button disabled={busy} onClick={()=>void downloadPublishedPaper()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"><FileText className="h-4 w-4"/>Download / Print Question Paper PDF</button><button onClick={()=>navigate(userData?.role==='teacher'? `/teacher/paper-exams/${selected.id}/marking` : `/admin/paper-exams/${selected.id}/marking`)} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-blue-900 px-4 py-3 text-sm font-bold text-blue-950"><FileText className="h-4 w-4"/>Review student submissions</button></div>}
          </>}
      </main>
    </div>
  </div>;
}
