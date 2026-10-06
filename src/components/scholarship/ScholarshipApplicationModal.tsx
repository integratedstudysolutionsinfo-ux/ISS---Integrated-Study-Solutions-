import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { 
  createScholarshipRegistration, 
  formatCnic, 
  cleanCnicDigits,
  ScholarshipRegistration 
} from '../../services/scholarshipTestService';
import { CbtTest } from '../../services/testService';
import { 
  GraduationCap, 
  Award, 
  User, 
  FileText, 
  Upload, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Loader2, 
  AlertCircle, 
  Copy, 
  Check, 
  Calendar, 
  Clock, 
  MapPin, 
  Trash2,
  Eye,
  ShieldCheck,
  Building2,
  DollarSign
} from 'lucide-react';

interface ScholarshipApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTest?: CbtTest | null;
  onSuccess?: (registration: ScholarshipRegistration) => void;
}

export default function ScholarshipApplicationModal({
  isOpen,
  onClose,
  targetTest,
  onSuccess
}: ScholarshipApplicationModalProps) {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submittedReg, setSubmittedReg] = useState<ScholarshipRegistration | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal
    studentName: '',
    fatherName: '',
    cnic: '',
    dob: '',
    phone: '',
    email: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    address: '',
    applicantPhotoUrl: '',

    // Step 2: Academic
    currentInstitute: '',
    currentClassOrDegree: 'Class 10 (Matric)',
    lastExam: 'Matric / O-Levels',
    obtainedMarks: '',
    totalMarks: '1100',

    // Step 3: Category & Financial
    scholarshipType: 'Merit' as 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent',
    householdIncome: 'PKR 35,000 - 60,000 / month',

    // Step 4: Statement of Purpose
    reason: '',
    achievements: '',

    // Step 5: Verification Documents
    supportingDocumentsBase64: [] as string[],
    confirmedDeclaration: false
  });

  // Calculate percentage dynamically
  const obtainedNum = parseFloat(formData.obtainedMarks) || 0;
  const totalNum = parseFloat(formData.totalMarks) || 1100;
  const calculatedPercentage = totalNum > 0 ? Number(((obtainedNum / totalNum) * 100).toFixed(1)) : 0;

  // Reset or initialize when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setErrorMsg('');
      setSubmittedReg(null);
    }
  }, [isOpen, targetTest]);

  if (!isOpen) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'cnic') {
      setFormData(prev => ({ ...prev, cnic: formatCnic(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Compress & upload candidate passport photo
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPhoto(true);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.18,
        maxWidthOrHeight: 600,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, applicantPhotoUrl: reader.result as string }));
        setUploadingPhoto(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error('Error compressing photo:', err);
      setErrorMsg('Failed to process photo. Please try a different image.');
      setUploadingPhoto(false);
    }
  };

  // Compress & upload supporting verification documents (DMC, B-Form, Salary slip)
  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (formData.supportingDocumentsBase64.length >= 4) {
      setErrorMsg('Maximum 4 supporting documents allowed.');
      return;
    }

    try {
      setUploadingDoc(true);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 1200,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          supportingDocumentsBase64: [...prev.supportingDocumentsBase64, reader.result as string]
        }));
        setUploadingDoc(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error('Error compressing document:', err);
      setErrorMsg('Failed to upload document. Please choose a valid image.');
      setUploadingDoc(false);
    }
  };

  const removeDoc = (index: number) => {
    setFormData(prev => ({
      ...prev,
      supportingDocumentsBase64: prev.supportingDocumentsBase64.filter((_, i) => i !== index)
    }));
  };

  // Mandatory Validation for each step
  const validateStep = (step: number): boolean => {
    setErrorMsg('');

    if (step === 1) {
      if (!formData.studentName.trim()) {
        setErrorMsg('Please enter Candidate Full Name.');
        return false;
      }
      if (!formData.fatherName.trim()) {
        setErrorMsg('Please enter Father / Guardian Name.');
        return false;
      }
      if (cleanCnicDigits(formData.cnic).length < 13) {
        setErrorMsg('Please provide a complete 13-digit CNIC / B-Form number.');
        return false;
      }
      if (!formData.dob) {
        setErrorMsg('Please provide Candidate Date of Birth.');
        return false;
      }
      if (!formData.phone.trim()) {
        setErrorMsg('Please provide an active mobile contact number.');
        return false;
      }
      if (!formData.email.trim()) {
        setErrorMsg('Please provide a valid email address.');
        return false;
      }
      if (!formData.address.trim()) {
        setErrorMsg('Please provide the residential postal address.');
        return false;
      }
      if (!formData.applicantPhotoUrl) {
        setErrorMsg('A passport-size candidate photograph is mandatory for exam registration.');
        return false;
      }
    }

    if (step === 2) {
      if (!formData.currentInstitute.trim()) {
        setErrorMsg('Please state your current or previous educational institution.');
        return false;
      }
      if (!formData.lastExam.trim()) {
        setErrorMsg('Please select your last examination passed.');
        return false;
      }
      if (!formData.obtainedMarks || obtainedNum <= 0) {
        setErrorMsg('Please enter valid obtained marks.');
        return false;
      }
      if (!formData.totalMarks || totalNum <= 0 || obtainedNum > totalNum) {
        setErrorMsg('Obtained marks cannot exceed total marks.');
        return false;
      }
    }

    if (step === 3) {
      if (!formData.scholarshipType) {
        setErrorMsg('Please select a scholarship category.');
        return false;
      }
      if (!formData.householdIncome) {
        setErrorMsg('Please specify your monthly household income bracket.');
        return false;
      }
    }

    if (step === 4) {
      if (!formData.reason.trim() || formData.reason.trim().length < 30) {
        setErrorMsg('Statement of purpose must be at least 30 characters explaining your educational ambition.');
        return false;
      }
      if (!formData.achievements.trim()) {
        setErrorMsg('Please state your academic, co-curricular, or extracurricular achievements (or enter "None" if none).');
        return false;
      }
    }

    if (step === 5) {
      if (formData.supportingDocumentsBase64.length === 0) {
        setErrorMsg('At least one verification document (e.g. DMC / Marksheet, B-Form, or Salary Certificate) is mandatory.');
        return false;
      }
      if (!formData.confirmedDeclaration) {
        setErrorMsg('You must review and tick the declaration checkbox to confirm all details are authentic.');
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setErrorMsg('');
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    try {
      setSubmitting(true);
      setErrorMsg('');

      const testId = targetTest?.id || 'GENERAL_SCHOLARSHIP';
      const testTitle = targetTest?.title || 'General ISS Scholarship Assessment';
      const subject = targetTest?.subject || 'Comprehensive';
      const testDate = targetTest?.testDate || new Date().toISOString().split('T')[0];
      const testTime = targetTest?.testTime || '10:00 AM PKT';
      const reportingTime = targetTest?.reportingTime || '09:15 AM PKT';
      const venue = targetTest?.examVenue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda';
      const examMode = targetTest?.examMode || 'ONLINE_CBT';

      const reg = await createScholarshipRegistration({
        testId,
        testTitle,
        subject,
        studentName: formData.studentName,
        fatherName: formData.fatherName,
        cnic: formData.cnic,
        phone: formData.phone,
        email: formData.email,
        gender: formData.gender,
        dob: formData.dob,
        address: formData.address,
        currentClassOrDegree: formData.currentClassOrDegree,
        currentInstitute: formData.currentInstitute,
        lastExam: formData.lastExam,
        obtainedMarks: obtainedNum,
        totalMarks: totalNum,
        percentage: calculatedPercentage,
        programAppliedFor: testTitle,
        scholarshipType: formData.scholarshipType,
        householdIncome: formData.householdIncome,
        reason: formData.reason,
        achievements: formData.achievements,
        supportingDocumentsBase64: formData.supportingDocumentsBase64,
        applicantPhotoUrl: formData.applicantPhotoUrl,
        testDate,
        testTime,
        reportingTime,
        venue,
        examMode
      });

      setSubmittedReg(reg);
      if (onSuccess) onSuccess(reg);
    } catch (err: any) {
      console.error('Error submitting registration:', err);
      setErrorMsg(err.message || 'Failed to submit application. Please check your data and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTrackingId = () => {
    if (!submittedReg?.trackingId) return;
    navigator.clipboard.writeText(submittedReg.trackingId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        
        {/* Top Header Bar */}
        <div className="bg-gradient-to-r from-blue-950 via-[#071733] to-blue-900 text-white p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
                Official Application Form
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-white leading-tight">
                Scholarship & Aid Registration
              </h2>
            </div>
          </div>

          {targetTest && (
            <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="font-semibold text-white">Target Test: {targetTest.title}</span>
              {targetTest.testDate && (
                <span className="flex items-center gap-1 text-amber-300">
                  <Calendar className="w-3.5 h-3.5" />
                  {targetTest.testDate}
                </span>
              )}
              {targetTest.testTime && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {targetTest.testTime}
                </span>
              )}
            </div>
          )}

          {/* Stepper progress indicator */}
          {!submittedReg && (
            <div className="mt-5 grid grid-cols-5 gap-2">
              {[
                { num: 1, label: 'Personal' },
                { num: 2, label: 'Academic' },
                { num: 3, label: 'Category' },
                { num: 4, label: 'Purpose' },
                { num: 5, label: 'Documents' }
              ].map((s) => (
                <div key={s.num} className="text-center">
                  <div 
                    className={`h-1.5 rounded-full transition-all ${
                      currentStep >= s.num ? 'bg-amber-400' : 'bg-white/20'
                    }`} 
                  />
                  <div className={`mt-1.5 text-[10px] font-bold tracking-wider uppercase truncate ${
                    currentStep === s.num ? 'text-amber-300' : 'text-slate-400'
                  }`}>
                    {s.num}. {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 max-h-[72vh] overflow-y-auto">
          {errorMsg && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Submission Screen */}
          {submittedReg ? (
            <div className="py-6 text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">
                  Application Submitted Successfully!
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  Your scholarship registration for <strong className="text-slate-800">{submittedReg.testTitle}</strong> has been logged in the official academy records.
                </p>
              </div>

              {/* Tracking ID Badge */}
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 inline-block text-left max-w-md w-full">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                  Application Tracking ID
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono font-black text-lg text-slate-900">
                    {submittedReg.trackingId || submittedReg.id}
                  </span>
                  <button
                    onClick={handleCopyTrackingId}
                    className="p-1.5 bg-white border border-amber-300 rounded-lg text-amber-700 hover:bg-amber-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Instructions on Roll Number Assignment */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-2 text-xs text-slate-700">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>Next Steps for Examination:</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Academy Administration reviews documents and assigns roll numbers in sequential order.</li>
                  <li>Once published, search your CNIC <strong className="text-slate-800">({submittedReg.cnic})</strong> in the <strong className="text-slate-800">Scholarship Roll Numbers</strong> section.</li>
                  <li>Download your official verified Roll Number Slip (PDF) and use the assigned Roll Number to access the test.</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <Link
                  to="/scholarship-roll-numbers"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Go to Scholarship Roll Numbers</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* STEP 1: PERSONAL DETAILS */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <User className="w-4 h-4 text-sky-600" />
                      <span>Section 1: Personal & Contact Information</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      All fields marked with an asterisk (<span className="text-red-500 font-bold">*</span>) are mandatory.
                    </p>
                  </div>

                  {/* Photo Upload with live preview */}
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-24 h-28 rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-inner">
                      {formData.applicantPhotoUrl ? (
                        <img 
                          src={formData.applicantPhotoUrl} 
                          alt="Applicant" 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <div className="text-center p-2 text-slate-400">
                          <User className="w-8 h-8 mx-auto mb-1 opacity-40" />
                          <span className="text-[9px] block font-semibold leading-tight">Passport Photo</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5 text-center sm:text-left">
                      <div className="text-xs font-bold text-slate-800">
                        Candidate Photograph <span className="text-red-500">*</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Upload a clear passport-sized photo on blue/white background. This photo will be embedded into your official roll number slip.
                      </p>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg border border-sky-200 cursor-pointer transition-colors">
                        {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{formData.applicantPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          disabled={uploadingPhoto}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Candidate Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="studentName"
                        value={formData.studentName}
                        onChange={handleInputChange}
                        placeholder="e.g. Muhammad Ahmad"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Father / Guardian Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="fatherName"
                        value={formData.fatherName}
                        onChange={handleInputChange}
                        placeholder="e.g. Abdul Rehman"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        CNIC / B-Form Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="cnic"
                        value={formData.cnic}
                        onChange={handleInputChange}
                        maxLength={15}
                        placeholder="17301-1234567-1"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 font-mono font-semibold"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Date of Birth <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Gender <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Contact Phone / WhatsApp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0300-1234567"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Email Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="candidate@example.com"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Permanent / Postal Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="Village / Street, Tehsil & District"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: ACADEMIC RECORD */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-600" />
                      <span>Section 2: Academic Record & Prior Qualifications</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Provide verifiable information regarding your previous academic results.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Current School / College / Institute <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="currentInstitute"
                        value={formData.currentInstitute}
                        onChange={handleInputChange}
                        placeholder="e.g. Govt Higher Secondary School Charsadda"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Current Class / Grade <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="currentClassOrDegree"
                        value={formData.currentClassOrDegree}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Class 7 / 8 (Cadet Prep)">Class 7 / 8 (Cadet College Prep)</option>
                        <option value="Class 9 (SSC-I)">Class 9 (SSC-I)</option>
                        <option value="Class 10 (Matric)">Class 10 (Matric / SSC-II)</option>
                        <option value="Class 11 (FSc-I)">Class 11 (FSc-I)</option>
                        <option value="Class 12 (FSc-II)">Class 12 (FSc-II)</option>
                        <option value="MDCAT / NUMS Aspirant">MDCAT / NUMS Aspirant</option>
                        <option value="Graduate / Competitive Exam">Graduate / Competitive Exam</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Last Examination Passed <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="lastExam"
                        value={formData.lastExam}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Middle / Class 8">Middle / Class 8</option>
                        <option value="Matric / O-Levels">Matric / O-Levels</option>
                        <option value="FSc Pre-Medical">FSc Pre-Medical</option>
                        <option value="FSc Pre-Engineering">FSc Pre-Engineering</option>
                        <option value="ICS / General Science">ICS / General Science</option>
                        <option value="Bachelor Degree">Bachelor Degree</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Marks Obtained <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="obtainedMarks"
                        value={formData.obtainedMarks}
                        onChange={handleInputChange}
                        placeholder="e.g. 980"
                        min="1"
                        max="1200"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Total Marks <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="totalMarks"
                        value={formData.totalMarks}
                        onChange={handleInputChange}
                        placeholder="1100"
                        min="100"
                        max="1200"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2 p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        Calculated Aggregate Percentage:
                      </span>
                      <span className="font-mono font-black text-amber-800 text-sm">
                        {calculatedPercentage}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: CATEGORY & HOUSEHOLD FINANCIALS */}
              {currentStep === 3 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-sky-600" />
                      <span>Section 3: Scholarship Category & Household Income</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Scholarships are classified to ensure equitable assessment.
                    </p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Scholarship Category <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="scholarshipType"
                        value={formData.scholarshipType}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Merit">Merit-Based (High Academic Distinction &amp; Test Score)</option>
                        <option value="Need-Based">Need-Based (Deserving Students with Financial Constraints)</option>
                        <option value="Sports">Sports / Athletics Excellence</option>
                        <option value="Special Talent">Special Talent / Hafiz-e-Quran / Defense Martyrs Kin</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Monthly Household Income Bracket <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="householdIncome"
                        value={formData.householdIncome}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Under PKR 35,000 / month">Under PKR 35,000 / month</option>
                        <option value="PKR 35,000 - 60,000 / month">PKR 35,000 - 60,000 / month</option>
                        <option value="PKR 60,000 - 100,000 / month">PKR 60,000 - 100,000 / month</option>
                        <option value="PKR 100,000 - 150,000 / month">PKR 100,000 - 150,000 / month</option>
                        <option value="Above PKR 150,000 / month">Above PKR 150,000 / month</option>
                      </select>
                    </div>

                    {targetTest && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                        <div className="font-bold text-blue-950">Applied Assessment:</div>
                        <div className="text-blue-800">{targetTest.title} ({targetTest.subject})</div>
                        <div className="text-[11px] text-slate-500">
                          Venue: {targetTest.examVenue || 'ISS Main Campus, Yousaf Plaza, Charsadda'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: STATEMENT OF PURPOSE */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-sky-600" />
                      <span>Section 4: Statement of Purpose &amp; Achievements</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Explain why you deserve this scholarship and how it aligns with your future career.
                    </p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Statement of Purpose / Justification <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="reason"
                        rows={4}
                        value={formData.reason}
                        onChange={handleInputChange}
                        placeholder="Detail your academic dedication, personal background, and career aspirations..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 text-xs leading-relaxed"
                        required
                      />
                      <div className="text-[10px] text-slate-400 text-right">
                        {formData.reason.length} / minimum 30 characters
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Key Achievements / Distinctions <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="achievements"
                        rows={3}
                        value={formData.achievements}
                        onChange={handleInputChange}
                        placeholder="List board positions, school distinctions, sports prizes, debates, or write 'None'..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 text-xs leading-relaxed"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: SUPPORTING DOCUMENTS & DECLARATION */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Upload className="w-4 h-4 text-sky-600" />
                      <span>Section 5: Supporting Verification Documents</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Upload legible images of your marksheets, certificates, or CNIC/B-Form.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
                      <div className="text-xs font-bold text-slate-800">
                        Upload Document (Marksheet / DMC / B-Form / Income Slip) <span className="text-red-500">*</span>
                      </div>
                      <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                        Please upload at least 1 document (up to 4 files, max 5MB each). Images will be automatically optimized.
                      </p>

                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-colors">
                        {uploadingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        <span>Select Document Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleDocUpload}
                          disabled={uploadingDoc || formData.supportingDocumentsBase64.length >= 4}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Previews of uploaded documents */}
                    {formData.supportingDocumentsBase64.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-slate-700">
                          Attached Verification Documents ({formData.supportingDocumentsBase64.length}/4):
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {formData.supportingDocumentsBase64.map((docB64, idx) => (
                            <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                              <img 
                                src={docB64} 
                                alt={`Doc ${idx + 1}`} 
                                className="w-full h-24 object-cover" 
                              />
                              <button
                                type="button"
                                onClick={() => removeDoc(idx)}
                                className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-md opacity-90 hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                                title="Remove document"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <div className="p-1 text-center text-[10px] font-bold text-slate-600 bg-white truncate">
                                Document #{idx + 1}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Solemn Declaration Checkbox */}
                    <div className="pt-3 border-t border-slate-100">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={formData.confirmedDeclaration}
                          onChange={(e) => setFormData(prev => ({ ...prev, confirmedDeclaration: e.target.checked }))}
                          className="mt-0.5 w-4 h-4 rounded text-blue-900 border-slate-300 focus:ring-blue-800"
                        />
                        <span className="leading-relaxed">
                          <strong className="text-slate-900">Solemn Declaration:</strong> I hereby declare that all entries made in this application and attached documents are true and complete. I understand that any false information will result in cancellation of my scholarship candidacy and test eligibility.
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={submitting}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Section</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Submitting Application...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-slate-950" />
                        <span>Submit Official Application</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}
