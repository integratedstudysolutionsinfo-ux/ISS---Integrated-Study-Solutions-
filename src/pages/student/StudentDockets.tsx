import React, { useState, useEffect, useMemo } from 'react';
import { 
  MessageSquare, Plus, Clock, CheckCircle2, XCircle, AlertTriangle, 
  ExternalLink, FileText, Send, X, CornerUpRight, Paperclip, 
  ShieldCheck, Loader2, Info, Building2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { 
  CommunicationDocket, 
  DocketCategory, 
  DocketPriority, 
  DocketStatus 
} from '../../types/communication';
import { 
  subscribeToDockets, 
  createCommunicationDocket, 
  submitDocketRevision,
  CurrentActorInfo 
} from '../../services/communicationDocketService';

const STUDENT_CATEGORIES: DocketCategory[] = [
  'Fee & Financial Concession',
  'Academic Grievance',
  'Leave of Absence',
  'Certificate / Document Request',
  'Examination Review',
  'General Administrative Petition'
];

export default function StudentDockets() {
  const { userData } = useAuth();

  const currentActor: CurrentActorInfo = useMemo(() => ({
    uid: userData?.uid || 'student_guest',
    name: userData?.displayName || 'Enrolled Student',
    email: userData?.email || '',
    role: 'student'
  }), [userData]);

  const [dockets, setDockets] = useState<CommunicationDocket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'revision' | 'completed'>('all');
  
  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocketCategory>('Fee & Financial Concession');
  const [priority, setPriority] = useState<DocketPriority>('normal');
  const [description, setDescription] = useState('');
  const [docUrlInput, setDocUrlInput] = useState('');
  const [docUrls, setDocUrls] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Inspect Modal
  const [selectedDocket, setSelectedDocket] = useState<CommunicationDocket | null>(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [revisionDocUrl, setRevisionDocUrl] = useState('');
  const [submittingRevision, setSubmittingRevision] = useState(false);

  useEffect(() => {
    const unsub = subscribeToDockets(
      currentActor,
      false,
      (list) => {
        setDockets(list);
        setLoading(false);
        if (selectedDocket) {
          const fresh = list.find(d => d.id === selectedDocket.id);
          if (fresh) setSelectedDocket(fresh);
        }
      },
      () => setLoading(false)
    );

    return () => unsub();
  }, [currentActor]);

  const handleAddDocUrl = () => {
    if (docUrlInput.trim()) {
      setDocUrls([...docUrls, docUrlInput.trim()]);
      setDocUrlInput('');
    }
  };

  const handleRemoveDocUrl = (idx: number) => {
    setDocUrls(docUrls.filter((_, i) => i !== idx));
  };

  const handleCreateDocket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    try {
      await createCommunicationDocket({
        title,
        category,
        priority,
        description,
        originator: currentActor,
        originatorRollNo: (userData as any)?.rollNo || (userData as any)?.studentRollNo,
        originatorProgram: (userData as any)?.program || (userData as any)?.course,
        originatorPhone: (userData as any)?.phone,
        attachments: docUrls
      });

      setIsCreateOpen(false);
      setTitle('');
      setDescription('');
      setDocUrls([]);
      setDocUrlInput('');
    } catch (err: any) {
      alert(`Error submitting petition: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocket || !revisionNotes.trim()) return;

    setSubmittingRevision(true);
    try {
      const extraDocs = revisionDocUrl.trim() ? [revisionDocUrl.trim()] : [];
      await submitDocketRevision(selectedDocket, {
        additionalNotes: revisionNotes,
        newAttachments: extraDocs,
        currentActor
      });

      setRevisionNotes('');
      setRevisionDocUrl('');
    } catch (err: any) {
      alert(`Error submitting revision: ${err.message}`);
    } finally {
      setSubmittingRevision(false);
    }
  };

  const counts = useMemo(() => ({
    all: dockets.length,
    active: dockets.filter(d => ['submitted', 'under_triage', 'forwarded'].includes(d.status)).length,
    revision: dockets.filter(d => d.status === 'needs_revision').length,
    completed: dockets.filter(d => ['approved', 'rejected', 'closed'].includes(d.status)).length,
  }), [dockets]);

  const filteredDockets = useMemo(() => {
    if (activeTab === 'active') return dockets.filter(d => ['submitted', 'under_triage', 'forwarded'].includes(d.status));
    if (activeTab === 'revision') return dockets.filter(d => d.status === 'needs_revision');
    if (activeTab === 'completed') return dockets.filter(d => ['approved', 'rejected', 'closed'].includes(d.status));
    return dockets;
  }, [dockets, activeTab]);

  const getStatusBadge = (status: DocketStatus) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3.5 h-3.5" /> Approved</span>;
      case 'rejected':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200"><XCircle className="w-3.5 h-3.5" /> Rejected</span>;
      case 'forwarded':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200"><CornerUpRight className="w-3.5 h-3.5" /> Forwarded</span>;
      case 'needs_revision':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200"><AlertTriangle className="w-3.5 h-3.5" /> Action Required</span>;
      case 'under_triage':
      case 'submitted':
      default:
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-900 border border-blue-200"><Clock className="w-3.5 h-3.5" /> Under Triage</span>;
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-7 text-white shadow-md relative overflow-hidden border border-blue-800/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-blue-500/20 text-blue-200 text-[10px] font-bold px-3 py-1 rounded-full border border-blue-400/30">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Official Institutional Petitions &amp; Communications</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-serif tracking-tight">
              Student Petitions &amp; Grievance Dockets
            </h1>
            <p className="text-xs sm:text-sm text-blue-200 leading-relaxed">
              Submit formal petitions for fee installments, examination grievances, leaves, or certificate issuance. Track real-time progress and read official officer remarks directly on your live timeline.
            </p>
          </div>

          <div className="shrink-0">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-5 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>File New Formal Petition</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Petitions</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{counts.all}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">In Progress</div>
          <div className="text-2xl font-black text-blue-900 mt-1">{counts.active}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Action Needed</div>
          <div className="text-2xl font-black text-amber-900 mt-1">{counts.revision}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Resolved</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{counts.completed}</div>
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-2xl max-w-fit">
        {[
          { id: 'all', label: 'All Petitions', count: counts.all },
          { id: 'active', label: 'In Triage', count: counts.active },
          { id: 'revision', label: 'Action Needed', count: counts.revision },
          { id: 'completed', label: 'Resolved / Decided', count: counts.completed },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === tab.id ? 'bg-slate-100 text-slate-700' : 'bg-slate-200/60 text-slate-500'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Dockets List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 text-blue-900 animate-spin mx-auto" />
          <p className="text-xs font-semibold">Loading your petition dockets...</p>
        </div>
      ) : filteredDockets.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">No Petitions in this Category</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            You haven't filed any petitions under this filter. If you have an academic grievance, fee installment request, or leave application, click below to submit.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              + File First Petition
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDockets.map((docket) => {
            const isActionRequired = docket.status === 'needs_revision';
            return (
              <div 
                key={docket.id}
                onClick={() => setSelectedDocket(docket)}
                className={`bg-white rounded-3xl p-6 border shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between ${
                  isActionRequired ? 'border-amber-400 bg-amber-50/20' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-xs font-bold text-blue-950 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                      {docket.docketNumber}
                    </span>
                    {getStatusBadge(docket.status)}
                  </div>

                  <h3 className="font-serif font-bold text-slate-900 text-base group-hover:text-blue-950 transition-colors">
                    {docket.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                    {docket.description}
                  </p>

                  {/* Warning banner if revision required */}
                  {isActionRequired && (
                    <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span><strong>Officer Requested Clarification:</strong> Click here to review remarks and submit updates.</span>
                    </div>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 font-semibold text-blue-900">
                    <Building2 className="w-3.5 h-3.5 text-blue-700" />
                    <span>{docket.currentStage}</span>
                  </div>
                  <span className="font-bold text-blue-900 group-hover:translate-x-1 transition-transform">
                    Inspect Timeline →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INSPECT DOCKET & TIMELINE MODAL */}
      {selectedDocket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full p-6 sm:p-8 space-y-6 my-auto max-h-[92vh] overflow-y-auto">
            
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {selectedDocket.docketNumber}
                  </span>
                  {getStatusBadge(selectedDocket.status)}
                </div>
                <h3 className="text-xl font-bold font-serif text-slate-900">
                  {selectedDocket.title}
                </h3>
                <div className="text-xs text-slate-500 mt-1">
                  Category: <strong>{selectedDocket.category}</strong> · Stage: <strong className="text-blue-900">{selectedDocket.currentStage}</strong>
                </div>
              </div>

              <button
                onClick={() => setSelectedDocket(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description & Docs */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Your Submitted Petition Grounds
              </h4>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                {selectedDocket.description}
              </div>

              {selectedDocket.attachments && selectedDocket.attachments.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-2">
                  {selectedDocket.attachments.map((url, i) => (
                    <a
                      key={i}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-blue-200"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Attached File {i + 1}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Approval / Rejection Resolution Box */}
            {selectedDocket.status === 'approved' && selectedDocket.resolutionSummary && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-emerald-900 font-extrabold text-[11px] uppercase mb-0.5">
                    Official Executive Sanction Granted
                  </strong>
                  <p>{selectedDocket.resolutionSummary}</p>
                </div>
              </div>
            )}

            {selectedDocket.status === 'rejected' && selectedDocket.rejectionReason && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-950 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-rose-900 font-extrabold text-[11px] uppercase mb-0.5">
                    Official Rejection Determination
                  </strong>
                  <p>{selectedDocket.rejectionReason}</p>
                </div>
              </div>
            )}

            {/* RESPOND TO REVISION REQUEST (If needs_revision) */}
            {selectedDocket.status === 'needs_revision' && (
              <form onSubmit={handleSubmitRevision} className="p-5 bg-amber-50 border border-amber-300 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Submit Clarification / Requested Documentation</span>
                </div>
                <textarea
                  rows={3}
                  placeholder="Provide the explanation or clarification requested by the reviewing officer..."
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs text-slate-800 focus:outline-hidden"
                />
                <input
                  type="url"
                  placeholder="Optional Link to supporting document / Google Drive / image..."
                  value={revisionDocUrl}
                  onChange={(e) => setRevisionDocUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs text-slate-800 focus:outline-hidden"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingRevision}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                  >
                    {submittingRevision ? 'Submitting...' : 'Resubmit for Officer Triage'}
                  </button>
                </div>
              </form>
            )}

            {/* FULL TRANSPARENT AUDIT TIMELINE */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-900" />
                <span>Live Officer Remarks &amp; Progression Trail</span>
              </h4>

              <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(selectedDocket.timeline || []).map((event, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-blue-900 border-2 border-white flex items-center justify-center text-white text-[10px]">
                      •
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <strong className="text-xs font-bold text-slate-900">{event.actorName}</strong>
                          <span className="text-[10px] uppercase font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {event.actorRole} {event.actorDepartment ? `• ${event.actorDepartment}` : ''}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {event.createdAt ? new Date(event.createdAt).toLocaleDateString() : 'Recorded'}
                        </span>
                      </div>

                      <div className="text-[11px] font-semibold text-blue-900">
                        {event.action} · {event.fromStage} → {event.toStage}
                      </div>

                      <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-100">
                        <strong>Official Remarks:</strong> {event.remarks}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CREATE NEW PETITION MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold font-serif text-slate-900">
                  File Institutional Petition
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submitting as: <strong>{currentActor.name}</strong> ({currentActor.email})
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDocket} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Petition Subject / Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Request for Installment Payment of Term 2 Fee / Medical Leave Request"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Petition Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    {STUDENT_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Urgency Level
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="normal">Standard (Normal Triage)</option>
                    <option value="urgent">Urgent (Exam/Time-Critical)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Detailed Grounds &amp; Explanation
                </label>
                <textarea
                  rows={4}
                  placeholder="State your circumstances clearly with dates, exam codes, or financial constraints..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              {/* Supporting Document URLs */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Supporting Evidence / Document Link (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    placeholder="Link to medical certificate, fee voucher, or parent letter..."
                    value={docUrlInput}
                    onChange={(e) => setDocUrlInput(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleAddDocUrl}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 cursor-pointer"
                  >
                    Attach
                  </button>
                </div>

                {docUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {docUrls.map((url, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-lg text-xs font-medium text-slate-800">
                        <span>Doc {i + 1}</span>
                        <button type="button" onClick={() => handleRemoveDocUrl(i)} className="text-red-500 hover:text-red-700 font-bold">×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting Petition...' : 'Submit to Administration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
