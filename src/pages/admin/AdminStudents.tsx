import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  adminFetchStudents 
} from '../../services/adminService';
import { StudentProfile } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { 
  Users, 
  UserPlus, 
  Trash2, 
  Edit, 
  Eye, 
  FileDown, 
  Loader2, 
  GraduationCap, 
  Calendar, 
  Phone, 
  MapPin, 
  ShieldCheck, 
  CheckCircle2, 
  User
} from 'lucide-react';
import { generateStudentDossierPdf, resolveStudentDossierPhoto } from '../../utils/studentDossierPdfGenerator';
import { fetchOriginalAdmissionDetails } from '../../services/studentService';

export default function AdminStudents() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingStudent, setViewingStudent] = useState<StudentProfile | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState('');
  const [studentPhotos, setStudentPhotos] = useState<Record<string,string>>({});
  const [successMsg, setSuccessMsg] = useState('');

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  async function loadStudents() {
    try {
      const data = await adminFetchStudents();
      setStudents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    let active = true;
    setViewingPhoto('');
    if (!viewingStudent) return () => { active = false; };
    (async () => {
      try {
        const linked = await fetchOriginalAdmissionDetails(viewingStudent as any);
        const complete = { ...linked, ...viewingStudent, photoBase64: viewingStudent.photoBase64 || linked.photoBase64 || linked.applicationDocuments?.profilePhoto || '' } as StudentProfile;
        const photo = await resolveStudentDossierPhoto(complete);
        if (active && photo) setViewingPhoto(photo);
      } catch (error) {
        console.warn('Unable to load student dossier portrait:', error);
      }
    })();
    return () => { active = false; };
  }, [viewingStudent]);

  useEffect(() => {
    let active = true;
    const pending = students.filter(student => {
      const key = String(student.id || student.studentId);
      const raw = String(student.photoBase64 || (student as any).profilePhoto || '');
      return !studentPhotos[key] && (Boolean(raw) || Boolean(student.userId) || Boolean((student as any).admissionApplicationId));
    });
    (async () => {
      for (const student of pending) {
        try {
          const linked = await fetchOriginalAdmissionDetails(student as any);
          const complete = { ...linked, ...student, photoBase64: student.photoBase64 || linked.photoBase64 || linked.applicationDocuments?.profilePhoto || '' } as StudentProfile;
          let photo = await resolveStudentDossierPhoto(complete);
          if (!photo && complete.applicationDocuments?.profilePhoto) {
            photo = await resolveStudentDossierPhoto({ ...complete, photoBase64: complete.applicationDocuments.profilePhoto } as StudentProfile);
          }
          if (active && photo) setStudentPhotos(previous => ({ ...previous, [String(student.id || student.studentId)]: photo }));
        } catch (error) {
          console.warn('Unable to load roster photograph:', error);
        }
      }
    })();
    return () => { active = false; };
  }, [students]);

  const handleOpenCreate = () => {
    navigate('/admin/students/add');
  };

  const handleOpenEdit = (student: StudentProfile) => {
    const documentId = student.id || student.studentId;
    navigate(`/admin/students/edit/${encodeURIComponent(String(documentId))}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'students', deleteTarget.id));
      setStudents(prev => prev.filter(s => (s.id || s.studentId) !== deleteTarget.id));
      setToast({ type: 'success', text: `Student record "${deleteTarget.name}" deleted successfully.` });
    } catch (err) {
      console.error("Delete error:", err);
      setToast({ type: 'error', text: 'Failed to delete student record. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleDownloadDossier = async (student: StudentProfile) => {
    setDownloadingId(student.studentId);
    try {
      const original = await fetchOriginalAdmissionDetails(student as any);
      await generateStudentDossierPdf({ ...original, ...student, photoBase64: student.photoBase64 || original.photoBase64 || original.applicationDocuments?.profilePhoto || '', admissionApplicationFields: Object.keys(student.admissionApplicationFields || {}).length ? student.admissionApplicationFields : original.admissionApplicationFields || {}, applicationDocuments: Object.keys(student.applicationDocuments || {}).length ? student.applicationDocuments : original.applicationDocuments || {}, applicationKind: student.applicationKind || original.applicationKind || '', admissionApplicationId: student.admissionApplicationId || original.admissionApplicationId || '', admissionSourceCollection: student.admissionSourceCollection || original.admissionSourceCollection || '' } as StudentProfile);
      setToast({ type: 'success', text: `Dossier PDF for ${student.fullName} generated successfully.` });
    } catch (err) {
      console.error('PDF error:', err);
      setToast({ type: 'error', text: 'Failed to generate dossier PDF.' });
    } finally {
      setDownloadingId(null);
    }
  };

  const columns = [
    { 
      header: 'Student', 
      accessor: (row: StudentProfile) => (
        <div className="flex items-center gap-3">
          {/* Small circular avatar */}
          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
            {(studentPhotos[String(row.id || row.studentId)] || (String(row.photoBase64 || '').startsWith('data:image/') ? String(row.photoBase64) : '')) ? (
              <img 
                src={studentPhotos[String(row.id || row.studentId)] || String(row.photoBase64)} 
                alt={row.fullName} 
                className="w-full h-full object-cover" 
              />
            ) : (
              <div className="w-full h-full bg-blue-900 text-amber-400 font-bold flex items-center justify-center text-sm">
                {(row.fullName || 'S').charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 truncate leading-snug">{row.fullName}</div>
            <div className="text-xs text-slate-500 truncate">{row.email}</div>
          </div>
        </div>
      ) 
    },
    { 
      header: 'Registration / Roll No', 
      accessor: 'rollNo' as keyof StudentProfile, 
      className: 'font-mono font-bold text-blue-950 text-xs sm:text-sm' 
    },
    { 
      header: 'Enrolled Program', 
      accessor: (row: StudentProfile) => (
        <div className="max-w-[200px]">
          <span className="text-xs font-semibold text-slate-800 line-clamp-1 block">
            {row.enrolledProgram || row.courseTitle || 'Comprehensive Coaching'}
          </span>
          <span className="text-[11px] text-slate-400 block">
            {row.academicBatch || row.batch || 'Regular Batch'}
          </span>
        </div>
      )
    },
    { 
      header: 'Contact', 
      accessor: (row: StudentProfile) => (
        <div className="text-xs text-slate-600">
          <div>{row.guardianPhone || row.phone || 'N/A'}</div>
          <div className="text-[11px] text-slate-400">Guardian: {row.guardianName || row.parentName || 'N/A'}</div>
        </div>
      )
    },
    { 
      header: 'Status', 
      accessor: () => (
        <span className="inline-block bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-semibold">
          Active Enrolled
        </span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: StudentProfile) => {
        const isDownloading = downloadingId === row.studentId;
        return (
          <div className="flex items-center justify-end gap-1.5">
            {/* Download Dossier PDF Button */}
            <button 
              onClick={() => handleDownloadDossier(row)}
              disabled={isDownloading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold rounded-lg transition-colors text-xs cursor-pointer disabled:opacity-50"
              title="Download Dossier PDF"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-900" />
              ) : (
                <FileDown className="w-3.5 h-3.5 text-blue-900" />
              )}
              <span className="hidden xl:inline">Dossier</span>
            </button>

            {/* View Details */}
            <button 
              onClick={() => setViewingStudent(row)}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
              title="View Dossier Preview"
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* Edit Student -> full page */}
            <button 
              onClick={() => handleOpenEdit(row)}
              className="p-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
              title="Edit Student Record"
            >
              <Edit className="w-4 h-4" />
            </button>

            {/* Delete Student */}
            <button 
              onClick={() => setDeleteTarget({ id: String(row.id || row.studentId), name: row.fullName })}
              className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
              title="Delete Student"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        );
      },
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {toast && (
        <ToastNotification 
          toast={toast} 
          onClose={() => setToast(null)} 
        />
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2.5">
            <Users className="w-7 h-7 text-blue-900" />
            <span>Manage Students &amp; Dossiers</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Provision comprehensive student accounts, portrait records, academic background, and export official dossiers.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer text-sm"
        >
          <UserPlus className="w-5 h-5 text-amber-400" />
          <span>Add New Student</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMsg}</p>
        </div>
      )}

      {/* Students Data Table */}
      <DataTable
        data={students}
        columns={columns}
        searchKey="fullName"
        searchPlaceholder="Search students by name or roll number..."
        pageSize={8}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="Student Record"
          isDeleting={isDeleting}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      {/* Student Dossier Quick View Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 overflow-hidden shrink-0 flex items-center justify-center">
                  {(viewingPhoto || String(viewingStudent.photoBase64 || '').startsWith('data:image/')) ? (
                    <img
                      src={viewingPhoto || String(viewingStudent.photoBase64)}
                      alt={viewingStudent.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-6 h-6 text-blue-900" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{viewingStudent.fullName}</h3>
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                    <span>{viewingStudent.rollNo || viewingStudent.registrationNumber || 'Pending Assignment'}</span>
                    <span>•</span>
                    <span className="text-slate-500">{viewingStudent.email}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setViewingStudent(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Program &amp; Batch</span>
                <p className="font-bold text-slate-900">{viewingStudent.enrolledProgram || viewingStudent.courseTitle || 'N/A'}</p>
                <p className="text-slate-500">{viewingStudent.academicBatch || viewingStudent.batch || 'N/A'}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Guardian Information</span>
                <p className="font-bold text-slate-900">{viewingStudent.guardianName || viewingStudent.fatherName || viewingStudent.parentName || 'N/A'}</p>
                <p className="text-slate-500">{viewingStudent.guardianPhone || viewingStudent.phone || 'N/A'}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">CNIC &amp; Domicile</span>
                <p className="font-bold text-slate-900">{viewingStudent.cnic || 'CNIC: N/A'}</p>
                <p className="text-slate-500">Domicile: {viewingStudent.domicile || 'N/A'} • Blood: {viewingStudent.bloodGroup || 'N/A'}</p>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Academic History</span>
                <p className="font-bold text-slate-900">{viewingStudent.previousSchool || 'N/A'}</p>
                <p className="text-slate-500">Last Exam: {viewingStudent.lastExamPassed || 'N/A'} ({viewingStudent.obtainedMarks ? `${viewingStudent.obtainedMarks}/${viewingStudent.totalMarks || 1100}` : 'N/A'})</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  const s = viewingStudent;
                  setViewingStudent(null);
                  handleOpenEdit(s);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs cursor-pointer transition-colors"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Full Dossier</span>
              </button>

              <button
                onClick={() => handleDownloadDossier(viewingStudent)}
                className="inline-flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-xs cursor-pointer transition-colors"
              >
                <FileDown className="w-4 h-4 text-amber-400" />
                <span>Download Dossier PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
