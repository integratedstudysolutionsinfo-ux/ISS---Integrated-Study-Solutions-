import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Sparkles, 
  Clock, 
  Plus,
  Trash2,
  List,
  Edit2,
  BookOpen,
  Key,
  Award,
  ShieldCheck,
  Timer
} from 'lucide-react';
import { CbtTest, CbtQuestion, fetchCbtQuestions, updateCbtTestAndQuestions } from '../../services/testService';
import { getCoachingPrograms, getAllBatches } from '../../services/programService';
import { CoachingProgram, ProgramBatch } from '../../types';
import TestCountdownTimer from '../common/TestCountdownTimer';

interface EditTestModalProps {
  isOpen: boolean;
  test: CbtTest | null;
  onClose: () => void;
  onSuccess: () => void;
}

const AVAILABLE_SUBJECTS = [
  'Mathematics',
  'Biology',
  'Physics',
  'Chemistry',
  'English',
  'Intelligence & Reasoning',
  'General Science',
  'Urdu & Islamic Studies'
];

export default function EditTestModal({
  isOpen,
  test,
  onClose,
  onSuccess
}: EditTestModalProps) {
  const [activeTab, setActiveTab] = useState<'meta' | 'questions'>('meta');

  // Basic Details Form State
  const [title, setTitle] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathematics']);
  const [programId, setProgramId] = useState('');
  const [programTitle, setProgramTitle] = useState('');
  const [batchId, setBatchId] = useState('');
  const [batchName, setBatchName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [testDate, setTestDate] = useState('');
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');

  // Scholarship Test Extension States
  const [isScholarshipTest, setIsScholarshipTest] = useState(false);
  const [scholarshipAccessKey, setScholarshipAccessKey] = useState('');
  const [passingPercentage, setPassingPercentage] = useState(50);
  const [testTime, setTestTime] = useState('10:00 AM PKT');
  const [reportingTime, setReportingTime] = useState('09:15 AM PKT');
  const [examVenue, setExamVenue] = useState('ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda');
  const [examMode, setExamMode] = useState<'ONLINE_CBT' | 'ON_CAMPUS' | 'HYBRID'>('ONLINE_CBT');
  const [registrationDeadline, setRegistrationDeadline] = useState('');

  // Scheduling & Live Countdown States
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledStartDate, setScheduledStartDate] = useState('');
  const [scheduledStartTime, setScheduledStartTime] = useState('10:00');
  const [autoUnlockOnStart, setAutoUnlockOnStart] = useState(true);

  // Questions State
  const [questions, setQuestions] = useState<CbtQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Bulk Edit Text State
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Dropdowns
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !test) return;
    const targetTest = test;

    async function initData() {
      try {
        setLoadingMeta(true);
        setErrorMsg('');

        // Populate test basic fields
        setTitle(targetTest.title || '');
        const subs = targetTest.subjects && targetTest.subjects.length > 0 
          ? targetTest.subjects 
          : (targetTest.subject ? targetTest.subject.split(',').map(s => s.trim()).filter(Boolean) : ['Mathematics']);
        setSelectedSubjects(subs);
        setProgramId(targetTest.programId || '');
        setProgramTitle(targetTest.programTitle || '');
        setBatchId(targetTest.batchId || '');
        setBatchName(targetTest.batchName || '');
        setDurationMinutes(targetTest.durationMinutes || 60);
        setMarksPerQuestion(targetTest.marksPerQuestion || 1);
        setTestDate(targetTest.testDate || new Date().toISOString().split('T')[0]);
        setStatus(targetTest.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED');
        setIsScholarshipTest(targetTest.isScholarshipTest || false);
        setScholarshipAccessKey(targetTest.scholarshipAccessKey || '');
        setPassingPercentage(targetTest.passingPercentage !== undefined ? targetTest.passingPercentage : 50);
        setTestTime(targetTest.testTime || '10:00 AM PKT');
        setReportingTime(targetTest.reportingTime || '09:15 AM PKT');
        setExamVenue(targetTest.examVenue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda');
        setExamMode(targetTest.examMode || 'ONLINE_CBT');
        setRegistrationDeadline(targetTest.registrationDeadline || '');

        // Populate scheduling & countdown
        setIsScheduled(targetTest.isScheduled || false);
        if (targetTest.scheduledStartDateTime) {
          const dt = new Date(targetTest.scheduledStartDateTime);
          if (!isNaN(dt.getTime())) {
            setScheduledStartDate(dt.toISOString().split('T')[0]);
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            setScheduledStartTime(`${hh}:${mm}`);
          } else {
            setScheduledStartDate(targetTest.testDate || new Date().toISOString().split('T')[0]);
            setScheduledStartTime('10:00');
          }
        } else {
          setScheduledStartDate(targetTest.testDate || new Date().toISOString().split('T')[0]);
          setScheduledStartTime('10:00');
        }
        setAutoUnlockOnStart(targetTest.autoUnlockOnStart !== false);

        // Fetch programs & batches dropdowns
        const [progs, bts] = await Promise.all([
          getCoachingPrograms(undefined, 'all'),
          getAllBatches()
        ]);
        setPrograms(progs);
        setBatches(bts);

        // Fetch questions for this test
        setLoadingQuestions(true);
        const fetchedQs = await fetchCbtQuestions(targetTest.id, true);
        setQuestions(fetchedQs);

        // Prepare bulk text
        const bulkLines = fetchedQs.map(q => {
          const opts = q.options || [];
          const keyLetter = String.fromCharCode(65 + (q.correctOptionIndex || 0));
          return `${q.questionText} | ${opts[0] || ''} | ${opts[1] || ''} | ${opts[2] || ''} | ${opts[3] || ''} | ${opts[4] || ''} | ${keyLetter} | ${q.explanation || ''}`;
        }).join('\n');
        setBulkText(bulkLines);

      } catch (err) {
        console.error('Error initializing edit modal:', err);
        setErrorMsg('Failed to load test details.');
      } finally {
        setLoadingMeta(false);
        setLoadingQuestions(false);
      }
    }

    initData();
  }, [isOpen, test]);

  if (!isOpen || !test) return null;

  const toggleSubject = (sub: string) => {
    setSelectedSubjects(prev => {
      if (prev.includes(sub)) {
        if (prev.length === 1) return prev;
        return prev.filter(s => s !== sub);
      } else {
        return [...prev, sub];
      }
    });
  };

  const handleAddQuestion = () => {
    const newQ: CbtQuestion = {
      questionText: `New Question ${questions.length + 1}`,
      options: ['Option A', 'Option B', 'Option C', 'Option D', ''],
      correctOptionIndex: 0,
      explanation: '',
      order: questions.length + 1
    };
    setQuestions(prev => [...prev, newQ]);
  };

  const handleQuestionChange = (index: number, field: keyof CbtQuestion, value: any) => {
    setQuestions(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    setQuestions(prev => {
      const copy = [...prev];
      const opts = [...(copy[qIndex].options || [])];
      opts[optIndex] = value;
      copy[qIndex] = { ...copy[qIndex], options: opts };
      return copy;
    });
  };

  const handleDeleteQuestion = (qIndex: number) => {
    setQuestions(prev => prev.filter((_, idx) => idx !== qIndex));
  };

  const applyBulkTextToQuestions = () => {
    if (!bulkText.trim()) return;
    const lines = bulkText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, E: 4 };

    const parsed: CbtQuestion[] = [];
    lines.forEach((line, idx) => {
      const segs = line.split('|').map(s => s.trim());
      if (segs.length >= 7) {
        const qText = segs[0];
        const opts = [segs[1], segs[2], segs[3], segs[4], segs[5] || ''];
        const keyRaw = (segs[6] || 'A').toUpperCase();
        const correctIdx = letterMap[keyRaw] !== undefined ? letterMap[keyRaw] : 0;
        const exp = segs[7] || '';
        parsed.push({
          questionText: qText,
          options: opts,
          correctOptionIndex: correctIdx,
          explanation: exp,
          order: idx + 1
        });
      }
    });

    if (parsed.length > 0) {
      setQuestions(parsed);
      setShowBulkEdit(false);
    } else {
      alert('Could not parse pipe-delimited text. Make sure format is: Question | OptA | OptB | OptC | OptD | OptE | CorrectKey | Explanation');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorMsg('Please enter a valid examination title.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      const progObj = programs.find(p => p.id === programId);
      const batchObj = batches.find(b => b.id === batchId);

      let scheduledStartDateTime: string | undefined = undefined;
      if (isScheduled && scheduledStartDate && scheduledStartTime) {
        scheduledStartDateTime = `${scheduledStartDate}T${scheduledStartTime}:00`;
      }

      const computedTotalMarks = questions.length * (Number(marksPerQuestion) || 1);

      const updatedPayload: Partial<CbtTest> = {
        title,
        subject: selectedSubjects.join(', '),
        subjects: selectedSubjects,
        programId,
        programTitle: progObj?.title || programTitle || 'Coaching Program',
        batchId,
        batchName: batchObj?.name || batchName || 'All Batches',
        durationMinutes: Number(durationMinutes) || 60,
        marksPerQuestion: Number(marksPerQuestion) || 1,
        totalMarks: computedTotalMarks > 0 ? computedTotalMarks : test.totalMarks,
        testDate: scheduledStartDate || testDate,
        status,
        questionCount: questions.length,
        // Scholarship attributes
        isScholarshipTest,
        scholarshipAccessKey: isScholarshipTest ? (scholarshipAccessKey.trim().toUpperCase() || 'ISS-SCHOLAR') : '',
        passingPercentage: isScholarshipTest ? (Number(passingPercentage) || 50) : 50,
        testTime: isScholarshipTest ? testTime.trim() : undefined,
        reportingTime: isScholarshipTest ? reportingTime.trim() : undefined,
        examVenue: isScholarshipTest ? examVenue.trim() : undefined,
        examMode: isScholarshipTest ? examMode : undefined,
        registrationDeadline: isScholarshipTest ? registrationDeadline.trim() : undefined,
        // Scheduling & Countdown attributes
        isScheduled,
        scheduledStartDateTime: isScheduled ? scheduledStartDateTime : undefined,
        autoUnlockOnStart
      };

      await updateCbtTestAndQuestions(test.id, updatedPayload, questions);

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Error saving test edits:', err);
      setErrorMsg(err.message || 'Failed to update test details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Edit2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-serif font-bold text-white leading-snug">Edit Examination &amp; Question Bank</h2>
              <p className="text-xs text-blue-200 mt-0.5">Test ID: {test.id}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-6 text-xs font-bold shrink-0">
          <button
            onClick={() => setActiveTab('meta')}
            className={`py-3.5 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'meta'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>1. Exam Details &amp; Configuration</span>
          </button>

          <button
            onClick={() => setActiveTab('questions')}
            className={`py-3.5 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'questions'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <List className="w-4 h-4" />
            <span>2. Question Bank ({questions.length} MCQs)</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'meta' ? (
            <div className="space-y-6">
              {/* Exam Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Examination Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Cadet College Grand Mock 01 (Math & Intelligence)"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-sm font-medium focus:ring-2 focus:ring-blue-900 focus:border-blue-900 outline-none"
                />
              </div>

              {/* Subject Tag Selection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Subject Tags (Select all applicable)
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_SUBJECTS.map(sub => {
                    const isSelected = selectedSubjects.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubject(sub)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-900 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {sub} {isSelected && '✓'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Program & Batch Dropdowns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Coaching Program
                  </label>
                  <select
                    value={programId}
                    onChange={e => setProgramId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-blue-900 outline-none bg-white"
                  >
                    {programs.map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Assigned Student Batch
                  </label>
                  <select
                    value={batchId}
                    onChange={e => setBatchId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-blue-900 outline-none bg-white"
                  >
                    <option value="">All Batches (Global)</option>
                    {batches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Duration, Marks, Date, Status */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Duration (Mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={durationMinutes}
                    onChange={e => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-blue-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Marks / Question
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={marksPerQuestion}
                    onChange={e => setMarksPerQuestion(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-blue-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Test Date
                  </label>
                  <input
                    type="date"
                    value={testDate}
                    onChange={e => setTestDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-blue-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Visibility Status
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 text-xs font-bold focus:ring-2 focus:ring-blue-900 outline-none bg-white"
                  >
                    <option value="PUBLISHED">Live (Published)</option>
                    <option value="DRAFT">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              {/* Scholarship Test Configuration Card */}
              <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-700 shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        Publish for Scholarship Tests
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                          Public Portal
                        </span>
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Students can take this test without sign-in using their Name, Father Name, CNIC, and an Access Key.
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                    <input
                      type="checkbox"
                      checked={isScholarshipTest}
                      onChange={e => {
                        const val = e.target.checked;
                        setIsScholarshipTest(val);
                        if (val && !scholarshipAccessKey) {
                          setScholarshipAccessKey(`ISS-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`);
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                {isScholarshipTest && (
                  <div className="pt-3 border-t border-amber-200/70 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-150">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <Key className="w-3.5 h-3.5 text-amber-700" />
                        Scholarship Access Key (Required for Students)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={scholarshipAccessKey}
                          onChange={e => setScholarshipAccessKey(e.target.value.toUpperCase())}
                          placeholder="e.g. ISS-SCHOLAR-2026"
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-mono font-bold tracking-wider focus:ring-2 focus:ring-amber-500 outline-none uppercase bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setScholarshipAccessKey(`ISS-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`);
                          }}
                          className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
                          title="Generate Random Key"
                        >
                          Generate
                        </button>
                      </div>
                      <p className="text-[11px] text-amber-800/80 mt-1">Students will enter this exact key to unlock and start the exam.</p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                        Passing Percentage (%)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={passingPercentage}
                          onChange={e => setPassingPercentage(Math.max(1, Math.min(100, Number(e.target.value))))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-bold focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                        />
                        <span className="text-xs font-bold text-slate-600">%</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Students scoring at or above this percentage will be marked as <strong className="text-emerald-700">PASS</strong>.
                      </p>
                    </div>

                    {/* Announcement: Date & Time Details */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Test Start Time (Announced)
                      </label>
                      <input
                        type="text"
                        value={testTime}
                        onChange={e => setTestTime(e.target.value)}
                        placeholder="e.g. 10:00 AM PKT"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Mandatory Reporting Time
                      </label>
                      <input
                        type="text"
                        value={reportingTime}
                        onChange={e => setReportingTime(e.target.value)}
                        placeholder="e.g. 09:15 AM PKT"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Examination Mode
                      </label>
                      <select
                        value={examMode}
                        onChange={e => setExamMode(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-bold focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      >
                        <option value="ONLINE_CBT">Online Computer-Based Testing (CBT)</option>
                        <option value="ON_CAMPUS">On-Campus Physical Exam</option>
                        <option value="HYBRID">Hybrid (Online CBT / On-Campus)</option>
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Designated Examination Venue / Portal Address
                      </label>
                      <input
                        type="text"
                        value={examVenue}
                        onChange={e => setExamVenue(e.target.value)}
                        placeholder="e.g. ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 text-slate-900 text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      />
                    </div>

                    {/* Dedicated Scheduling & Live Countdown Timer Card */}
                    <div className="md:col-span-2 pt-4 border-t border-amber-200/80 space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5">
                          <Timer className="w-5 h-5 text-amber-700 shrink-0" />
                          <div>
                            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                              Schedule Test &amp; Activate Live Countdown Timer
                            </h5>
                            <p className="text-[11px] text-slate-600">
                              Displays live countdown clock on test cards and candidate gatekeeper. Auto-unlocks exam when zero is reached.
                            </p>
                          </div>
                        </div>

                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={isScheduled}
                            onChange={e => setIsScheduled(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                        </label>
                      </div>

                      {isScheduled && (
                        <div className="p-4 bg-white rounded-2xl border border-amber-300 space-y-3.5 animate-in fade-in duration-150">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Scheduled Start Date
                              </label>
                              <input
                                type="date"
                                value={scheduledStartDate}
                                onChange={e => setScheduledStartDate(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 outline-none focus:ring-2 focus:ring-amber-500"
                              />
                            </div>

                            <div>
                              <label className="block font-bold text-slate-700 mb-1">
                                Scheduled Start Time (24h)
                              </label>
                              <input
                                type="time"
                                value={scheduledStartTime}
                                onChange={e => setScheduledStartTime(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 font-mono outline-none focus:ring-2 focus:ring-amber-500"
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-slate-100">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={autoUnlockOnStart}
                                onChange={e => setAutoUnlockOnStart(e.target.checked)}
                                className="rounded text-amber-600 focus:ring-amber-500"
                              />
                              <span>Automatically unlock "Start Scholarship Test" button when countdown reaches 00:00:00</span>
                            </label>
                          </div>

                          {scheduledStartDate && scheduledStartTime && (
                            <div className="mt-2 pt-2 border-t border-slate-100">
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Live Timer Preview:</div>
                              <TestCountdownTimer 
                                targetDateTime={`${scheduledStartDate}T${scheduledStartTime}:00`}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Questions Tab */
            <div className="space-y-6">
              <div className="flex items-center justify-between bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">MCQ Question List ({questions.length} Questions)</h3>
                  <p className="text-xs text-slate-500">Edit individual questions or paste pipe-delimited text in bulk.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkEdit(!showBulkEdit)}
                    className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    {showBulkEdit ? 'Switch to Form View' : 'Bulk Pipe-Text Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-3 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>
              </div>

              {showBulkEdit ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Format: <code>Question Stem | Option A | Option B | Option C | Option D | Option E | CorrectKey (A/B/C/D/E) | Explanation</code>
                  </p>
                  <textarea
                    rows={10}
                    value={bulkText}
                    onChange={e => setBulkText(e.target.value)}
                    className="w-full p-4 font-mono text-xs text-slate-900 bg-slate-900 text-emerald-400 rounded-2xl border border-slate-800 focus:ring-2 focus:ring-blue-900 outline-none leading-relaxed"
                  />
                  <button
                    type="button"
                    onClick={applyBulkTextToQuestions}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Parse &amp; Update Question List
                  </button>
                </div>
              ) : (
                <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
                  {loadingQuestions ? (
                    <div className="flex justify-center items-center py-12">
                      <Loader2 className="w-6 h-6 text-blue-900 animate-spin" />
                    </div>
                  ) : questions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-center py-8">No questions added yet. Click "Add Question" above.</p>
                  ) : (
                    questions.map((q, qIdx) => (
                      <div key={qIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3 relative group">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-md">
                            Q{qIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(qIdx)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Remove Question"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Question Stem</label>
                          <input
                            type="text"
                            value={q.questionText}
                            onChange={e => handleQuestionChange(qIdx, 'questionText', e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 bg-white"
                          />
                        </div>

                        {/* Options A-D */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {['A', 'B', 'C', 'D'].map((letter, optIdx) => (
                            <div key={letter} className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-500 w-4">{letter}.</span>
                              <input
                                type="text"
                                value={(q.options && q.options[optIdx]) || ''}
                                onChange={e => handleOptionChange(qIdx, optIdx, e.target.value)}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
                              />
                            </div>
                          ))}
                        </div>

                        {/* Correct Key & Explanation */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Correct Answer</label>
                            <select
                              value={q.correctOptionIndex}
                              onChange={e => handleQuestionChange(qIdx, 'correctOptionIndex', Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-900 bg-white"
                            >
                              <option value={0}>Option A</option>
                              <option value={1}>Option B</option>
                              <option value={2}>Option C</option>
                              <option value={3}>Option D</option>
                              <option value={4}>Option E</option>
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Explanation</label>
                            <input
                              type="text"
                              value={q.explanation || ''}
                              onChange={e => handleQuestionChange(qIdx, 'explanation', e.target.value)}
                              placeholder="Step-by-step solution..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-amber-400" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
