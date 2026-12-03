import React, { useEffect, useState } from 'react';
import { auth } from '../../firebase';
import { 
  X, CheckCircle2, XCircle, User, Phone, Mail, MapPin, 
  Calendar, BookOpen, Award, ShieldCheck, Building2, 
  GraduationCap, AlertCircle, FileText, Download, Printer, 
  Eye, Plus, Trash2, Clock, Check, Send, AlertTriangle, 
  ExternalLink, FileCheck, HelpCircle, Edit3, Heart, CreditCard, Users
} from 'lucide-react';
import DocumentViewerModal from '../common/DocumentViewerModal';
import EditAdmissionApplicationModal from './EditAdmissionApplicationModal';
import { applyAdmissionProvision, scheduleOfficeVisit } from '../../services/applicantService';

interface ReviewApplicationModalProps {
  app: any;
  onClose: () => void;
  onApprove: (app: any) => void;
  onReject: (appId: string, reason: string) => void;
  onStatusUpdated?: (updatedApp: any) => void;
}

interface DocItem {
  id: string;
  title: string;
  category: string;
  url?: string;
  uploadedAt?: string;
  isMissing: boolean;
  statusText?: string;
  isProvisionDoc?: boolean;
}

export default function ReviewApplicationModal({
  app,
  onClose,
  onApprove,
  onReject,
  onStatusUpdated
}: ReviewApplicationModalProps) {
  // Viewer state
  const [resolvedProfilePhoto, setResolvedProfilePhoto] = useState('');
  useEffect(() => {
    let active = true;
    const photo = String(app.photoBase64 || '');
    if (!photo) { setResolvedProfilePhoto(''); return () => { active = false; }; }
    if (!photo.startsWith('{')) { setResolvedProfilePhoto(photo); return () => { active = false; }; }
    const user = auth.currentUser;
    if (!user) { setResolvedProfilePhoto(''); return () => { active = false; }; }
    (async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/cloudinary/access', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(app._sourceCollection === 'applications' ? { workspaceApplicationId: app.id, field: 'profilePhoto' } : { applicationId: app.id, field: 'photoBase64' }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'Unable to load candidate photograph.');
        if (active) setResolvedProfilePhoto(String(result.url || ''));
      } catch (error) { console.warn('Candidate photo preview unavailable:', error); if (active) setResolvedProfilePhoto(''); }
    })();
    return () => { active = false; };
  }, [app.id, app.photoBase64, app._sourceCollection]);

  const [activeViewerDoc, setActiveViewerDoc] = useState<{
    title: string;
    url: string;
    field: string;
    date?: string;
  } | null>(null);

  // Edit Application Form Modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Rejection Drawer
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  // Provision Drawer
  const [isProvisionOpen, setIsProvisionOpen] = useState(false);
  const [provisionRemarks, setProvisionRemarks] = useState(app.provisionRemarks || '');
  const [reuploadDocIds, setReuploadDocIds] = useState<string[]>([]);
  const [customDocRequirements, setCustomDocRequirements] = useState<Array<{ id: string; label: string; description: string }>>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocDesc, setNewDocDesc] = useState('');
  const [provisionLoading, setProvisionLoading] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Office Visit Drawer
  const [isOfficeVisitOpen, setIsOfficeVisitOpen] = useState(false);
  const [visitDate, setVisitDate] = useState(
    app.officeVisitDate || app.officeVisitDetails?.scheduledDate || new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [visitTime, setVisitTime] = useState(app.officeVisitDetails?.scheduledTime || '10:00 AM');
  const [visitVenue, setVisitVenue] = useState(
    app.officeVisitDetails?.venue || 'ISS Admissions Office, Main Campus, Charsadda'
  );
  const [visitInstructions, setVisitInstructions] = useState(
    app.officeVisitDetails?.instructions || 'Please bring original CNIC / B-Form, Matric/F.Sc DMCs, and 4 passport size photographs.'
  );
  const [contactPerson, setContactPerson] = useState(app.officeVisitDetails?.contactPerson || 'Admissions Counselor Desk');
  const [visitLoading, setVisitLoading] = useState(false);

  // Marks & percentage calculations
  const obtained = Number(app.obtainedMarks) || Number(app.marksObtained) || 0;
  const total = Number(app.totalMarks) || 1100;
  const percentage = total > 0 ? ((obtained / total) * 100).toFixed(1) : '0';

  // Gather all uploaded & requested documents
  const documents: DocItem[] = [];

  // 1. Photo
  if (app.photoBase64) {
    documents.push({
      id: 'photo',
      title: 'Passport Photograph',
      category: 'Identity Bio',
      url: app.photoBase64,
      isMissing: false,
      statusText: 'Verified Quality'
    });
  }

  // Mandatory identity documents (new admission requirements)
  const requiredIdentityDocuments = [
    ['fatherCnicFrontDoc', 'Father CNIC — Front Side'],
    ['fatherCnicBackDoc', 'Father CNIC — Back Side'],
    ['motherCnicFrontDoc', 'Mother CNIC — Front Side'],
    ['motherCnicBackDoc', 'Mother CNIC — Back Side'],
    ['studentBFormDoc', 'Student B-Form / CRC']
  ] as const;
  if (!app._newFormFields) requiredIdentityDocuments.forEach(([key, title]) => {
    const url = (app as any)[key] || app.dynamicDocuments?.[key];
    documents.push({ id: key, title, category: 'Mandatory Identity Documents', url, isMissing: !url, statusText: url ? 'Document Attached' : 'Missing — Required' });
  });

  // 2. Candidate CNIC
  const candCnicUrl = app.candidateCnicDoc || app.dynamicDocuments?.candidateCnicDoc;
  if (!app._newFormFields) documents.push({
    id: 'candidateCnicDoc',
    title: 'Candidate CNIC / B-Form',
    category: 'Government ID',
    url: candCnicUrl,
    isMissing: !candCnicUrl,
    statusText: candCnicUrl ? 'Document Attached' : 'Missing Scan'
  });

  // 3. Parent CNIC
  const parentCnicUrl = app.parentCnicDoc || app.dynamicDocuments?.parentCnicDoc;
  if (!app._newFormFields) documents.push({
    id: 'parentCnicDoc',
    title: 'Father / Guardian CNIC',
    category: 'Guardian ID',
    url: parentCnicUrl,
    isMissing: !parentCnicUrl,
    statusText: parentCnicUrl ? 'Document Attached' : 'Missing Scan'
  });

  // 4. Last Exam DMC
  const dmcUrl = app.lastExamDmcDoc || app.dynamicDocuments?.lastExamDmcDoc;
  if (!app._newFormFields) documents.push({
    id: 'lastExamDmcDoc',
    title: 'Last Exam DMC / Transcript',
    category: 'Academic Record',
    url: dmcUrl,
    isMissing: !dmcUrl,
    statusText: dmcUrl ? 'Official DMC Attached' : 'Missing Marksheet'
  });

  // 5. School Leaving Certificate
  const slcUrl = app.slcDoc || app.dynamicDocuments?.slcDoc;
  if (slcUrl) {
    documents.push({
      id: 'slcDoc',
      title: 'School Leaving / Character Certificate',
      category: 'Prior Institution',
      url: slcUrl,
      isMissing: false,
      statusText: 'Official Certificate Attached'
    });
  }

  // 6. Fee Challan Receipt
  const feeChallanUrl = app.feeChallanDoc || app.dynamicDocuments?.feeChallanDoc;
  if (feeChallanUrl) {
    documents.push({
      id: 'feeChallanDoc',
      title: 'Bank Challan Deposit Slip Scan',
      category: 'Fee Payment',
      url: feeChallanUrl,
      isMissing: false,
      statusText: 'Challan Slip Attached'
    });
  }

  // 7. NOC / Equivalence
  const nocUrl = app.nocEquivalenceDoc || app.dynamicDocuments?.nocEquivalenceDoc;
  if (nocUrl) {
    documents.push({
      id: 'nocEquivalenceDoc',
      title: 'NOC / Equivalence Certificate',
      category: 'Special Credential',
      url: nocUrl,
      isMissing: false,
      statusText: 'Certificate Attached'
    });
  }

  // 8. Dynamic / Form Builder Documents
  if (app.dynamicDocuments) {
    Object.entries(app.dynamicDocuments).forEach(([docKey, docVal]) => {
      if (['photo', 'candidateCnicDoc', 'parentCnicDoc', 'lastExamDmcDoc', 'slcDoc', 'feeChallanDoc', 'nocEquivalenceDoc', 'fatherCnicFrontDoc', 'fatherCnicBackDoc', 'motherCnicFrontDoc', 'motherCnicBackDoc', 'studentBFormDoc'].includes(docKey)) return;
      if (typeof docVal === 'string' && (docVal.startsWith('data:') || docVal.startsWith('{'))) {
        const readableTitle = docKey
          .replace(/^doc_|_doc$/gi, '')
          .replace(/([A-Z])/g, ' $1')
          .replace(/_/g, ' ')
          .trim();
        documents.push({
          id: docKey,
          title: readableTitle.charAt(0).toUpperCase() + readableTitle.slice(1),
          category: 'Custom Upload',
          url: docVal,
          isMissing: false,
          statusText: 'Candidate Uploaded'
        });
      }
    });
  }

  // 6. Provision requested documents
  if (Array.isArray(app.provisionRequestedDocs)) {
    app.provisionRequestedDocs.forEach((pDoc: any) => {
      // Check if already in documents list
      const existing = documents.find(d => d.id === pDoc.id);
      if (existing) {
        if (pDoc.fileUrl) {
          existing.url = pDoc.fileUrl;
          existing.isMissing = false;
          existing.statusText = 'Re-uploaded via Provision';
        } else if (pDoc.status === 'pending') {
          existing.statusText = 'Re-upload Requested';
        }
      } else {
        documents.push({
          id: pDoc.id,
          title: pDoc.label || 'Provision Document',
          category: 'Provision Attachment',
          url: pDoc.fileUrl,
          isMissing: !pDoc.fileUrl,
          statusText: pDoc.status === 'uploaded' ? 'Submitted by Candidate' : 'Pending Candidate Submission',
          isProvisionDoc: true
        });
      }
    });
  }

  // New-form document references are kept in the student's original documents map.
  if (app._newFormDocuments && typeof app._newFormDocuments === 'object') {
    Object.entries(app._newFormDocuments).forEach(([key, url]) => {
      if (typeof url !== 'string' || !url) return;
      if (documents.some(item => item.id === key)) return;
      const title = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim();
      documents.push({
        id: key,
        title: title.charAt(0).toUpperCase() + title.slice(1),
        category: 'New Admission Form Upload',
        url,
        isMissing: false,
        statusText: 'Uploaded with new admission form',
      });
    });
  }

  // Handle Reject
  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onReject(app.id, reason);
  };

  // Add new document requirement to the provision draft
  const handleAddCustomDoc = () => {
    if (!newDocTitle.trim()) return;
    const docId = `prov_doc_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    setCustomDocRequirements(prev => [
      ...prev,
      {
        id: docId,
        label: newDocTitle.trim(),
        description: newDocDesc.trim() || 'Required for admission file clearance'
      }
    ]);
    setNewDocTitle('');
    setNewDocDesc('');
  };

  const handleRemoveCustomDoc = (id: string) => {
    setCustomDocRequirements(prev => prev.filter(d => d.id !== id));
  };

  // Toggle existing doc for re-upload request
  const toggleReuploadDoc = (docId: string) => {
    setReuploadDocIds(prev => 
      prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId]
    );
  };

  // Submit Administrative Provision
  const handleSubmitProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provisionRemarks.trim()) return;
    setProvisionLoading(true);

    try {
      // Build full requested documents list
      const requestedList: Array<{ id: string; label: string; description?: string; required?: boolean }> = [];

      // 1. Add selected re-upload docs
      reuploadDocIds.forEach(id => {
        const docObj = documents.find(d => d.id === id);
        requestedList.push({
          id,
          label: docObj ? docObj.title : id,
          description: `Clear re-upload requested by Admissions Board: ${docObj?.title || id}`,
          required: true
        });
      });

      // 2. Add custom newly required attachments
      customDocRequirements.forEach(item => {
        requestedList.push({
          id: item.id,
          label: item.label,
          description: item.description,
          required: true
        });
      });

      await applyAdmissionProvision(app.id, provisionRemarks, requestedList, 'Admissions Desk', app._sourceCollection || 'admission_applications');

      setActionSuccessMsg('Administrative Provision passed successfully. Application is placed in provision status.');
      setIsProvisionOpen(false);

      if (onStatusUpdated) {
        onStatusUpdated({
          ...app,
          status: 'provision',
          provisionRemarks,
          provisionRequestedDocs: requestedList.map(r => ({ ...r, status: 'pending' }))
        });
      }
    } catch (err: any) {
      console.error('Provision submission error:', err);
      alert(err.message || 'Failed to submit provision.');
    } finally {
      setProvisionLoading(false);
    }
  };

  // Submit Office Visit Call
  const handleSubmitOfficeVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitDate) return;
    setVisitLoading(true);

    try {
      const details = {
        scheduledDate: visitDate,
        scheduledTime: visitTime,
        venue: visitVenue,
        instructions: visitInstructions,
        contactPerson
      };

      await scheduleOfficeVisit(app.id, details, 'Admissions Desk', app._sourceCollection || 'admission_applications');

      setActionSuccessMsg('Office visit call successfully issued to student. Portal status updated.');
      setIsOfficeVisitOpen(false);

      if (onStatusUpdated) {
        onStatusUpdated({
          ...app,
          status: 'office_visit_scheduled',
          officeVisitDetails: details,
          officeVisitDate: visitDate,
          officeVisitNotes: visitInstructions
        });
      }
    } catch (err: any) {
      console.error('Schedule office visit error:', err);
      alert(err.message || 'Failed to schedule office visit.');
    } finally {
      setVisitLoading(false);
    }
  };

  // Download document helper
  const handleQuickDownload = (docItem: DocItem) => {
    if (!docItem.url) return;
    const sanitizedName = (app.fullName || 'Applicant').replace(/[^a-zA-Z0-9_-]/g, '_');
    const sanitizedTitle = docItem.title.replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = docItem.url.startsWith('data:image/png') ? 'png' : 'jpg';
    const link = document.createElement('a');
    link.href = docItem.url;
    link.download = `${sanitizedName}_${sanitizedTitle}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-['Poppins',sans-serif]">
        <div className="bg-white rounded-3xl max-w-5xl w-full p-6 sm:p-9 shadow-2xl border border-slate-100 max-h-[94vh] overflow-y-auto space-y-7 animate-in fade-in zoom-in-95 duration-200">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                  Admission Application Dossier &amp; Review
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                  app.status === 'approved' || app.status === 'admitted' ? 'bg-emerald-100 text-emerald-800' :
                  app.status === 'provision' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                  app.status === 'office_visit_scheduled' ? 'bg-sky-100 text-sky-800 border border-sky-300' :
                  app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                  'bg-amber-50 text-amber-900 border border-amber-200'
                }`}>
                  {app.status === 'verification_pending' ? 'Verification Pending' :
                   app.status === 'office_visit_scheduled' ? 'Office Visit Scheduled' :
                   app.status || 'Pending'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2">
                <h2 className="text-2xl font-extrabold text-slate-900">{app.fullName}</h2>
                <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-sky-700 bg-sky-50 border border-sky-300 px-3 py-0.5 rounded-xl">
                  <span className="text-[10px] text-sky-600 uppercase font-sans font-bold tracking-wider">Candidate Roll No:</span>
                  <span>{app.rollNo || 'Pending Registration'}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Application Tracking ID: <strong className="text-slate-700 font-mono">{app.id}</strong> · Submitted: {app.submittedAtStr || 'Recent'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!app._newFormFields && <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="px-3.5 py-2 bg-blue-950 hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Edit form details and records"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Application Form</span>
              </button>}
              <button 
                onClick={onClose} 
                className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer transition"
                title="Close Review"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Success banner if provision or office visit was just processed */}
          {actionSuccessMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs font-semibold flex items-center justify-between animate-in fade-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{actionSuccessMsg}</span>
              </div>
              <button 
                onClick={() => setActionSuccessMsg(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs cursor-pointer font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Existing Provision Notification banner if application is currently in provision */}
          {app.status === 'provision' && (
            <div className="p-4 bg-amber-50/90 border border-amber-300 rounded-2xl text-xs text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Active Administrative Provision: Application Pending Resolution</span>
              </div>
              <p className="text-slate-700 bg-white/70 p-3 rounded-xl border border-amber-200">
                <strong>Admin Remarks:</strong> {app.provisionRemarks || 'Pending additional documents from student.'}
              </p>
              {Array.isArray(app.provisionRequestedDocs) && app.provisionRequestedDocs.length > 0 && (
                <div className="pt-1">
                  <span className="font-bold text-amber-900 block text-[11px] mb-1">Requested Document Items:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {app.provisionRequestedDocs.map((req: any, idx: number) => (
                      <div key={idx} className="bg-white p-2 rounded-xl border border-amber-200 flex items-center justify-between">
                        <span className="font-medium text-slate-800">{req.label}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          req.status === 'uploaded' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {req.status === 'uploaded' ? 'Candidate Submitted' : 'Pending Upload'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Existing Office Visit Notification Banner */}
          {app.status === 'office_visit_scheduled' && app.officeVisitDetails && (
            <div className="p-4 bg-sky-50 border border-sky-300 rounded-2xl text-xs text-sky-950 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sky-900">
                <Building2 className="w-4 h-4 text-sky-600" />
                <span>Campus Office Visit Scheduled</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white/70 p-3 rounded-xl border border-sky-200">
                <div>
                  <span className="text-slate-500 block text-[10px]">Reporting Date &amp; Time</span>
                  <strong className="text-slate-900">{app.officeVisitDetails.scheduledDate} at {app.officeVisitDetails.scheduledTime || '10:00 AM'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Designated Venue</span>
                  <strong className="text-slate-900">{app.officeVisitDetails.venue || 'Admissions Office'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Contact Desk</span>
                  <strong className="text-slate-900">{app.officeVisitDetails.contactPerson || 'Admissions Counselor'}</strong>
                </div>
              </div>
              <p className="text-slate-600 text-[11px]">
                <strong>Student Instructions:</strong> {app.officeVisitDetails.instructions}
              </p>
            </div>
          )}

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Photo & Key Status (4 cols) */}
            <div className="lg:col-span-4 space-y-5 text-center">
              <div className="w-40 h-48 rounded-2xl overflow-hidden border-4 border-slate-200 shadow-md mx-auto bg-slate-100 relative group">
                {app.photoBase64 ? (
                  <>
                    {resolvedProfilePhoto ? <img src={resolvedProfilePhoto} alt={app.fullName} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500">{app.photoBase64.startsWith('{') ? 'Loading secure photo…' : 'Photo unavailable'}</div>}
                    <button
                      onClick={() => setActiveViewerDoc({
                        title: 'Candidate Passport Photograph',
                        url: app.photoBase64,
                        field: app._sourceCollection === 'applications' ? 'profilePhoto' : 'photoBase64',
                        date: app.submittedAtStr
                      })}
                      className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-4 h-4" /> Inspect Photo
                    </button>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4">
                    <User className="w-16 h-16 mb-2" />
                    <span className="text-[11px] font-medium">No photo provided</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-left space-y-2.5 text-xs">
                <div className="bg-sky-50/80 p-2.5 rounded-xl border border-sky-200">
                  <span className="text-sky-800 font-bold block uppercase tracking-wider text-[10px]">Pre-Assigned Roll Number</span>
                  <span className="font-mono font-extrabold text-sky-700 text-sm">{app.rollNo || 'Pending Final 1-Click'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Applied Program</span>
                  <span className="font-bold text-blue-950 text-sm">{app.enrolledProgram || app.course || app.programId || 'Academic Coaching'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Shift Preference</span>
                  <span className="font-semibold text-slate-700">{app.shiftPreference || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Documents Status</span>
                  <span className="font-bold text-slate-900">{documents.filter(d => !d.isMissing).length} of {documents.length} Uploaded</span>
                </div>
              </div>

              {app.status === 'rejected' && app.rejectionReason && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-left text-xs text-red-700">
                  <strong>Rejection Reason:</strong> {app.rejectionReason}
                </div>
              )}
            </div>

            {/* Right Column: Comprehensive Application Records (8 cols) */}
            <div className="lg:col-span-8 space-y-6 text-sm">
              
              {app._newFormFields && (
                <section className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">Submitted Form Details · {String(app._applicationKind || 'Application').replaceAll('_', ' ')}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                    {Object.entries(app._newFormFields).filter(([key]) => key !== 'documents').map(([key, value]) => (
                      <div key={key} className="min-w-0">
                        <span className="block text-xs text-slate-500">{key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</span>
                        <strong className="block break-words whitespace-pre-wrap text-xs text-slate-900">
                          {value === null || value === undefined || value === '' ? 'Not provided' :
                            typeof value === 'boolean' ? (value ? 'Yes' : 'No') :
                            Array.isArray(value) || typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Section A: Personal Information */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Section A: Personal Particulars</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div><span className="text-slate-500 block text-xs">Full Name</span> <strong className="text-slate-900">{app.fullName || app.name || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Father's Name</span> <strong className="text-slate-900">{app.fatherName || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Mother's Name</span> <strong className="text-slate-900">{app.motherName || 'On Record'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Date of Birth</span> <strong className="text-slate-900">{app.dob || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">CNIC / B-Form Number</span> <strong className="text-slate-900 font-mono">{app.cnic || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Gender / Blood Group</span> <strong className="text-slate-900">{app.gender || 'N/A'} · {app.bloodGroup || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Religion / Nationality</span> <strong className="text-slate-900">{app.religion || 'N/A'} · {app.nationality || 'Pakistani'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Domicile / Province</span> <strong className="text-slate-900">{app.domicile || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Student Email</span> <strong className="text-slate-900">{app.email || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Phone (WhatsApp)</span> <strong className="text-slate-900">{app.phone || 'N/A'} {app.landline ? `· Landline: ${app.landline}` : ''}</strong></div>
                  <div className="sm:col-span-2"><span className="text-slate-500 block text-xs">Permanent Postal Address</span> <strong className="text-slate-900">{app.permanentAddress || app.address || 'N/A'}</strong></div>
                  {app.currentAddress && app.currentAddress !== app.permanentAddress && (
                    <div className="sm:col-span-2"><span className="text-slate-500 block text-xs">Present / Mailing Address</span> <strong className="text-slate-900">{app.currentAddress}</strong></div>
                  )}
                </div>
              </div>

              {/* Family contacts, additional profile information and parent undertaking */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900">Family, Contact & Additional Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
                  {([['Father unavailable', app.fatherUnavailable ? 'Yes' : 'No'], ['Father Contact', app.fatherContact], ['Father WhatsApp', app.fatherWhatsApp], ['Mother Contact', app.motherContact], ['Mother WhatsApp', app.motherWhatsApp], ['Guardian Contact', app.guardianPhone || app.guardianPhoneNumber], ['Guardian WhatsApp', app.guardianWhatsApp], ['Last / Current School', app.lastCurrentSchool], ['Last / Current Class', app.lastCurrentClass], ['Last Exam Percentage', app.lastExamPercentage], ['English Proficiency', app.englishProficiency], ['Social Media Accounts', app.socialMediaAccounts], ['Hobbies', app.hobbies], ['Allergies', app.allergies], ['Medical Condition', app.medicalCondition || app.medicalHistory]] as [string, any][]).map(([label, value]) => <div key={label}><span className="text-slate-500 block">{label}</span><strong className="text-slate-900 whitespace-pre-wrap">{value || 'N/A'}</strong></div>)}
                  <div className="sm:col-span-2 border-t border-slate-200 pt-3"><span className="text-slate-500 block">Parent / Guardian Undertaking</span><strong className={app.parentUndertakingAccepted ? 'text-emerald-700' : 'text-rose-700'}>{app.parentUndertakingAccepted ? 'READ & ACCEPTED BY PARENT / GUARDIAN' : 'NOT ACCEPTED'}</strong><div>Parent / Guardian: {app.parentUndertakingParentName || 'N/A'} · Date: {app.parentUndertakingDate || 'N/A'}</div></div>
                </div>
              </div>

              {/* Section B: Academic History */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Section B: Academic Record &amp; Examination History</span>
                </h4>
                <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div><span className="text-slate-500 block text-xs">Previous School / College</span> <strong className="text-slate-900">{app.previousSchool || app.lastSchool || 'N/A'}</strong></div>
                    <div><span className="text-slate-500 block text-xs">Last Class Passed</span> <strong className="text-slate-900">{app.lastClassPassed || app.lastExamPassed || app.lastExam || 'N/A'}</strong></div>
                    <div><span className="text-slate-500 block text-xs">Passing Year</span> <strong className="text-slate-900">{app.lastPassingYear || app.passingYear || app.yearOfPassing || 'N/A'}</strong></div>
                  </div>

                  {/* Academic Records Table */}
                  {Array.isArray(app.academicRecords) && app.academicRecords.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <span className="text-[11px] font-bold text-slate-700 uppercase block mb-1.5">Previous Examinations Table:</span>
                      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[10px]">
                            <tr>
                              <th className="p-2">Exam</th>
                              <th className="p-2">Board / Univ</th>
                              <th className="p-2">Roll No</th>
                              <th className="p-2">Year</th>
                              <th className="p-2">Total</th>
                              <th className="p-2">Obt</th>
                              <th className="p-2">Grade</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {app.academicRecords.map((rec: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="p-2 font-bold text-slate-900">{rec.exam}</td>
                                <td className="p-2 text-slate-700">{rec.boardUniversity}</td>
                                <td className="p-2 font-mono text-slate-700">{rec.rollNumber || '—'}</td>
                                <td className="p-2 text-slate-700">{rec.passingYear}</td>
                                <td className="p-2 text-slate-700">{rec.totalMarks}</td>
                                <td className="p-2 font-bold text-emerald-800">{rec.obtainedMarks}</td>
                                <td className="p-2 text-slate-800 font-semibold">{rec.gradeDivision}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Section C: Program & Study Preference */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Section C: Program Discipline &amp; Campus Wing</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div><span className="text-slate-500 block text-xs">Campus / Faculty Division</span> <strong className="text-slate-900">{app.campusDivision || 'Main Campus'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Degree / Tier Level</span> <strong className="text-slate-900">{app.degreeLevel || 'Coaching Program'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Enrolled Program</span> <strong className="text-blue-950 font-bold">{app.course || app.enrolledProgram || 'Academic Coaching'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Shift Preference</span> <strong className="text-slate-900">{app.shiftPreference || 'Morning'} Shift</strong></div>
                </div>
              </div>

              {/* Section D: Guardian & Emergency Contact */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Section D: Guardian Particulars &amp; Emergency Contact</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div><span className="text-slate-500 block text-xs">Guardian Name</span> <strong className="text-slate-900">{app.guardianName || app.fatherName || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Relationship to Student</span> <strong className="text-slate-900">{app.relationToStudent || 'Father'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Guardian CNIC</span> <strong className="text-slate-900 font-mono">{app.guardianCnic || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Guardian Contact Phone</span> <strong className="text-slate-900">{app.guardianPhone || app.phone || 'N/A'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Guardian Occupation</span> <strong className="text-slate-900">{app.guardianOccupation || 'Not Specified'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Monthly Income Bracket</span> <strong className="text-slate-900">{app.guardianIncome || 'N/A'}</strong></div>
                  <div className="sm:col-span-2 pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 block text-xs">24/7 Designated Emergency Contact</span>
                    <strong className="text-rose-900 font-semibold">
                      {app.emergencyContactName ? `${app.emergencyContactName} (${app.emergencyContactRelation || 'Contact'}) — ${app.emergencyContactPhone}` : 'Parent Contact on Record'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Section E: Additional Required Records & Fees */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Section E: Fee Information, Medical Record &amp; Declarations</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                  <div><span className="text-slate-500 block text-xs">Bank Challan / Receipt No</span> <strong className="text-slate-900 font-mono">{app.feeChallanNo || 'Pending Submission'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Bank / Channel</span> <strong className="text-slate-900">{app.feeBankName || 'HBL / Official Desk'}</strong></div>
                  <div><span className="text-slate-500 block text-xs">Challan Deposit Date &amp; Amount</span> <strong className="text-slate-900">{app.feeDepositDate || 'N/A'} (PKR {app.feeAmount || 'N/A'})</strong></div>
                  <div><span className="text-slate-500 block text-xs">Medical History / Allergies</span> <strong className="text-slate-900">{app.medicalHistory || 'None / Fit'}</strong></div>
                  <div className="sm:col-span-2"><span className="text-slate-500 block text-xs">Sibling Enrolled Information</span> <strong className="text-slate-900">{app.siblingInfo || 'None'}</strong></div>
                  <div className="sm:col-span-2 pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 block text-xs">Digital Signatures on File</span>
                    <strong className="text-slate-900">
                      Applicant: {app.applicantSignature || app.fullName || 'Signed'} · Guardian: {app.parentSignature || app.fatherName || 'Signed'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Section D: Form Builder Custom Fields */}
              {app.customFields && Object.keys(app.customFields).length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />
                    <span>Section D: Dynamic Questionnaire &amp; Form Responses</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                    {Object.entries(app.customFields).map(([key, val]) => (
                      <div key={key}>
                        <span className="text-slate-500 block text-xs capitalize">
                          {key.replace(/^custom_|_/g, ' ').trim()}
                        </span>
                        <strong className="text-slate-900">
                          {val === 'Yes' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-xs font-bold">
                              Yes
                            </span>
                          ) : val === 'No' ? (
                            <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 text-xs font-bold">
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

              {/* SECTION E: UPLOADED DOCUMENTS & REVIEWS (CORE REQUIREMENT) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Section E: Uploaded Documentation &amp; Verification Vault</span>
                  </h4>
                  <span className="text-[11px] font-bold text-slate-500">
                    {documents.filter(d => !d.isMissing).length} Verified Files
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {documents.map((docItem) => (
                    <div 
                      key={docItem.id}
                      className={`p-3.5 rounded-2xl border transition flex flex-col justify-between space-y-3 ${
                        docItem.isMissing 
                          ? 'bg-rose-50/50 border-rose-200 text-rose-950'
                          : 'bg-white border-slate-200 hover:border-blue-400 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">
                            {docItem.category}
                          </span>
                          <h5 className="font-bold text-xs text-slate-900 truncate" title={docItem.title}>
                            {docItem.title}
                          </h5>
                          <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            docItem.isMissing 
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {docItem.statusText || (docItem.isMissing ? 'Not Uploaded' : 'Uploaded')}
                          </span>
                        </div>

                        {/* Thumbnail preview */}
                        {docItem.url && (
                          <div 
                            onClick={() => setActiveViewerDoc({
                              title: docItem.title,
                              url: docItem.url!,
                              field: docItem.id,
                              date: docItem.uploadedAt || app.submittedAtStr
                            })}
                            className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 cursor-pointer hover:ring-2 hover:ring-blue-600 transition"
                            title="Click to zoom in"
                          >
                            {docItem.url!.startsWith('{') ? <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-slate-500">PRIVATE</div> : <img src={docItem.url} alt="" className="w-full h-full object-cover" />}
                          </div>
                        )}
                      </div>

                      {/* Action buttons on card */}
                      <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                        {docItem.url ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setActiveViewerDoc({
                                title: docItem.title,
                                url: docItem.url!,
                                field: docItem.id,
                                date: docItem.uploadedAt || app.submittedAtStr
                              })}
                              className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg text-xs flex items-center gap-1 transition cursor-pointer"
                              title="Inspect document (Zoom, Print, Download)"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setActiveViewerDoc({ title: docItem.title, url: docItem.url!, field: docItem.id, date: docItem.uploadedAt || app.submittedAtStr })}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                              title="Download document"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-rose-600 font-semibold italic">
                            Document required
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>

          {/* DRAWER 1: PROVISION ACTION DRAWER */}
          {isProvisionOpen && (
            <form onSubmit={handleSubmitProvision} className="bg-amber-50/90 border border-amber-300 rounded-3xl p-6 space-y-5 animate-in slide-in-from-top-4 duration-200">
              <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-700" />
                  <div>
                    <h4 className="text-sm font-bold text-amber-950">Pass Administrative Provision on Application</h4>
                    <p className="text-xs text-amber-800">
                      Application will stay in Provision &amp; Pending Verification until the candidate uploads requested documents or clarifies remarks.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProvisionOpen(false)}
                  className="w-7 h-7 rounded-full bg-amber-200/80 text-amber-900 flex items-center justify-center font-bold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Remarks */}
              <div>
                <label className="block font-bold text-amber-950 text-xs mb-1">
                  Administrative Remarks &amp; Clarification Details *
                </label>
                <textarea
                  rows={3}
                  required
                  value={provisionRemarks}
                  onChange={e => setProvisionRemarks(e.target.value)}
                  placeholder="Detail the specific deficiency (e.g. Candidate CNIC scan is blurry. Please re-upload clear photo of front & back. Also provide Father's Income Certificate)..."
                  className="w-full p-3 bg-white border border-amber-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
                />
              </div>

              {/* Select Existing Documents to Re-Upload */}
              <div className="space-y-2">
                <label className="block font-bold text-amber-950 text-xs">
                  Request Re-upload of Existing Documents:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {documents.map((docItem) => (
                    <label 
                      key={docItem.id} 
                      className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer text-xs font-semibold transition ${
                        reuploadDocIds.includes(docItem.id)
                          ? 'bg-amber-200/60 border-amber-400 text-amber-950'
                          : 'bg-white border-amber-200 text-slate-700 hover:bg-amber-100/40'
                      }`}
                    >
                      <input 
                        type="checkbox"
                        checked={reuploadDocIds.includes(docItem.id)}
                        onChange={() => toggleReuploadDoc(docItem.id)}
                        className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4"
                      />
                      <span className="truncate">{docItem.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Add Additional New Document Requirements */}
              <div className="space-y-3 pt-2 border-t border-amber-200">
                <label className="block font-bold text-amber-950 text-xs">
                  Request Additional New Document Attachments:
                </label>

                {/* List of custom additions */}
                {customDocRequirements.length > 0 && (
                  <div className="space-y-1.5">
                    {customDocRequirements.map(item => (
                      <div key={item.id} className="bg-white p-2.5 rounded-xl border border-amber-300 flex items-center justify-between text-xs">
                        <div>
                          <strong className="text-slate-900">{item.label}</strong>
                          {item.description && <span className="text-slate-500 block text-[11px]">{item.description}</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomDoc(item.id)}
                          className="p-1 text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    type="text"
                    value={newDocTitle}
                    onChange={e => setNewDocTitle(e.target.value)}
                    placeholder="e.g. Father Income Certificate, Equivalence Certificate, Domicile..."
                    className="flex-1 p-2.5 bg-white border border-amber-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
                  />
                  <input
                    type="text"
                    value={newDocDesc}
                    onChange={e => setNewDocDesc(e.target.value)}
                    placeholder="Optional instruction / description"
                    className="flex-1 p-2.5 bg-white border border-amber-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-600 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomDoc}
                    disabled={!newDocTitle.trim()}
                    className="w-full sm:w-auto px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Field</span>
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProvisionOpen(false)}
                  className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={provisionLoading}
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-2"
                >
                  {provisionLoading ? (
                    <span>Applying Provision...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Issue Provision to Student</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* DRAWER 2: CALL FOR CAMPUS OFFICE VISIT */}
          {isOfficeVisitOpen && (
            <form onSubmit={handleSubmitOfficeVisit} className="bg-sky-50 border border-sky-300 rounded-3xl p-6 space-y-4 animate-in slide-in-from-top-4 duration-200">
              <div className="flex items-center justify-between border-b border-sky-200 pb-3">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-sky-800" />
                  <div>
                    <h4 className="text-sm font-bold text-sky-950">Approve Application &amp; Call for Campus Office Visit</h4>
                    <p className="text-xs text-sky-800">
                      Notifies student to visit campus for physical transcript verification prior to 1-Click final registration.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOfficeVisitOpen(false)}
                  className="w-7 h-7 rounded-full bg-sky-200/80 text-sky-900 flex items-center justify-center font-bold cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-sky-950 text-xs mb-1">Office Visit Scheduled Date *</label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={e => setVisitDate(e.target.value)}
                    className="w-full p-2.5 bg-white border border-sky-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-bold text-sky-950 text-xs mb-1">Reporting Time *</label>
                  <input
                    type="text"
                    required
                    value={visitTime}
                    onChange={e => setVisitTime(e.target.value)}
                    placeholder="e.g. 10:00 AM (Monday)"
                    className="w-full p-2.5 bg-white border border-sky-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-sky-950 text-xs mb-1">Campus Venue / Office Desk *</label>
                  <input
                    type="text"
                    required
                    value={visitVenue}
                    onChange={e => setVisitVenue(e.target.value)}
                    placeholder="ISS Admissions Office, Main Campus, Charsadda"
                    className="w-full p-2.5 bg-white border border-sky-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-hidden"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-sky-950 text-xs mb-1">Instructions &amp; Documents to Bring</label>
                  <textarea
                    rows={2}
                    value={visitInstructions}
                    onChange={e => setVisitInstructions(e.target.value)}
                    placeholder="Bring original CNIC, original Matric/F.Sc DMCs, and 4 passport size photos..."
                    className="w-full p-2.5 bg-white border border-sky-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOfficeVisitOpen(false)}
                  className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={visitLoading}
                  className="px-6 py-2.5 bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-md transition cursor-pointer flex items-center gap-2"
                >
                  {visitLoading ? (
                    <span>Scheduling...</span>
                  ) : (
                    <>
                      <Building2 className="w-4 h-4" />
                      <span>Issue Office Visit Call Pass</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* DRAWER 3: REJECTION FORM */}
          {rejecting && (
            <form onSubmit={handleRejectSubmit} className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-4">
              <h4 className="text-sm font-bold text-red-900">Specify Grounds for Application Rejection</h4>
              <textarea 
                rows={3} 
                required 
                value={reason} 
                onChange={e => setReason(e.target.value)} 
                placeholder="Specify reason for rejection (e.g. Incomplete eligibility criteria, invalid documentation, failed minimum threshold)..." 
                className="w-full p-3 bg-white border border-red-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden"
              />
              <div className="flex items-center gap-3">
                <button 
                  type="button" 
                  onClick={() => setRejecting(false)} 
                  className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          )}

          {/* MODAL FOOTER ACTIONS */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              Close Dossier
            </button>

            {app.status !== 'approved' && app.status !== 'admitted' && !rejecting && (
              <div className="flex flex-wrap items-center gap-2.5">
                
                {/* 1. Reject */}
                <button 
                  type="button" 
                  onClick={() => {
                    setIsProvisionOpen(false);
                    setIsOfficeVisitOpen(false);
                    setRejecting(true);
                  }} 
                  className="px-4 py-2.5 bg-red-50 text-red-700 hover:bg-red-100 font-bold text-xs rounded-xl cursor-pointer transition"
                >
                  Reject
                </button>

                {/* 2. Provision */}
                <button 
                  type="button" 
                  onClick={() => {
                    setRejecting(false);
                    setIsOfficeVisitOpen(false);
                    setIsProvisionOpen(prev => !prev);
                  }} 
                  className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl cursor-pointer transition shadow-xs flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Pass Provision</span>
                </button>

                {/* 3. Call for Office Visit */}
                <button 
                  type="button" 
                  onClick={() => {
                    setRejecting(false);
                    setIsProvisionOpen(false);
                    setIsOfficeVisitOpen(prev => !prev);
                  }} 
                  className="px-4 py-2.5 bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs rounded-xl cursor-pointer transition shadow-xs flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Call for Office Visit</span>
                </button>

                {/* 4. 1-Click Register Student */}
                <button 
                  type="button" 
                  onClick={() => onApprove(app)} 
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2 transition"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>1-Click Register Student</span>
                </button>

              </div>
            )}
          </div>

        </div>
      </div>

      {/* Interactive Modal Viewer for Documents */}
      {activeViewerDoc && (
        <DocumentViewerModal
          isOpen={true}
          onClose={() => setActiveViewerDoc(null)}
          documentTitle={activeViewerDoc.title}
          documentUrl={activeViewerDoc.url}
          applicationId={app._sourceCollection === 'applications' ? undefined : app.id}
          workspaceApplicationId={app._sourceCollection === 'applications' ? app.id : undefined}
          documentField={activeViewerDoc.field}
          applicantName={app.fullName}
          applicantCnic={app.cnic}
          documentDate={activeViewerDoc.date}
        />
      )}

      {/* Admin Form Editor Modal */}
      {isEditModalOpen && !app._newFormFields && (
        <EditAdmissionApplicationModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          app={app}
          onSaved={(updated) => {
            setIsEditModalOpen(false);
            setActionSuccessMsg('Admission application form details successfully updated by administrator!');
            if (onStatusUpdated) onStatusUpdated(updated);
          }}
        />
      )}
    </>
  );
}
