import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { useAuth } from '../context/AuthContext';
import { 
  GraduationCap, 
  Award, 
  HeartHandshake, 
  Trophy, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  Upload, 
  FileText, 
  Loader2, 
  ShieldCheck, 
  AlertCircle,
  Copy,
  Check,
  Eye,
  Trash2,
  Lock,
  UserPlus,
  X
} from 'lucide-react';
import { submitScholarshipApplication } from '../services/scholarshipService';
import { 
  createScholarshipRegistration, 
  formatCnic, 
  cleanCnicDigits 
} from '../services/scholarshipTestService';
import { ScholarshipApplication } from '../types';
import { 
  FormFieldConfig, 
  DocumentRequirement, 
  DEFAULT_SCHOLARSHIP_FIELDS, 
  DEFAULT_SCHOLARSHIP_DOCS, 
  subscribeFormConfig 
} from '../services/formConfigService';

export default function ScholarshipPage() {
  const { currentUser, userData, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [successTrackingId, setSuccessTrackingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    applicantName: userData?.displayName || userData?.fullName || '',
    fatherName: userData?.fatherName || '',
    cnic: userData?.cnic || '',
    dob: userData?.dob || '',
    phone: userData?.phone || '',
    email: currentUser?.email || userData?.email || '',
    address: '',
    currentSchool: '',
    lastExam: 'Matric / O-Levels',
    obtainedMarks: '',
    totalMarks: '1100',
    programAppliedFor: 'Cadet College Wing',
    scholarshipType: 'Merit' as 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent',
    reason: '',
    achievements: '',
    householdIncome: 'Under PKR 50,000 / month',
    applicantPhotoBase64: userData?.photoBase64 || '',
    // Specific 3/4 Verification Documents (Slots 1-3 Mandatory, Slot 4 Non-Mandatory)
    candidateCnicDoc: '', // 1) CNIC (Front/Back) or B-Form or Passport (Mandatory)
    parentCnicDoc: '',    // 2) Parents CNIC (Mother/Father Front & Back) (Mandatory)
    lastExamDmcDoc: '',   // 3) Last Exam DMC / Marksheet (Mandatory)
    incomeProofDoc: '',   // 4) Home Income Proof (Non-mandatory)
    supportingDocumentsBase64: [] as string[]
  });

  // Dynamic Form Config State from Firestore
  const [formFields, setFormFields] = useState<FormFieldConfig[]>(DEFAULT_SCHOLARSHIP_FIELDS);
  const [docRequirements, setDocRequirements] = useState<DocumentRequirement[]>(DEFAULT_SCHOLARSHIP_DOCS);
  const [customValues, setCustomValues] = useState<Record<string, any>>({});
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsub = subscribeFormConfig('scholarship', (config) => {
      if (config.fields && config.fields.length > 0) {
        setFormFields(config.fields);
      }
      if (config.documentRequirements && config.documentRequirements.length > 0) {
        setDocRequirements(config.documentRequirements);
      }
    });
    return () => unsub();
  }, []);

  // Pre-populate form data once user auth resolves
  useEffect(() => {
    if (userData || currentUser) {
      setFormData(prev => ({
        ...prev,
        applicantName: prev.applicantName || userData?.displayName || userData?.fullName || currentUser?.displayName || '',
        fatherName: prev.fatherName || userData?.fatherName || '',
        cnic: prev.cnic || userData?.cnic || '',
        dob: prev.dob || userData?.dob || '',
        phone: prev.phone || userData?.phone || '',
        email: prev.email || currentUser?.email || userData?.email || '',
        applicantPhotoBase64: prev.applicantPhotoBase64 || userData?.photoBase64 || ''
      }));
    }
  }, [userData, currentUser]);

  // If not logged in once auth loading finishes, redirect to signup with intent=scholarship
  useEffect(() => {
    if (!authLoading && !currentUser) {
      const redirectUrl = `/signup?intent=scholarship&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      navigate(redirectUrl, { replace: true });
    }
  }, [currentUser, authLoading, navigate]);

  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [lightboxDoc, setLightboxDoc] = useState<{ title: string; url: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-calculated percentage
  const obtainedNum = parseFloat(formData.obtainedMarks) || 0;
  const totalNum = parseFloat(formData.totalMarks) || 1100;
  const percentage = totalNum > 0 ? Number(((obtainedNum / totalNum) * 100).toFixed(1)) : 0;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Compress & upload photo
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPhoto(true);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 800,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, applicantPhotoBase64: reader.result as string }));
        setUploadingPhoto(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error('Error compressing photo:', err);
      setErrorMsg('Failed to process photo. Please try a different image.');
      setUploadingPhoto(false);
    }
  };

  // Compress & upload individual document slot
  const handleSlotDocUpload = async (
    slotKey: string,
    file: File | undefined
  ) => {
    if (!file) return;

    try {
      setUploadingSlot(slotKey);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.15,
        maxWidthOrHeight: 800,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = reader.result as string;
        setUploadedDocs(prev => ({ ...prev, [slotKey]: b64 }));
        setFormData(prev => ({
          ...prev,
          [slotKey]: b64
        }));
        setUploadingSlot(null);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error('Error compressing document:', err);
      setErrorMsg('Failed to upload document. Please choose a valid image.');
      setUploadingSlot(null);
    }
  };

  const handleSlotDocRemove = (slotKey: string) => {
    setUploadedDocs(prev => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
    setFormData(prev => ({
      ...prev,
      [slotKey]: ''
    }));
  };

  const validateStep = (currentStep: number): boolean => {
    setErrorMsg('');
    if (currentStep === 1) {
      if (!formData.applicantName.trim() || !formData.fatherName.trim() || !formData.phone.trim() || !formData.email.trim() || !formData.cnic.trim() || !formData.dob || !formData.address.trim()) {
        setErrorMsg('Please complete all personal and contact details marked with an asterisk (Name, Father Name, CNIC, DOB, Phone, Email, Address).');
        return false;
      }
      if (cleanCnicDigits(formData.cnic).length < 13) {
        setErrorMsg('Please enter a valid 13-digit CNIC / B-Form number.');
        return false;
      }
    } else if (currentStep === 2) {
      if (!formData.currentSchool.trim() || !formData.lastExam || !formData.obtainedMarks || obtainedNum <= 0) {
        setErrorMsg('Please complete academic records with valid institution and marks.');
        return false;
      }
      if (obtainedNum > totalNum) {
        setErrorMsg('Obtained marks cannot exceed total marks.');
        return false;
      }
    } else if (currentStep === 3) {
      if (!formData.reason.trim() || formData.reason.length < 30) {
        setErrorMsg('Please provide a substantive statement of purpose (at least 30 characters).');
        return false;
      }
      if (!formData.householdIncome) {
        setErrorMsg('Please select your household monthly income bracket.');
        return false;
      }
      // Validate any required custom or Yes/No fields in Step 3
      const customFieldsInConfig = formFields.filter(f => f.isCustom || f.type === 'yes_no');
      for (const f of customFieldsInConfig) {
        if (f.required) {
          const val = customValues[f.id];
          if (!val || (f.type === 'yes_no' && val !== 'Yes' && val !== 'No')) {
            setErrorMsg(`Please answer required field: "${f.label}".`);
            return false;
          }
        }
      }
    } else if (currentStep === 4) {
      if (!formData.applicantPhotoBase64) {
        setErrorMsg('A candidate passport photograph is mandatory.');
        return false;
      }
      // Dynamically validate configured required document requirements
      for (let i = 0; i < docRequirements.length; i++) {
        const docReq = docRequirements[i];
        if (docReq.id === 'photo') continue;
        const attached = uploadedDocs[docReq.id] || (formData as any)[docReq.id];
        if (docReq.required && !attached) {
          setErrorMsg(`Document #${i + 1} is Mandatory: Please upload "${docReq.title}".`);
          return false;
        }
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
      window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(step)) return;

    try {
      setSubmitting(true);
      setErrorMsg('');

      const allDocValues = Object.values(uploadedDocs).filter(Boolean);
      const docList = Array.from(new Set([
        formData.candidateCnicDoc,
        formData.parentCnicDoc,
        formData.lastExamDmcDoc,
        formData.incomeProofDoc,
        ...allDocValues
      ])).filter(Boolean) as string[];

      // 1. Submit general scholarship aid record
      const docId = await submitScholarshipApplication({
        applicantName: formData.applicantName.trim(),
        fatherName: formData.fatherName.trim(),
        cnic: formatCnic(formData.cnic),
        dob: formData.dob,
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: formData.address.trim(),
        currentSchool: formData.currentSchool.trim(),
        lastExam: formData.lastExam,
        obtainedMarks: obtainedNum,
        totalMarks: totalNum,
        percentage,
        programAppliedFor: formData.programAppliedFor,
        scholarshipType: formData.scholarshipType,
        reason: formData.reason.trim(),
        achievements: formData.achievements.trim(),
        householdIncome: formData.householdIncome,
        candidateCnicDoc: formData.candidateCnicDoc || uploadedDocs['candidateCnicDoc'],
        parentCnicDoc: formData.parentCnicDoc || uploadedDocs['parentCnicDoc'],
        lastExamDmcDoc: formData.lastExamDmcDoc || uploadedDocs['lastExamDmcDoc'],
        incomeProofDoc: formData.incomeProofDoc || uploadedDocs['incomeProofDoc'],
        supportingDocumentsBase64: docList,
        applicantPhotoBase64: formData.applicantPhotoBase64,
        customFields: customValues,
        dynamicDocuments: uploadedDocs
      });

      // 2. Also register in scholarship_registrations to ensure full roll number lifecycle integration
      try {
        await createScholarshipRegistration({
          testId: 'GENERAL_SCHOLARSHIP',
          testTitle: `${formData.programAppliedFor} (${formData.scholarshipType} Scholarship)`,
          subject: 'Comprehensive Assessment',
          studentName: formData.applicantName.trim(),
          fatherName: formData.fatherName.trim(),
          cnic: formData.cnic.trim(),
          phone: formData.phone.trim(),
          email: formData.email.trim(),
          gender: 'MALE',
          dob: formData.dob,
          address: formData.address.trim(),
          currentClassOrDegree: formData.lastExam,
          currentInstitute: formData.currentSchool.trim(),
          lastExam: formData.lastExam,
          obtainedMarks: obtainedNum,
          totalMarks: totalNum,
          percentage,
          programAppliedFor: formData.programAppliedFor,
          scholarshipType: formData.scholarshipType,
          householdIncome: formData.householdIncome,
          reason: formData.reason.trim(),
          achievements: formData.achievements.trim(),
          candidateCnicDoc: formData.candidateCnicDoc,
          parentCnicDoc: formData.parentCnicDoc,
          lastExamDmcDoc: formData.lastExamDmcDoc,
          incomeProofDoc: formData.incomeProofDoc,
          supportingDocumentsBase64: docList,
          applicantPhotoUrl: formData.applicantPhotoBase64,
          testDate: new Date().toISOString().split('T')[0],
          testTime: '10:00 AM PKT',
          reportingTime: '09:15 AM PKT',
          venue: 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda',
          examMode: 'ONLINE_CBT'
        });
      } catch (regErr) {
        console.warn('Registration sync note:', regErr);
      }

      setSuccessTrackingId(docId);
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Error submitting scholarship application:', err);
      if (err?.code === 'invalid-argument' || err?.message?.includes('exceeds') || err?.message?.includes('maximum size')) {
        setErrorMsg('Uploaded documents exceed Firestore document size limit (2MB). Please upload smaller or compressed photos.');
      } else {
        setErrorMsg(err?.message || 'Failed to submit application. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyTrackingId = () => {
    if (!successTrackingId) return;
    navigator.clipboard.writeText(successTrackingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Compact Hero Header */}
      <section className="relative py-12 bg-gradient-to-b from-[#0a0e1a] via-[#0f172a] to-[#0a0e1a] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
            <GraduationCap className="w-4 h-4 text-amber-400" />
            <span>Official Admissions &amp; Financial Aid Portal</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-white tracking-tight mb-2">
            Scholarship Application Form
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-xs sm:text-sm leading-relaxed">
            Please complete the multi-step official scholarship form below with authentic personal, academic, and verification details.
          </p>
        </div>
      </section>

      {/* Main Application Form Area - APPEARS FIRST */}
      <section id="scholarship-form" className="max-w-4xl mx-auto px-4 sm:px-6 py-8 relative z-20">
        
        {successTrackingId ? (
          /* Success Screen */
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
                Application Successfully Logged
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mt-3">
                Scholarship Application Received
              </h2>
              <p className="text-slate-600 text-sm max-w-md mx-auto mt-2">
                Thank you, <strong className="text-slate-900">{formData.applicantName}</strong>. Your scholarship dossier has been submitted to the Academic Review Committee.
              </p>
            </div>

            {/* Tracking ID Box */}
            <div className="max-w-sm mx-auto p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Your Application Tracking ID
              </div>
              <div className="flex items-center justify-center gap-3">
                <span className="font-mono text-base sm:text-lg font-bold text-sky-600 select-all">
                  {successTrackingId}
                </span>
                <button
                  type="button"
                  onClick={copyTrackingId}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                  title="Copy ID"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Please save this tracking ID for all inquiries regarding your scholarship decision.
              </p>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/scholarship-roll-numbers"
                className="w-full sm:w-auto px-6 py-2.5 bg-blue-900 text-white font-bold rounded-xl text-sm hover:bg-blue-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Eye className="w-4 h-4" />
                <span>Search Scholarship Roll Numbers</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSuccessTrackingId(null);
                  setStep(1);
                  setFormData({
                    applicantName: '',
                    fatherName: '',
                    cnic: '',
                    dob: '',
                    phone: '',
                    email: '',
                    address: '',
                    currentSchool: '',
                    lastExam: 'Matric / O-Levels',
                    obtainedMarks: '',
                    totalMarks: '1100',
                    programAppliedFor: 'Cadet College Wing',
                    scholarshipType: 'Merit',
                    reason: '',
                    achievements: '',
                    householdIncome: 'Under PKR 50,000 / month',
                    applicantPhotoBase64: '',
                    candidateCnicDoc: '',
                    parentCnicDoc: '',
                    lastExamDmcDoc: '',
                    incomeProofDoc: '',
                    supportingDocumentsBase64: []
                  });
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-sm hover:bg-slate-800 transition-colors"
              >
                Submit Another Application
              </button>
            </div>
          </div>
        ) : !currentUser ? (
          /* Unauthenticated Candidate Gate */
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
              <Lock className="w-8 h-8 text-amber-600" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-widest bg-amber-50 text-amber-800 px-3 py-1 rounded-full border border-amber-200">
                Candidate Account Required
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900">
                Sign Up Prior to Scholarship Application
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                To apply for merit and need-based financial scholarships, please create your verified candidate profile first.
              </p>
            </div>

            {/* Instruction Checklist */}
            <div className="max-w-md mx-auto p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2 text-xs text-slate-700">
              <div className="font-bold text-slate-900 uppercase text-[11px] tracking-wider text-amber-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Quick 3-Step Process:</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 pl-1 text-slate-600">
                <li>Register candidate identity with CNIC/B-Form</li>
                <li>Unlock &amp; complete official multi-step scholarship form</li>
                <li>Download test roll number slip &amp; view merit results</li>
              </ol>
            </div>

            <div className="pt-2 max-w-md mx-auto space-y-3">
              <Link
                to={`/signup?intent=scholarship&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`}
                className="w-full py-3.5 px-6 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-2xl shadow-lg transition flex items-center justify-center gap-2 text-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Candidate Account (Sign Up)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to={`/login?intent=scholarship&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`}
                className="w-full py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-2xl transition flex items-center justify-center gap-2 text-xs"
              >
                <span>Already registered? Log in to your candidate account</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Multi-step Application Container */
          <div className="space-y-4">
            
            {/* Candidate Identity Header */}
            <div className="p-4 bg-blue-950 text-white rounded-2xl border border-blue-900 flex flex-wrap items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center justify-center shrink-0 font-serif">
                  ISS
                </div>
                <div>
                  <div className="text-xs text-sky-300 font-bold uppercase tracking-wider">
                    Verified Candidate Profile
                  </div>
                  <div className="text-sm font-extrabold text-white">
                    {userData?.displayName || userData?.fullName || currentUser?.displayName || 'Candidate'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to="/applicant"
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold border border-white/20 transition-colors"
                >
                  Candidate Hub
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
            
            {/* Steps Progress Header */}
            <div className="bg-slate-900 text-white p-6 sm:p-8">
              <div className="flex items-center justify-between max-w-2xl mx-auto">
                {[
                  { num: 1, label: 'Personal' },
                  { num: 2, label: 'Academic' },
                  { num: 3, label: 'Statement' },
                  { num: 4, label: 'Documents' },
                  { num: 5, label: 'Review' }
                ].map((s) => (
                  <div key={s.num} className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                      step === s.num
                        ? 'bg-amber-400 text-slate-950 font-black ring-4 ring-amber-400/20'
                        : step > s.num
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                    </div>
                    <span className={`text-[10px] sm:text-xs mt-1.5 hidden sm:block ${
                      step === s.num ? 'text-amber-300 font-bold' : 'text-slate-400'
                    }`}>
                      {s.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Error Notification */}
            {errorMsg && (
              <div className="m-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-6">
              
              {/* STEP 1: Personal Info */}
              {step === 1 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-xl font-serif font-bold text-slate-900">
                      Step 1: Personal Details
                    </h2>
                    <p className="text-xs text-slate-500">
                      Please enter your legal name and primary contact coordinates.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Applicant Full Name *
                      </label>
                      <input
                        type="text"
                        name="applicantName"
                        required
                        value={formData.applicantName}
                        onChange={handleInputChange}
                        placeholder="e.g. Muhammad Farhan"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Father's / Guardian's Name *
                      </label>
                      <input
                        type="text"
                        name="fatherName"
                        required
                        value={formData.fatherName}
                        onChange={handleInputChange}
                        placeholder="e.g. Tariq Mehmood"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        WhatsApp / Mobile Number *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0300-1234567"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="farhan@example.com"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        CNIC / B-Form Number
                      </label>
                      <input
                        type="text"
                        name="cnic"
                        value={formData.cnic}
                        onChange={handleInputChange}
                        placeholder="XXXXX-XXXXXXX-X"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Date of Birth
                      </label>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Residential / Postal Address
                    </label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="House No, Street, City, District"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: Academic Record */}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-xl font-serif font-bold text-slate-900">
                      Step 2: Academic Performance
                    </h2>
                    <p className="text-xs text-slate-500">
                      Provide recent examination records to calculate your academic merit standing.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Current / Last School or College *
                      </label>
                      <input
                        type="text"
                        name="currentSchool"
                        required
                        value={formData.currentSchool}
                        onChange={handleInputChange}
                        placeholder="e.g. Army Public School / PAF College"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Last Examination Passed
                      </label>
                      <select
                        name="lastExam"
                        value={formData.lastExam}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      >
                        <option value="Class 7 Annual">Class 7 Annual (Cadet Entry)</option>
                        <option value="Class 8 Annual">Class 8 Annual</option>
                        <option value="Matric / SSC-I">Matric / SSC-I</option>
                        <option value="Matric / SSC-II">Matric / SSC-II (Full)</option>
                        <option value="O-Levels">O-Levels (Cambridge)</option>
                        <option value="FSc / Intermediate">FSc / Intermediate</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Obtained Marks *
                      </label>
                      <input
                        type="number"
                        name="obtainedMarks"
                        required
                        min="0"
                        value={formData.obtainedMarks}
                        onChange={handleInputChange}
                        placeholder="e.g. 985"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Total Marks *
                      </label>
                      <input
                        type="number"
                        name="totalMarks"
                        required
                        min="1"
                        value={formData.totalMarks}
                        onChange={handleInputChange}
                        placeholder="1100"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Calculated Percentage Card */}
                  <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-sky-800 uppercase tracking-wider">
                        Auto-Computed Academic Aggregate
                      </span>
                      <p className="text-xs text-sky-600 mt-0.5">
                        Evaluated against standard academy percentile criteria
                      </p>
                    </div>
                    <div className="text-2xl font-serif font-black text-sky-800">
                      {percentage}%
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Scholarship Type & Reason */}
              {step === 3 && (
                <div className="space-y-5 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-xl font-serif font-bold text-slate-900">
                      Step 3: Scholarship Category & Statement
                    </h2>
                    <p className="text-xs text-slate-500">
                      Select your intended category and explain why you deserve support.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Program Applied For *
                      </label>
                      <select
                        name="programAppliedFor"
                        value={formData.programAppliedFor}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      >
                        <option value="Cadet College Wing">Cadet College Wing Preparation</option>
                        <option value="Public Service Commission Preparation">Public Service Commission Preparation Course</option>
                        <option value="MDCAT Premier Batch">MDCAT Premier Medical Batch</option>
                        <option value="FSc Academic Tuition">FSc Pre-Medical / Pre-Engineering</option>
                        <option value="IELTS Academic Track">IELTS Academic Track</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Scholarship Category *
                      </label>
                      <select
                        name="scholarshipType"
                        value={formData.scholarshipType}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      >
                        <option value="Merit">Merit-Based (High Board Scores)</option>
                        <option value="Need-Based">Need-Based (Financial Assistance)</option>
                        <option value="Sports">Sports & Physical Distinction</option>
                        <option value="Special Talent">Special Talent & Leadership</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Household Monthly Income
                      </label>
                      <select
                        name="householdIncome"
                        value={formData.householdIncome}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      >
                        <option value="Under PKR 35,000 / month">Under PKR 35,000 / month</option>
                        <option value="Under PKR 50,000 / month">PKR 35,000 - 50,000 / month</option>
                        <option value="PKR 50,000 - 80,000 / month">PKR 50,000 - 80,000 / month</option>
                        <option value="Above PKR 80,000 / month">Above PKR 80,000 / month</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Special Achievements / Honors (Optional)
                      </label>
                      <input
                        type="text"
                        name="achievements"
                        value={formData.achievements}
                        onChange={handleInputChange}
                        placeholder="e.g. 1st in District Debate, National Athlete"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Why do you deserve this scholarship? * (Statement of Purpose)
                    </label>
                    <textarea
                      name="reason"
                      required
                      rows={4}
                      value={formData.reason}
                      onChange={handleInputChange}
                      placeholder="Describe your career goals, personal hurdles, academic dedication, and why receiving this scholarship will empower you to serve your community and nation..."
                      className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none leading-relaxed"
                    />
                  </div>

                  {/* Dynamic Custom & Yes/No Fields configured by Admin */}
                  {formFields.filter(f => f.isCustom || f.type === 'yes_no').map(field => {
                    if (field.type === 'yes_no') {
                      const curVal = customValues[field.id];
                      return (
                        <div key={field.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                              {field.label} {field.required && <span className="text-rose-500">*</span>}
                            </label>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                              Choice Selection
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3 max-w-sm">
                            <button
                              type="button"
                              onClick={() => setCustomValues(prev => ({ ...prev, [field.id]: 'Yes' }))}
                              className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                                curVal === 'Yes'
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-200'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Yes</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustomValues(prev => ({ ...prev, [field.id]: 'No' }))}
                              className={`py-2 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 border cursor-pointer ${
                                curVal === 'No'
                                  ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-200'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>No</span>
                            </button>
                          </div>
                          {field.required && !curVal && (
                            <p className="text-[10px] text-amber-700 italic">Please select Yes or No.</p>
                          )}
                        </div>
                      );
                    }
                    if (field.type === 'textarea') {
                      return (
                        <div key={field.id} className="space-y-1">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <textarea
                            rows={2}
                            required={field.required}
                            value={customValues[field.id] || ''}
                            onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                            placeholder={field.placeholder || ''}
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                          />
                        </div>
                      );
                    }
                    if (field.type === 'select' && field.options && field.options.length > 0) {
                      return (
                        <div key={field.id} className="space-y-1">
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                            {field.label} {field.required && <span className="text-rose-500">*</span>}
                          </label>
                          <select
                            required={field.required}
                            value={customValues[field.id] || ''}
                            onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                          >
                            <option value="">Select option...</option>
                            {field.options.map((opt, oi) => (
                              <option key={oi} value={opt}>{opt}</option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                    return (
                      <div key={field.id} className="space-y-1">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                          {field.label} {field.required && <span className="text-rose-500">*</span>}
                        </label>
                        <input
                          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                          required={field.required}
                          value={customValues[field.id] || ''}
                          onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                          placeholder={field.placeholder || ''}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* STEP 4: Document Uploads */}
              {step === 4 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-xl font-serif font-bold text-slate-900">
                      Step 4: Supporting Documents
                    </h2>
                    <p className="text-xs text-slate-500">
                      Upload your recent photo and up to 3 supporting records (mark sheets, salary slips, or certificates).
                    </p>
                  </div>

                  {/* Applicant Photo */}
                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-24 h-24 rounded-full bg-slate-200 border-2 border-white shadow-md overflow-hidden shrink-0 flex items-center justify-center">
                      {formData.applicantPhotoBase64 ? (
                        <img
                          src={formData.applicantPhotoBase64}
                          alt="Applicant"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Upload className="w-8 h-8 text-slate-400" />
                      )}
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <div className="text-sm font-bold text-slate-800">
                        Applicant Passport Photo
                      </div>
                      <p className="text-xs text-slate-500 mb-3">
                        Format: JPG, PNG. Automatically compressed to under 300KB.
                      </p>
                      <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer">
                        {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{formData.applicantPhotoBase64 ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoUpload}
                          disabled={uploadingPhoto}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Dynamic Document Upload Slots configured by Admin */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Verification Document Slots ({docRequirements.length} Configured):
                      </label>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                        {docRequirements.filter(d => d.required).length} Mandatory • {docRequirements.filter(d => !d.required).length} Optional
                      </span>
                    </div>

                    {docRequirements.map((slot, index) => {
                      const docUrl = uploadedDocs[slot.id] || (formData as any)[slot.id];
                      const isUploading = uploadingSlot === slot.id;

                      return (
                        <div 
                          key={slot.id} 
                          className={`p-4 rounded-2xl border transition-all ${docUrl ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                {index + 1}
                              </span>
                              <div>
                                <span className="font-bold text-xs text-slate-900 block">
                                  {slot.title}
                                </span>
                                {slot.description && (
                                  <span className="text-[10px] text-slate-500">
                                    {slot.description}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold self-start sm:self-auto border ${
                              slot.required 
                                ? 'bg-red-100 text-red-700 border-red-200' 
                                : 'bg-slate-200 text-slate-700 border-slate-300'
                            }`}>
                              {slot.required ? '* Mandatory' : 'Optional / Non-Mandatory'}
                            </span>
                          </div>

                          {docUrl ? (
                            <div className="flex items-center justify-between gap-3 p-2.5 bg-white rounded-xl border border-emerald-200">
                              <div className="flex items-center gap-3">
                                <img
                                  src={docUrl}
                                  alt={slot.title}
                                  onClick={() => setLightboxDoc({ title: slot.title, url: docUrl })}
                                  className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                                />
                                <div>
                                  <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Attached &amp; Verified
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setLightboxDoc({ title: slot.title, url: docUrl })}
                                    className="text-[10px] text-sky-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" /> View Preview
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-colors">
                                  Replace
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleSlotDocUpload(slot.id, e.target.files?.[0])}
                                    className="hidden"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => handleSlotDocRemove(slot.id)}
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  title="Remove"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <label className="flex items-center justify-between p-3.5 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 cursor-pointer transition-colors group">
                              <div className="flex items-center gap-2.5 text-xs text-slate-600">
                                {isUploading ? (
                                  <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                                ) : (
                                  <Upload className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
                                )}
                                <span className="font-bold">
                                  {isUploading ? 'Compressing document...' : `Upload ${slot.title}`}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">PNG / JPG</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploading}
                                onChange={(e) => handleSlotDocUpload(slot.id, e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 5: Review & Submit */}
              {step === 5 && (
                <div className="space-y-6 animate-in fade-in duration-200">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-xl font-serif font-bold text-slate-900">
                      Step 5: Review & Final Confirmation
                    </h2>
                    <p className="text-xs text-slate-500">
                      Carefully verify all submitted information before dispatching to the scholarship committee.
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="text-slate-400 block font-medium">Applicant:</span>
                        <span className="font-bold text-slate-800 text-sm">{formData.applicantName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Father / Guardian:</span>
                        <span className="font-bold text-slate-800">{formData.fatherName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Contact:</span>
                        <span className="font-bold text-slate-800">{formData.phone}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Category:</span>
                        <span className="font-bold text-amber-700">{formData.scholarshipType} Scholarship</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Program:</span>
                        <span className="font-bold text-slate-800">{formData.programAppliedFor}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Board Aggregate:</span>
                        <span className="font-bold text-emerald-700">{formData.obtainedMarks} / {formData.totalMarks} ({percentage}%)</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block font-medium mb-1">Statement of Purpose:</span>
                      <p className="text-slate-700 italic bg-white p-3 rounded-xl border border-slate-100 leading-relaxed">
                        "{formData.reason}"
                      </p>
                    </div>

                    <div className="pt-1 flex items-center gap-4 text-slate-500">
                      <span>Photo: {formData.applicantPhotoBase64 ? '✓ Attached' : 'None'}</span>
                      <span>Documents: {formData.supportingDocumentsBase64.length} Attached</span>
                    </div>
                  </div>

                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p>
                      <strong>Declaration:</strong> I hereby solemnly certify that the information provided is truthful and authentic. I understand that misrepresentation of marks or income will lead to permanent disqualification from scholarship eligibility.
                    </p>
                  </div>
                </div>
              )}

              {/* Navigation Controls */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={prevStep}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>
                ) : <div />}

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    className="px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-md inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-8 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black rounded-xl transition-all shadow-lg shadow-amber-500/20 inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting Application...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Submit Scholarship Application</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </form>
          </div>
        </div>
      )}

      </section>

      {/* Secondary Scholarship Category Reference Section (Below Form) */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-t border-slate-200/80">
        <div className="text-center mb-8">
          <h3 className="text-xl font-serif font-bold text-slate-900">
            Available Scholarship Classifications &amp; Guidelines
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Learn more about criteria for Merit, Need-Based, and Sports Grants
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Merit Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-amber-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <h4 className="text-base font-serif font-bold text-slate-900 mb-2">
              Merit Scholarships
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Up to 100% tuition concession awarded to top board scorers, high entrance test percentiles, and academic distinction holders.
            </p>
            <div className="text-[11px] font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full inline-block">
              Threshold: &gt;85% in Board Exams
            </div>
          </div>

          {/* Need-Based Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-sky-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h4 className="text-base font-serif font-bold text-slate-900 mb-2">
              Need-Based Financial Aid
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Comprehensive financial stipends and tuition waivers dedicated to orphans, low-income families, and children of martyrs.
            </p>
            <div className="text-[11px] font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full inline-block">
              Income Certification Required
            </div>
          </div>

          {/* Sports & Talent Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-emerald-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <h4 className="text-base font-serif font-bold text-slate-900 mb-2">
              Sports &amp; Special Talent
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Specialized coaching grants for national/divisional athletes, outstanding debaters, and Hafiz-e-Quran candidates.
            </p>
            <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full inline-block">
              State / Regional Certificates
            </div>
          </div>

        </div>
      </section>

    </div>
  );
}
