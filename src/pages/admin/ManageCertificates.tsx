import React, { useEffect, useState } from 'react';
import { 
  Award, 
  Plus, 
  Trash2, 
  Download, 
  Search, 
  Check, 
  X, 
  Loader2, 
  FileText, 
  Calendar, 
  User, 
  ShieldCheck,
  Eye
} from 'lucide-react';
import { Certificate } from '../../types';
import { 
  getCertificates, 
  issueCertificate, 
  deleteCertificate 
} from '../../services/certificateService';
import { adminFetchStudents } from '../../services/adminService';
import { StudentProfile } from '../../services/studentService';
import { generateCertificatePdf } from '../../utils/certificatePdfGenerator';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManageCertificates() {
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Issue Form State
  const [formData, setFormData] = useState({
    studentId: '',
    studentName: '',
    rollNo: '',
    certificateType: 'Academic Excellence',
    title: 'Certificate of Academic Excellence',
    description: 'In recognition of exceptional dedication, intellectual rigor, and consistent academic excellence demonstrated throughout the academic session.',
    issuedBy: 'Niaz Muhammad (Director)',
    cnic: '',
    program: '',
    session: '2025–2026'
  });
  const [issuing, setIssuing] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [certList, studentsList] = await Promise.all([
        getCertificates(),
        adminFetchStudents()
      ]);
      setCertificates(certList);
      setStudents(studentsList);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to fetch certificates.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStudentSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sId = e.target.value;
    const selected = students.find(s => (s.id && s.id === sId) || (s.studentId && s.studentId === sId) || ((s as any).userId && (s as any).userId === sId));
    if (selected) {
      const sCnic = (selected as any).cnic || (selected as any).cnicNumber || (selected as any).guardianCnic || (selected as any).studentCnic || (selected as any).bformNumber || '';
      const sStudentId = selected.id || selected.studentId || (selected as any).userId || sId;
      setFormData(prev => ({
        ...prev,
        studentId: sStudentId,
        studentName: selected.fullName || selected.studentId || '',
        rollNo: selected.rollNo || '',
        cnic: sCnic,
        program: selected.enrolledProgram || selected.courseTitle || prev.program || '',
        session: selected.academicBatch || prev.session || '2025–2026'
      }));
    } else {
      setFormData(prev => ({ ...prev, studentId: sId }));
    }
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const type = e.target.value as any;
    let defaultTitle = 'Certificate of Academic Excellence';
    let defaultDesc = 'For demonstrating exceptional dedication, intellectual rigor, and attaining meritorious distinction.';

    if (type === 'Completion') {
      defaultTitle = 'Certificate of Course Completion';
      defaultDesc = 'For successfully completing all rigorous theoretical and practical modules of the prescribed curriculum with distinction.';
    } else if (type === 'Participation') {
      defaultTitle = 'Certificate of Active Participation';
      defaultDesc = 'For commendable commitment, enthusiasm, and active participation in institutional workshops and symposiums.';
    } else if (type === 'Character') {
      defaultTitle = 'Character & Discipline Certificate';
      defaultDesc = 'For exemplifying the highest standards of moral integrity, cadet leadership, and unblemished institutional conduct.';
    } else if (type === 'Attendance') {
      defaultTitle = 'Certificate of Punctual Attendance';
      defaultDesc = 'In recognition of achieving 100% unblemished attendance and commendable punctuality throughout the term.';
    }

    setFormData(prev => ({
      ...prev,
      certificateType: type,
      title: defaultTitle,
      description: defaultDesc
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentName.trim() || !formData.title.trim()) {
      setToast({ type: 'error', text: 'Please select a student and provide a certificate title.' });
      return;
    }

    try {
      setIssuing(true);
      const result = await issueCertificate({
        studentId: formData.studentId,
        studentName: formData.studentName.trim(),
        rollNo: formData.rollNo.trim(),
        certificateType: formData.certificateType,
        title: formData.title.trim(),
        description: formData.description.trim(),
        issuedBy: formData.issuedBy.trim(),
        cnic: formData.cnic,
        program: formData.program,
        session: formData.session
      });

      // Automatically generate PDF
      const fullCertObj: Certificate = {
        id: result.id,
        ...formData,
        certificateNumber: result.certificateNumber,
        qrCodeData: result.qrCodeData
      };
      await generateCertificatePdf(fullCertObj);

      setToast({ 
        type: 'success', 
        text: `Certificate ${result.certificateNumber} issued and downloaded successfully!` 
      });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to issue certificate.' });
    } finally {
      setIssuing(false);
    }
  };

  const handleDownload = async (cert: Certificate) => {
    try {
      await generateCertificatePdf(cert);
      setToast({ type: 'success', text: `Downloaded ${cert.certificateNumber}` });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to download certificate PDF.' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteCertificate(deleteTarget.id);
      setToast({ type: 'success', text: 'Certificate record removed.' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete certificate.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = certificates.filter(c => {
    const s = search.toLowerCase();
    const matchesSearch = 
      (c.studentName || '').toLowerCase().includes(s) ||
      (c.rollNo || '').toLowerCase().includes(s) ||
      (c.certificateNumber || '').toLowerCase().includes(s) ||
      (c.title || '').toLowerCase().includes(s);

    const matchesType = typeFilter === 'all' || c.certificateType === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>Honors Registry</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Issued Certificates & Distinctions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Issue print-quality A4 landscape certificates with verifiable QR codes and official academy seals.
          </p>
        </div>

        <button
          onClick={() => {
            setFormData({
              studentId: '',
              studentName: '',
              rollNo: '',
              certificateType: 'Academic Excellence',
              title: 'Certificate of Academic Excellence',
              description: 'In recognition of exceptional dedication, intellectual rigor, and consistent academic excellence demonstrated throughout the academic session.',
              issuedBy: 'Niaz Muhammad (Director)',
              cnic: '',
              program: '',
              session: '2025–2026'
            });
            setModalOpen(true);
          }}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-amber-500/20 inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Issue New Certificate</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, roll no, or certificate ID..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        {/* Type Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {['all', 'Merit', 'Completion', 'Participation', 'Character', 'Attendance'].map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                typeFilter === t
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t === 'all' ? 'All Types' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Certificates Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading certificate registry...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No issued certificates found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4">Certificate ID</th>
                  <th className="py-3.5 px-4">Recipient Student</th>
                  <th className="py-3.5 px-4">Award Title & Type</th>
                  <th className="py-3.5 px-4">Issued Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(cert => (
                  <tr key={cert.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Certificate Number */}
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-700">
                      {cert.certificateNumber}
                    </td>

                    {/* Student */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{cert.studentName}</div>
                      <div className="text-[11px] text-sky-600 font-mono font-bold">Roll: {cert.rollNo || 'N/A'}</div>
                    </td>

                    {/* Title & Type */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{cert.title}</div>
                      <span className="inline-block mt-0.5 px-2 py-0.5 bg-amber-50 text-amber-800 text-[10px] font-bold rounded-md border border-amber-200">
                        {cert.certificateType}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-slate-500 text-xs">
                      {cert.issuedAt?.toDate ? cert.issuedAt.toDate().toLocaleDateString('en-GB') : 'Recent'}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleDownload(cert)}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold rounded-lg transition-colors inline-flex items-center gap-1 cursor-pointer border border-amber-200"
                          title="Download PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: cert.id!, name: `${cert.certificateNumber} (${cert.studentName})` })}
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

      {/* Issue Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  Issue Official Certificate
                </h3>
                <p className="text-xs text-slate-500">
                  Auto-generates verification registry entry and downloadable A4 landscape PDF.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              
              {/* Select Student */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Recipient Student *
                </label>
                <select
                  value={formData.studentId}
                  onChange={handleStudentSelect}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Choose Student from Directory or Custom --</option>
                  {students.map((s, idx) => {
                    const studentValue = s.studentId || s.id || `student-${idx}`;
                    return (
                      <option key={studentValue} value={studentValue}>
                        {s.fullName || 'Student'} ({s.rollNo || 'No Roll'}) - {s.enrolledProgram || s.courseTitle || 'Program'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentName}
                    onChange={(e) => setFormData(p => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Roll Number
                  </label>
                  <input
                    type="text"
                    value={formData.rollNo}
                    onChange={(e) => setFormData(p => ({ ...p, rollNo: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Certificate Type *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Academic Excellence, Merit, Completion"
                    value={formData.certificateType}
                    onChange={(e) => setFormData(p => ({ ...p, certificateType: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Issuing Authority Name
                  </label>
                  <input
                    type="text"
                    value={formData.issuedBy}
                    onChange={(e) => setFormData(p => ({ ...p, issuedBy: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Certificate Heading / Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Citation / Description Statement
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm leading-relaxed"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={issuing}
                  className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {issuing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Issue & Download PDF</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="Certificate Record"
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
