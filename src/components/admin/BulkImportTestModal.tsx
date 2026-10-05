import React, { useState, useEffect } from 'react';
import { 
  X, 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Sparkles, 
  Clock, 
  HelpCircle,
  Award,
  Check,
  Key,
  ShieldCheck
} from 'lucide-react';
import { createTestWithBulkQuestions, CbtQuestion } from '../../services/testService';
import { getCoachingPrograms, getAllBatches } from '../../services/programService';
import { CoachingProgram, ProgramBatch } from '../../types';

interface BulkImportTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (testId: string) => void;
  creatorUid: string;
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

const SAMPLE_PIPE_TEMPLATE = `What is the capital of Pakistan? | Karachi | Lahore | Islamabad | Peshawar | None of the above | C | Islamabad became the official capital in 1967.
If 3x + 15 = 45, what is the value of x? | 5 | 10 | 15 | 20 | 25 | B | 3x = 30, so x = 10.
Which gas is most abundant in the Earth's atmosphere? | Oxygen | Nitrogen | Carbon Dioxide | Argon | | B | Nitrogen makes up approximately 78% of the Earth's atmosphere.
What is the antonym of 'Meticulous'? | Careless | Thorough | Detailed | Accurate | | A | Meticulous means extremely careful and precise; careless is its direct opposite.
What is the chemical symbol for Gold? | Ag | Fe | Au | Pb | Cu | C | Au comes from the Latin word for gold, 'Aurum'.`;

const LETTER_INDEX_MAP: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4
};

