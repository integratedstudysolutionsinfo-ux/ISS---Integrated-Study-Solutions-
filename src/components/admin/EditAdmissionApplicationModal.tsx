import React, { useState } from 'react';
import { 
  X, Save, CheckCircle2, AlertCircle, Loader2, User, 
  GraduationCap, Building2, ShieldCheck, FileText, Plus, Trash2, Edit3 
} from 'lucide-react';
import { AdmissionApplication, AcademicRecordItem } from '../../types';
import AdmissionAdditionalDetailsSection, { AdmissionAdditionalDetails } from '../applicant/AdmissionAdditionalDetailsSection';
import { updateAdmissionApplication, formatCnic } from '../../services/applicantService';

interface EditAdmissionApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  app: AdmissionApplication;
  onSaved: (updatedApp: AdmissionApplication) => void;
}

export default function EditAdmissionApplicationModal({
  isOpen,
  onClose,
  app,
  onSaved
}: EditAdmissionApplicationModalProps) {
  const [activeTab, setActiveTab] = useState<'personal' | 'academic' | 'program' | 'guardian' | 'additional'>('personal');

  // Personal Info
  const [fullName, setFullName] = useState(app.fullName || app.name || '');
  const [fatherName, setFatherName] = useState(app.fatherName || '');
  const [motherName, setMotherName] = useState(app.motherName || '');
  const [dob, setDob] = useState(app.dob || '');
  const [cnic, setCnic] = useState(app.cnic || '');
  const [phone, setPhone] = useState(app.phone || '');
  const [landline, setLandline] = useState(app.landline || '');
  const [email, setEmail] = useState(app.email || '');
  const [gender, setGender] = useState(app.gender || 'Male');
  const [religion, setReligion] = useState(app.religion || 'Islam');
  const [nationality, setNationality] = useState(app.nationality || 'Pakistani');
  const [domicile, setDomicile] = useState(app.domicile || 'Khyber Pakhtunkhwa');
  const [permanentAddress, setPermanentAddress] = useState(app.permanentAddress || app.address || '');
  const [currentAddress, setCurrentAddress] = useState(app.currentAddress || app.permanentAddress || '');

  // Academic Info
  const [previousSchool, setPreviousSchool] = useState(app.previousSchool || app.lastSchool || '');
  const [lastClassPassed, setLastClassPassed] = useState(app.lastClassPassed || app.lastExamPassed || '');
  const [lastPassingYear, setLastPassingYear] = useState(app.lastPassingYear || app.passingYear || '');
  const [academicRecords, setAcademicRecords] = useState<AcademicRecordItem[]>(
    app.academicRecords && app.academicRecords.length > 0
      ? app.academicRecords
      : [
          {
            exam: app.lastExamPassed || 'Matric / SSC',
            boardUniversity: app.boardUniversity || 'BISE Peshawar',
            rollNumber: app.rollNo || '',
            passingYear: app.passingYear || '2024',
            totalMarks: app.totalMarks || 1100,
            obtainedMarks: app.obtainedMarks || app.marksObtained || '',
            gradeDivision: 'A-1'
          }
        ]
  );

  // Program Selection
  const [campusDivision, setCampusDivision] = useState(app.campusDivision || 'Main Campus — Academic Coaching Wing');
  const [degreeLevel, setDegreeLevel] = useState(app.degreeLevel || 'F.Sc Pre-Medical Coaching');
  const [course, setCourse] = useState(app.course || app.enrolledProgram || '');
  const [shiftPreference, setShiftPreference] = useState<'Morning' | 'Evening' | 'Weekend'>(
    app.shiftPreference || 'Morning'
  );

  // Guardian & Emergency
  const [guardianName, setGuardianName] = useState(app.guardianName || app.fatherName || '');
  const [guardianCnic, setGuardianCnic] = useState(app.guardianCnic || '');
  const [relationToStudent, setRelationToStudent] = useState(app.relationToStudent || 'Father');
  const [guardianOccupation, setGuardianOccupation] = useState(app.guardianOccupation || '');
  const [guardianIncome, setGuardianIncome] = useState(app.guardianIncome || 'PKR 50,000 - 100,000');
  const [guardianPhone, setGuardianPhone] = useState(app.guardianPhone || app.phone || '');
  const [emergencyContactName, setEmergencyContactName] = useState(app.emergencyContactName || '');
  const [emergencyContactRelation, setEmergencyContactRelation] = useState(app.emergencyContactRelation || '');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(app.emergencyContactPhone || '');

  // Additional Fields
  const [feeChallanNo, setFeeChallanNo] = useState(app.feeChallanNo || '');
  const [feeBankName, setFeeBankName] = useState(app.feeBankName || 'Habib Bank Limited (HBL)');
  const [feeDepositDate, setFeeDepositDate] = useState(app.feeDepositDate || '');
  const [feeAmount, setFeeAmount] = useState(String(app.feeAmount || '5000'));
  const [medicalHistory, setMedicalHistory] = useState(app.medicalHistory || 'None');
  const [siblingInfo, setSiblingInfo] = useState(app.siblingInfo || '');
  const [adminNotes, setAdminNotes] = useState(app.adminNotes || '');
  const [additionalDetails, setAdditionalDetails] = useState<AdmissionAdditionalDetails>({ ...app });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddExamRow = () => {
    setAcademicRecords(prev => [
      ...prev,
      {
        exam: 'Additional Qualification',
        boardUniversity: 'BISE Peshawar',
        rollNumber: '',
        passingYear: '2023',
        totalMarks: 1100,
        obtainedMarks: '',
        gradeDivision: 'First Div'
      }
    ]);
  };

  const handleRemoveExamRow = (idx: number) => {
    if (academicRecords.length <= 1) return;
    setAcademicRecords(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateExamRow = (idx: number, field: keyof AcademicRecordItem, val: any) => {
    setAcademicRecords(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app.id) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const updatedFields: Partial<AdmissionApplication> = {
        ...additionalDetails,
        fullName: fullName.trim(),
        name: fullName.trim(),
        fatherName: additionalDetails.fatherUnavailable ? '' : fatherName.trim(),
        fatherUnavailable: Boolean(additionalDetails.fatherUnavailable),
        motherName: additionalDetails.motherName ?? motherName.trim(),
        fatherUnavailable: Boolean(additionalDetails.fatherUnavailable),
        dob,
        cnic: formatCnic(cnic),
        phone: phone.trim(),
        landline: landline.trim(),
        email: email.trim(),
        gender,
        religion,
        nationality,
        domicile,
        permanentAddress: permanentAddress.trim(),
        currentAddress: currentAddress.trim(),

        // Academic
        previousSchool: previousSchool.trim(),
        lastClassPassed: lastClassPassed.trim(),
        lastPassingYear: lastPassingYear.trim(),
        academicRecords,

        // Program
        campusDivision,
        degreeLevel,
        course: course.trim(),
        enrolledProgram: course.trim(),
        shiftPreference,

        // Guardian
        guardianName: (additionalDetails.guardianName ?? guardianName).trim(),
        guardianCnic: formatCnic(guardianCnic),
        relationToStudent,
        guardianOccupation: guardianOccupation.trim(),
        guardianIncome,
        guardianPhone: (additionalDetails.guardianPhone ?? guardianPhone).trim(),
        emergencyContactName: (additionalDetails.emergencyContactName ?? emergencyContactName).trim(),
        emergencyContactRelation: (additionalDetails.emergencyContactRelation ?? emergencyContactRelation).trim(),
        emergencyContactPhone: (additionalDetails.emergencyContactPhone ?? emergencyContactPhone).trim(),

        // Additional
        feeChallanNo: feeChallanNo.trim(),
        feeBankName,
        feeDepositDate,
        feeAmount,
        medicalHistory: medicalHistory.trim(),
        siblingInfo: siblingInfo.trim(),
        adminNotes: adminNotes.trim(),
      };

      await updateAdmissionApplication(app.id, updatedFields, 'Admissions Admin');

      const merged = { ...app, ...updatedFields };
      onSaved(merged);
      onClose();
    } catch (err: any) {
      console.error('Error updating admission application:', err);
      setErrorMsg(err.message || 'Failed to update admission application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto space-y-5 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-0.5 rounded-full border border-blue-200">
                Admin Dossier Editor
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-500">
                ID: {app.id}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-blue-950" />
              <span>Modify Admission Application Form</span>
            </h2>
            <p className="text-xs text-slate-500">
              Administrators can correct typographical errors, update marks, verify guardian records, or adjust program assignments.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          {[
            { key: 'personal', label: '1. Personal Info', icon: User },
            { key: 'academic', label: '2. Academic Records', icon: GraduationCap },
            { key: 'program', label: '3. Program Selection', icon: Building2 },
            { key: 'guardian', label: '4. Guardian & Emergency', icon: ShieldCheck },
            { key: 'additional', label: '5. Fees & Records', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-blue-950 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center gap-2 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          
          {/* TAB 1: PERSONAL INFORMATION */}
          {activeTab === 'personal' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-in fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Applicant's Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Father's Name *</label>
                <input
                  type="text"
                  value={fatherName}
                  onChange={e => setFatherName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mother's Name</label>
                <input
                  type="text"
                  value={motherName}
                  onChange={e => setMotherName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Date of Birth *</label>
                <input
                  type="date"
                  value={dob}
                  onChange={e => setDob(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">CNIC / B-Form Number *</label>
                <input
                  type="text"
                  value={cnic}
                  onChange={e => setCnic(formatCnic(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={e => setGender(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile WhatsApp *</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Landline Telephone</label>
                <input
                  type="text"
                  value={landline}
                  onChange={e => setLandline(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Student Email *</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Domicile / Province</label>
                <input
                  type="text"
                  value={domicile}
                  onChange={e => setDomicile(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Permanent Address</label>
                <textarea
                  rows={2}
                  value={permanentAddress}
                  onChange={e => setPermanentAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Present / Current Address</label>
                <textarea
                  rows={2}
                  value={currentAddress}
                  onChange={e => setCurrentAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>
            </div>
          )}

          {/* TAB 2: ACADEMIC RECORDS */}
          {activeTab === 'academic' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Previous School / College</label>
                  <input
                    type="text"
                    value={previousSchool}
                    onChange={e => setPreviousSchool(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Last Class Passed</label>
                  <input
                    type="text"
                    value={lastClassPassed}
                    onChange={e => setLastClassPassed(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              {/* Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Academic Examination Records
                  </span>
                  <button
                    type="button"
                    onClick={handleAddExamRow}
                    className="px-3 py-1 bg-blue-50 text-blue-900 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border border-blue-200"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="p-2.5">Exam</th>
                        <th className="p-2.5">Board / Univ</th>
                        <th className="p-2.5">Roll No</th>
                        <th className="p-2.5">Year</th>
                        <th className="p-2.5">Total</th>
                        <th className="p-2.5">Obtained</th>
                        <th className="p-2.5">Grade</th>
                        <th className="p-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {academicRecords.map((r, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.exam}
                              onChange={e => handleUpdateExamRow(idx, 'exam', e.target.value)}
                              className="w-28 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.boardUniversity}
                              onChange={e => handleUpdateExamRow(idx, 'boardUniversity', e.target.value)}
                              className="w-32 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.rollNumber}
                              onChange={e => handleUpdateExamRow(idx, 'rollNumber', e.target.value)}
                              className="w-20 px-2 py-1 rounded border border-slate-200 font-mono font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.passingYear}
                              onChange={e => handleUpdateExamRow(idx, 'passingYear', e.target.value)}
                              className="w-16 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={r.totalMarks}
                              onChange={e => handleUpdateExamRow(idx, 'totalMarks', e.target.value)}
                              className="w-16 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              value={r.obtainedMarks}
                              onChange={e => handleUpdateExamRow(idx, 'obtainedMarks', e.target.value)}
                              className="w-16 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={r.gradeDivision}
                              onChange={e => handleUpdateExamRow(idx, 'gradeDivision', e.target.value)}
                              className="w-20 px-2 py-1 rounded border border-slate-200 font-semibold"
                            />
                          </td>
                          <td className="p-2 text-right">
                            {academicRecords.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveExamRow(idx)}
                                className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PROGRAM SELECTION */}
          {activeTab === 'program' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-in fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Campus / Faculty Division</label>
                <select
                  value={campusDivision}
                  onChange={e => setCampusDivision(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  <option value="Main Campus — Academic Coaching Wing">Main Campus — Academic Coaching Wing</option>
                  <option value="City Campus — Entry Test Academy">City Campus — Entry Test Academy</option>
                  <option value="Cadet College Special Wing">Cadet College Special Wing</option>
                  <option value="Evening Professional Studies Wing">Evening Professional Studies Wing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Degree / Academic Tier</label>
                <select
                  value={degreeLevel}
                  onChange={e => setDegreeLevel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  <option value="Matric / SSC Science Coaching">Matric / SSC Science Coaching</option>
                  <option value="F.Sc Pre-Medical Coaching">F.Sc Pre-Medical Coaching</option>
                  <option value="F.Sc Pre-Engineering Coaching">F.Sc Pre-Engineering Coaching</option>
                  <option value="ICS / Computer Science Coaching">ICS / Computer Science Coaching</option>
                  <option value="MDCAT Intensive Coaching">MDCAT Intensive Coaching</option>
                  <option value="ECAT / NUMS Entry Test Prep">ECAT / NUMS Entry Test Prep</option>
                  <option value="BS / Undergraduate Prep">BS / Undergraduate Prep</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Coaching Program / Discipline</label>
                <input
                  type="text"
                  value={course}
                  onChange={e => setCourse(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Shift Preference</label>
                <select
                  value={shiftPreference}
                  onChange={e => setShiftPreference(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                >
                  <option value="Morning">Morning Shift</option>
                  <option value="Evening">Evening Shift</option>
                  <option value="Weekend">Weekend Shift</option>
                </select>
              </div>
            </div>
          )}

          {/* TAB 4: GUARDIAN & EMERGENCY */}
          {activeTab === 'guardian' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-in fade-in">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Guardian Name</label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={e => setGuardianName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Guardian CNIC</label>
                <input
                  type="text"
                  value={guardianCnic}
                  onChange={e => setGuardianCnic(formatCnic(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Relation to Student</label>
                <input
                  type="text"
                  value={relationToStudent}
                  onChange={e => setRelationToStudent(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Guardian Phone</label>
                <input
                  type="text"
                  value={guardianPhone}
                  onChange={e => setGuardianPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Guardian Occupation</label>
                <input
                  type="text"
                  value={guardianOccupation}
                  onChange={e => setGuardianOccupation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Monthly Income Bracket</label>
                <input
                  type="text"
                  value={guardianIncome}
                  onChange={e => setGuardianIncome(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-rose-900 uppercase block mb-2">Emergency Contact</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Name</label>
                    <input
                      type="text"
                      value={emergencyContactName}
                      onChange={e => setEmergencyContactName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={emergencyContactRelation}
                      onChange={e => setEmergencyContactRelation(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Phone</label>
                    <input
                      type="text"
                      value={emergencyContactPhone}
                      onChange={e => setEmergencyContactPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ADDITIONAL & FEES */}
          {activeTab === 'additional' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-in fade-in">
              <div className="sm:col-span-2 rounded-2xl border border-slate-200 p-4">
                <AdmissionAdditionalDetailsSection
                  value={additionalDetails}
                  onChange={setAdditionalDetails}
                  fatherName={fatherName}
                  motherName={motherName}
                  guardianName={guardianName}
                  permanentAddress={permanentAddress}
                  currentAddress={currentAddress}
                  onAddressChange={(field, value) => field === 'permanentAddress' ? setPermanentAddress(value) : setCurrentAddress(value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Bank Challan Number</label>
                <input
                  type="text"
                  value={feeChallanNo}
                  onChange={e => setFeeChallanNo(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-mono font-bold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Bank / Channel Name</label>
                <input
                  type="text"
                  value={feeBankName}
                  onChange={e => setFeeBankName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Deposit Date</label>
                <input
                  type="date"
                  value={feeDepositDate}
                  onChange={e => setFeeDepositDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Deposit Amount (PKR)</label>
                <input
                  type="number"
                  value={feeAmount}
                  onChange={e => setFeeAmount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Medical Record / Allergies</label>
                <input
                  type="text"
                  value={medicalHistory}
                  onChange={e => setMedicalHistory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Sibling Enrolled Information</label>
                <input
                  type="text"
                  value={siblingInfo}
                  onChange={e => setSiblingInfo(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Administrative Notes / Internal Remarks</label>
                <textarea
                  rows={2}
                  value={adminNotes}
                  onChange={e => setAdminNotes(e.target.value)}
                  placeholder="Internal admissions committee remarks or corrections..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white"
                />
              </div>
            </div>
          )}

          {activeTab === 'additional' && (
            <div className="mt-5 rounded-2xl border border-slate-200 p-4">
              <AdmissionAdditionalDetailsSection
                value={additionalDetails}
                onChange={setAdditionalDetails}
                fatherName={fatherName}
                motherName={motherName}
                guardianName={guardianName}
                permanentAddress={permanentAddress}
                currentAddress={currentAddress}
                onAddressChange={(field, value) => field === 'permanentAddress' ? setPermanentAddress(value) : setCurrentAddress(value)}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Form Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
