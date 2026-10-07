import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, updateDoc, getDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import DataTable from '../../components/DataTable';
import ReviewApplicationModal from '../../components/admin/ReviewApplicationModal';
import CreateCredentialsModal from '../../components/admin/CreateCredentialsModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { UserPlus, Eye, CheckCircle, XCircle, Loader2, User, FileDown, ShieldCheck } from 'lucide-react';
import { generateStudentDossierPdf } from '../../utils/studentDossierPdfGenerator';

export default function AdminAdmissions() {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modals
  const [reviewApp, setReviewApp] = useState<any | null>(null);
  const [credentialApp, setCredentialApp] = useState<any | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'admission_applications'), orderBy('submittedAt', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        submittedAtStr: d.data().submittedAt?.toDate?.()?.toLocaleDateString() || 'Recent'
      }));
      setApplications(list);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching admission applications:", err);
      setLoading(false);
    });

    return () => unsub();
  }, []);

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
    if (statusFilter === 'all') return true;
    return app.status === statusFilter;
  });

  const columns = [
    {
      header: 'Photo',
      accessor: (row: any) => (
        <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center flex-shrink-0">
          {row.photoBase64 ? (
            <img src={row.photoBase64} alt="" className="w-full h-full object-cover" />
          ) : (
            <User className="w-5 h-5 text-slate-400" />
          )}
        </div>
      )
    },
    { header: 'Applicant Name', accessor: 'fullName', className: 'font-bold text-slate-900' },
    { 
      header: 'Program / Course', 
      accessor: (row: any) => row.enrolledProgram || row.programId || 'Academic Coaching',
      className: 'font-semibold text-blue-900' 
    },
    { header: 'Phone / WhatsApp', accessor: 'phone' },
    { header: 'Submitted Date', accessor: 'submittedAtStr' },
    {
      header: 'Status',
      accessor: (row: any) => (
        <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
          row.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
          row.status === 'rejected' ? 'bg-red-100 text-red-800' :
          'bg-amber-100 text-amber-800'
        }`}>
          {row.status}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => setReviewApp(row)}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
            title="Review full application records"
          >
            <Eye className="w-3.5 h-3.5" /> Review
          </button>
          {row.status !== 'approved' && (
            <button 
              onClick={() => setCredentialApp(row)}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white hover:bg-emerald-500 font-semibold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
              title="1-Click Register Student & Unlock Portal"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Register Student
            </button>
          )}
          {row.status === 'approved' && (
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

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      
      {/* Header & Status Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-7 h-7 text-blue-950" />
            <span>Admission Applications</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Review student applications, verify credentials, and approve student dossiers.</p>
        </div>

        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
          {['all', 'pending', 'approved', 'rejected'].map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${
                statusFilter === tab ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab} ({tab === 'all' ? applications.length : applications.filter(a => a.status === tab).length})
            </button>
          ))}
        </div>
      </div>

      <DataTable
        data={filteredApps}
        columns={columns}
        searchKey="fullName"
        searchPlaceholder="Search applicant name..."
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
          onReject={handleReject}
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
