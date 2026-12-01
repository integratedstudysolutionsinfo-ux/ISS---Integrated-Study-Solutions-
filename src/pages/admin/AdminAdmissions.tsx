import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, updateDoc, getDoc, setDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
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

export default function AdminAdmissions() {
  const [applications, setApplications] = useState<any[]>([]);
  const [workspaceApplications, setWorkspaceApplications] = useState<any[]>([]);
  const [workspaceDetail, setWorkspaceDetail] = useState<any | null>(null);
  const [workspaceDoc, setWorkspaceDoc] = useState<{ record: any; key: string; value: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pathwayFilter, setPathwayFilter] = useState<'all' | 'cadet_college' | 'regular_coaching'>('all');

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

      setApplications(list);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching admission applications:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'applications'), snapshot => {
      const records = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
      records.sort((a: any, b: any) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      setWorkspaceApplications(records);
    }, error => {
      console.error('Error loading five-pathway applications:', error);
      setToast({ type: 'error', text: 'Could not load the new application queue. Check Firestore permissions.' });
    });
    return () => unsubscribe();
  }, []);

  const updateWorkspaceStatus = async (record: any, status: string) => {
    try {
      await updateDoc(doc(db, 'applications', record.id), {
        status,
        reviewedAt: serverTimestamp(),
      });
      setToast({ type: 'success', text: 'Application status updated.' });
      setWorkspaceDetail(null);
    } catch (error) {
      console.error('Application status update failed:', error);
      setToast({ type: 'error', text: 'Unable to update this application status.' });
    }
  };

  const unlockWorkspaceStudentPortal = async (record: any) => {
    try {
      const uid = String(record.applicantUid || '');
      if (!uid) throw new Error('Applicant account reference is missing.');
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) throw new Error('Applicant account profile could not be found.');
      const profile = userSnap.data();
      const fields = record.fields || {};
      const fullName = String(fields.fullName || fields.studentName || record.applicantDisplayName || profile.fullName || profile.displayName || '').trim();
      if (!fullName) throw new Error('The applicant name is missing from this application.');
      const fatherName = String(fields.fatherName || fields.guardianName || profile.fatherName || '').trim();
      const cnic = String(fields.cnicBFormNumber || fields.identityNumber || profile.cnic || '').trim();
      const phone = String(fields.mobileNumber || fields.studentMobile || fields.parentMobile || fields.guardianContact || fields.contactNumber || profile.phone || '').trim();
      const rollNo = String(record.rollNo || ('ISS-' + new Date().getFullYear() + '-' + uid.slice(-6).toUpperCase()));
      const programTitle = record.applicationKind === 'cadet_college'
        ? (String(fields.desiredEntryLevel || 'Cadet College') + ' Cadet College')
        : record.applicationKind === 'competitive_exam'
          ? (String(fields.targetExam || 'Competitive Exam') + ' Preparation')
          : record.applicationKind === 'english_language'
            ? (String(fields.targetTest || 'English Language') + ' Preparation')
            : record.applicationKind === 'scholarship'
              ? 'Scholarship Programme'
              : ('Grade ' + String(fields.currentClass || '') + ' Regular Coaching');
      const studentRecord = {
        id: uid, uid, userId: uid, studentId: rollNo, rollNo,
        fullName, name: fullName, fatherName, parentName: fatherName,
        dob: fields.dateOfBirth || profile.dob || '',
        gender: fields.gender || profile.gender || '',
        cnic, nationality: fields.nationality || profile.nationality || 'Pakistani',
        domicile: [fields.domicileProvince, fields.domicileDistrict].filter(Boolean).join(', ') || fields.domicile || '',
        currentAddress: fields.currentAddress || fields.residentialAddress || fields.presentAddress || '',
        permanentAddress: fields.permanentAddress || fields.residentialAddress || '',
        guardianName: fields.guardianName || fatherName,
        guardianCnic: fields.guardianCnic || fields.fatherCnic || '',
        guardianPhone: fields.guardianContact || fields.mobileNumber || phone,
        emergencyContactName: fields.emergencyContactPersonName || fields.emergencyContactName || '',
        emergencyContactPhone: fields.emergencyContactNumber || fields.emergencyContactPhone || '',
        email: profile.email || record.applicantEmail || '', phone,
        role: 'student', applicantStatus: 'admitted', enrollmentStatus: 'admitted',
        isActive: true, status: 'active', examEligible: true,
        enrolledProgram: programTitle, courseTitle: programTitle,
        programId: '', courseIds: [], updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, {
        uid, email: profile.email || record.applicantEmail || '',
        role: 'student', applicantStatus: 'admitted', enrollmentStatus: 'admitted',
        displayName: fullName, fullName, fatherName, cnic,
        dob: fields.dateOfBirth || profile.dob || '', phone, rollNo,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      await setDoc(doc(db, 'students', uid), studentRecord, { merge: true });
      await updateDoc(doc(db, 'applications', record.id), {
        status: 'approved', studentId: uid, rollNo, portalUnlocked: true,
        reviewedAt: serverTimestamp(),
      });
      setWorkspaceDetail({ ...record, status: 'approved', studentId: uid, rollNo, portalUnlocked: true });
      setToast({ type: 'success', text: 'Student portal unlocked. The applicant can sign in with the same account credentials.' });
    } catch (error) {
      console.error('Student portal provisioning failed:', error);
      setToast({ type: 'error', text: error instanceof Error ? error.message : 'Unable to unlock the student portal.' });
    }
  };

  const handleReject = async (appId: string, reason: string) => {
    try {
      await updateDoc(doc(db, 'admission_applications', appId), {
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
      await generateAdmissionApplicationPdf(row);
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
          gender: row.gender || 'Male',
          cnic: row.cnic || '',
          bloodGroup: row.bloodGroup || 'A+',
          nationality: row.nationality || 'Pakistani',
          domicile: row.domicile || '',
          permanentAddress: row.permanentAddress || row.address || '',
          currentAddress: row.currentAddress || row.permanentAddress || row.address || '',
          sameAddress: row.sameAddress !== false,
          photoBase64: row.photoBase64 || '',
          previousSchool: row.previousSchool || row.lastSchool || '',
          lastExamPassed: row.lastExamPassed || row.lastExam || '',
          obtainedMarks: row.obtainedMarks || row.marksObtained || 0,
          totalMarks: row.totalMarks || 1100,
          passingYear: row.passingYear || row.yearOfPassing || '',
          boardUniversity: row.boardUniversity || '',
          programId: row.programId || '',
          enrolledProgram: row.enrolledProgram || 'Academic Coaching',
          batchId: row.batchId || '',
          academicBatch: row.academicBatch || '',
          rollNo: row.rollNo || 'ISS-N/A',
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
      await generateStudentDossierPdf(studentRecord);
      setToast({ type: 'success', text: `Official Dossier PDF generated for ${studentRecord.fullName}.` });
    } catch (err: any) {
      console.error('Error generating dossier PDF:', err);
      setToast({ type: 'error', text: 'Failed to generate Dossier PDF.' });
    }
  };

  const filteredApps = applications.filter(app => {
    const pathway = app.admissionPathway || app.admissionType || 'cadet_college';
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

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 mb-4"><label className="text-xs font-bold text-slate-700" htmlFor="admission-pathway-filter">Admission section</label><select id="admission-pathway-filter" value={pathwayFilter} onChange={e => setPathwayFilter(e.target.value as any)} className="min-w-[220px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"><option value="all">All admission pathways</option><option value="cadet_college">Cadet College Applications</option><option value="regular_coaching">Regular Coaching Applications</option></select><span className="text-[11px] text-slate-500">{filteredApps.length} application(s) in this section</span></div>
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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-base font-extrabold text-slate-900">New Application Workspace</h2><p className="mt-1 text-xs text-slate-500">Cadet College, Regular Coaching, Competitive Exams, English Language and Scholarship applications.</p></div>
        {workspaceApplications.filter(record=>record.status!=='draft').length===0?<p className="p-6 text-xs text-slate-500">No applications have been submitted through the new forms yet.</p>:<div className="divide-y divide-slate-100">{workspaceApplications.filter(record=>record.status!=='draft').map(record=>{
          const kindLabel=record.applicationKind?.replaceAll('_',' ')||'Application';
          const applicantName=record.fields?.fullName||record.fields?.studentName||record.applicantDisplayName||'Applicant';
          return <div key={record.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold capitalize text-slate-900">{record.title||kindLabel}</p><p className="mt-1 text-xs text-slate-600">{applicantName} · {record.applicantEmail||record.applicantUid}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{record.status||'draft'}</p></div><div className="flex gap-2"><button onClick={()=>setWorkspaceDetail(record)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">View details</button>{record.status!=='approved'&&record.status!=='rejected'&&<button onClick={()=>updateWorkspaceStatus(record,'approved')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600">Approve</button>}{record.status!=='rejected'&&<button onClick={()=>updateWorkspaceStatus(record,'rejected')} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">Reject</button>}</div></div>;
        })}</div>}
      </section>

      {workspaceDetail&&<div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-3"><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-extrabold text-slate-900">{workspaceDetail.title}</h3><p className="mt-1 text-xs text-slate-500">Applicant UID: {workspaceDetail.applicantUid}</p></div><button onClick={()=>setWorkspaceDetail(null)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold">Close</button></div><div className="mt-5 space-y-4"><section><h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">Submitted information</h4><div className="grid gap-2 sm:grid-cols-2">{Object.entries(workspaceDetail.fields||{}).map(([key,value])=><div key={key} className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase text-slate-500">{key.replaceAll(/([A-Z])/g,' $1')}</p><p className="mt-1 break-words text-xs text-slate-800">{typeof value==='object'?JSON.stringify(value):String(value??'—')}</p></div>)}</div></section><section><h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">Documents</h4><div className="space-y-2">{Object.entries(workspaceDetail.documents||{}).map(([key,value])=><div key={key} className="flex items-center justify-between rounded-lg border border-slate-200 p-3"><span className="text-xs font-semibold text-slate-700">{key}</span><button onClick={()=>setWorkspaceDoc({record:workspaceDetail,key,value:String(value)})} className="text-[10px] font-bold text-blue-800 underline">View securely</button></div>)}</div></section></div><div className="mt-5 flex flex-wrap justify-end gap-2">{workspaceDetail.status==='approved'&&!workspaceDetail.portalUnlocked&&<button onClick={()=>unlockWorkspaceStudentPortal(workspaceDetail)} className="rounded-xl bg-blue-950 px-4 py-2 text-xs font-bold text-white">Unlock Student Portal</button>}{workspaceDetail.portalUnlocked&&<span className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">Student portal unlocked · {workspaceDetail.rollNo}</span>}<button onClick={()=>updateWorkspaceStatus(workspaceDetail,'under_review')} className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900">Mark Under Review</button><button onClick={()=>updateWorkspaceStatus(workspaceDetail,'approved')} className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white">Approve</button><button onClick={()=>updateWorkspaceStatus(workspaceDetail,'rejected')} className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white">Reject</button></div></div></div>}

      {workspaceDoc&&<DocumentViewerModal
        isOpen={true}
        onClose={()=>setWorkspaceDoc(null)}
        documentTitle={workspaceDoc.key.replaceAll(/([A-Z])/g,' $1')}
        documentUrl={workspaceDoc.value}
        workspaceApplicationId={workspaceDoc.record.id}
        documentField={workspaceDoc.key}
        applicantName={workspaceDoc.record.fields?.fullName||workspaceDoc.record.fields?.studentName||'Applicant'}
      />}
      {/* Review Modal */}
      {reviewApp && (
        <ReviewApplicationModal
          app={reviewApp}
          onClose={() => setReviewApp(null)}
          onApprove={(app) => {
            setReviewApp(null);
            setCredentialApp(app);
          }}
          onReject={handleReject}
          onStatusUpdated={(updated) => {
            setApplications(prev => prev.map(a => a.id === updated.id ? { ...a, ...updated } : a));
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
