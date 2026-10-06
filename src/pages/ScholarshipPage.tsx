import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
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
  Eye
} from 'lucide-react';
import { submitScholarshipApplication } from '../services/scholarshipService';
import { 
  createScholarshipRegistration, 
  formatCnic, 
  cleanCnicDigits 
} from '../services/scholarshipTestService';
import { ScholarshipApplication } from '../types';

export default function ScholarshipPage() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [successTrackingId, setSuccessTrackingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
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
    scholarshipType: 'Merit' as 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent',
    reason: '',
    achievements: '',
    householdIncome: 'Under PKR 50,000 / month',
    applicantPhotoBase64: '',
    supportingDocumentsBase64: [] as string[]
  });

  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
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

  // Compress & add supporting document
  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (formData.supportingDocumentsBase64.length >= 3) {
      setErrorMsg('Maximum 3 supporting documents allowed.');
      return;
    }

    try {
      setUploadingDoc(true);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.35,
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
      setErrorMsg('Failed to upload document.');
      setUploadingDoc(false);
    }
  };

  const removeDoc = (index: number) => {
    setFormData(prev => ({
      ...prev,
      supportingDocumentsBase64: prev.supportingDocumentsBase64.filter((_, i) => i !== index)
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
    } else if (currentStep === 4) {
      if (!formData.applicantPhotoBase64) {
        setErrorMsg('A candidate passport photograph is mandatory.');
        return false;
      }
      if (formData.supportingDocumentsBase64.length === 0) {
        setErrorMsg('At least one verification document (e.g. DMC / Marksheet, B-Form, or Salary Certificate) is mandatory.');
        return false;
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
        supportingDocumentsBase64: formData.supportingDocumentsBase64,
        applicantPhotoBase64: formData.applicantPhotoBase64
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
          supportingDocumentsBase64: formData.supportingDocumentsBase64,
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
      setErrorMsg('Failed to submit application. Please check your connection and try again.');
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
      
      {/* Hero Header */}
      <section className="relative py-20 bg-gradient-to-b from-[#0a0e1a] via-[#0f172a] to-[#0a0e1a] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold uppercase tracking-wider mb-4">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            <span>Accessible Academic Excellence</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight mb-4">
            Scholarships at The Atlas Academy
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-sm sm:text-base leading-relaxed">
            Financial barriers must never extinguish intellectual ambition. We award full and partial scholarships to deserving cadets and scholars who demonstrate drive and character.
          </p>
        </div>
      </section>

      {/* Scholarship Categories */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 -mt-10 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Merit Card */}
          <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-200 hover:border-amber-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-900 mb-2">
              Merit Scholarships
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Up to 100% tuition concession awarded to top board scorers, high entrance test percentiles, and academic distinction holders.
            </p>
            <div className="text-[11px] font-bold text-amber-700 bg-amber-50 px-3 py-1 rounded-full inline-block">
              Threshold: &gt;85% in Board Exams
            </div>
          </div>

          {/* Need-Based Card */}
          <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-200 hover:border-sky-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-900 mb-2">
              Need-Based Aid
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Comprehensive financial stipends and tuition waivers dedicated to orphans, low-income families, and children of martyrs.
            </p>
            <div className="text-[11px] font-bold text-sky-700 bg-sky-50 px-3 py-1 rounded-full inline-block">
              Income Certification Required
            </div>
          </div>

          {/* Sports & Talent Card */}
          <div className="bg-white rounded-2xl p-6 shadow-xl border border-slate-200 hover:border-emerald-400/80 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif font-bold text-slate-900 mb-2">
              Sports & Leadership
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Specialized coaching grants for national/divisional athletes, outstanding debaters, and demonstrated cadet leadership qualities.
            </p>
            <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full inline-block">
              State / Regional Certificates
            </div>
          </div>

        </div>
      </section>

      {/* Main Application Area */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        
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
                    supportingDocumentsBase64: []
                  });
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl text-sm hover:bg-slate-800 transition-colors"
              >
                Submit Another Application
              </button>
            </div>
          </div>
        ) : (
          /* Multi-step Application Container */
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

                  {/* Supporting Documents (Marksheet, Income, Sports) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Supporting Documents (Marksheets / Income Proof / Awards) - Max 3
                      </label>
                      <span className="text-xs text-slate-400 font-medium">
                        {formData.supportingDocumentsBase64.length} / 3 Uploaded
                      </span>
                    </div>

                    {formData.supportingDocumentsBase64.length < 3 && (
                      <label className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-6 text-center block cursor-pointer bg-slate-50/50 hover:bg-sky-50/30 transition-all">
                        {uploadingDoc ? (
                          <div className="flex flex-col items-center justify-center py-2">
                            <Loader2 className="w-6 h-6 animate-spin text-sky-600 mb-1" />
                            <span className="text-xs font-bold text-slate-600">Compressing and attaching...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center">
                            <FileText className="w-8 h-8 text-sky-600 mb-2" />
                            <span className="text-xs font-bold text-slate-800">
                              Click to attach document image (Marksheet or Certificate)
                            </span>
                            <span className="text-[11px] text-slate-400 mt-0.5">
                              JPEG, PNG files are automatically processed and compressed
                            </span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleDocumentUpload}
                          disabled={uploadingDoc}
                        />
                      </label>
                    )}

                    {/* Previews */}
                    {formData.supportingDocumentsBase64.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        {formData.supportingDocumentsBase64.map((docB64, idx) => (
                          <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 bg-white p-2">
                            <img
                              src={docB64}
                              alt={`Doc ${idx + 1}`}
                              className="w-full h-24 object-cover rounded-lg"
                            />
                            <div className="flex items-center justify-between mt-1 text-[11px] font-bold text-slate-600 px-1">
                              <span>Document #{idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => removeDoc(idx)}
                                className="text-red-500 hover:text-red-700 cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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
        )}

      </section>

    </div>
  );
}
