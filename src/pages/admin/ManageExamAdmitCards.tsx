import React, { useEffect, useState } from 'react';
import { 
  fetchInstitutionalExams, 
  fetchAdmitCardsForExam, 
  saveInstitutionalExam, 
  deleteInstitutionalExam, 
  generateAdmitCardsForExam, 
  updateAdmitCardWaiver, 
  toggleAdmitCardPublished, 
  bulkPublishAdmitCards,
  saveIndividualAdmitCard,
  InstitutionalExam, 
  InstitutionalAdmitCard, 
  ExamSubjectSchedule, 
  DEFAULT_EXAM_INSTRUCTIONS 
} from '../../services/examAdmitCardService';
import { downloadExamAdmitCardPdf } from '../../utils/examAdmitCardPdfGenerator';
import { 
  GraduationCap, 
  Ticket, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  Eye, 
  Download, 
  RefreshCw, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Search, 
  Filter, 
  ShieldCheck, 
  ShieldAlert, 
  Layers, 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  DollarSign, 
  Percent,
  FileText,
  Lock,
  Unlock,
  Loader2,
  ExternalLink
} from 'lucide-react';

export default function ManageExamAdmitCards() {
  const [exams, setExams] = useState<InstitutionalExam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [admitCards, setAdmitCards] = useState<InstitutionalAdmitCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ELIGIBLE' | 'LOCKED_FEES' | 'LOCKED_ATTENDANCE' | 'ADMIN_WAIVED'>('ALL');

  // Exam Session Modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Partial<InstitutionalExam> | null>(null);

  // Generate / Sync Modal
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [rollPrefix, setRollPrefix] = useState('ISS-MID-2026-');
  const [startSeq, setStartSeq] = useState(101);
  const [autoPublish, setAutoPublish] = useState(true);

  // Waiver Modal
  const [waiverModalCard, setWaiverModalCard] = useState<InstitutionalAdmitCard | null>(null);
  const [waiverReason, setWaiverReason] = useState('Director approved special exam clearance based on genuine medical / personal consideration.');

  // Individual Student Modal
  const [individualModalOpen, setIndividualModalOpen] = useState(false);
  const [indStudent, setIndStudent] = useState({
    studentName: '',
    fatherName: '',
    studentId: '',
    cnic: '',
    programName: 'Cadet College Wing',
    batchName: 'Batch 2026-27',
    rollNo: '',
    attendancePercentage: 85,
    feeBalance: 0
  });

  const handleSaveIndividualStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) {
      showNotify('error', 'Please select or create an examination session first.');
      return;
    }
    if (!indStudent.studentName.trim() || !indStudent.rollNo.trim()) {
      showNotify('error', 'Student Name and Roll Number are required.');
      return;
    }

    try {
      setProcessing(true);
      await saveIndividualAdmitCard(selectedExamId, indStudent);
      showNotify('success', `Admit card and roll number successfully created for ${indStudent.studentName}!`);
      setIndividualModalOpen(false);
      setIndStudent({
        studentName: '',
        fatherName: '',
        studentId: '',
        cnic: '',
        programName: 'Cadet College Wing',
        batchName: 'Batch 2026-27',
        rollNo: '',
        attendancePercentage: 85,
        feeBalance: 0
      });
      await loadCards(selectedExamId);
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to save individual student admit card.');
    } finally {
      setProcessing(false);
    }
  };

  // Notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showNotify = (type: 'success' | 'error', msg: string) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadExams = async () => {
    try {
      setLoading(true);
      const data = await fetchInstitutionalExams();
      setExams(data);
      if (data.length > 0 && !selectedExamId) {
        setSelectedExamId(data[0].id);
      }
    } catch (err) {
      console.error('Error loading exams:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCards = async (examId: string) => {
    if (!examId) return;
    try {
      setLoading(true);
      let data = await fetchAdmitCardsForExam(examId);
      if (data.length === 0) {
        try {
          await generateAdmitCardsForExam(examId, { autoPublish: true });
          data = await fetchAdmitCardsForExam(examId);
        } catch (genErr) {
          console.warn('Auto-generation notice:', genErr);
        }
      }
      setAdmitCards(data);
    } catch (err) {
      console.error('Error loading admit cards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  useEffect(() => {
    if (selectedExamId) {
      loadCards(selectedExamId);
      const curExam = exams.find(e => e.id === selectedExamId);
      if (curExam) {
        setRollPrefix(`ISS-${curExam.sessionTerm.toUpperCase().slice(0, 3)}-${new Date().getFullYear()}-`);
      }
    }
  }, [selectedExamId]);

  const currentExam = exams.find(e => e.id === selectedExamId);

  const handleOpenNewExam = () => {
    setEditingExam({
      title: 'Final Term Assessment 2026-27',
      sessionTerm: 'Final Term',
      academicYear: '2026-2027',
      targetPrograms: ['Cadet College Wing', 'Matric Science', 'F.Sc Pre-Medical'],
      targetBatches: ['All Batches'],
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
      reportingTime: '08:30 AM PKT',
      venue: 'ISS Main Academic Block, Yousaf Plaza, Mardan Road, Charsadda',
      minAttendanceThreshold: 75,
      requireFeeClearance: true,
      subjects: [
        { id: 'sub-1', subjectName: 'English & Composition', examDate: '2026-10-20', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
        { id: 'sub-2', subjectName: 'Mathematics / Intelligence', examDate: '2026-10-22', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall A', maxMarks: 100 },
        { id: 'sub-3', subjectName: 'General Science & Physics', examDate: '2026-10-24', startTime: '09:00 AM', endTime: '12:00 PM', roomNo: 'Hall B', maxMarks: 100 }
      ],
      instructions: [...DEFAULT_EXAM_INSTRUCTIONS],
      isPublished: true
    });
    setExamModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam || !editingExam.title?.trim()) {
      showNotify('error', 'Exam Title is required.');
      return;
    }

    try {
      setProcessing(true);
      const id = await saveInstitutionalExam(editingExam);
      showNotify('success', 'Institutional Exam session saved successfully!');
      setExamModalOpen(false);
      setEditingExam(null);
      await loadExams();
      setSelectedExamId(id);
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to save exam.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!window.confirm('Are you sure you want to delete this exam session and all its generated admit cards?')) return;
    try {
      setProcessing(true);
      await deleteInstitutionalExam(examId);
      showNotify('success', 'Exam session deleted.');
      await loadExams();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to delete exam.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRunSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;

    try {
      setProcessing(true);
      const res = await generateAdmitCardsForExam(selectedExamId, {
        rollPrefix: rollPrefix.trim().toUpperCase(),
        startSeq: Number(startSeq) || 101,
        autoPublish
      });
      showNotify('success', `Admit cards generated for ${res.totalProcessed} students (${res.eligibleCount} Eligible, ${res.lockedFeeCount} Fee Locked, ${res.lockedAttendanceCount} Attendance Locked).`);
      setSyncModalOpen(false);
      await loadCards(selectedExamId);
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to generate admit cards.');
    } finally {
      setProcessing(false);
    }
  };

  const handleToggleWaiver = async () => {
    if (!waiverModalCard) return;
    const currentlyWaived = waiverModalCard.eligibilityStatus === 'ADMIN_WAIVED';
    try {
      setProcessing(true);
      await updateAdmitCardWaiver(
        waiverModalCard.id, 
        !currentlyWaived, 
        waiverReason, 
        'Director / Admin'
      );
      showNotify('success', currentlyWaived ? 'Special clearance waiver revoked.' : 'Special clearance waiver granted successfully!');
      setWaiverModalCard(null);
      await loadCards(selectedExamId);
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to update waiver.');
    } finally {
      setProcessing(false);
    }
  };

  const handleTogglePublish = async (card: InstitutionalAdmitCard) => {
    try {
      await toggleAdmitCardPublished(card.id, !card.isPublished);
      await loadCards(selectedExamId);
    } catch (err: any) {
      showNotify('error', 'Failed to toggle status.');
    }
  };

  const handleBulkPublishAction = async (publish: boolean) => {
    const targetCards = filteredCards.map(c => c.id);
    if (targetCards.length === 0) return;
    try {
      setProcessing(true);
      await bulkPublishAdmitCards(targetCards, publish);
      showNotify('success', `${targetCards.length} admit cards ${publish ? 'published' : 'unpublished'}.`);
      await loadCards(selectedExamId);
    } catch (err: any) {
      showNotify('error', 'Bulk action failed.');
    } finally {
      setProcessing(false);
    }
  };

  // Filter Cards
  const filteredCards = admitCards.filter(c => {
    if (statusFilter !== 'ALL' && c.eligibilityStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = c.studentName?.toLowerCase().includes(q);
      const matchRoll = c.rollNo?.toLowerCase().includes(q);
      const matchId = c.studentId?.toLowerCase().includes(q);
      const matchCnic = c.cnic?.toLowerCase().includes(q);
      if (!matchName && !matchRoll && !matchId && !matchCnic) return false;
    }
    return true;
  });

  const eligibleTotal = admitCards.filter(c => c.eligibilityStatus === 'ELIGIBLE' || c.eligibilityStatus === 'ADMIN_WAIVED').length;
  const lockedFeeTotal = admitCards.filter(c => c.eligibilityStatus === 'LOCKED_FEES').length;
  const lockedAttTotal = admitCards.filter(c => c.eligibilityStatus === 'LOCKED_ATTENDANCE').length;

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-blue-900 text-xs font-bold uppercase tracking-wider mb-1">
            <Ticket className="w-4 h-4 text-amber-500" />
            <span>Institutional Examination Management</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Exam Roll Numbers &amp; Admit Cards
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Release internal examination roll number slips automatically verified against student <strong>Fee Clearance</strong> and <strong>Attendance Threshold (75%)</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => loadCards(selectedExamId)}
            className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenNewExam}
            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Create Exam Session</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div className={`p-4 rounded-xl flex items-center gap-2 text-xs font-bold ${
          notification.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />}
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Exam Selector & Stats Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        
        {/* Exam Session Dropdown Card */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Examination Session
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
            >
              {exams.map(exam => (
                <option key={exam.id} value={exam.id}>
                  {exam.title} ({exam.sessionTerm} • {exam.academicYear})
                </option>
              ))}
            </select>
          </div>

          {currentExam && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-blue-900" /> {currentExam.startDate} to {currentExam.endDate}</span>
              <span className="flex items-center gap-1"><Percent className="w-3.5 h-3.5 text-amber-600" /> Min Attendance: <strong>{currentExam.minAttendanceThreshold}%</strong></span>
              <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Fee Clearance: <strong>{currentExam.requireFeeClearance ? 'Required' : 'Optional'}</strong></span>
            </div>
          )}
        </div>

        {/* Live Clearance KPIs */}
        <div className="bg-emerald-50 border border-emerald-200 p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Eligible (Slip Active)
            </span>
            <div className="text-3xl font-extrabold text-emerald-950 mt-2">
              {eligibleTotal}
            </div>
          </div>
          <p className="text-[11px] text-emerald-700 mt-2">
            Fees cleared &amp; attendance &gt;= threshold
          </p>
        </div>

        <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-rose-800 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              Locked / Ineligible
            </span>
            <div className="text-3xl font-extrabold text-rose-950 mt-2">
              {lockedFeeTotal + lockedAttTotal}
            </div>
          </div>
          <p className="text-[11px] text-rose-700 mt-2">
            {lockedFeeTotal} Overdue Fees • {lockedAttTotal} Low Attendance
          </p>
        </div>

      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, Roll No, CNIC..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 text-xs">
              {(['ALL', 'ELIGIBLE', 'LOCKED_FEES', 'LOCKED_ATTENDANCE', 'ADMIN_WAIVED'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer transition-colors ${
                    statusFilter === tab 
                      ? 'bg-blue-950 text-white' 
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab === 'ALL' && `All (${admitCards.length})`}
                  {tab === 'ELIGIBLE' && `Eligible (${admitCards.filter(c => c.eligibilityStatus === 'ELIGIBLE').length})`}
                  {tab === 'LOCKED_FEES' && `Fee Locked (${lockedFeeTotal})`}
                  {tab === 'LOCKED_ATTENDANCE' && `Low Attendance (${lockedAttTotal})`}
                  {tab === 'ADMIN_WAIVED' && `Waived (${admitCards.filter(c => c.eligibilityStatus === 'ADMIN_WAIVED').length})`}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                if (!selectedExamId) {
                  showNotify('error', 'Please select an exam session first.');
                  return;
                }
                setIndividualModalOpen(true);
              }}
              className="px-3.5 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Add Individual Student</span>
            </button>

            <button
              onClick={() => setSyncModalOpen(true)}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Generate Admit Cards</span>
            </button>

            <button
              onClick={() => handleBulkPublishAction(true)}
              className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Publish All</span>
            </button>
          </div>

        </div>

        {/* Admit Cards Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-blue-900" />
              <span>Loading admit cards and evaluating live clearance...</span>
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              No admit cards found for this examination. Click "Auto-Generate Admit Cards" to populate from registered students.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Assigned Roll No</th>
                  <th className="p-3.5">Student Details</th>
                  <th className="p-3.5">Program &amp; Batch</th>
                  <th className="p-3.5">Attendance Status</th>
                  <th className="p-3.5">Fee Clearance</th>
                  <th className="p-3.5">Slip Eligibility</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCards.map((card) => {
                  const isEligible = card.eligibilityStatus === 'ELIGIBLE' || card.eligibilityStatus === 'ADMIN_WAIVED';
                  return (
                    <tr key={card.id} className="hover:bg-slate-50/80 transition-colors">
                      
                      {/* Roll Number */}
                      <td className="p-3.5">
                        <span className="font-mono font-extrabold text-blue-950 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                          {card.rollNo}
                        </span>
                      </td>

                      {/* Student Details */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900">{card.studentName}</div>
                        <div className="text-[11px] text-slate-500">S/O {card.fatherName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">ID: {card.studentId} • CNIC: {card.cnic}</div>
                      </td>

                      {/* Program */}
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{card.programName}</div>
                        <div className="text-[11px] text-slate-500">{card.batchName}</div>
                      </td>

                      {/* Attendance */}
                      <td className="p-3.5">
                        <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          card.attendancePercentage >= (currentExam?.minAttendanceThreshold || 75)
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          <span>{card.attendancePercentage}%</span>
                          <span className="text-[10px] font-normal">({card.totalPresentSessions}/{card.totalMarkedSessions})</span>
                        </div>
                      </td>

                      {/* Fees */}
                      <td className="p-3.5">
                        <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[11px] ${
                          card.isFeeCleared
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {card.isFeeCleared ? (
                            <span>Cleared (PKR 0)</span>
                          ) : (
                            <span>Due: PKR {card.feeBalance.toLocaleString()}</span>
                          )}
                        </div>
                      </td>

                      {/* Eligibility Status */}
                      <td className="p-3.5">
                        {card.eligibilityStatus === 'ELIGIBLE' && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Slip Active</span>
                          </span>
                        )}
                        {card.eligibilityStatus === 'LOCKED_FEES' && (
                          <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-bold text-[11px] flex items-center gap-1 w-fit" title="Download blocked due to outstanding fee balance">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Fee Overdue</span>
                          </span>
                        )}
                        {card.eligibilityStatus === 'LOCKED_ATTENDANCE' && (
                          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px] flex items-center gap-1 w-fit" title="Download blocked due to attendance < threshold">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Low Attendance</span>
                          </span>
                        )}
                        {card.eligibilityStatus === 'ADMIN_WAIVED' && (
                          <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-900 font-bold text-[11px] flex items-center gap-1 w-fit" title={`Waived: ${card.waiverReason}`}>
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Admin Waived</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Download PDF Admit Card */}
                          <button
                            onClick={() => currentExam && downloadExamAdmitCardPdf(card, currentExam)}
                            className="p-1.5 text-blue-950 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Download Official Admit Card PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          {/* Admin Waiver Button */}
                          <button
                            onClick={() => {
                              setWaiverModalCard(card);
                              setWaiverReason(card.waiverReason || 'Director approved special exam clearance based on genuine medical / personal consideration.');
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              card.eligibilityStatus === 'ADMIN_WAIVED'
                                ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                : 'text-slate-500 hover:text-blue-950 hover:bg-slate-100'
                            }`}
                            title={card.eligibilityStatus === 'ADMIN_WAIVED' ? 'Revoke Special Waiver' : 'Grant Special Clearance Waiver'}
                          >
                            {card.eligibilityStatus === 'ADMIN_WAIVED' ? <Unlock className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
                          </button>

                          {/* Toggle Publish */}
                          <button
                            onClick={() => handleTogglePublish(card)}
                            className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                              card.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {card.isPublished ? 'Live' : 'Hidden'}
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

      </div>

      {/* Auto-Generate / Sync Admit Cards Modal */}
      {syncModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            <div className="p-5 bg-blue-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  Auto-Generate Admit Cards
                </h3>
              </div>
              <button onClick={() => setSyncModalOpen(false)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRunSync} className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                This will scan all registered students matching the target programs, evaluate their live <strong>Fee Balance</strong> and <strong>Attendance Percentage</strong>, and assign official sequential roll numbers.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Roll Number Prefix</label>
                <input
                  type="text"
                  required
                  value={rollPrefix}
                  onChange={(e) => setRollPrefix(e.target.value.toUpperCase())}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Starting Sequence Number</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={startSeq}
                  onChange={(e) => setStartSeq(parseInt(e.target.value) || 101)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="flex items-center pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoPublish}
                    onChange={(e) => setAutoPublish(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-950 focus:ring-blue-900"
                  />
                  <span className="font-bold text-slate-700">Publish to Portal &amp; Public Search Immediately</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSyncModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Generate & Sync'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Special Clearance Waiver Modal */}
      {waiverModalCard && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            <div className="p-5 bg-blue-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  {waiverModalCard.eligibilityStatus === 'ADMIN_WAIVED' ? 'Revoke Special Waiver' : 'Grant Special Clearance Waiver'}
                </h3>
              </div>
              <button onClick={() => setWaiverModalCard(null)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="font-bold text-slate-900">{waiverModalCard.studentName} ({waiverModalCard.rollNo})</div>
                <div className="text-slate-500">Student ID: {waiverModalCard.studentId} • {waiverModalCard.programName}</div>
                <div className="flex items-center gap-3 pt-1 text-[11px]">
                  <span className={waiverModalCard.isAttendanceEligible ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    Attendance: {waiverModalCard.attendancePercentage}%
                  </span>
                  <span className={waiverModalCard.isFeeCleared ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                    Fee Balance: PKR {waiverModalCard.feeBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Director / Admin Authorization Note *
                </label>
                <textarea
                  rows={3}
                  value={waiverReason}
                  onChange={(e) => setWaiverReason(e.target.value)}
                  placeholder="State official reason for granting exemption..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setWaiverModalCard(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleToggleWaiver}
                  disabled={processing}
                  className={`px-5 py-2 rounded-xl font-bold text-xs cursor-pointer shadow-xs disabled:opacity-50 ${
                    waiverModalCard.eligibilityStatus === 'ADMIN_WAIVED'
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {processing ? 'Updating...' : waiverModalCard.eligibilityStatus === 'ADMIN_WAIVED' ? 'Revoke Exemption' : 'Grant Clearance Waiver'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Exam Session Modal */}
      {examModalOpen && editingExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            <div className="p-5 bg-blue-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  {editingExam.id ? 'Edit Examination Session' : 'Create Examination Session'}
                </h3>
              </div>
              <button onClick={() => setExamModalOpen(false)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExam} className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Exam Session Title *</label>
                <input
                  type="text"
                  required
                  value={editingExam.title || ''}
                  onChange={(e) => setEditingExam(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Midterm Examination Spring 2026"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Session Term</label>
                  <select
                    value={editingExam.sessionTerm || 'Midterm'}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, sessionTerm: e.target.value as any }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  >
                    <option value="Midterm">Midterm Examination</option>
                    <option value="Final Term">Final Term Examination</option>
                    <option value="Cadet Mock Series">Cadet Mock Test Series</option>
                    <option value="Monthly Assessment">Monthly Assessment</option>
                    <option value="Special Exam">Special Assessment</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Academic Year</label>
                  <input
                    type="text"
                    required
                    value={editingExam.academicYear || '2026-2027'}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, academicYear: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={editingExam.startDate || ''}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={editingExam.endDate || ''}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Reporting Time</label>
                  <input
                    type="text"
                    required
                    value={editingExam.reportingTime || '08:30 AM PKT'}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, reportingTime: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Venue / Examination Hall</label>
                  <input
                    type="text"
                    required
                    value={editingExam.venue || 'ISS Main Academic Block, Yousaf Plaza, Charsadda'}
                    onChange={(e) => setEditingExam(prev => ({ ...prev, venue: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              {/* Strict Eligibility Rules */}
              <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-xl space-y-3">
                <span className="font-bold text-amber-950 uppercase tracking-wider text-[11px] block">
                  Admit Card Eligibility Thresholds
                </span>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-amber-900 mb-1">
                      Minimum Attendance % Required *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      required
                      value={editingExam.minAttendanceThreshold ?? 75}
                      onChange={(e) => setEditingExam(prev => ({ ...prev, minAttendanceThreshold: parseInt(e.target.value) || 75 }))}
                      className="w-full p-2.5 bg-white border border-amber-300 rounded-xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="text-[10px] text-amber-800 mt-1 block">Students below this % will be locked.</span>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={editingExam.requireFeeClearance !== false}
                        onChange={(e) => setEditingExam(prev => ({ ...prev, requireFeeClearance: e.target.checked }))}
                        className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                      />
                      <span className="font-bold text-amber-950">Require 100% Fee Clearance</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Subject Schedule Table Editor */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                    Subject Datesheet ({editingExam.subjects?.length || 0} Papers)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newSub: ExamSubjectSchedule = {
                        id: `sub-${Date.now()}`,
                        subjectName: 'New Subject Paper',
                        examDate: editingExam.startDate || '2026-10-20',
                        startTime: '09:00 AM',
                        endTime: '12:00 PM',
                        roomNo: 'Main Hall',
                        maxMarks: 100
                      };
                      setEditingExam(prev => ({
                        ...prev,
                        subjects: [...(prev?.subjects || []), newSub]
                      }));
                    }}
                    className="px-2.5 py-1 bg-blue-950 text-white font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Subject Paper</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {editingExam.subjects?.map((sub, idx) => (
                    <div key={sub.id || idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          required
                          value={sub.subjectName}
                          onChange={(e) => {
                            const subs = [...(editingExam.subjects || [])];
                            subs[idx].subjectName = e.target.value;
                            setEditingExam(prev => ({ ...prev, subjects: subs }));
                          }}
                          placeholder="Subject Title"
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <input
                          type="date"
                          required
                          value={sub.examDate}
                          onChange={(e) => {
                            const subs = [...(editingExam.subjects || [])];
                            subs[idx].examDate = e.target.value;
                            setEditingExam(prev => ({ ...prev, subjects: subs }));
                          }}
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px]"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={sub.startTime}
                          onChange={(e) => {
                            const subs = [...(editingExam.subjects || [])];
                            subs[idx].startTime = e.target.value;
                            setEditingExam(prev => ({ ...prev, subjects: subs }));
                          }}
                          placeholder="09:00 AM"
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px]"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={sub.roomNo || 'Hall A'}
                          onChange={(e) => {
                            const subs = [...(editingExam.subjects || [])];
                            subs[idx].roomNo = e.target.value;
                            setEditingExam(prev => ({ ...prev, subjects: subs }));
                          }}
                          placeholder="Room / Hall"
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const subs = (editingExam.subjects || []).filter((_, i) => i !== idx);
                            setEditingExam(prev => ({ ...prev, subjects: subs }));
                          }}
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExamModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {processing ? 'Saving...' : 'Save Exam Session'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Add Individual Student Admit Card Modal */}
      {individualModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            <div className="p-5 bg-blue-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  Issue Individual Admit Card
                </h3>
              </div>
              <button onClick={() => setIndividualModalOpen(false)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveIndividualStudent} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={indStudent.studentName}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, studentName: e.target.value }))}
                    placeholder="e.g. Muhammad Usman"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={indStudent.fatherName}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, fatherName: e.target.value }))}
                    placeholder="e.g. Tariq Khan"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={indStudent.rollNo}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, rollNo: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ISS-MID-2026-101"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Student ID / Reg No</label>
                  <input
                    type="text"
                    value={indStudent.studentId}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, studentId: e.target.value }))}
                    placeholder="e.g. ISS-2026-001"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Program Name</label>
                  <input
                    type="text"
                    value={indStudent.programName}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, programName: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Batch Name</label>
                  <input
                    type="text"
                    value={indStudent.batchName}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, batchName: e.target.value }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attendance Percentage (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={indStudent.attendancePercentage}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, attendancePercentage: parseFloat(e.target.value) || 0 }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Fee Balance Due (PKR)</label>
                  <input
                    type="number"
                    min={0}
                    value={indStudent.feeBalance}
                    onChange={(e) => setIndStudent(prev => ({ ...prev, feeBalance: parseFloat(e.target.value) || 0 }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-900 font-bold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">0 means fee is fully cleared.</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIndividualModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {processing ? 'Issuing...' : 'Issue Admit Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
