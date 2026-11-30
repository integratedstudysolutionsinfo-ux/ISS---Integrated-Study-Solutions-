import React, { useEffect, useState } from 'react';
import { 
  fetchScholarshipRegistrations, 
  updateScholarshipRegistration, 
  deleteScholarshipRegistration, 
  autoAssignSequentialRollNumbers, 
  bulkPublishRollNumbers,
  fetchPublicScholarshipTests,
  fetchRollNoInstructions,
  saveRollNoInstructions,
  resetRollNoInstructions,
  DEFAULT_ROLL_NO_INSTRUCTIONS,
  ScholarshipRegistration 
} from '../../services/scholarshipTestService';
import { CbtTest } from '../../services/testService';
import { downloadRollNumberSlipPdf } from '../../utils/scholarshipRollNoPdfGenerator';
import { downloadApplicationDossierPdf } from '../../utils/scholarshipApplicationDossierPdfGenerator';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';
import { 
  Award, 
  Ticket, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  Download, 
  Trash2, 
  Edit3, 
  Eye, 
  RefreshCw, 
  Loader2, 
  AlertCircle, 
  Sparkles, 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Check, 
  X,
  FileSpreadsheet,
  FileText,
  ExternalLink,
  ZoomIn,
  Building2,
  DollarSign,
  ArrowUp,
  ArrowDown,
  Plus,
  FileCode
} from 'lucide-react';

