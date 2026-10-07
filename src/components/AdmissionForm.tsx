import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Course, getPaymentFrequencyMeta } from '../types';
import { 
  registerApplicantAndSubmitAdmission, 
  formatCnic, 
  cleanCnicDigits 
} from '../services/applicantService';
import imageCompression from 'browser-image-compression';
import { 
  CheckCircle2, 
  Loader2, 
  Send, 
  Camera, 
  Upload, 
  ShieldCheck, 
  Lock, 
  User, 
  CreditCard, 
  Calendar, 
  Phone, 
  Mail, 
  FileText, 
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles
} from 'lucide-react';

export default function AdmissionForm() {
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);

  const [formData, setFormData] = useState({
    name: userData?.displayName || '',
    fatherName: userData?.fatherName || '',
    cnic: userData?.cnic || '',
    dob: userData?.dob || '',
    phone: userData?.phone || '',
    email: currentUser?.email || '',
    password: '',
    confirmPassword: '',
    course: '',
    programId: '',
    shiftPreference: 'Morning' as 'Morning' | 'Evening' | 'Weekend',
    message: ''
  });

  const [showPassword, setShowPassword] = useState(false);

  // Documents State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [candidateCnicDoc, setCandidateCnicDoc] = useState<string | null>(null);
  const [parentCnicDoc, setParentCnicDoc] = useState<string | null>(null);
  const [lastExamDmcDoc, setLastExamDmcDoc] = useState<string | null>(null);
  const [compressing, setCompressing] = useState<string | null>(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let unsubCourses = () => {};

    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => ({
            id: d.id,
            title: d.data().title || d.id,
            name: d.data().title || d.id,
            slug: d.data().slug || d.id,
            category: d.data().categoryName || 'Coaching',
            duration: d.data().duration || '',
            fee: d.data().totalFee || 0,
            paymentFrequency: d.data().paymentFrequency || 'total-course',
            description: d.data().description || ''
          } as Course));
          setCourses(list);
          const urlParams = new URLSearchParams(window.location.search);
          const requestedProgram = urlParams.get('program') || urlParams.get('course');
          let matched = list[0];
          if (requestedProgram) {
            const found = list.find(c => 
              (c.title && c.title.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.slug && c.slug.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.name && c.name.toLowerCase() === requestedProgram.toLowerCase())
            );
            if (found) matched = found;
          }
          if (matched) {
            setFormData(prev => ({
              ...prev,
              course: prev.course || matched.title || matched.name || '',
              programId: prev.programId || matched.id
            }));
          }
        } else {
          unsubCourses = onSnapshot(
            collection(db, 'courses'), 
            (cSnap) => {
              const cList = cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
              setCourses(cList);
              if (cList.length > 0) {
                setFormData(prev => ({ 
                  ...prev, 
                  course: prev.course || cList[0]?.title || cList[0]?.name || '',
                  programId: prev.programId || cList[0]?.id
                }));
              }
            }
          );
        }
      }
    );

    return () => {
      unsubPrograms();
      unsubCourses();
    };
  }, []);

  // Generic Image Compression & Uploader
  const handleDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (b64: string) => void,
    slotName: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setCompressing(slotName);

    try {
      const options = {
        maxSizeMB: 0.35, // under 350KB
        maxWidthOrHeight: 1200,
        useWebWorker: true
      };

      const compressedFile = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setter(reader.result as string);
        setCompressing(null);
      };
      reader.onerror = () => {
        setErrorMsg(`Failed to process ${slotName}.`);
        setCompressing(null);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Image compression error:", err);
      setErrorMsg(`Failed to compress document. Please try a smaller photo.`);
      setCompressing(null);
    }
  };

  const handleCnicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCnic(e.target.value);
    setFormData(prev => ({ ...prev, cnic: formatted }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validate CNIC
    const cnicDigits = cleanCnicDigits(formData.cnic);
    if (cnicDigits.length !== 13) {
      setErrorMsg('Please enter a valid 13-digit CNIC or B-Form Number (e.g. 17301-1234567-1).');
      return;
    }

    // Validate Password if unauthenticated
    if (!currentUser) {
      if (!formData.password || formData.password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setErrorMsg('Passwords do not match. Please verify your password.');
        return;
      }
    }

    setSubmitting(true);

    try {
      const result = await registerApplicantAndSubmitAdmission({
        name: formData.name,
        fatherName: formData.fatherName,
        cnic: formData.cnic,
        dob: formData.dob,
        phone: formData.phone,
        email: formData.email,
        password: formData.password || undefined,
        course: formData.course,
        programId: formData.programId,
        shiftPreference: formData.shiftPreference,
        message: formData.message,
        photoBase64: photoPreview || undefined,
        candidateCnicDoc: candidateCnicDoc || undefined,
        parentCnicDoc: parentCnicDoc || undefined,
        lastExamDmcDoc: lastExamDmcDoc || undefined
      }, currentUser?.uid);

      setSuccessId(result.applicationId);
    } catch (err: any) {
      console.error('Admission submit error:', err);
      setErrorMsg(err.message || 'Failed to submit admission application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 relative overflow-hidden font-['Poppins',sans-serif]">
      <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-blue-100 to-transparent rounded-bl-full pointer-events-none opacity-60"></div>
      
      {/* Header */}
      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200/60">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
          <span>Institutional Candidate Onboarding</span>
        </div>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-serif">
          Online Admission &amp; Candidate Registration
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
          Create your verified candidate account and submit your admission application. You can track your live document verification status and office interview schedule directly in your <strong>Applicant Portal</strong>.
        </p>
      </div>

      {successId ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center space-y-5 animate-in fade-in duration-300">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h4 className="text-2xl font-bold font-serif text-emerald-950">
              Candidate Account &amp; Application Registered!
            </h4>
            <p className="text-xs sm:text-sm text-emerald-800 max-w-lg mx-auto leading-relaxed">
              Your application has been registered with Reference ID: <strong className="font-mono text-emerald-950 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">{successId}</strong>.
            </p>
            <div className="p-4 bg-white rounded-2xl border border-emerald-200 text-xs text-slate-700 text-left max-w-lg mx-auto space-y-2">
              <strong className="text-slate-900 block font-bold">What happens next:</strong>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                <li>Your uploaded identity and academic documents will be verified by the Admissions Board.</li>
                <li>Upon verification, you will receive your official <strong>Physical Office Call Pass</strong> to complete final enrollment and fee deposit.</li>
                <li>You can log in anytime using your registered email and password to track progress.</li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button 
              onClick={() => navigate('/applicant')}
              className="w-full sm:w-auto px-6 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Go to My Applicant Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button 
              onClick={() => { setSuccessId(null); setPhotoPreview(null); }}
              className="w-full sm:w-auto px-5 py-3 text-slate-600 hover:text-slate-900 font-bold text-xs rounded-xl hover:bg-emerald-100/50 transition cursor-pointer"
            >
              Submit Another Application
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {!currentUser && (
            <div className="p-4 bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-md border border-blue-800/50">
              <div className="space-y-0.5">
                <div className="font-bold flex items-center gap-1.5 text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Prefer to create your candidate account first?</span>
                </div>
                <p className="text-blue-200 text-[11px]">
                  Sign up upfront to browse all coaching programs and scholarship exams in your Candidate Discovery Hub.
                </p>
              </div>
              <Link
                to="/signup"
                className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs shrink-0 text-center transition shadow-xs"
              >
                Sign Up Upfront
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Personal & Identity Details */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <User className="w-4 h-4 text-blue-900" />
              <span>1. Candidate Identity &amp; Bio Information</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Muhammad Hamza"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Father's Name (F/Name) *
                </label>
                <input 
                  type="text" 
                  required
                  value={formData.fatherName}
                  onChange={e => setFormData({ ...formData, fatherName: e.target.value })}
                  placeholder="e.g. Niaz Muhammad"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  CNIC / B-Form Number *
                </label>
                <input 
                  type="text" 
                  required
                  maxLength={15}
                  value={formData.cnic}
                  onChange={handleCnicChange}
                  placeholder="17301-1234567-1"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-mono font-bold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Date of Birth (DOB) *
                </label>
                <input 
                  type="date" 
                  required
                  value={formData.dob}
                  onChange={e => setFormData({ ...formData, dob: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone / WhatsApp Number *
                </label>
                <input 
                  type="tel" 
                  required
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0300-1234567"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Account Login Credentials */}
          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Lock className="w-4 h-4 text-blue-900" />
              <span>2. Candidate Account Login Credentials</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Gmail / Email Address *
                </label>
                <input 
                  type="email" 
                  required
                  disabled={Boolean(currentUser)}
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. hamza@gmail.com"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition disabled:opacity-75"
                />
              </div>

              {!currentUser && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Create Portal Password *
                    </label>
                    <div className="relative">
                      <input 
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={formData.password}
                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                        placeholder="At least 6 characters"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Confirm Password *
                    </label>
                    <input 
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={formData.confirmPassword}
                      onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                    />
                  </div>
                </>
              )}
            </div>

            {!currentUser && (
              <p className="text-[11px] text-slate-500 italic">
                * These credentials will be used to log in to your Applicant Portal and later unlock your full Student Dashboard once admitted.
              </p>
            )}
          </div>

          {/* Section 3: Program & Shift Selection */}
          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <FileText className="w-4 h-4 text-blue-900" />
              <span>3. Program &amp; Shift Choice</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Select Program / Course *
                </label>
                <select 
                  required
                  value={formData.course}
                  onChange={e => {
                    const selCourse = courses.find(c => (c.title || c.name) === e.target.value);
                    setFormData({ 
                      ...formData, 
                      course: e.target.value,
                      programId: selCourse?.id || ''
                    });
                  }}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                >
                  {courses.map(c => {
                    const freqMeta = getPaymentFrequencyMeta(c.paymentFrequency);
                    const feeStr = c.fee ? ` · PKR ${Number(c.fee).toLocaleString()} ${freqMeta.key !== 'total-course' ? freqMeta.suffix : '(Full Course)'}` : '';
                    return (
                      <option key={c.id} value={c.title || c.name}>
                        {c.title || c.name} ({c.category || 'Coaching'}{feeStr})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Preferred Class Shift *
                </label>
                <select 
                  required
                  value={formData.shiftPreference}
                  onChange={e => setFormData({ ...formData, shiftPreference: e.target.value as any })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                >
                  <option value="Morning">Morning Cohort (08:30 AM - 01:30 PM)</option>
                  <option value="Evening">Evening Cohort (03:30 PM - 07:30 PM)</option>
                  <option value="Weekend">Weekend Modular Track (Sat &amp; Sun)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 4: Photo & Verification Documents */}
          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Upload className="w-4 h-4 text-blue-900" />
              <span>4. Supporting Verification Documents</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Passport Photo */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center space-y-2 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-700 block">1. Passport Photo</span>
                <div className="w-20 h-24 mx-auto rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Passport Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="block cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => handleDocUpload(e, setPhotoPreview, 'Passport Photo')}
                    className="hidden"
                  />
                  <span className="px-3 py-1.5 bg-blue-900 text-white rounded-lg text-[10px] font-bold inline-block hover:bg-blue-800 transition">
                    {photoPreview ? 'Change Photo' : 'Upload Photo'}
                  </span>
                </label>
              </div>

              {/* Candidate CNIC / B-Form Doc */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center space-y-2 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-700 block">2. Candidate CNIC / B-Form</span>
                <div className="w-20 h-24 mx-auto rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
                  {candidateCnicDoc ? (
                    <img src={candidateCnicDoc} alt="CNIC Preview" className="w-full h-full object-cover" />
                  ) : (
                    <CreditCard className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="block cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => handleDocUpload(e, setCandidateCnicDoc, 'Candidate CNIC')}
                    className="hidden"
                  />
                  <span className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-[10px] font-bold inline-block hover:bg-slate-700 transition">
                    {candidateCnicDoc ? 'Change Doc' : 'Upload CNIC'}
                  </span>
                </label>
              </div>

              {/* Parent CNIC Doc */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center space-y-2 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-700 block">3. Father / Guardian CNIC</span>
                <div className="w-20 h-24 mx-auto rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
                  {parentCnicDoc ? (
                    <img src={parentCnicDoc} alt="Parent CNIC Preview" className="w-full h-full object-cover" />
                  ) : (
                    <CreditCard className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="block cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => handleDocUpload(e, setParentCnicDoc, 'Parent CNIC')}
                    className="hidden"
                  />
                  <span className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-[10px] font-bold inline-block hover:bg-slate-700 transition">
                    {parentCnicDoc ? 'Change Doc' : 'Upload Parent CNIC'}
                  </span>
                </label>
              </div>

              {/* DMC / Marksheet */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center space-y-2 flex flex-col justify-between">
                <span className="text-[11px] font-bold text-slate-700 block">4. Last Exam DMC Marksheet</span>
                <div className="w-20 h-24 mx-auto rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden">
                  {lastExamDmcDoc ? (
                    <img src={lastExamDmcDoc} alt="DMC Preview" className="w-full h-full object-cover" />
                  ) : (
                    <FileText className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <label className="block cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={e => handleDocUpload(e, setLastExamDmcDoc, 'Last Exam DMC')}
                    className="hidden"
                  />
                  <span className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-[10px] font-bold inline-block hover:bg-slate-700 transition">
                    {lastExamDmcDoc ? 'Change Doc' : 'Upload Marksheet'}
                  </span>
                </label>
              </div>
            </div>

            {compressing && (
              <p className="text-[11px] text-blue-900 font-semibold flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Optimizing {compressing}...
              </p>
            )}
          </div>

          {/* Section 5: Additional Questions / Remarks */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Special Circumstances or Questions (Optional)
            </label>
            <textarea 
              rows={2}
              value={formData.message}
              onChange={e => setFormData({ ...formData, message: e.target.value })}
              placeholder="State any previous coaching background, transport requirements, or questions..."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
            />
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button 
              type="submit" 
              disabled={submitting || Boolean(compressing)}
              className="w-full py-4 bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 hover:from-blue-900 hover:to-slate-800 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Registering Candidate &amp; Submitting Application...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5 text-amber-400" />
                  <span>Register Account &amp; Submit Admission Application</span>
                </>
              )}
            </button>
          </div>
        </form>
        </div>
      )}
    </div>
  );
}
