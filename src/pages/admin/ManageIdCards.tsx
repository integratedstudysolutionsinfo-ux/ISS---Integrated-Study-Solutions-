import React, { useEffect, useState } from 'react';
import { 
  CreditCard, 
  Search, 
  Download, 
  Eye, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  RefreshCw, 
  Check, 
  X,
  FileDown,
  Printer,
  QrCode
} from 'lucide-react';
import { StudentProfile } from '../../services/studentService';
import { adminFetchStudents } from '../../services/adminService';
import { StudentIdCard } from '../../types';
import { getAllIdCards, saveIdCard } from '../../services/idCardService';
import { generateSingleIdCardPdf, generateBulkIdCardsPdf } from '../../utils/idCardPdfGenerator';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManageIdCards() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [idCardsMap, setIdCardsMap] = useState<Record<string, StudentIdCard>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  
  // Generating states
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [previewCard, setPreviewCard] = useState<StudentIdCard | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [studentsList, cardsMap] = await Promise.all([
        adminFetchStudents(),
        getAllIdCards()
      ]);
      setStudents(studentsList);
      setIdCardsMap(cardsMap);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to load students or ID card records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const constructIdCardObject = (student: StudentProfile): StudentIdCard => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
    const studentIdentifier = student.id || student.studentId;
    return {
      studentId: studentIdentifier,
      studentName: student.fullName || 'Student',
      rollNo: student.rollNo || 'ISS-2026-000',
      program: student.enrolledProgram || student.courseTitle || 'Cadet Wing',
      batch: student.academicBatch || student.batch || '2026',
      dob: student.dob || '2008-01-01',
      bloodGroup: student.bloodGroup || 'B+',
      cnic: student.cnic || 'N/A',
      guardianName: student.guardianName || student.parentName || student.fatherName || 'Parent / Guardian',
      guardianPhone: student.guardianPhone || student.emergencyContactPhone || student.phone || '0300-0000000',
      photoBase64: student.photoBase64 || '',
      qrCodeData: `${origin}/verify/${student.rollNo || studentIdentifier}`,
      validUntil: 'DEC 2027',
      isActive: true
    };
  };

  const handleGenerateSingle = async (student: StudentProfile) => {
    const sId = student.id || student.studentId;
    try {
      setGeneratingId(sId);
      const cardData = constructIdCardObject(student);
      
      // Save / Update in Firestore
      await saveIdCard(sId, cardData);

      // Generate & Download PDF
      await generateSingleIdCardPdf(cardData);

      setIdCardsMap(prev => ({ ...prev, [sId]: cardData }));
      setToast({ type: 'success', text: `ID Card generated & downloaded for ${student.fullName}` });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to generate ID card PDF.' });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleBulkGenerate = async () => {
    if (selectedStudentIds.length === 0) {
      setToast({ type: 'error', text: 'Please select at least one student for bulk generation.' });
      return;
    }

    try {
      setBulkGenerating(true);
      const cardsToGenerate: StudentIdCard[] = [];

      for (const sId of selectedStudentIds) {
        const student = students.find(s => (s.id || s.studentId) === sId);
        if (student) {
          const cardData = idCardsMap[sId] || constructIdCardObject(student);
          await saveIdCard(sId, cardData);
          cardsToGenerate.push(cardData);
        }
      }

      await generateBulkIdCardsPdf(cardsToGenerate);
      setToast({ 
        type: 'success', 
        text: `Generated printable 8-per-page A4 PDF for ${cardsToGenerate.length} students!` 
      });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to generate bulk ID cards.' });
    } finally {
      setBulkGenerating(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedStudentIds.length === filtered.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filtered.map(s => s.id || s.studentId));
    }
  };

  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const filtered = students.filter(st => {
    const s = search.toLowerCase();
    return (
      (st.fullName || '').toLowerCase().includes(s) ||
      (st.rollNo || '').toLowerCase().includes(s) ||
      (st.enrolledProgram || st.courseTitle || '').toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <CreditCard className="w-3.5 h-3.5 text-amber-600" />
            <span>Student Credentials</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Student ID Cards Generator
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate print-quality PVC format cards or multi-student A4 sheets (8 cards per page) with verification QR codes.
          </p>
        </div>

        {/* Bulk Action Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleBulkGenerate}
            disabled={bulkGenerating || selectedStudentIds.length === 0}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {bulkGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
            <span>Print Selected ({selectedStudentIds.length}) Bulk A4</span>
          </button>
        </div>
      </div>

      {/* Search & Actions Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, roll number, or program..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-amber-500 outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 font-semibold self-end sm:self-auto">
          <span>{students.length} Total Enrolled</span>
          <span>•</span>
          <span className="text-emerald-700">{Object.keys(idCardsMap).length} Active Generated</span>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading student roster...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No students found matching search query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.length > 0 && selectedStudentIds.length === filtered.length}
                      onChange={handleSelectAll}
                      className="rounded text-amber-600 focus:ring-amber-400"
                    />
                  </th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Roll Number</th>
                  <th className="py-3.5 px-4">Program & Batch</th>
                  <th className="py-3.5 px-4 text-center">ID Card Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(st => {
                  const sId = st.id || st.studentId;
                  const isGenerated = Boolean(idCardsMap[sId]);
                  const isSelected = selectedStudentIds.includes(sId);

                  return (
                    <tr key={sId} className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-amber-50/30' : ''}`}>
                      
                      {/* Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectStudent(sId)}
                          className="rounded text-amber-600 focus:ring-amber-400"
                        />
                      </td>

                      {/* Photo & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            {st.photoBase64 ? (
                              <img
                                src={st.photoBase64}
                                alt={st.fullName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-bold font-serif text-slate-700">
                                {st.fullName?.charAt(0) || 'S'}
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{st.fullName}</div>
                            <div className="text-[11px] text-slate-400">{st.fatherName ? `S/D of ${st.fatherName}` : st.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Roll No */}
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-700">
                        {st.rollNo || 'Pending'}
                      </td>

                      {/* Program */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{st.enrolledProgram || st.courseTitle || 'Cadet Wing'}</div>
                        <div className="text-[11px] text-slate-400">Batch: {st.academicBatch || st.batch || '2026'}</div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {isGenerated ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Generated</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
                            <span>Not Generated</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewCard(idCardsMap[sId] || constructIdCardObject(st))}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                            title="Preview ID Card"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={generatingId === sId}
                            onClick={() => handleGenerateSingle(st)}
                            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition-colors shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            {generatingId === sId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>{isGenerated ? 'Download' : 'Generate'}</span>
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  ID Card Preview
                </span>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  {previewCard.studentName}
                </h3>
              </div>
              <button
                onClick={() => setPreviewCard(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Front Preview Simulation */}
            <div className="rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-lg p-5 space-y-3 relative">
              <div className="bg-slate-950 text-white p-2.5 -mx-5 -mt-5 rounded-t-xl flex items-center justify-between border-b-2 border-amber-500">
                <span className="font-serif font-bold text-xs">THE ATLAS ACADEMY</span>
                <span className="text-[10px] text-amber-400 font-bold uppercase">OFFICIAL ID</span>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <div className="w-20 h-24 rounded-lg bg-slate-100 border border-amber-400/80 overflow-hidden shrink-0">
                  {previewCard.photoBase64 ? (
                    <img src={previewCard.photoBase64} alt={previewCard.studentName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-slate-400">PHOTO</div>
                  )}
                </div>

                <div className="text-xs space-y-1">
                  <div className="font-bold text-sm text-slate-900">{previewCard.studentName}</div>
                  <div className="text-amber-800 font-mono font-bold bg-amber-50 px-2 py-0.5 rounded-md inline-block border border-amber-200">
                    Roll: {previewCard.rollNo}
                  </div>
                  <div className="text-slate-600">Prog: {previewCard.program}</div>
                  <div className="text-slate-600">Blood: <span className="text-red-600 font-bold">{previewCard.bloodGroup}</span> | DOB: {previewCard.dob}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>Valid Until: {previewCard.validUntil}</span>
                <span className="text-sky-600 font-mono">iss.edu.pk/verify/{previewCard.rollNo}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPreviewCard(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  generateSingleIdCardPdf(previewCard);
                  setPreviewCard(null);
                }}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Printable PDF</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

    </div>
  );
}