export default function ManageScholarshipRegistrations() {
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>('ALL');
  const [registrations, setRegistrations] = useState<ScholarshipRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ASSIGNED' | 'PUBLISHED' | 'UNASSIGNED'>('ALL');

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRollNo, setEditRollNo] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editReportingTime, setEditReportingTime] = useState('');

  // Auto-Assign Modal State
  const [isAutoModalOpen, setIsAutoModalOpen] = useState(false);
  const [autoPrefix, setAutoPrefix] = useState(`ISS-SCH-${new Date().getFullYear()}-`);
  const [autoStartSeq, setAutoStartSeq] = useState(1);
  const [autoPublish, setAutoPublish] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  // Candidate Details Modal
  const [viewCandidate, setViewCandidate] = useState<ScholarshipRegistration | null>(null);

  // Document Lightbox Preview
  const [previewDoc, setPreviewDoc] = useState<{ url: string; field: string; registrationId: string } | null>(null);

  // Instructions Modal State
  const [isInstructionsModalOpen, setIsInstructionsModalOpen] = useState(false);
  const [instructionsList, setInstructionsList] = useState<string[]>([]);
  const [loadingInstructions, setLoadingInstructions] = useState(false);
  const [savingInstructions, setSavingInstructions] = useState(false);

  const openInstructionsModal = async () => {
    setIsInstructionsModalOpen(true);
    setLoadingInstructions(true);
    try {
      const list = await fetchRollNoInstructions();
      setInstructionsList(list);
    } catch (err) {
      console.error('Error loading instructions:', err);
      setInstructionsList([...DEFAULT_ROLL_NO_INSTRUCTIONS]);
    } finally {
      setLoadingInstructions(false);
    }
  };

  const handleSaveInstructions = async () => {
    try {
      setSavingInstructions(true);
      await saveRollNoInstructions(instructionsList);
      showNotify('success', 'Custom Roll Number Slip instructions saved successfully!');
      setIsInstructionsModalOpen(false);
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to save instructions.');
    } finally {
      setSavingInstructions(false);
    }
  };

  const handleResetInstructions = async () => {
    if (!window.confirm('Reset instructions to official default rules?')) return;
    try {
      setSavingInstructions(true);
      await resetRollNoInstructions();
      setInstructionsList([...DEFAULT_ROLL_NO_INSTRUCTIONS]);
      showNotify('success', 'Instructions reset to official default guidelines.');
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to reset instructions.');
    } finally {
      setSavingInstructions(false);
    }
  };

  const handleMoveInstruction = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= instructionsList.length) return;
    const updated = [...instructionsList];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setInstructionsList(updated);
  };

  const handleInstructionChange = (index: number, val: string) => {
    const updated = [...instructionsList];
    updated[index] = val;
    setInstructionsList(updated);
  };

  const handleRemoveInstruction = (index: number) => {
    setInstructionsList(instructionsList.filter((_, i) => i !== index));
  };

  const handleAddInstruction = () => {
    setInstructionsList([...instructionsList, 'New candidate regulation or examination instruction.']);
  };

  // Message notifications
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    loadTests();
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [selectedTestId]);

  const showNotify = (type: 'success' | 'error', msg: string) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadTests = async () => {
    try {
      const t = await fetchPublicScholarshipTests();
      setTests(t);
    } catch (err) {
      console.error('Error loading tests:', err);
    }
  };

  const loadRegistrations = async () => {
    try {
      setLoading(true);
      const data = await fetchScholarshipRegistrations(selectedTestId);
      setRegistrations(data);
    } catch (err) {
      console.error('Error loading registrations:', err);
      showNotify('error', 'Failed to load scholarship registrations.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (reg: ScholarshipRegistration) => {
    setEditingId(reg.id);
    setEditRollNo(reg.rollNumber || '');
    setEditVenue(reg.venue || '');
    setEditReportingTime(reg.reportingTime || '');
  };

  const handleSaveEdit = async (regId: string) => {
    try {
      await updateScholarshipRegistration(regId, {
        rollNumber: editRollNo.trim().toUpperCase(),
        venue: editVenue.trim(),
        reportingTime: editReportingTime.trim()
      });
      showNotify('success', 'Candidate details updated successfully.');
      setEditingId(null);
      loadRegistrations();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to update candidate.');
    }
  };

  const handleTogglePublish = async (reg: ScholarshipRegistration) => {
    try {
      const nextState = !reg.isRollNumberPublished;
      if (nextState && !reg.rollNumber) {
        showNotify('error', 'Cannot publish without an assigned Roll Number. Please assign a roll number first.');
        return;
      }
      await updateScholarshipRegistration(reg.id, {
        isRollNumberPublished: nextState
      });
      showNotify('success', `Roll number ${nextState ? 'published' : 'unpublished'}.`);
      loadRegistrations();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to toggle status.');
    }
  };

  const handleDelete = async (reg: ScholarshipRegistration) => {
    if (!window.confirm(`Are you sure you want to delete the registration for ${reg.studentName} (${reg.cnic})?`)) {
      return;
    }
    try {
      await deleteScholarshipRegistration(reg.id);
      showNotify('success', 'Registration deleted.');
      loadRegistrations();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to delete registration.');
    }
  };

  const handleAutoAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedTestId === 'ALL') {
      showNotify('error', 'Please select a specific scholarship test from the dropdown first.');
      return;
    }

    try {
      setIsProcessing(true);
      const res = await autoAssignSequentialRollNumbers({
        testId: selectedTestId,
        prefix: autoPrefix.trim().toUpperCase(),
        startSeq: Number(autoStartSeq) || 1,
        autoPublish
      });
      showNotify('success', `Successfully generated sequential roll numbers for ${res.updatedCount} candidates!`);
      setIsAutoModalOpen(false);
      loadRegistrations();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to auto-assign roll numbers.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBulkPublish = async (publish: boolean) => {
    const targetIds = filteredRegistrations
      .filter(r => publish ? (r.rollNumber && !r.isRollNumberPublished) : r.isRollNumberPublished)
      .map(r => r.id);

    if (targetIds.length === 0) {
      showNotify('error', `No eligible candidates found to ${publish ? 'publish' : 'unpublish'}.`);
      return;
    }

    try {
      setIsProcessing(true);
      await bulkPublishRollNumbers(targetIds, publish);
      showNotify('success', `Successfully ${publish ? 'published' : 'unpublished'} ${targetIds.length} candidate roll numbers.`);
      loadRegistrations();
    } catch (err: any) {
      showNotify('error', err.message || 'Bulk operation failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Filter registrations
  const filteredRegistrations = registrations.filter(r => {
    const q = searchQuery.trim().toLowerCase();
    const cleanQ = q.replace(/\D/g, '');
    const matchesSearch = !q || 
      r.studentName.toLowerCase().includes(q) ||
      r.fatherName.toLowerCase().includes(q) ||
      r.cnic.includes(q) ||
      (cleanQ && r.cleanCnic.includes(cleanQ)) ||
      r.rollNumber.toLowerCase().includes(q);

    let matchesStatus = true;
    if (statusFilter === 'ASSIGNED') {
      matchesStatus = Boolean(r.rollNumber);
    } else if (statusFilter === 'PUBLISHED') {
      matchesStatus = r.isRollNumberPublished && Boolean(r.rollNumber);
    } else if (statusFilter === 'UNASSIGNED') {
      matchesStatus = !r.rollNumber;
    }

    return matchesSearch && matchesStatus;
  });

  // Stats Counters
  const totalCount = registrations.length;
  const assignedCount = registrations.filter(r => Boolean(r.rollNumber)).length;
  const publishedCount = registrations.filter(r => r.isRollNumberPublished).length;
  const pendingCount = registrations.filter(r => !r.rollNumber).length;

  return (
    <div className="space-y-8 font-['Poppins',sans-serif]">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-2">
            <Ticket className="w-3.5 h-3.5 text-amber-600" />
            Admissions &amp; Entrance Exams
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Scholarship Roll Numbers &amp; Applicants
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1">
            Review student scholarship applications, assign official roll numbers sequentially, and publish print-ready verification slips.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => loadRegistrations()}
            className="px-3.5 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={openInstructionsModal}
            className="px-3.5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
            title="Edit instructions printed on candidate Roll Number Slips"
          >
            <FileCode className="w-4 h-4 text-amber-400" />
            <span>Customize Slip Instructions</span>
          </button>

          <button
            onClick={() => {
              if (selectedTestId === 'ALL') {
                showNotify('error', 'Please select a specific exam in the filter to auto-assign roll numbers.');
                return;
              }
              setIsAutoModalOpen(true);
            }}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Auto-Assign Roll Numbers</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-2 duration-200 ${
          notification.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{notification.msg}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-900 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Total Applicants</p>
            <h3 className="text-2xl font-black text-slate-900 mt-0.5">{totalCount}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-700 shrink-0">
            <Ticket className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Roll No Assigned</p>
            <h3 className="text-2xl font-black text-amber-700 mt-0.5">{assignedCount}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Published Slips</p>
            <h3 className="text-2xl font-black text-emerald-700 mt-0.5">{publishedCount}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-700 shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-400">Pending Assignment</p>
            <h3 className="text-2xl font-black text-rose-700 mt-0.5">{pendingCount}</h3>
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Test Dropdown Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              Filter by Scholarship Exam
            </label>
            <select
              value={selectedTestId}
              onChange={e => setSelectedTestId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="ALL">All Scholarship Exams ({registrations.length} Total)</option>
              {tests.map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.testDate || 'Upcoming'})
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-slate-500" />
              Search Applicants
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Candidate Name, CNIC, or Roll No..."
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              Assignment Status
            </label>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900"
            >
              <option value="ALL">All Applicants</option>
              <option value="ASSIGNED">Roll Number Assigned</option>
              <option value="PUBLISHED">Roll Number Published</option>
              <option value="UNASSIGNED">Pending Assignment</option>
            </select>
          </div>
        </div>

        {/* Bulk Action Sub-bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{filteredRegistrations.length}</strong> candidate records
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkPublish(true)}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Publish All Assigned</span>
            </button>

            <button
              onClick={() => handleBulkPublish(false)}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <XCircle className="w-3.5 h-3.5 text-slate-500" />
              <span>Unpublish All</span>
            </button>
          </div>
        </div>
      </div>

      {/* Registrations Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs font-bold">Loading registrations...</p>
          </div>
        ) : filteredRegistrations.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Ticket className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No Registrations Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery ? 'No candidates match your search query.' : 'No scholarship applications submitted for this examination yet.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Photo</th>
                  <th className="py-3.5 px-4">Candidate &amp; Father Name</th>
                  <th className="py-3.5 px-4">CNIC / B-Form</th>
                  <th className="py-3.5 px-4">Test Title</th>
                  <th className="py-3.5 px-4">Assigned Roll Number</th>
                  <th className="py-3.5 px-4">Exam Schedule &amp; Venue</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {filteredRegistrations.map(reg => {
                  const isEditing = editingId === reg.id;

                  return (
                    <tr key={reg.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Photo Thumbnail */}
                      <td className="py-3 px-4">
                        <div 
                          onClick={() => setViewCandidate(reg)}
                          className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 cursor-pointer hover:border-amber-400 transition-colors shrink-0"
                        >
                          {reg.applicantPhotoUrl ? (
                            {reg.applicantPhotoUrl.startsWith('{') ? <span className="text-[8px] font-bold text-slate-500">PRIVATE</span> : <img src={reg.applicantPhotoUrl} alt={reg.studentName} className="w-full h-full object-cover" />}
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <User className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Candidate Name */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{reg.studentName}</div>
                        <div className="text-[11px] text-slate-400">S/D/O {reg.fatherName}</div>
                        <div className="text-[10px] text-slate-400">{reg.phone}</div>
                      </td>

                      {/* CNIC */}
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {reg.cnic}
                      </td>

                      {/* Test Title */}
                      <td className="py-3 px-4 max-w-[180px]">
                        <span className="font-semibold text-slate-900 block truncate" title={reg.testTitle}>
                          {reg.testTitle}
                        </span>
                        <span className="text-[10px] text-slate-400">{reg.subject || 'Comprehensive'}</span>
                      </td>

                      {/* Roll Number (with Inline Editor) */}
                      <td className="py-3 px-4">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editRollNo}
                              onChange={e => setEditRollNo(e.target.value.toUpperCase())}
                              placeholder="ISS-SCH-001"
                              className="px-2.5 py-1 rounded-lg border border-amber-400 text-xs font-mono font-bold uppercase w-36 outline-none bg-white"
                            />
                            <button
                              onClick={() => handleSaveEdit(reg.id)}
                              className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md cursor-pointer"
                              title="Save Roll Number"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="p-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {reg.rollNumber ? (
                              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 font-mono font-bold text-amber-800 text-xs">
                                {reg.rollNumber}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 font-bold text-[10px]">
                                Unassigned
                              </span>
                            )}
                            <button
                              onClick={() => handleStartEdit(reg)}
                              className="text-slate-400 hover:text-slate-700 p-1 rounded-md transition-colors cursor-pointer"
                              title="Edit Roll Number"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Schedule & Venue */}
                      <td className="py-3 px-4 text-[11px]">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{reg.testDate} @ {reg.testTime || '10:00 AM'}</span>
                        </div>
                        <div className="text-slate-400 flex items-center gap-1 mt-0.5 truncate max-w-[200px]" title={reg.venue}>
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{reg.venue || 'ISS Main Campus'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {reg.isRollNumberPublished && reg.rollNumber ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Published
                          </span>
                        ) : reg.rollNumber ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                            <Clock className="w-3 h-3 text-amber-600" /> Ready to Publish
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 font-bold text-[10px]">
                            Pending
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Toggle publish button */}
                          <button
                            onClick={() => handleTogglePublish(reg)}
                            disabled={!reg.rollNumber}
                            className={`p-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                              reg.isRollNumberPublished 
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700' 
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700'
                            }`}
                            title={reg.isRollNumberPublished ? 'Unpublish Slip' : 'Publish Slip to Public Portal'}
                          >
                            {reg.isRollNumberPublished ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          </button>

                          {/* Complete Application Form Dossier PDF Download */}
                          <button
                            onClick={() => downloadApplicationDossierPdf(reg)}
                            className="p-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                            title="Download Complete Application Form (Official Dossier PDF)"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {/* PDF Slip Download */}
                          <button
                            onClick={() => downloadRollNumberSlipPdf(reg)}
                            disabled={!reg.rollNumber}
                            className="p-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer disabled:opacity-40"
                            title="Download Official PDF Slip"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          {/* View details */}
                          <button
                            onClick={() => setViewCandidate(reg)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                            title="View Full Application Details & Uploaded Documents"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(reg)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                            title="Delete Applicant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Auto-Assign Sequential Roll Numbers Modal */}
      {isAutoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Auto-Assign Roll Numbers</h3>
                  <p className="text-xs text-blue-200">Sequential generation for registered candidates</p>
                </div>
              </div>
              <button 
                onClick={() => setIsAutoModalOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAutoAssign} className="p-6 space-y-4 text-xs font-medium text-slate-700">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Roll Number Prefix
                </label>
                <input
                  type="text"
                  required
                  value={autoPrefix}
                  onChange={e => setAutoPrefix(e.target.value.toUpperCase())}
                  placeholder={`ISS-SCH-${new Date().getFullYear()}-`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold uppercase focus:ring-2 focus:ring-blue-900 outline-none"
                />
                <p className="text-[11px] text-slate-400 mt-1">Example: {autoPrefix}001, {autoPrefix}002...</p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Starting Sequence Number
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={autoStartSeq}
                  onChange={e => setAutoStartSeq(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:ring-2 focus:ring-blue-900 outline-none"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPublish}
                    onChange={e => setAutoPublish(e.target.checked)}
                    className="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-slate-900">
                    Immediately Publish Roll Numbers to Public Portal
                  </span>
                </label>
                <p className="text-[11px] text-slate-400 ml-6 mt-0.5">
                  When enabled, candidates will immediately be able to find and download their official slip via CNIC search.
                </p>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAutoModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-sm"
                >
                  {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Generate &amp; Assign Now</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Candidate Full Application Dossier Modal */}
      {viewCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-6">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-950 via-[#071733] to-blue-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
                    Official Application Dossier
                  </span>
                  {viewCandidate.trackingId && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-slate-200 font-bold">
                      {viewCandidate.trackingId}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-serif font-bold text-white mt-0.5">
                  {viewCandidate.studentName}
                </h3>
              </div>
              <button 
                onClick={() => setViewCandidate(null)}
                className="p-1.5 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              
              {/* Profile Card & Photo */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                <div 
                  onClick={() => viewCandidate.applicantPhotoUrl && setPreviewDoc({ url: viewCandidate.applicantPhotoUrl, field: 'applicantPhotoUrl', registrationId: viewCandidate.id })}
                  className="w-24 h-28 rounded-xl border border-slate-300 overflow-hidden bg-white shrink-0 cursor-pointer group relative shadow-inner"
                  title="Click to enlarge photo"
                >
                  {viewCandidate.applicantPhotoUrl ? (
                    <>
                      {viewCandidate.applicantPhotoUrl.startsWith('{') ? <span className="text-[9px] font-bold text-slate-500">PRIVATE PHOTO</span> : <img src={viewCandidate.applicantPhotoUrl} alt={viewCandidate.studentName} className="w-full h-full object-cover" />}
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                        <ZoomIn className="w-5 h-5" />
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-1">
                      <User className="w-8 h-8 opacity-40" />
                      <span className="text-[9px] font-bold">No Photo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs w-full">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Father / Guardian</span>
                    <strong className="text-slate-900 font-bold">{viewCandidate.fatherName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">CNIC / B-Form</span>
                    <strong className="text-slate-900 font-mono font-bold">{viewCandidate.cnic}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Date of Birth &amp; Gender</span>
                    <span className="text-slate-800 font-semibold">{viewCandidate.dob || 'N/A'} • {viewCandidate.gender || 'MALE'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Contact Mobile</span>
                    <strong className="text-slate-900 font-mono">{viewCandidate.phone}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Email Address</span>
                    <span className="text-slate-800 truncate block">{viewCandidate.email || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Residential Address</span>
                    <span className="text-slate-800 truncate block" title={viewCandidate.address}>{viewCandidate.address || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Academic Record Breakdown */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200/80 pb-2">
                  <Building2 className="w-4 h-4 text-sky-600" />
                  <span>Academic Record &amp; Prior Qualifications</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Current Institute</span>
                    <strong className="text-slate-900">{viewCandidate.currentInstitute || 'N/A'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Last Examination</span>
                    <strong className="text-slate-900">{viewCandidate.lastExam || viewCandidate.currentClassOrDegree || 'Matric'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Score Aggregate</span>
                    <div className="text-emerald-700 font-bold font-mono">
                      {viewCandidate.obtainedMarks || 0} / {viewCandidate.totalMarks || 1100} ({viewCandidate.percentage || 0}%)
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification & Financials */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200/80 pb-2">
                  <DollarSign className="w-4 h-4 text-sky-600" />
                  <span>Scholarship Category &amp; Assessment Setup</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Category</span>
                    <strong className="text-amber-800 font-bold">{viewCandidate.scholarshipType || 'Merit'} Scholarship</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Monthly Household Income</span>
                    <strong className="text-slate-800">{viewCandidate.householdIncome || 'Declared in Form'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Assigned Roll Number</span>
                    <strong className="text-blue-900 font-mono font-black text-sm">
                      {viewCandidate.rollNumber || 'PENDING ASSIGNMENT'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Statement of Purpose & Achievements */}
              {(viewCandidate.reason || viewCandidate.achievements) && (
                <div className="space-y-3">
                  {viewCandidate.reason && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                        Statement of Purpose / Justification:
                      </span>
                      <div className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200/70 text-slate-800 leading-relaxed italic text-xs">
                        "{viewCandidate.reason}"
                      </div>
                    </div>
                  )}

                  {viewCandidate.achievements && (
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                        Notable Achievements &amp; Extracurriculars:
                      </span>
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 leading-relaxed text-xs">
                        {viewCandidate.achievements}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Uploaded Verification Documents (3 Mandatory + 1 Optional) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <FileText className="w-4 h-4 text-sky-600" />
                    <span>Uploaded Verification Documents</span>
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                    3 Mandatory • 1 Optional
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Slot 1: Candidate CNIC */}
                  {(() => {
                    const docUrl = viewCandidate.candidateCnicDoc || (viewCandidate.supportingDocumentsBase64 && viewCandidate.supportingDocumentsBase64[0]);
                    return (
                      <div className={`p-3 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-[11px] text-slate-900">
                            1. Candidate CNIC / B-Form
                          </span>
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                            * Mandatory
                          </span>
                        </div>
                        {docUrl ? (
                          <div 
                            onClick={() => setPreviewDoc({ url: docUrl, field: 'candidateCnicDoc', registrationId: viewCandidate.id })}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer h-28 flex items-center justify-center"
                          >
                            {docUrl.startsWith('{') ? <span className="text-[10px] font-bold text-slate-500">PRIVATE DOCUMENT</span> : <img src={docUrl} alt="Candidate CNIC" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[11px] font-bold">
                              <ZoomIn className="w-3.5 h-3.5" /> View High-Res
                            </div>
                          </div>
                        ) : (
                          <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">
                            Not Attached
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Slot 2: Parents CNIC */}
                  {(() => {
                    const docUrl = viewCandidate.parentCnicDoc || (viewCandidate.supportingDocumentsBase64 && viewCandidate.supportingDocumentsBase64[1]);
                    return (
                      <div className={`p-3 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-[11px] text-slate-900">
                            2. Parents CNIC (Both Sides)
                          </span>
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                            * Mandatory
                          </span>
                        </div>
                        {docUrl ? (
                          <div 
                            onClick={() => setPreviewDoc({ url: docUrl, field: 'parentCnicDoc', registrationId: viewCandidate.id })}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer h-28 flex items-center justify-center"
                          >
                            {docUrl.startsWith('{') ? <span className="text-[10px] font-bold text-slate-500">PRIVATE DOCUMENT</span> : <img src={docUrl} alt="Parents CNIC" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[11px] font-bold">
                              <ZoomIn className="w-3.5 h-3.5" /> View High-Res
                            </div>
                          </div>
                        ) : (
                          <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">
                            Not Attached
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Slot 3: Last Exam DMC */}
                  {(() => {
                    const docUrl = viewCandidate.lastExamDmcDoc || (viewCandidate.supportingDocumentsBase64 && viewCandidate.supportingDocumentsBase64[2]);
                    return (
                      <div className={`p-3 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-[11px] text-slate-900">
                            3. Last Exam DMC / Marksheet
                          </span>
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                            * Mandatory
                          </span>
                        </div>
                        {docUrl ? (
                          <div 
                            onClick={() => setPreviewDoc({ url: docUrl, field: 'lastExamDmcDoc', registrationId: viewCandidate.id })}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer h-28 flex items-center justify-center"
                          >
                            {docUrl.startsWith('{') ? <span className="text-[10px] font-bold text-slate-500">PRIVATE DOCUMENT</span> : <img src={docUrl} alt="Last Exam DMC" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[11px] font-bold">
                              <ZoomIn className="w-3.5 h-3.5" /> View High-Res
                            </div>
                          </div>
                        ) : (
                          <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">
                            Not Attached
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Slot 4: Income Proof (Optional) */}
                  {(() => {
                    const docUrl = viewCandidate.incomeProofDoc || (viewCandidate.supportingDocumentsBase64 && viewCandidate.supportingDocumentsBase64[3]);
                    return (
                      <div className={`p-3 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-[11px] text-slate-900">
                            4. Household Income Proof
                          </span>
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                            Optional
                          </span>
                        </div>
                        {docUrl ? (
                          <div 
                            onClick={() => setPreviewDoc({ url: docUrl, field: 'incomeProofDoc', registrationId: viewCandidate.id })}
                            className="group relative rounded-lg overflow-hidden border border-slate-200 bg-white cursor-pointer h-28 flex items-center justify-center"
                          >
                            {docUrl.startsWith('{') ? <span className="text-[10px] font-bold text-slate-500">PRIVATE DOCUMENT</span> : <img src={docUrl} alt="Income Proof" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-[11px] font-bold">
                              <ZoomIn className="w-3.5 h-3.5" /> View High-Res
                            </div>
                          </div>
                        ) : (
                          <div className="h-28 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">
                            Not Attached (Optional)
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

            </div>

            {/* Modal Bottom Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setViewCandidate(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-100 transition-colors cursor-pointer text-xs"
              >
                Close Window
              </button>

              <div className="flex items-center gap-2">
                {/* Download Application Dossier PDF */}
                <button
                  type="button"
                  onClick={() => downloadApplicationDossierPdf(viewCandidate)}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Download Application PDF</span>
                </button>

                {/* Download Roll Number Slip PDF */}
                {viewCandidate.rollNumber && (
                  <button
                    type="button"
                    onClick={() => downloadRollNumberSlipPdf(viewCandidate)}
                    className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Slip PDF</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {previewDoc && (
        <DocumentViewerModal
          isOpen={!!previewDoc}
          onClose={() => setPreviewDoc(null)}
          documentTitle={previewDoc.field}
          documentUrl={previewDoc.url}
          scholarshipRegistrationId={previewDoc.registrationId}
          documentField={previewDoc.field}
          applicantName={viewCandidate?.studentName || 'Scholarship applicant'}
        />
      )}

      {/* Customize Roll Number Slip Instructions Modal */}
      {isInstructionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            
            {/* Modal Header */}
            <div className="p-5 bg-blue-950 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  Customize Roll Number Slip Instructions
                </h3>
              </div>
              <button 
                onClick={() => setIsInstructionsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl">
                <p className="font-semibold">
                  Note: Instructions edited here will be printed live in <strong>Section 3 (Mandatory Test Day Instructions &amp; Regulations)</strong> on all generated Roll Number Slips.
                </p>
              </div>

              {loadingInstructions ? (
                <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                  <span>Loading instructions from settings...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                      Active Instruction Rules ({instructionsList.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddInstruction}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Rule</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {instructionsList.map((insText, index) => (
                      <div 
                        key={index} 
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2"
                      >
                        <span className="w-6 font-mono font-bold text-slate-500 text-center shrink-0">
                          {index + 1}.
                        </span>

                        <input
                          type="text"
                          value={insText}
                          onChange={(e) => handleInstructionChange(index, e.target.value)}
                          placeholder="Type examination instruction line..."
                          className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveInstruction(index, 'up')}
                            className="p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === instructionsList.length - 1}
                            onClick={() => handleMoveInstruction(index, 'down')}
                            className="p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveInstruction(index)}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                            title="Remove rule"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={handleResetInstructions}
                disabled={savingInstructions}
                className="px-3.5 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                <span>Reset to Default</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsInstructionsModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 font-semibold hover:bg-slate-100 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveInstructions}
                  disabled={savingInstructions}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {savingInstructions ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Rules...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Instructions</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
