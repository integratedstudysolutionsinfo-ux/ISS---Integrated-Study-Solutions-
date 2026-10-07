import React, { useState, useEffect, useMemo } from 'react';
import { 
  MessageSquare, Plus, Clock, CheckCircle2, XCircle, AlertTriangle, 
  ExternalLink, FileText, Send, X, CornerUpRight, Paperclip, 
  ShieldCheck, Loader2, Building2, UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { 
  CommunicationDocket, 
  DocketCategory, 
  DocketPriority, 
  DocketStatus,
  DocketAttachment 
} from '../../types/communication';
import { 
  DocketAttachmentUploader,
  DocketAttachmentList
} from '../../components/common/DocketAttachmentManager';
import { 
  subscribeToDockets, 
  createCommunicationDocket, 
  CurrentActorInfo 
} from '../../services/communicationDocketService';

const TEACHER_CATEGORIES: DocketCategory[] = [
  'Faculty Operational Memo',
  'Academic Grievance',
  'Leave of Absence',
  'Examination Review',
  'General Administrative Petition'
];

export default function TeacherDockets() {
  const { userData } = useAuth();

  const currentActor: CurrentActorInfo = useMemo(() => ({
    uid: userData?.uid || 'teacher_guest',
    name: userData?.displayName || 'Faculty Member',
    email: userData?.email || '',
    role: 'teacher',
    department: 'Faculty Operations'
  }), [userData]);

  const [dockets, setDockets] = useState<CommunicationDocket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');
  
  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DocketCategory>('Faculty Operational Memo');
  const [priority, setPriority] = useState<DocketPriority>('normal');
  const [description, setDescription] = useState('');
  const [targetDept, setTargetDept] = useState('General Operations');
  const [newAttachments, setNewAttachments] = useState<DocketAttachment[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Inspect Modal
  const [selectedDocket, setSelectedDocket] = useState<CommunicationDocket | null>(null);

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

  const handleCreateMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setSubmitting(true);
    setCreateError(null);
    try {
      await createCommunicationDocket({
        title,
        category,
        priority,
        description,
        originator: currentActor,
        departmentTarget: targetDept,
        attachments: newAttachments
      });

      setIsCreateOpen(false);
      setTitle('');
      setDescription('');
      setNewAttachments([]);
    } catch (err: any) {
      setCreateError(err.message || 'Error submitting memo.');
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => ({
    all: dockets.length,
    active: dockets.filter(d => ['submitted', 'under_triage', 'forwarded', 'needs_revision'].includes(d.status)).length,
    completed: dockets.filter(d => ['approved', 'rejected', 'closed'].includes(d.status)).length,
  }), [dockets]);

  const filteredDockets = useMemo(() => {
    if (activeTab === 'active') return dockets.filter(d => ['submitted', 'under_triage', 'forwarded', 'needs_revision'].includes(d.status));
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
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200"><AlertTriangle className="w-3.5 h-3.5" /> Revision Needed</span>;
      case 'under_triage':
      case 'submitted':
      default:
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200"><Clock className="w-3.5 h-3.5" /> In Review</span>;
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-sky-950 rounded-3xl p-7 text-white shadow-md border border-slate-700/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 bg-sky-500/20 text-sky-300 text-[10px] font-bold px-3 py-1 rounded-full border border-sky-400/30">
              <UserCheck className="w-3.5 h-3.5 text-sky-400" />
              <span>Faculty Directives &amp; Administrative Channels</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-serif tracking-tight">
              Faculty Memos &amp; Institutional Dockets
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Submit curriculum memos, room allocations, examination reviews, or faculty leaves directly to Departmental Sub-Admins and Primary Administration with full transparent endorsement tracking.
            </p>
          </div>

          <div className="shrink-0">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="px-5 py-3.5 bg-sky-500 hover:bg-sky-400 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Submit Faculty Memo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-200/80 rounded-2xl max-w-fit">
        {[
          { id: 'all', label: 'All Memos', count: counts.all },
          { id: 'active', label: 'In Review', count: counts.active },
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
              activeTab === tab.id ? 'bg-slate-100 text-slate-700' : 'bg-slate-300/60 text-slate-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Roster */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 text-sky-600 animate-spin mx-auto" />
          <p className="text-xs font-semibold">Synchronizing faculty memos...</p>
        </div>
      ) : filteredDockets.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">No Memos Found</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No institutional memos or requests found in this view. Use the button above to originate an operational memo or academic request.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDockets.map((docket) => (
            <div
              key={docket.id}
              onClick={() => setSelectedDocket(docket)}
              className="bg-white rounded-3xl p-6 border border-slate-200 hover:border-sky-400 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="font-mono text-xs font-bold text-sky-900 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-200">
                    {docket.docketNumber}
                  </span>
                  {getStatusBadge(docket.status)}
                </div>

                <h3 className="font-serif font-bold text-slate-900 text-base group-hover:text-sky-900 transition-colors">
                  {docket.title}
                </h3>

                <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                  {docket.description}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                  <Building2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>{docket.currentStage}</span>
                </div>
                <span className="font-bold text-sky-700 group-hover:translate-x-1 transition-transform">
                  View Timeline →
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* INSPECT MODAL */}
      {selectedDocket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full p-6 sm:p-8 space-y-6 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-bold text-sky-900 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    {selectedDocket.docketNumber}
                  </span>
                  {getStatusBadge(selectedDocket.status)}
                </div>
                <h3 className="text-xl font-bold font-serif text-slate-900">
                  {selectedDocket.title}
                </h3>
                <div className="text-xs text-slate-500 mt-1">
                  Category: <strong>{selectedDocket.category}</strong> · Target: <strong>{selectedDocket.departmentTarget}</strong>
                </div>
              </div>

              <button
                onClick={() => setSelectedDocket(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Memo Content
              </h4>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                {selectedDocket.description}
              </div>

              {/* Attached Documents - View, Download, Print */}
              <div className="pt-1">
                <DocketAttachmentList
                  attachments={selectedDocket.attachments}
                  docketNumber={selectedDocket.docketNumber}
                />
              </div>
            </div>

            {/* Resolution */}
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

            {/* Timeline */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <span>Transparent Endorsements &amp; Remarks Trail</span>
              </h4>

              <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(selectedDocket.timeline || []).map((event, idx) => (
                  <div key={idx} className="relative">
                    <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-sky-600 border-2 border-white flex items-center justify-center text-white text-[10px]">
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

                      <div className="text-[11px] font-semibold text-sky-900">
                        {event.action} · {event.fromStage} → {event.toStage}
                      </div>

                      <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-100">
                        <strong>Official Remarks:</strong> {event.remarks}
                      </div>

                      {/* Event Attachments */}
                      {event.attachments && event.attachments.length > 0 && (
                        <div className="mt-2">
                          <DocketAttachmentList
                            attachments={event.attachments}
                            docketNumber={selectedDocket.docketNumber}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CREATE MEMO MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold font-serif text-slate-900">
                  Submit Operational Faculty Memo
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Originator: <strong>{currentActor.name}</strong> ({currentActor.email})
                </p>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMemo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Memo Subject
                </label>
                <input
                  type="text"
                  placeholder="e.g. Schedule Change for Batch A Physics / Lab Equipment Requisition"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-sky-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    {TEACHER_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="normal">Standard</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Target Department
                  </label>
                  <select
                    value={targetDept}
                    onChange={(e) => setTargetDept(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="General Operations">General Operations</option>
                    <option value="Admissions Department">Admissions Department</option>
                    <option value="Student Affairs">Student Affairs</option>
                    <option value="Super Administration">Super Administration</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Detailed Operational Notes
                </label>
                <textarea
                  rows={4}
                  placeholder="Detail the operational adjustment, affected batch, and recommended administrative action..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-sky-600"
                />
              </div>

              {/* Supporting Document Uploads */}
              <div className="pt-1">
                <DocketAttachmentUploader
                  attachments={newAttachments}
                  onChange={setNewAttachments}
                  maxFiles={6}
                  label="Attach Lesson Plans, Syllabus or Supporting Files"
                />
              </div>

              {createError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
                  {createError}
                </div>
              )}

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
                  className="px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Dispatch Memo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
