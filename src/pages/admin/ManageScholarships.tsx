import React, { useEffect, useState } from 'react';
import { auth } from '../../firebase';
import { 
  HeartHandshake, 
  Search, 
  Filter, 
  Eye, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  X, 
  FileText, 
  User, 
  Phone, 
  Mail, 
  Award, 
  Calendar, 
  Clock, 
  Building2,
  Check,
  Download
} from 'lucide-react';
import { ScholarshipApplication } from '../../types';
import { 
  getScholarshipApplications, 
  updateScholarshipStatus, 
  deleteScholarshipApplication 
} from '../../services/scholarshipService';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';

export default function ManageScholarships() {
  const [applications, setApplications] = useState<ScholarshipApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Review Modal State
  const [selectedApp, setSelectedApp] = useState<ScholarshipApplication | null>(null);
  const [photoViewer, setPhotoViewer] = useState<{url:string;id:string;name:string;cnic:string}|null>(null);
  const [resolvedPhotos, setResolvedPhotos] = useState<Record<string,string>>({});
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await getScholarshipApplications();
      setApplications(list);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to fetch scholarship applications.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let active = true;
    const privatePhotos = applications.filter((app:any) => typeof app.applicantPhotoBase64 === 'string' && app.applicantPhotoBase64.startsWith('{'));
    if (!privatePhotos.length) return () => { active = false; };
    const user = auth.currentUser;
    if (!user) return () => { active = false; };
    (async () => {
      const token = await user.getIdToken();
      const resolved: Record<string,string> = {};
      await Promise.all(privatePhotos.map(async (app:any) => {
        try {
          const response = await fetch('/api/cloudinary/access', { method:'POST', headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'}, body:JSON.stringify(app._sourceCollection === 'applications' ? {scholarshipApplicationId:app.id,field:'profilePhoto'} : {scholarshipApplicationId:app.id,field:'profilePhoto'}) });
          const result = await response.json().catch(() => ({}));
          if (response.ok && result.url) resolved[app.id] = String(result.url);
        } catch (error) { console.warn('Scholarship profile photo preview failed:', error); }
      }));
      if (active) setResolvedPhotos(prev => ({...prev,...resolved}));
    })();
    return () => { active = false; };
  }, [applications]);

  const openReviewModal = (app: ScholarshipApplication) => {
    setSelectedApp(app);
    setReviewerNotes(app.reviewerNotes || '');
  };

  const handleUpdateStatus = async (status: 'approved' | 'rejected' | 'under_review') => {
    if (!selectedApp?.id) return;
    try {
      setActionLoading(true);
      await updateScholarshipStatus(selectedApp.id, status, reviewerNotes, 'Admin Reviewer', (selectedApp as any)._sourceCollection || 'scholarship_applications');
      setToast({ 
        type: 'success', 
        text: `Application marked as ${status.replace('_', ' ').toUpperCase()}` 
      });
      setSelectedApp(null);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update application status.' });
    } finally {
      setActionLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const target = applications.find(item => item.id === deleteTarget.id) as any;
      await deleteScholarshipApplication(deleteTarget.id, target?._sourceCollection || 'scholarship_applications');
      setToast({ type: 'success', text: 'Application removed.' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete application.' });
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered applications
  const filtered = applications.filter(app => {
    const matchesSearch = 
      String(app.applicantName || '').toLowerCase().includes(search.toLowerCase()) ||
      String(app.fatherName || '').toLowerCase().includes(search.toLowerCase()) ||
      String(app.programAppliedFor || '').toLowerCase().includes(search.toLowerCase()) ||
      String(app.scholarshipType || '').toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">Approved</span>;
      case 'rejected':
        return <span className="px-2.5 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full">Rejected</span>;
      case 'under_review':
        return <span className="px-2.5 py-1 bg-sky-100 text-sky-800 text-xs font-bold rounded-full">Under Review</span>;
      default:
        return <span className="px-2.5 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-full">Pending</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold uppercase tracking-wider mb-1">
            <HeartHandshake className="w-3.5 h-3.5 text-sky-600" />
            <span>Aid & Concessions</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Scholarship Applications
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review submitted student dossiers, board marks, financial affidavits, and issue scholarship determinations.
          </p>
        </div>

        {/* Counts summary */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1.5 bg-slate-100 rounded-xl text-slate-700">
            Total: {applications.length}
          </span>
          <span className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl">
            Pending: {applications.filter(a => a.status === 'pending').length}
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, father name, or program..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-sky-500 outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {['all', 'pending', 'under_review', 'approved', 'rejected'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {st === 'all' ? 'All Applications' : st.replace('_', ' ').toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-sky-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading scholarship records...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <HeartHandshake className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No applications found matching the criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4">Applicant</th>
                  <th className="py-3.5 px-4">Program & Aggregate</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Submitted</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(app => (
                  <tr key={app.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Applicant */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => (app as any).applicantPhotoBase64 && setPhotoViewer({url:(app as any).applicantPhotoBase64,id:app.id!,name:app.applicantName,cnic:app.cnic})} className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0" title="View candidate photograph">
                          {resolvedPhotos[app.id!] || ((app as any).applicantPhotoBase64 && !(app as any).applicantPhotoBase64.startsWith('{') ? (app as any).applicantPhotoBase64 : '') ? <img src={resolvedPhotos[app.id!] || (app as any).applicantPhotoBase64} alt={app.applicantName} className="w-full h-full object-cover"/> : <div className="w-full h-full flex items-center justify-center font-bold font-serif text-slate-700">{(app.applicantName || 'A').charAt(0)}</div>}
                        </button>
                        <div>
                          <div className="font-bold text-slate-900">{app.applicantName}</div>
                          <div className="text-[11px] text-slate-400">S/D/O {app.fatherName}</div>
                        </div>
                      </div>
                    </td>

                    {/* Program & Aggregate */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{app.programAppliedFor}</div>
                      <div className="text-[11px] text-emerald-700 font-bold">
                        {app.obtainedMarks}/{app.totalMarks} ({app.percentage}%)
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-700">
                        {app.scholarshipType}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(app.status)}
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3.5 px-4 text-slate-500 text-xs">
                      {app.createdAt?.toDate ? app.createdAt.toDate().toLocaleDateString('en-GB') : 'Recent'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openReviewModal(app)}
                          className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Review</span>
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: app.id!, name: app.applicantName })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 space-y-6">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
                  Application Review
                </span>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  {selectedApp.applicantName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedApp(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Applicant Profile Card */}
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <button type="button" onClick={() => (selectedApp as any).applicantPhotoBase64 && setPhotoViewer({url:(selectedApp as any).applicantPhotoBase64,id:selectedApp.id!,name:selectedApp.applicantName,cnic:selectedApp.cnic})} className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white" title="View, download or print candidate photograph">
                {resolvedPhotos[selectedApp.id!] || ((selectedApp as any).applicantPhotoBase64 && !(selectedApp as any).applicantPhotoBase64.startsWith('{') ? (selectedApp as any).applicantPhotoBase64 : '') ? <img src={resolvedPhotos[selectedApp.id!] || (selectedApp as any).applicantPhotoBase64} alt={selectedApp.applicantName} className="h-full w-full object-cover"/> : <span className="flex h-full items-center justify-center text-xs text-slate-500">Photo unavailable</span>}
              </button>
              <div><p className="text-sm font-bold text-slate-900">{selectedApp.applicantName}</p><p className="mt-1 text-[11px] text-slate-500">Candidate profile photograph · Select photo to view, download or print</p></div>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Father / Guardian:</span>
                <span className="font-bold text-slate-800">{selectedApp.fatherName}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Phone Number:</span>
                <span className="font-bold text-slate-800">{selectedApp.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Email:</span>
                <span className="font-bold text-slate-800">{selectedApp.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Program Applied:</span>
                <span className="font-bold text-slate-800">{selectedApp.programAppliedFor}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Scholarship Type:</span>
                <span className="font-bold text-amber-700">{selectedApp.scholarshipType}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Academic Aggregate:</span>
                <span className="font-bold text-emerald-700">{selectedApp.percentage}% ({selectedApp.obtainedMarks}/{selectedApp.totalMarks})</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Household Income:</span>
                <span className="font-bold text-slate-800">{selectedApp.householdIncome || 'N/A'}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 block font-medium">Residential Address:</span>
                <span className="font-bold text-slate-800">{selectedApp.address || 'N/A'}</span>
              </div>
            </div>

            {/* Detailed household financial assessment */}
            <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-bold text-slate-900 text-sm">Household & Financial Assessment</h4>
                <span className="text-[10px] font-bold uppercase tracking-wide text-amber-800 bg-amber-100 border border-amber-200 rounded-full px-2 py-1">Confidential</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  ["Father's occupation", selectedApp.fatherOccupation],
                  ["Father's employment", selectedApp.fatherEmploymentStatus],
                  ["Mother's occupation", selectedApp.motherOccupation],
                  ["Mother's employment", selectedApp.motherEmploymentStatus],
                  ["Total family members", selectedApp.familySize],
                  ["Earning members", selectedApp.earningMembers],
                  ["Financial dependents", selectedApp.dependentsCount],
                  ["Siblings studying", selectedApp.siblingsInEducation],
                  ["Monthly household income", selectedApp.monthlyIncomeAmount != null ? `PKR ${Number(selectedApp.monthlyIncomeAmount).toLocaleString()}` : undefined],
                  ["Monthly household expenses", selectedApp.monthlyExpenses != null ? `PKR ${Number(selectedApp.monthlyExpenses).toLocaleString()}` : undefined],
                  ["Housing", selectedApp.housingStatus],
                  ["Monthly rent", selectedApp.monthlyRent != null ? `PKR ${Number(selectedApp.monthlyRent).toLocaleString()}` : undefined],
                  ["Income bracket", selectedApp.householdIncome],
                  ["Scholarship requested", selectedApp.requestedScholarship],
                  ["Requested duration", selectedApp.scholarshipDuration],
                  ["Other financial support", selectedApp.existingFinancialSupport]
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-xl bg-white/80 border border-amber-100 p-2.5">
                    <span className="block text-slate-500 mb-1">{label}</span>
                    <strong className="text-slate-900">{value == null || value === '' ? 'Not provided' : String(value)}</strong>
                  </div>
                ))}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 block mb-1">Family members & their occupations</span>
                <p className="whitespace-pre-wrap rounded-xl bg-white border border-amber-100 p-3 text-xs text-slate-800">{selectedApp.familyMembersDetails || 'Not provided'}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><span className="text-xs font-bold text-slate-700 block mb-1">Family assets / property</span><p className="whitespace-pre-wrap rounded-xl bg-white border border-amber-100 p-3 text-xs text-slate-800">{selectedApp.familyAssets || 'Not provided'}</p></div>
                <div><span className="text-xs font-bold text-slate-700 block mb-1">Loans / debts</span><p className="whitespace-pre-wrap rounded-xl bg-white border border-amber-100 p-3 text-xs text-slate-800">{selectedApp.outstandingDebts || 'Not provided'}</p></div>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-700 block mb-1">Financial hardship explanation</span>
                <p className="whitespace-pre-wrap rounded-xl bg-white border border-amber-100 p-3 text-xs leading-relaxed text-slate-800">{selectedApp.financialHardship || 'Not provided'}</p>
              </div>
            </section>

            {/* Statement of Purpose */}
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1">
                Statement of Purpose / Justification:
              </span>
              <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-200/60 text-slate-800 text-xs sm:text-sm leading-relaxed italic">
                "{selectedApp.reason}"
              </div>
            </div>

            {/* Custom Dynamic Form Responses & Yes/No Questions */}
            {selectedApp.customFields && Object.keys(selectedApp.customFields).length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Additional Questionnaire &amp; Custom Field Responses:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  {Object.entries(selectedApp.customFields).map(([key, val]) => (
                    <div key={key}>
                      <span className="text-slate-500 block text-[11px] capitalize">
                        {key.replace(/^custom_|_/g, ' ').trim()}
                      </span>
                      <strong className="text-slate-900 text-xs">
                        {val === 'Yes' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[11px] font-bold">
                            Yes
                          </span>
                        ) : val === 'No' ? (
                          <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-[11px] font-bold">
                            No
                          </span>
                        ) : (
                          String(val)
                        )}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Uploaded Verification Documents (3 Mandatory + 1 Optional) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Verification Documents Checklist
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200">
                  3 Mandatory • 1 Optional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 1. Candidate CNIC */}
                {(() => {
                  const docUrl = selectedApp.candidateCnicDoc || (selectedApp.supportingDocumentsBase64 && selectedApp.supportingDocumentsBase64[0]);
                  return (
                    <div className={`p-2.5 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[11px] text-slate-900">1. Candidate CNIC / B-Form</span>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-red-100 text-red-700">* Mandatory</span>
                      </div>
                      {docUrl ? (
                        <a href={docUrl} target="_blank" rel="noopener noreferrer" className="block h-24 rounded-lg overflow-hidden border border-slate-200 bg-white">
                          <img src={docUrl} alt="Candidate CNIC" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                        </a>
                      ) : (
                        <div className="h-24 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">Not Attached</div>
                      )}
                    </div>
                  );
                })()}

                {/* 2. Parents CNIC */}
                {(() => {
                  const docUrl = selectedApp.parentCnicDoc || (selectedApp.supportingDocumentsBase64 && selectedApp.supportingDocumentsBase64[1]);
                  return (
                    <div className={`p-2.5 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[11px] text-slate-900">2. Parents CNIC (Both Sides)</span>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-red-100 text-red-700">* Mandatory</span>
                      </div>
                      {docUrl ? (
                        <a href={docUrl} target="_blank" rel="noopener noreferrer" className="block h-24 rounded-lg overflow-hidden border border-slate-200 bg-white">
                          <img src={docUrl} alt="Parents CNIC" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                        </a>
                      ) : (
                        <div className="h-24 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">Not Attached</div>
                      )}
                    </div>
                  );
                })()}

                {/* 3. Last Exam DMC */}
                {(() => {
                  const docUrl = selectedApp.lastExamDmcDoc || (selectedApp.supportingDocumentsBase64 && selectedApp.supportingDocumentsBase64[2]);
                  return (
                    <div className={`p-2.5 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[11px] text-slate-900">3. Last Exam DMC / Marksheet</span>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-red-100 text-red-700">* Mandatory</span>
                      </div>
                      {docUrl ? (
                        <a href={docUrl} target="_blank" rel="noopener noreferrer" className="block h-24 rounded-lg overflow-hidden border border-slate-200 bg-white">
                          <img src={docUrl} alt="Last Exam DMC" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                        </a>
                      ) : (
                        <div className="h-24 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">Not Attached</div>
                      )}
                    </div>
                  );
                })()}

                {/* 4. Home Income Proof (Optional) */}
                {(() => {
                  const docUrl = selectedApp.incomeProofDoc || (selectedApp.supportingDocumentsBase64 && selectedApp.supportingDocumentsBase64[3]);
                  return (
                    <div className={`p-2.5 rounded-xl border ${docUrl ? 'bg-emerald-50/30 border-emerald-200' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-[11px] text-slate-900">4. Household Income Proof</span>
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">Optional</span>
                      </div>
                      {docUrl ? (
                        <a href={docUrl} target="_blank" rel="noopener noreferrer" className="block h-24 rounded-lg overflow-hidden border border-slate-200 bg-white">
                          <img src={docUrl} alt="Household Income Proof" className="w-full h-full object-cover hover:scale-105 transition-transform" />
                        </a>
                      ) : (
                        <div className="h-24 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[11px] text-slate-400 bg-white">Not Attached (Optional)</div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Reviewer Notes Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Committee Decision Notes / Concession Percentage:
              </label>
              <textarea
                rows={2}
                value={reviewerNotes}
                onChange={(e) => setReviewerNotes(e.target.value)}
                placeholder="e.g. Awarded 50% tuition waiver based on Board 1st Division..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            {/* Actions Bar */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus('under_review')}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Mark Under Review
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus('rejected')}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-xl transition-colors border border-red-200 cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus('approved')}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Approve Scholarship</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {photoViewer && <DocumentViewerModal isOpen={true} onClose={() => setPhotoViewer(null)} documentTitle="Candidate Profile Photograph" documentUrl={photoViewer.url} workspaceApplicationId={(applications.find(item=>item.id===photoViewer.id) as any)?._sourceCollection==='applications'?photoViewer.id:undefined} scholarshipApplicationId={(applications.find(item=>item.id===photoViewer.id) as any)?._sourceCollection==='applications'?photoViewer.id:undefined} scholarshipRegistrationId={(applications.find(item=>item.id===photoViewer.id) as any)?._sourceCollection==='scholarship_applications'?photoViewer.id:undefined} documentField="profilePhoto" applicantName={photoViewer.name} applicantCnic={photoViewer.cnic}/>}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="Scholarship Application"
          onConfirm={confirmDelete}
          onClose={() => setDeleteTarget(null)}
          isDeleting={isDeleting}
        />
      )}

      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

    </div>
  );
}
