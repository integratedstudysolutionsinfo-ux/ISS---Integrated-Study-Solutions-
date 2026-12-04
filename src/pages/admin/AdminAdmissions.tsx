import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, updateDoc, getDoc, setDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import DataTable from '../../components/DataTable';
import ReviewApplicationModal from '../../components/admin/ReviewApplicationModal';
import CreateCredentialsModal from '../../components/admin/CreateCredentialsModal';
import EditAdmissionApplicationModal from '../../components/admin/EditAdmissionApplicationModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { UserPlus, Eye, CheckCircle, XCircle, Loader2, User, FileDown, ShieldCheck, Edit3 } from 'lucide-react';
import { generateStudentDossierPdf, generateAdmissionApplicationPdf } from '../../utils/studentDossierPdfGenerator';
import DocketIdBadge from '../../components/common/DocketIdBadge';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';
import { matchesDocketSearch } from '../../utils/docketIdFormatter';
import { mapNewApplicationForAdmin } from '../../features/applications/applicationAdminAdapter';
import type { ApplicationKind } from '../../features/applications/applicationTypes';

export default function AdminAdmissions() {
  const [applications, setApplications] = useState<any[]>([]);
  const [newFormApplications, setNewFormApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pathwayFilter, setPathwayFilter] = useState<'all' | ApplicationKind>('all');

  // Modals
  const [reviewApp, setReviewApp] = useState<any | null>(null);
  const [credentialApp, setCredentialApp] = useState<any | null>(null);
  const [editingApp, setEditingApp] = useState<any | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    // Listen to collection without restrictive orderBy so documents with pending timestamps or createdAt are never dropped
    const unsub = onSnapshot(collection(db, 'admission_applications'), (snap) => {
      const list = snap.docs.map(d => {
        const data = d.data();
        const dateObj = data.submittedAt?.toDate?.() || 
          (data.submittedAt ? new Date(data.submittedAt) : null) || 
          data.createdAt?.toDate?.() || 
          (data.createdAt ? new Date(data.createdAt) : null);
        
        return {
          id: d.id,
          ...data,
          _timestamp: dateObj ? dateObj.getTime() : 0,
          submittedAtStr: dateObj ? dateObj.toLocaleDateString() : 'Recent'
        };
      });

      // Sort descending by timestamp
      list.sort((a, b) => b._timestamp - a._timestamp);

      setApplications(prev => [...prev.filter(item => item._sourceCollection === 'applications'), ...list]);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching admission applications:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'applications'), snapshot => {
      const records = snapshot.docs
        .map(item => mapNewApplicationForAdmin({ id: item.id, ...item.data() }))
        .filter(record => record.status !== 'draft')
        .map(record => {
          const date = record._submittedAt?.toDate?.() || null;
          return { ...record, _timestamp: date ? date.getTime() : 0 };
        });
      records.sort((a, b) => b._timestamp - a._timestamp);
      setNewFormApplications(records);
      setApplications(prev => [...prev.filter(item => item._sourceCollection !== 'applications'), ...records]);
    }, error => {
      console.error('Error loading new admission form submissions:', error);
      setToast({ type: 'error', text: 'Could not load new admission form submissions. Check Firestore permissions.' });
    });
    return () => unsubscribe();
  }, []);

  const handleReject = async (appId: string, reason: string, sourceCollection: string = 'admission_applications') => {
    try {
      await updateDoc(doc(db, sourceCollection, appId), {
        status: 'rejected',
        rejectionReason: reason
      });
      setToast({ type: 'success', text: 'Application marked as rejected.' });
      setReviewApp(null);
    } catch (err) {
      console.error("Error rejecting application:", err);
      setToast({ type: 'error', text: 'Failed to reject application.' });
    }
  };

  const handleDownloadFullApplication = async (row: any) => {
    try {
      let pdfRow = { ...row };
      if (row._sourceCollection === 'applications' && typeof row.photoBase64 === 'string' && row.photoBase64.startsWith('{')) {
        const user = auth.currentUser;
        if (!user) throw new Error('Administrator session required to retrieve the private candidate photograph.');
        const token = await user.getIdToken();
        const response = await fetch('/api/cloudinary/access', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ workspaceApplicationId: row.id, field: 'profilePhoto' }) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.url) throw new Error(result.error || 'Could not retrieve the candidate profile photograph securely.');
        pdfRow.photoBase64 = String(result.url);
      }
      await generateAdmissionApplicationPdf(pdfRow);
      setToast({ type: 'success', text: 'Complete admission application PDF generated.' });
    } catch (err) {
      console.error('Error generating full application PDF:', err);
      setToast({ type: 'error', text: 'Failed to generate complete application PDF.' });
    }
  };

  const handleDownloadDossier = async (row: any) => {
    try {
      let studentRecord: any = null;
      if (row.studentId) {
        const sDoc = await getDoc(doc(db, 'students', row.studentId));
        if (sDoc.exists()) {
          studentRecord = { id: sDoc.id, ...sDoc.data() };
        }
      }
      if (!studentRecord) {
        studentRecord = {
          studentId: row.studentId || row.id,
          id: row.studentId || row.id,
          userId: row.studentId || row.id,
          fullName: row.fullName || 'Student',
          fatherName: row.fatherName || row.guardianName || '',
          dob: row.dob || '',
          gender: row.gender || '',
          cnic: row.cnic || '',
          bloodGroup: row.bloodGroup || '',
          nationality: row.nationality || '',
          domicile: row.domicile || '',
          permanentAddress: row.permanentAddress || row.address || '',
          currentAddress: row.currentAddress || row.permanentAddress || row.address || '',
          sameAddress: row.sameAddress !== false,
          photoBase64: row.photoBase64 || '',
          previousSchool: row.previousSchool || row.lastSchool || '',
          lastExamPassed: row.lastExamPassed || row.lastExam || '',
          obtainedMarks: row.obtainedMarks || row.marksObtained || 0,
          totalMarks: row.totalMarks || '',
          passingYear: row.passingYear || row.yearOfPassing || '',
          boardUniversity: row.boardUniversity || '',
          programId: row.programId || '',
          enrolledProgram: row.enrolledProgram || 'Academic Coaching',
          batchId: row.batchId || '',
          academicBatch: row.academicBatch || '',
          rollNo: row.rollNo || row.registrationNumber || '',
          guardianName: row.guardianName || row.fatherName || '',
          relationToStudent: row.relationToStudent || 'Father',
          guardianPhone: row.guardianPhone || row.phone || '',
          guardianCnic: row.guardianCnic || '',
          emergencyContactName: row.emergencyContactName || '',
          emergencyContactPhone: row.emergencyContactPhone || '',
          email: row.email || '',
          phone: row.phone || '',
        };
      }
      // Merge the original application payload with the approved student record.
      // The student record supplies assigned portal fields; the application supplies
      // every field and document reference entered during admission.
      studentRecord = {
        ...row,
        ...studentRecord,
        photoBase64: studentRecord.photoBase64 || row.photoBase64 || '',
        applicationKind: row._applicationKind || studentRecord.applicationKind || '',
        admissionApplicationId: row.id || studentRecord.admissionApplicationId || '',
        admissionSourceCollection: row._sourceCollection || studentRecord.admissionSourceCollection || '',
        admissionApplicationFields: row._newFormFields || studentRecord.admissionApplicationFields || {},
        applicationDocuments: row._newFormDocuments || studentRecord.applicationDocuments || {},
        preferredCadetColleges: row.preferredCadetColleges || studentRecord.preferredCadetColleges || [],
        bloodGroup: studentRecord.bloodGroup || row.bloodGroup || row._newFormFields?.bloodGroup || '',
        fullName: studentRecord.fullName || row.fullName || row.name || '',
        fatherName: studentRecord.fatherName || row.fatherName || '',
        dob: studentRecord.dob || row.dob || row.dateOfBirth || '',
        cnic: studentRecord.cnic || row.cnic || row.cnicBFormNumber || '',
        gender: studentRecord.gender || row.gender || '',
        nationality: studentRecord.nationality || row.nationality || '',
        domicile: studentRecord.domicile || row.domicile || [row._newFormFields?.domicileProvince, row._newFormFields?.domicileDistrict].filter(Boolean).join(', '),
        permanentAddress: studentRecord.permanentAddress || row.permanentAddress || row.residentialAddress || '',
        currentAddress: studentRecord.currentAddress || row.currentAddress || row.residentialAddress || '',
        previousSchool: studentRecord.previousSchool || row.previousSchool || row.lastSchoolName || '',
        lastExamPassed: studentRecord.lastExamPassed || row.lastExamPassed || row.lastClassPassed || '',
        obtainedMarks: studentRecord.obtainedMarks ?? row.obtainedMarks ?? '',
        totalMarks: studentRecord.totalMarks ?? row.totalMarks ?? '',
        guardianName: studentRecord.guardianName || row.guardianName || row.fatherName || '',
        guardianPhone: studentRecord.guardianPhone || row.guardianPhone || row.phone || row.mobileNumber || '',
        emergencyContactName: studentRecord.emergencyContactName || row.emergencyContactName || row.emergencyContactPersonName || '',
        emergencyContactPhone: studentRecord.emergencyContactPhone || row.emergencyContactPhone || row.emergencyContactNumber || '',
        email: studentRecord.email || row.email || row.applicantEmail || '',
        phone: studentRecord.phone || row.phone || row.mobileNumber || ''
      };
      await generateStudentDossierPdf(studentRecord);
      setToast({ type: 'success', text: `Official Dossier PDF generated for ${studentRecord.fullName}.` });
    } catch (err: any) {
      console.error('Error generating dossier PDF:', err);
      setToast({ type: 'error', text: 'Failed to generate Dossier PDF.' });
    }
  };

  const filteredApps = applications.filter(app => {
    const pathway = app._applicationKind || app.admissionPathway || app.admissionType || 'cadet_college';
    if (pathwayFilter !== 'all' && pathway !== pathwayFilter) return false;
    if (statusFilter === 'all') return true;
    return app.status === statusFilter;
  });

  const columns = [
    {
      header: 'Photo',
      accessor: (row: any) => (
        <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center flex-shrink-0">
          {row.photoBase64 ? (
            row.photoBase64.startsWith('{') ? <span className="text-[8px] font-bold text-slate-500">PRIVATE</span> : <img src={row.photoBase64} alt="" className="w-full h-full object-cover" />
          ) : (
            <User className="w-5 h-5 text-slate-400" />
          )}
        </div>
      )
    },
    { header: 'Applicant Name', accessor: 'fullName', className: 'font-bold text-slate-900' },
    { 
      header: 'Docket ID', 
      accessor: (row: any) => <DocketIdBadge application={row} size="sm" />,
    },
    { 
      header: 'Program / Course', 
      accessor: (row: any) => row.enrolledProgram || row.programId || 'Academic Coaching',
      className: 'font-semibold text-blue-900' 
    },
    { header: 'Phone / WhatsApp', accessor: 'phone' },
    { header: 'Submitted Date', accessor: 'submittedAtStr' },
    {
      header: 'Status',
      accessor: (row: any) => {
        const s = row.status || 'pending';
        if (s === 'approved' || s === 'admitted') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle className="w-3 h-3" />
              <span>Admitted</span>
            </span>
          );
        }
        if (s === 'provision') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              <span>Provision</span>
            </span>
          );
        }
        if (s === 'office_visit_scheduled') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-sky-100 text-sky-900 border border-sky-300">
              <span>Office Visit</span>
            </span>
          );
        }
        if (s === 'rejected') {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-red-100 text-red-800 border border-red-200">
              <XCircle className="w-3 h-3" />
              <span>Rejected</span>
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping"></span>
            <span>Verification Pending</span>
          </span>
        );
      }
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => setReviewApp(row)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 font-semibold rounded-xl text-xs transition-colors cursor-pointer border border-blue-200/60"
            title="Review full application records, inspect documents, pass provision, or schedule office visit"
          >
            <Eye className="w-3.5 h-3.5" /> Review
          </button>
          <button
            onClick={() => handleDownloadFullApplication(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-xl text-xs transition-colors cursor-pointer border border-emerald-200"
            title="Download complete submitted admission application and undertaking as PDF"
          >
            <FileDown className="w-3.5 h-3.5" /> Full PDF
          </button>
          <button 
            onClick={() => setEditingApp(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors cursor-pointer border border-slate-300"
            title="Edit admission form fields and records"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
          {row.status !== 'approved' && row.status !== 'admitted' && (
            <button 
              onClick={() => setCredentialApp(row)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-500 font-semibold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
              title="1-Click Register Student & Unlock Portal"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Register Student
            </button>
          )}
          {(row.status === 'approved' || row.status === 'admitted') && (
            <button 
              onClick={() => handleDownloadDossier(row)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 font-semibold rounded-xl text-xs transition-colors cursor-pointer border border-amber-200/60"
              title="Download publication-grade Student Dossier PDF"
            >
              <FileDown className="w-3.5 h-3.5 text-amber-600" /> Dossier
            </button>
          )}
        </div>
      ),
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-950 animate-spin" />
      </div>
    );
  }

  const filterTabs = [
    { id: 'all', label: 'All Applications' },
    { id: 'verification_pending', label: 'Verification Pending' },
    { id: 'provision', label: 'Provision' },
    { id: 'office_visit_scheduled', label: 'Office Visit' },
    { id: 'approved', label: 'Admitted' },
    { id: 'rejected', label: 'Rejected' },
    { id: 'draft', label: 'Drafts' },
  ];

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      
      {/* Header & Status Filter Tabs */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-7 h-7 text-blue-950" />
            <span>Admission Applications</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review student applications, inspect uploaded documents (zoom/print/download), manage provisions, call for office visits, and 1-click register.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          {filterTabs.map(tab => {
            const count = tab.id === 'all' 
              ? applications.length 
              : tab.id === 'verification_pending'
              ? applications.filter(a => a.status === 'verification_pending' || a.status === 'pending' || !a.status).length
              : tab.id === 'approved'
              ? applications.filter(a => a.status === 'approved' || a.status === 'admitted').length
              : applications.filter(a => a.status === tab.id).length;

            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 mb-4"><label className="text-xs font-bold text-slate-700" htmlFor="admission-pathway-filter">Admission section</label><select id="admission-pathway-filter" value={pathwayFilter} onChange={e => setPathwayFilter(e.target.value as any)} className="min-w-[220px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"><option value="all">All admission pathways</option><option value="cadet_college">Cadet College Applications</option><option value="regular_coaching">Regular Coaching Applications</option><option value="competitive_exam">Competitive Exam Applications</option><option value="english_language">English Language Applications</option><option value="scholarship">Scholarship Applications</option></select><span className="text-[11px] text-slate-500">{filteredApps.length} application(s) in this section</span></div>
      <DataTable
        data={filteredApps.filter(app => {
          if (statusFilter === 'all') return true;
          if (statusFilter === 'verification_pending') {
            return app.status === 'verification_pending' || app.status === 'pending' || !app.status;
          }
          if (statusFilter === 'approved') {
            return app.status === 'approved' || app.status === 'admitted';
          }
          return app.status === statusFilter;
        })}
        columns={columns}
        searchKey="fullName"
        searchPlaceholder="Search by Docket ID, name, or CNIC..."
        pageSize={8}
      />

      {/* Review Modal */}
      {reviewApp && (
        <ReviewApplicationModal
          app={reviewApp}
          onClose={() => setReviewApp(null)}
          onApprove={(app) => {
            setReviewApp(null);
            setCredentialApp(app);
          }}
          onReject={(appId, reason) => handleReject(appId, reason, reviewApp?._sourceCollection || 'admission_applications')}
          onStatusUpdated={(updated) => {
            setApplications(prev => prev.map(a => a.id === updated.id && a._sourceCollection === updated._sourceCollection ? { ...a, ...updated } : a));
            setReviewApp(updated);
          }}
        />
      )}

      {/* Edit Admission Form Modal */}
      {editingApp && (
        <EditAdmissionApplicationModal
          isOpen={true}
          onClose={() => setEditingApp(null)}
          app={editingApp}
          onSaved={(updated) => {
            setEditingApp(null);
            setApplications(prev => prev.map(a => a.id === updated.id ? { ...a, ...updated } : a));
            setToast({ type: 'success', text: 'Application form details updated successfully.' });
          }}
        />
      )}

      {/* Create Credentials Modal */}
      {credentialApp && (
        <CreateCredentialsModal
          app={credentialApp}
          onClose={() => setCredentialApp(null)}
          onSuccess={(msg) => {
            setCredentialApp(null);
            setToast({ type: 'success', text: msg });
          }}
        />
      )}

      {/* Toast Notification */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

    </div>
  );
}
