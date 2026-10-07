import React, { useState, useEffect, useMemo } from 'react';
import { 
  MessageSquare, Search, Filter, ShieldCheck, ArrowRight, CheckCircle2, 
  XCircle, Clock, Send, AlertTriangle, FileText, User, ChevronRight, 
  Layers, ExternalLink, RefreshCw, X, Eye, ShieldAlert, Award, 
  Building2, CornerUpRight, ArrowUpRight, HelpCircle, Check, Loader2,
  Paperclip
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { 
  CommunicationDocket, 
  DocketTimelineEvent, 
  DocketStatus, 
  DocketCategory, 
  DocketPriority,
  ActionType,
  DocketAttachment 
} from '../../types/communication';
import { 
  DocketAttachmentUploader,
  DocketAttachmentList
} from '../../components/common/DocketAttachmentManager';
import { 
  subscribeToDockets, 
  forwardDocket, 
  endorseDocket, 
  requestRevisionOnDocket, 
  approveDocket, 
  rejectDocket,
  createCommunicationDocket,
  deleteDocket,
  CurrentActorInfo
} from '../../services/communicationDocketService';
import { ADMIN_DEPARTMENTS } from '../../services/adminNavigationConfig';

const ALL_CATEGORIES: DocketCategory[] = [
  'Academic Grievance',
  'Fee & Financial Concession',
  'Leave of Absence',
  'Certificate / Document Request',
  'Examination Review',
  'Faculty Operational Memo',
  'General Administrative Petition'
];

export default function ManageCommunicationDockets() {
  const { userData } = useAuth();
  
  const isSuperAdmin = 
    userData?.isSuperAdmin || 
    userData?.canManageAdmins || 
    userData?.email === 'integratedstudysolutionsinfo@gmail.com' || 
    userData?.email === 'niaz.muhammad758@gmail.com';

  const currentActor: CurrentActorInfo = useMemo(() => ({
    uid: userData?.uid || 'admin_user',
    name: userData?.displayName || (isSuperAdmin ? 'Primary Director' : 'Sub-Admin Officer'),
    email: userData?.email || 'admin@iss.edu',
    role: isSuperAdmin ? 'superadmin' : 'subadmin',
    department: userData?.department || 'General Operations'
  }), [userData, isSuperAdmin]);

  const [dockets, setDockets] = useState<CommunicationDocket[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'forwarded' | 'revision' | 'approved' | 'rejected'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  
  // Modal states
  const [inspectDocket, setInspectDocket] = useState<CommunicationDocket | null>(null);
  const [actionModalType, setActionModalType] = useState<'forward' | 'endorse' | 'revision' | 'approve' | 'reject' | null>(null);
  const [actionRemarks, setActionRemarks] = useState('');
  const [targetDepartment, setTargetDepartment] = useState('Super Administration');
  const [targetOfficerEmail, setTargetOfficerEmail] = useState('');
  const [rejectionReason, setRejectionReason] = useState('Does not fulfill institutional criteria');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [escalateToSuperAdmin, setEscalateToSuperAdmin] = useState(true);
  const [submittingAction, setSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionAttachments, setActionAttachments] = useState<DocketAttachment[]>([]);

  // New Memo Modal state
  const [isNewMemoOpen, setIsNewMemoOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<DocketCategory>('General Administrative Petition');
  const [newPriority, setNewPriority] = useState<DocketPriority>('normal');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetDept, setNewTargetDept] = useState('Student Affairs');
  const [newAttachments, setNewAttachments] = useState<DocketAttachment[]>([]);
  const [newMemoError, setNewMemoError] = useState<string | null>(null);
  const [creatingMemo, setCreatingMemo] = useState(false);

  useEffect(() => {
    const unsub = subscribeToDockets(
      currentActor,
      Boolean(isSuperAdmin),
      (data) => {
        setDockets(data);
        setLoading(false);
        // Sync open inspection docket if it was updated
        if (inspectDocket) {
          const fresh = data.find(d => d.id === inspectDocket.id);
          if (fresh) setInspectDocket(fresh);
        }
      },
      () => setLoading(false)
    );

    return () => unsub();
  }, [currentActor, isSuperAdmin]);

  // Tab filtering
  const filteredDockets = useMemo(() => {
    return dockets.filter(d => {
      // Tab filter
      if (activeTab === 'pending' && !['submitted', 'under_triage'].includes(d.status)) return false;
      if (activeTab === 'forwarded' && d.status !== 'forwarded') return false;
      if (activeTab === 'revision' && d.status !== 'needs_revision') return false;
      if (activeTab === 'approved' && d.status !== 'approved') return false;
      if (activeTab === 'rejected' && d.status !== 'rejected') return false;

      // Category filter
      if (selectedCategory !== 'all' && d.category !== selectedCategory) return false;

      // Department filter
      if (selectedDepartment !== 'all' && d.departmentTarget !== selectedDepartment) return false;

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesNumber = d.docketNumber?.toLowerCase().includes(query);
        const matchesTitle = d.title?.toLowerCase().includes(query);
        const matchesOriginator = d.originatorName?.toLowerCase().includes(query) || d.originatorEmail?.toLowerCase().includes(query);
        const matchesRoll = d.originatorRollNo?.toLowerCase().includes(query);
        return matchesNumber || matchesTitle || matchesOriginator || matchesRoll;
      }

      return true;
    });
  }, [dockets, activeTab, selectedCategory, selectedDepartment, searchTerm]);

  // Counts for tabs
  const tabCounts = useMemo(() => {
    return {
      all: dockets.length,
      pending: dockets.filter(d => ['submitted', 'under_triage'].includes(d.status)).length,
      forwarded: dockets.filter(d => d.status === 'forwarded').length,
      revision: dockets.filter(d => d.status === 'needs_revision').length,
      approved: dockets.filter(d => d.status === 'approved').length,
      rejected: dockets.filter(d => d.status === 'rejected').length
    };
  }, [dockets]);

  // Action submission handler
  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectDocket) return;

    if (!actionRemarks.trim()) {
      setActionError('Official remarks are mandatory for institutional records.');
      return;
    }

    setSubmittingAction(true);
    setActionError(null);

    try {
      if (actionModalType === 'forward') {
        await forwardDocket(inspectDocket, {
          toDepartment: targetDepartment,
          targetOfficerEmail: targetOfficerEmail.trim() || undefined,
          remarks: actionRemarks,
          attachments: actionAttachments,
          currentActor
        });
      } else if (actionModalType === 'endorse') {
        await endorseDocket(inspectDocket, {
          remarks: actionRemarks,
          attachments: actionAttachments,
          currentActor,
          escalateToSuperAdmin
        });
      } else if (actionModalType === 'revision') {
        await requestRevisionOnDocket(inspectDocket, {
          remarks: actionRemarks,
          attachments: actionAttachments,
          currentActor
        });
      } else if (actionModalType === 'approve') {
        await approveDocket(inspectDocket, {
          resolutionSummary: resolutionSummary.trim() || 'Approved pursuant to institutional guidelines.',
          remarks: actionRemarks,
          attachments: actionAttachments,
          currentActor
        });
      } else if (actionModalType === 'reject') {
        await rejectDocket(inspectDocket, {
          rejectionReason,
          remarks: actionRemarks,
          currentActor
        });
      }

      setActionModalType(null);
      setActionRemarks('');
      setResolutionSummary('');
      setActionAttachments([]);
    } catch (err: any) {
      setActionError(err.message || 'Failed to execute docket action.');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Create administrative memo handler
  const handleCreateAdministrativeMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim()) return;

    setCreatingMemo(true);
    setNewMemoError(null);
    try {
      await createCommunicationDocket({
        title: newTitle,
        category: newCategory,
        priority: newPriority,
        description: newDescription,
        originator: currentActor,
        departmentTarget: newTargetDept,
        attachments: newAttachments
      });

      setIsNewMemoOpen(false);
      setNewTitle('');
      setNewDescription('');
      setNewAttachments([]);
    } catch (err: any) {
      setNewMemoError(`Error creating docket memo: ${err.message}`);
    } finally {
      setCreatingMemo(false);
    }
  };

  const getStatusBadge = (status: DocketStatus) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3.5 h-3.5" /> Approved</span>;
      case 'rejected':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200"><XCircle className="w-3.5 h-3.5" /> Rejected</span>;
      case 'forwarded':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200"><CornerUpRight className="w-3.5 h-3.5" /> Forwarded</span>;
      case 'needs_revision':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200"><AlertTriangle className="w-3.5 h-3.5" /> Revision Required</span>;
      case 'under_triage':
      case 'submitted':
      default:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-900 border border-blue-200"><Clock className="w-3.5 h-3.5" /> Under Triage</span>;
    }
  };

  const getPriorityBadge = (priority: DocketPriority) => {
    switch (priority) {
      case 'executive':
        return <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">Executive</span>;
      case 'urgent':
        return <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Urgent</span>;
      default:
        return <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Standard</span>;
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* 1. TOP HEADER & AUTHORITY BANNER */}
      <div className={`rounded-3xl p-7 text-white shadow-md relative overflow-hidden border ${
        isSuperAdmin 
          ? 'bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 border-blue-800/40' 
          : 'bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 border-slate-700/60'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                isSuperAdmin 
                  ? 'bg-amber-400 text-slate-950' 
                  : 'bg-blue-600 text-white border border-blue-400/40'
              }`}>
                {isSuperAdmin ? '👑 Executive Docket Hub' : `🛡️ Departmental Triage Desk • ${userData?.department || 'Operations'}`}
              </span>
              <span className="text-slate-300 text-xs bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10">
                Two-Way Institutional Governance
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold font-serif tracking-tight pt-1">
              {isSuperAdmin ? 'Institutional Communication & Dispatch' : `${userData?.department || 'Departmental'} Communication Desk`}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isSuperAdmin 
                ? 'Full oversight over institutional petitions, faculty memos, and student appeals with multi-tier forwarding, remarks trails, and binding decision stamps.' 
                : `Official queue for petitions assigned to the ${userData?.department || 'Operations'} department. Review student and teacher requests, append official remarks, and endorse upward.`}
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <button
              onClick={() => setIsNewMemoOpen(true)}
              className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Create Official Docket / Memo</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. STATS & SUMMARY STRIP */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Dockets</div>
          <div className="text-2xl font-black text-slate-900 mt-1">{tabCounts.all}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Under Triage</div>
          <div className="text-2xl font-black text-blue-900 mt-1">{tabCounts.pending}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Forwarded</div>
          <div className="text-2xl font-black text-purple-900 mt-1">{tabCounts.forwarded}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Revision Needed</div>
          <div className="text-2xl font-black text-amber-900 mt-1">{tabCounts.revision}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Approved</div>
          <div className="text-2xl font-black text-emerald-700 mt-1">{tabCounts.approved}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">Rejected</div>
          <div className="text-2xl font-black text-rose-700 mt-1">{tabCounts.rejected}</div>
        </div>
      </div>

      {/* 3. WORKSPACE CONTROLS & TABS */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        {/* Interactive Segmented Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
          {[
            { id: 'all', label: 'All Dockets', count: tabCounts.all },
            { id: 'pending', label: 'Pending Triage', count: tabCounts.pending },
            { id: 'forwarded', label: 'Forwarded / Endorsed', count: tabCounts.forwarded },
            { id: 'revision', label: 'Needs Revision', count: tabCounts.revision },
            { id: 'approved', label: 'Approved', count: tabCounts.approved },
            { id: 'rejected', label: 'Rejected', count: tabCounts.rejected }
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

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search docket number, student name, roll no..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-900"
            />
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-900"
            >
              <option value="all">All Docket Categories</option>
              {ALL_CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:border-blue-900"
            >
              <option value="all">All Department Queues</option>
              <option value="Super Administration">Super Administration</option>
              {ADMIN_DEPARTMENTS.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4. DOCKET ROSTER TABLE */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 text-blue-900 animate-spin mx-auto" />
          <p className="text-xs font-semibold">Synchronizing institutional dockets...</p>
        </div>
      ) : filteredDockets.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">No Dockets Matching Selected Criteria</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            There are currently no active communication dockets in this filter queue. New petitions filed by students or staff will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-5">Docket Reference</th>
                  <th className="py-3.5 px-4">Subject &amp; Category</th>
                  <th className="py-3.5 px-4">Originator</th>
                  <th className="py-3.5 px-4">Current Stage</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredDockets.map((docket) => {
                  return (
                    <tr 
                      key={docket.id} 
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => setInspectDocket(docket)}
                    >
                      {/* Reference */}
                      <td className="py-4 px-5">
                        <div className="font-mono font-bold text-slate-900 text-xs">
                          {docket.docketNumber}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {docket.priority && getPriorityBadge(docket.priority)}
                        </div>
                      </td>

                      {/* Subject & Category */}
                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-bold text-slate-900 text-xs truncate" title={docket.title}>
                          {docket.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span>{docket.category}</span>
                          {docket.attachments && docket.attachments.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-blue-700 font-semibold">
                              <Paperclip className="w-3 h-3" /> {docket.attachments.length}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Originator */}
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">
                          {docket.originatorName}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <span className="capitalize">{docket.originatorRole}</span>
                          {docket.originatorRollNo && (
                            <>
                              <span>·</span>
                              <span className="font-mono">{docket.originatorRollNo}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Current Stage */}
                      <td className="py-4 px-4">
                        <div className="font-semibold text-blue-950 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                          <span>{docket.currentStage}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Target: {docket.departmentTarget}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        {getStatusBadge(docket.status)}
                      </td>

                      {/* Action */}
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectDocket(docket);
                          }}
                          className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl transition text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. FULL TRANSPARENT DOCKET INSPECTION & DECISION MODAL */}
      {inspectDocket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full p-6 sm:p-8 space-y-6 my-auto max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="font-mono text-xs font-black text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                    {inspectDocket.docketNumber}
                  </span>
                  {getStatusBadge(inspectDocket.status)}
                  {getPriorityBadge(inspectDocket.priority)}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  {inspectDocket.title}
                </h3>
                <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                  <span>Category: <strong>{inspectDocket.category}</strong></span>
                  <span>·</span>
                  <span>Target: <strong>{inspectDocket.departmentTarget}</strong></span>
                  <span>·</span>
                  <span>Current Stage: <strong className="text-blue-900">{inspectDocket.currentStage}</strong></span>
                </div>
              </div>

              <button
                onClick={() => setInspectDocket(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Originator Information Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Requester</span>
                <strong className="text-slate-900 font-extrabold">{inspectDocket.originatorName}</strong>
                <div className="text-[11px] text-slate-500 capitalize">{inspectDocket.originatorRole}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Roll Number / ID</span>
                <strong className="font-mono text-slate-800">{inspectDocket.originatorRollNo || 'N/A'}</strong>
                <div className="text-[11px] text-slate-500">{inspectDocket.originatorProgram || 'General Enrollment'}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Email Address</span>
                <strong className="text-slate-800 break-all">{inspectDocket.originatorEmail}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact Phone</span>
                <strong className="text-slate-800">{inspectDocket.originatorPhone || 'On File'}</strong>
              </div>
            </div>

            {/* Petition Description */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                Petition Summary &amp; Grounds
              </h4>
              <div className="p-4 bg-white rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                {inspectDocket.description}
              </div>

              {/* Attached Documents - Receiver View, Download, Print */}
              <div className="pt-2">
                <DocketAttachmentList
                  attachments={inspectDocket.attachments}
                  docketNumber={inspectDocket.docketNumber}
                />
              </div>
            </div>

            {/* Resolution Seal if Approved or Rejected */}
            {inspectDocket.status === 'approved' && inspectDocket.resolutionSummary && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-950 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-emerald-900 font-extrabold uppercase text-[11px] mb-0.5">
                    Official Executive Sanction &amp; Resolution
                  </strong>
                  <p>{inspectDocket.resolutionSummary}</p>
                </div>
              </div>
            )}

            {inspectDocket.status === 'rejected' && inspectDocket.rejectionReason && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-950 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-rose-900 font-extrabold uppercase text-[11px] mb-0.5">
                    Official Rejection Grounds
                  </strong>
                  <p>{inspectDocket.rejectionReason}</p>
                </div>
              </div>
            )}

            {/* LIVE TRANSPARENT AUDIT TIMELINE */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-900" />
                  <span>Transparent Chronological Audit Trail &amp; Remarks</span>
                </h4>
                <span className="text-[11px] font-bold text-slate-400">
                  {inspectDocket.timeline?.length || 0} Events Recorded
                </span>
              </div>

              <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(inspectDocket.timeline || []).map((event, idx) => {
                  return (
                    <div key={event.id || idx} className="relative group">
                      {/* Timeline Node Dot */}
                      <div className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-[10px] shadow-xs ${
                        event.action === 'APPROVED' ? 'bg-emerald-600 text-white' :
                        event.action === 'REJECTED' ? 'bg-rose-600 text-white' :
                        event.action === 'FORWARDED' ? 'bg-purple-600 text-white' :
                        event.action === 'ENDORSED' ? 'bg-indigo-600 text-white' :
                        event.action === 'REVISION_REQUESTED' ? 'bg-amber-600 text-white' :
                        'bg-blue-900 text-white'
                      }`}>
                        {event.action === 'APPROVED' ? '✓' :
                         event.action === 'REJECTED' ? '✕' :
                         event.action === 'FORWARDED' ? '→' : '•'}
                      </div>

                      {/* Event Container */}
                      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/90 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <strong className="text-xs font-extrabold text-slate-900">{event.actorName}</strong>
                            <span className="text-[10px] uppercase font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                              {event.actorRole} {event.actorDepartment ? `• ${event.actorDepartment}` : ''}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-slate-400">
                            {event.createdAt ? new Date(event.createdAt).toLocaleString() : 'Just now'}
                          </span>
                        </div>

                        <div className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                          <span>Action: {event.action}</span>
                          <span>·</span>
                          <span className="text-slate-600">{event.fromStage} → {event.toStage}</span>
                        </div>

                        {/* Official Remarks */}
                        <div className="text-xs text-slate-800 bg-white p-3 rounded-xl border border-slate-200/60 leading-relaxed font-sans">
                          <strong>Official Remarks:</strong> {event.remarks}
                        </div>

                        {/* Event Attachments */}
                        {event.attachments && event.attachments.length > 0 && (
                          <div className="pt-2">
                            <DocketAttachmentList
                              attachments={event.attachments}
                              docketNumber={inspectDocket.docketNumber}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ACTION TRAY (Only if docket is still open for action) */}
            {inspectDocket.status !== 'approved' && inspectDocket.status !== 'rejected' && (
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Administrative Action Tray
                </h4>
                
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Endorse / Forward Upward */}
                  <button
                    onClick={() => {
                      setActionModalType('endorse');
                      setActionRemarks('');
                    }}
                    className="px-4 py-2.5 bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <ArrowUpRight className="w-4 h-4 text-amber-400" />
                    <span>Endorse &amp; Forward Upward</span>
                  </button>

                  {/* Forward Lateral */}
                  <button
                    onClick={() => {
                      setActionModalType('forward');
                      setActionRemarks('');
                    }}
                    className="px-4 py-2.5 bg-purple-900 hover:bg-purple-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CornerUpRight className="w-4 h-4 text-purple-200" />
                    <span>Transfer Department</span>
                  </button>

                  {/* Return for Revision */}
                  <button
                    onClick={() => {
                      setActionModalType('revision');
                      setActionRemarks('');
                    }}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Request Revision</span>
                  </button>

                  {/* Approve */}
                  <button
                    onClick={() => {
                      setActionModalType('approve');
                      setActionRemarks('');
                    }}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve &amp; Seal</span>
                  </button>

                  {/* Reject */}
                  <button
                    onClick={() => {
                      setActionModalType('reject');
                      setActionRemarks('');
                    }}
                    className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>

                  {/* Super admin delete */}
                  {isSuperAdmin && (
                    <button
                      onClick={async () => {
                        if (window.confirm('Delete this docket completely?')) {
                          await deleteDocket(inspectDocket.id);
                          setInspectDocket(null);
                        }
                      }}
                      className="ml-auto px-3 py-2 text-rose-600 hover:bg-rose-50 font-bold text-xs rounded-xl transition cursor-pointer"
                    >
                      Delete Docket
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Nested Action Execution Sub-Modal */}
            {actionModalType && (
              <div className="p-5 bg-slate-900 text-white rounded-2xl border border-slate-700 space-y-4 animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {actionModalType === 'forward' && 'Forward Docket to Another Department'}
                      {actionModalType === 'endorse' && 'Endorse Docket with Formal Remarks'}
                      {actionModalType === 'revision' && 'Return Docket for Originator Revision'}
                      {actionModalType === 'approve' && 'Authorize Official Institutional Approval'}
                      {actionModalType === 'reject' && 'Issue Formal Institutional Rejection'}
                    </span>
                  </h4>
                  <button
                    onClick={() => setActionModalType(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleExecuteAction} className="space-y-4">
                  {/* Forwarding Department Selection */}
                  {actionModalType === 'forward' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                          Destination Department
                        </label>
                        <select
                          value={targetDepartment}
                          onChange={(e) => setTargetDepartment(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                        >
                          <option value="Super Administration">Super Administration</option>
                          {ADMIN_DEPARTMENTS.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                          Specific Officer Email (Optional)
                        </label>
                        <input
                          type="email"
                          placeholder="e.g. accounts@iss.edu"
                          value={targetOfficerEmail}
                          onChange={(e) => setTargetOfficerEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Endorse Option */}
                  {actionModalType === 'endorse' && (
                    <div className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        id="escalateSuper"
                        checked={escalateToSuperAdmin}
                        onChange={(e) => setEscalateToSuperAdmin(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      <label htmlFor="escalateSuper" className="text-slate-300 font-semibold cursor-pointer">
                        Escalate and forward upward to Primary Super Admin for final sanction
                      </label>
                    </div>
                  )}

                  {/* Rejection Grounds */}
                  {actionModalType === 'reject' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                        Primary Policy Grounds for Rejection
                      </label>
                      <select
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                      >
                        <option value="Does not fulfill institutional policy criteria">Does not fulfill institutional policy criteria</option>
                        <option value="Incomplete / Fraudulent documentation submitted">Incomplete / Fraudulent documentation submitted</option>
                        <option value="Attendance threshold below minimum qualification standard">Attendance threshold below minimum qualification standard</option>
                        <option value="Exceeded maximum permitted concession quota">Exceeded maximum permitted concession quota</option>
                        <option value="Disciplinary violation recorded in academic file">Disciplinary violation recorded in academic file</option>
                        <option value="Beyond the statutory timeline for academic appeals">Beyond the statutory timeline for academic appeals</option>
                      </select>
                    </div>
                  )}

                  {/* Approval Resolution Summary */}
                  {actionModalType === 'approve' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                        Executive Resolution Terms
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Approved: 25% fee concession granted for Q2 / Leave authorized from 12th-15th"
                        value={resolutionSummary}
                        onChange={(e) => setResolutionSummary(e.target.value)}
                        required
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white"
                      />
                    </div>
                  )}

                  {/* Mandatory Remarks */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                      Official Remarks &amp; Officer Notes (Mandatory for Audit Trail)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Detail the justification, review findings, or specific instructions for the next officer or requester..."
                      value={actionRemarks}
                      onChange={(e) => setActionRemarks(e.target.value)}
                      required
                      className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500"
                    />
                  </div>

                  {/* Attachments for this official action */}
                  <div className="pt-1">
                    <DocketAttachmentUploader
                      attachments={actionAttachments}
                      onChange={setActionAttachments}
                      maxFiles={4}
                      label="Attach Sanction Order / Official Reference (Optional)"
                    />
                  </div>

                  {actionError && (
                    <div className="p-3 bg-red-950/80 border border-red-700 rounded-xl text-xs text-red-200">
                      {actionError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setActionModalType(null)}
                      className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingAction}
                      className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                      {submittingAction ? 'Recording Official Action...' : 'Commit Action & Update Timeline'}
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>
        </div>
      )}

      {/* 6. CREATE OFFICIAL MEMO / DOCKET MODAL */}
      {isNewMemoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold font-serif text-slate-900">
                  Originate Administrative Docket / Directive
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Originator: <strong>{currentActor.name}</strong> ({currentActor.department || 'Operations'})
                </p>
              </div>
              <button
                onClick={() => setIsNewMemoOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAdministrativeMemo} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Docket Title / Subject
                </label>
                <input
                  type="text"
                  placeholder="e.g. Schedule Audit for Midterm Exam Halls / Special Concession Evaluation"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    {ALL_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="normal">Standard</option>
                    <option value="urgent">Urgent</option>
                    <option value="executive">Executive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Target Department
                  </label>
                  <select
                    value={newTargetDept}
                    onChange={(e) => setNewTargetDept(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="Super Administration">Super Administration</option>
                    {ADMIN_DEPARTMENTS.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Detailed Operational Justification &amp; Notes
                </label>
                <textarea
                  rows={4}
                  placeholder="Outline the situation, referenced student or faculty, and requested administrative determination..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              {/* Attach Multiple Documents */}
              <div className="pt-1">
                <DocketAttachmentUploader
                  attachments={newAttachments}
                  onChange={setNewAttachments}
                  maxFiles={6}
                  label="Attach Official Supporting Documents & Files"
                />
              </div>

              {newMemoError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
                  {newMemoError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewMemoOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingMemo}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  {creatingMemo ? 'Origination in Progress...' : 'Submit & Register Docket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