export default function BulkImportTestModal({
  isOpen,
  onClose,
  onSuccess,
  creatorUid
}: BulkImportTestModalProps) {
  // Test Details
  const [title, setTitle] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathematics']);
  const [programId, setProgramId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT'>('PUBLISHED');

  // Scholarship Test States
  const [isScholarshipTest, setIsScholarshipTest] = useState(false);
  const [scholarshipAccessKey, setScholarshipAccessKey] = useState('');
  const [passingPercentage, setPassingPercentage] = useState(50);
  
  // Pipe-delimited Text Input - initialized completely empty
  const [textInput, setTextInput] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState<CbtQuestion[]>([]);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);

  // Programs & Batches
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function loadMeta() {
      try {
        setLoadingInitial(true);
        const [progs, bts] = await Promise.all([
          getCoachingPrograms(undefined, 'all'),
          getAllBatches()
        ]);
        setPrograms(progs);
        setBatches(bts);
        if (progs.length > 0) setProgramId(progs[0].id);
        if (bts.length > 0) setBatchId(bts[0].id);
      } catch (err) {
        console.error('Error loading test metadata:', err);
      } finally {
        setLoadingInitial(false);
      }
    }
    if (isOpen) {
      loadMeta();
      // Ensure textInput remains empty unless loaded by user
      setTextInput('');
    }
  }, [isOpen]);

  // Toggle multi-select subjects
  const toggleSubject = (sub: string) => {
    setSelectedSubjects(prev => {
      if (prev.includes(sub)) {
        if (prev.length === 1) return prev; // Keep at least one subject
        return prev.filter(s => s !== sub);
      } else {
        return [...prev, sub];
      }
    });
  };

  // Robust Pipe-Delimited Parser
  useEffect(() => {
    if (!textInput.trim()) {
      setParsedQuestions([]);
      setParseWarnings([]);
      return;
    }

    const lines = textInput.split(/\r?\n/);
    const validQuestions: CbtQuestion[] = [];
    const warnings: string[] = [];

    lines.forEach((rawLine, index) => {
      const lineNumber = index + 1;
      const line = rawLine.trim();

      // Ignore empty lines
      if (!line) return;

      // Split by pipe character (|) and trim whitespace from each segment
      const segments = line.split('|').map(s => s.trim());

      // Must have at least 8 segments
      if (segments.length < 8) {
        warnings.push(`Line ${lineNumber} has ${segments.length} column(s) instead of 8. Line was skipped.`);
        return;
      }

      // Segment 0: Question Text
      const questionText = segments[0];
      if (!questionText) {
        warnings.push(`Line ${lineNumber} is missing Question Text and was skipped.`);
        return;
      }

      // Segments 1 to 5 = Options (A, B, C, D, E)
      // If Option E (segments[5]) is blank, do not include it in the array
      const options: string[] = [];
      for (let optIdx = 1; optIdx <= 5; optIdx++) {
        const opt = segments[optIdx];
        if (optIdx === 5 && !opt) {
          continue; // Skip empty 5th option
        }
        if (opt) {
          options.push(opt);
        }
      }

      if (options.length < 2) {
        warnings.push(`Line ${lineNumber} must have at least 2 non-empty options. Line was skipped.`);
        return;
      }

      // Segment 6 = Correct Answer (A, B, C, D, or E)
      const correctLetter = (segments[6] || '').toUpperCase();
      const correctIndex = LETTER_INDEX_MAP[correctLetter];

      if (correctIndex === undefined || correctIndex >= options.length) {
        warnings.push(
          `Line ${lineNumber} has invalid correct answer "${segments[6]}". Must be between A and ${String.fromCharCode(65 + options.length - 1)}. Line was skipped.`
        );
        return;
      }

      // Segment 7 = Explanation
      const explanation = segments[7] || '';

      validQuestions.push({
        questionText,
        options,
        correctOptionIndex: correctIndex,
        explanation,
        order: validQuestions.length + 1
      });
    });

    setParsedQuestions(validQuestions);
    setParseWarnings(warnings);
  }, [textInput]);

  if (!isOpen) return null;

  const selectedProgram = programs.find(p => p.id === programId);
  const selectedBatch = batches.find(b => b.id === batchId);
  const calculatedTotalMarks = parsedQuestions.length * marksPerQuestion;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedQuestions.length === 0) {
      alert('Please provide valid text containing at least one question in pipe-delimited format.');
      return;
    }

    if (selectedSubjects.length === 0) {
      alert('Please select at least one academic subject.');
      return;
    }

    setIsSubmitting(true);
    try {
      const subjectString = selectedSubjects.join(', ');

      const testId = await createTestWithBulkQuestions(
        {
          title: title.trim() || `${subjectString} Comprehensive Mock Exam`,
          subject: subjectString,
          subjects: selectedSubjects,
          marksPerQuestion: Number(marksPerQuestion) || 1,
          totalMarks: calculatedTotalMarks,
          programId,
          programTitle: selectedProgram?.title || 'Academic Coaching',
          batchId,
          batchName: selectedBatch?.name || 'All Batches',
          testDate,
          durationMinutes: Number(durationMinutes) || 60,
          createdBy: creatorUid || 'staff-admin',
          status,
          isScholarshipTest,
          scholarshipAccessKey: isScholarshipTest ? (scholarshipAccessKey.trim().toUpperCase() || 'ISS-SCHOLAR') : '',
          passingPercentage: isScholarshipTest ? (Number(passingPercentage) || 50) : 50,
        },
        parsedQuestions
      );

      onSuccess(testId);
      onClose();
    } catch (err: any) {
      console.error('Error creating bulk test:', err);
      alert(`Failed to create test: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6 my-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Upload className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 font-serif">
                Bulk Import Questions (Pipe-Delimited Format)
              </h3>
              <p className="text-xs text-slate-500">
                Configure test properties and paste questions in simple pipe-separated lines.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Test Meta Inputs */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Test Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Cadet College Grand Mock 01 (Math, Intelligence & English)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            {/* Multi-Select Subjects */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Academic Subject(s) <span className="text-red-500">*</span>
                </label>
                <span className="text-[11px] font-bold text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {selectedSubjects.length} Subject{selectedSubjects.length > 1 ? 's' : ''} Selected
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-2">
                Click any subject below to select multiple subjects for combined entrance exams (e.g., MDCAT / Cadet mock).
              </p>
              <div className="flex flex-wrap gap-2 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
                {AVAILABLE_SUBJECTS.map((sub) => {
                  const isChecked = selectedSubjects.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => toggleSubject(sub)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-blue-900 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 text-amber-400 stroke-[3]" />}
                      <span>{sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Program, Batch, Duration, Marks per Question, Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Enrolled Program
                </label>
                <select
                  value={programId}
                  onChange={(e) => setProgramId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                >
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Designated Batch
                </label>
                <select
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Duration (Mins)
                </label>
                <input
                  type="number"
                  min="5"
                  max="300"
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                />
              </div>

              {/* Requirement 2: Marks per Question input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Marks per Question <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Test Scheduled Date
                </label>
                <input
                  type="date"
                  required
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Publish Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                >
                  <option value="PUBLISHED">Published (Live for Students)</option>
                  <option value="DRAFT">Draft (Hidden)</option>
                </select>
              </div>
            </div>

            {/* Scholarship Test Configuration Card */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-700 shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      Publish for Scholarship Tests
                      <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        Public Portal
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600">Students take this without sign-in using Name, Father Name, CNIC, and Access Key.</p>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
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
                  <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>

              {isScholarshipTest && (
                <div className="pt-2.5 border-t border-amber-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1">
                      <Key className="w-3 h-3 text-amber-700" />
                      Scholarship Access Key
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={scholarshipAccessKey}
                        onChange={e => setScholarshipAccessKey(e.target.value.toUpperCase())}
                        placeholder="e.g. ISS-SCHOLAR-2026"
                        className="flex-1 px-3 py-2 rounded-xl border border-amber-300 text-slate-900 text-xs font-mono font-bold uppercase bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setScholarshipAccessKey(`ISS-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`);
                        }}
                        className="px-2.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0"
                      >
                        Generate
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-amber-700" />
                      Passing Percentage (%)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={passingPercentage}
                        onChange={e => setPassingPercentage(Math.max(1, Math.min(100, Number(e.target.value))))}
                        className="w-full px-3 py-2 rounded-xl border border-amber-300 text-slate-900 text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <span className="text-xs font-bold text-slate-600">%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Pipe-Delimited Helper Box & Text Area */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                Question Data (Pipe-Delimited) <span className="text-red-500">*</span>
              </label>

              <button
                type="button"
                onClick={() => setTextInput(SAMPLE_PIPE_TEMPLATE)}
                className="inline-flex items-center gap-1.5 text-xs text-blue-900 font-bold hover:underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Load Sample Template</span>
              </button>
            </div>

            {/* Helper Box explaining the 8 columns */}
            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl text-xs space-y-1.5 text-blue-950 font-medium">
              <div className="flex items-center gap-1.5 font-bold text-[11px] text-blue-900 uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-blue-700" />
                <span>8 Column Format (Separated by | )</span>
              </div>
              <p className="font-mono text-[11px] bg-white p-2.5 rounded-xl border border-blue-200 text-slate-800 overflow-x-auto whitespace-nowrap shadow-2xs">
                Question | Option A | Option B | Option C | Option D | Option E | Correct (A-E) | Explanation
              </p>
              <p className="text-[11px] text-blue-800">
                Note: Leave <strong>Option E</strong> blank (e.g. <code className="bg-blue-100 px-1 rounded font-mono">| |</code>) if your question only has 4 choices (A to D).
              </p>
            </div>

            {/* Requirement 4: Empty by default with exact placeholder specified */}
            <textarea
              rows={9}
              required
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Please paste your questions in the exact formate specified above"
              className="w-full px-4 py-3 bg-slate-900 text-emerald-400 font-mono text-xs rounded-2xl border border-slate-800 focus:outline-none focus:border-amber-400 leading-relaxed shadow-inner"
            />

            {/* Parse Warnings list */}
            {parseWarnings.length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-xs text-amber-900">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Formatting Notices ({parseWarnings.length} skipped line{parseWarnings.length > 1 ? 's' : ''}):</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-800">
                  {parseWarnings.slice(0, 3).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {parseWarnings.length > 3 && (
                    <li className="italic">...and {parseWarnings.length - 3} more. Check column counts.</li>
                  )}
                </ul>
              </div>
            )}

            {/* Validation Banner & Total Marks Preview */}
            {parsedQuestions.length > 0 ? (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 font-semibold animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>{parsedQuestions.length}</strong> Valid Question{parsedQuestions.length > 1 ? 's' : ''} Parsed successfully.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full">
                    Total Marks: {calculatedTotalMarks} ({marksPerQuestion} mark{marksPerQuestion > 1 ? 's' : ''}/Q)
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors text-xs cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || parsedQuestions.length === 0}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all text-xs cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Importing Exam Questions...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-amber-400" />
                  <span>
                    Create Test ({parsedQuestions.length} MCQs • {calculatedTotalMarks} Marks)
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
