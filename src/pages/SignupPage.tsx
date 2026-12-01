import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { formatCnic, cleanCnicDigits } from '../services/applicantService';
import { 
  User, 
  CreditCard, 
  Calendar, 
  Phone, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowRight,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  Award,
  Send,
  FileCheck,
  Check,
  Info,
  HelpCircle
} from 'lucide-react';

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, userData, refreshUserData } = useAuth();

  const intent = searchParams.get('intent') || ''; // 'admission' | 'scholarship' | 'scholarship-test'
  const redirectParam = searchParams.get('redirect') || '';
  const programId = searchParams.get('programId') || '';
  const testId = searchParams.get('testId') || '';
  const [admissionPathway, setAdmissionPathway] = useState<'cadet_college' | 'regular_coaching' | 'scholarship'>(searchParams.get('pathway') === 'regular_coaching' ? 'regular_coaching' : searchParams.get('pathway') === 'scholarship' || intent === 'scholarship' ? 'scholarship' : 'cadet_college');

  const [formData, setFormData] = useState({
    name: '',
    fatherName: '',
    cnic: '',
    dob: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // If already logged in, redirect directly to form or portal
  React.useEffect(() => {
    if (currentUser) {
      if (intent === 'scholarship' || redirectParam === '/scholarships' || redirectParam === '/scholarship') {
        navigate('/applicant', { replace: true });
      } else if (intent === 'admission' || redirectParam === '/apply' || redirectParam === '/admission-form') {
        navigate('/applicant', { replace: true });
      } else if (intent === 'scholarship-test') {
        navigate(testId ? `/scholarship-test-runner/${testId}` : '/scholarship-tests', { replace: true });
      } else if (redirectParam) {
        navigate(redirectParam, { replace: true });
      } else if (userData?.role === 'applicant') {
        navigate('/applicant', { replace: true });
      } else if (userData?.role === 'student') {
        navigate('/student', { replace: true });
      } else if (userData?.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (userData?.role === 'teacher') {
        navigate('/teacher', { replace: true });
      }
    }
  }, [currentUser, userData, intent, redirectParam, testId, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'cnic') {
      setFormData(prev => ({ ...prev, cnic: formatCnic(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const getTargetUrlAfterSignup = () => {
    if (intent === 'scholarship' || redirectParam === '/scholarships' || redirectParam === '/scholarship') {
      return '/applicant';
    }
    if (intent === 'admission' || redirectParam === '/apply' || redirectParam === '/admission-form') {
      return '/applicant';
    }
    if (intent === 'scholarship-test') {
      return testId ? `/scholarship-test-runner/${testId}` : '/scholarship-tests';
    }
    if (redirectParam) {
      return redirectParam;
    }
    return '/applicant';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = formData.name.trim();
    const cleanFather = formData.fatherName.trim();
    const cleanCnic = formatCnic(formData.cnic);
    const cnicDigits = cleanCnicDigits(formData.cnic);
    const cleanPhone = formData.phone.trim();
    const cleanEmail = formData.email.toLowerCase().trim();
    const pass = formData.password.trim();
    const confirmPass = formData.confirmPassword.trim();

    // Strict Validations
    if (!cleanName) {
      setErrorMsg('Please enter your complete legal name.');
      return;
    }
    if (!cleanFather) {
      setErrorMsg("Please enter your father's or guardian's name.");
      return;
    }
    if (cnicDigits.length !== 13) {
      setErrorMsg('Please enter a valid 13-digit CNIC or B-Form number.');
      return;
    }
    if (!formData.dob) {
      setErrorMsg('Please select your Date of Birth.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      setErrorMsg('Please enter an active 11-digit mobile/WhatsApp number.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!pass || pass.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (pass !== confirmPass) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      let uid = '';
      try {
        const userCred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
        uid = userCred.user.uid;
        await updateProfile(userCred.user, {
          displayName: cleanName
        });
      } catch (authErr: any) {
        if (authErr?.code === 'auth/email-already-in-use') {
          // If already registered, attempt login with entered password
          try {
            const signCred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
            uid = signCred.user.uid;
          } catch {
            throw new Error('An account with this email already exists. Please log in using your existing password, or click "Log In to Portal" below.');
          }
        } else {
          throw authErr;
        }
      }

      if (!uid) {
        throw new Error('Unable to create candidate account. Please try again.');
      }

      // Record profile in Firestore users collection
      const userRef = doc(db, 'users', uid);
      const existingDoc = await getDoc(userRef);
      const profileUpdate: Record<string, any> = {
        displayName: cleanName,
        fullName: cleanName,
        fatherName: cleanFather,
        cnic: cleanCnic,
        dob: formData.dob,
        phone: cleanPhone,
        updatedAt: serverTimestamp()
      };

      // Never overwrite a pre-existing role or admission decision from signup.
      if (!existingDoc.exists()) {
        Object.assign(profileUpdate, {
          uid,
          email: cleanEmail,
          role: 'applicant',
          applicantStatus: 'pending',
          enrollmentStatus: 'applicant',
          createdAt: serverTimestamp(),
          ...((intent === 'admission' || intent === 'scholarship') ? { admissionPathway: intent === 'scholarship' ? 'scholarship' : admissionPathway, admissionType: intent === 'scholarship' ? 'scholarship' : admissionPathway } : {})
        });
      } else if ((intent === 'admission' || intent === 'scholarship') && existingDoc.data()?.role === 'applicant') {
        // Existing applicants may choose a pathway only if their profile has none yet.
        const existingPathway = existingDoc.data()?.admissionPathway || existingDoc.data()?.admissionType;
        if (!existingPathway) {
          profileUpdate.admissionPathway = intent === 'scholarship' ? 'scholarship' : admissionPathway;
          profileUpdate.admissionType = profileUpdate.admissionPathway;
        }
      }

      await setDoc(userRef, profileUpdate, { merge: true });

      await refreshUserData();
      const targetUrl = getTargetUrlAfterSignup();
      navigate(targetUrl, { replace: true });
    } catch (err: any) {
      console.error('Candidate signup error:', err);
      setErrorMsg(err.message || 'Failed to create candidate account. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginUrl = `/login${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

  return (
    <div className="min-h-screen bg-slate-900 font-['Poppins',sans-serif] py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center relative overflow-hidden">
      
      {/* Background Decorative Blur Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-2xl w-full mx-auto relative z-10 space-y-6">
        
        {/* Top Header & Crest */}
        <div className="text-center space-y-3">
          <Link to="/" className="inline-block group">
            <img 
              src="/isslogo.jpg" 
              alt="Integrated Study Solutions Logo" 
              className="h-20 sm:h-24 md:h-28 w-auto mx-auto object-contain drop-shadow-xl rounded-xl group-hover:scale-102 transition-transform duration-200" 
            />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-serif tracking-tight">
              Candidate Account Registration
            </h1>
            <p className="text-[11px] sm:text-xs font-semibold text-amber-400 italic tracking-[0.2em] uppercase">
              Fides, Veritas, Ingenium
            </p>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto">
            {intent === 'scholarship'
              ? 'Candidate registration is required prior to applying for Academy Scholarships & Diagnostic Tests.'
              : intent === 'admission'
              ? 'Candidate registration is required prior to submitting your formal Admission Application.'
              : 'Register your verified institutional candidate identity to browse coaching programs, apply for admissions, and take scholarship screening exams.'}
          </p>
        </div>

        {/* PROMINENT INSTRUCTION BANNER & STEP GUIDE */}
        <div className="bg-gradient-to-br from-blue-950/90 via-slate-900 to-indigo-950/90 rounded-3xl border border-amber-500/30 p-5 sm:p-6 shadow-2xl space-y-5 text-white">
          
          {/* Banner Header with Intent Badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-700/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-amber-300">
                  Signup Prior to Application is Required
                </h2>
                <p className="text-[11px] text-slate-300">
                  Follow this 3-stage process to complete and track your application
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-sky-300 text-xs font-bold">
              {intent === 'scholarship' ? (
                <>
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  <span>Scholarship Flow</span>
                </>
              ) : intent === 'admission' ? (
                <>
                  <Send className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Admission Flow</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admissions 2026-27</span>
                </>
              )}
            </div>
          </div>

          {/* 3-Step Visual Process Guide */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            
            {/* Step 1 */}
            <div className="p-3 bg-blue-900/40 border border-blue-500/40 rounded-2xl space-y-1 relative">
              <div className="flex items-center justify-between">
                <span className="w-5 h-5 rounded-full bg-blue-500 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="text-[10px] font-bold text-sky-300 uppercase tracking-wider">Active Stage</span>
              </div>
              <strong className="block text-xs font-bold text-white pt-1">1. Create Identity</strong>
              <p className="text-[11px] text-slate-300 leading-snug">
                Register with your CNIC/B-Form and contact credentials.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-3 bg-slate-800/40 border border-slate-700/60 rounded-2xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="w-5 h-5 rounded-full bg-slate-700 text-slate-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Next Step</span>
              </div>
              <strong className="block text-xs font-bold text-slate-200 pt-1">2. Complete Forms</strong>
              <p className="text-[11px] text-slate-400 leading-snug">
                Fill official Admission or Scholarship dossier with documents.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-3 bg-slate-800/40 border border-slate-700/60 rounded-2xl space-y-1">
              <div className="flex items-center justify-between">
                <span className="w-5 h-5 rounded-full bg-slate-700 text-slate-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Approval</span>
              </div>
              <strong className="block text-xs font-bold text-slate-200 pt-1">3. Status &amp; LMS</strong>
              <p className="text-[11px] text-slate-400 leading-snug">
                Track verification, print test slips, and access student dashboard.
              </p>
            </div>

          </div>

          {/* Requirements Checklist Bar */}
          <div className="bg-slate-950/60 rounded-2xl p-3.5 border border-slate-800 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>What You Need To Complete Signup:</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>13-Digit CNIC or B-Form Number</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Active WhatsApp / Mobile Number</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Accurate Date of Birth &amp; Father Name</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Valid Email for Portal Login &amp; Notifications</span>
              </div>
            </div>
          </div>

        </div>

        {/* Signup Form Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6">
          
          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-xs text-red-700 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(intent === 'admission' || intent === 'scholarship') && (
              <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 space-y-3">
                <div><h3 className="text-sm font-extrabold text-blue-950">Choose Your Admission Pathway</h3><p className="text-xs text-slate-600 mt-1">Your selection determines the admission form and required documents.</p></div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer bg-white ${admissionPathway === 'cadet_college' ? 'border-blue-900 ring-2 ring-blue-100' : 'border-slate-200'}`}>
                    <input type="radio" name="admissionPathway" checked={admissionPathway === 'cadet_college'} onChange={() => setAdmissionPathway('cadet_college')} className="mt-1" />
                    <span><strong className="block text-xs text-slate-900">Cadet College Admission</strong><span className="block text-[11px] text-slate-600 mt-1">Detailed application with five mandatory identity documents.</span></span>
                  </label>
                  <label className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer bg-white ${admissionPathway === 'regular_coaching' ? 'border-blue-900 ring-2 ring-blue-100' : 'border-slate-200'}`}>
                    <input type="radio" name="admissionPathway" checked={admissionPathway === 'regular_coaching'} onChange={() => setAdmissionPathway('regular_coaching')} className="mt-1" />
                    <span><strong className="block text-xs text-slate-900">Regular Coaching Classes</strong><span className="block text-[11px] text-slate-600 mt-1">Grades 1–12, MDCAT, KMUCAT, AFNS, IELTS, TOEFL, Duolingo and more. Only a passport-size photo is mandatory.</span></span>
                  </label>
                  <label className={`flex items-start gap-3 rounded-xl border-2 p-3 cursor-pointer bg-white ${admissionPathway === 'scholarship' ? 'border-blue-900 ring-2 ring-blue-100' : 'border-slate-200'}`}>
                    <input type="radio" name="admissionPathway" checked={admissionPathway === 'scholarship'} onChange={() => setAdmissionPathway('scholarship')} className="mt-1" />
                    <span><strong className="block text-xs text-slate-900">Scholarship Application</strong><span className="block text-[11px] text-slate-600 mt-1">Need-based, merit-based, sports and special-talent support with a detailed family and financial assessment.</span></span>
                  </label>
                </div>
              </section>
            )}
            
            {/* Row 1: Name & Father's Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-950" />
                  <span>Full Legal Name *</span>
                </label>
                <input
                  type="text"
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Muhammad Ahmad"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-950" />
                  <span>Father's / Guardian's Name *</span>
                </label>
                <input
                  type="text"
                  required
                  name="fatherName"
                  value={formData.fatherName}
                  onChange={handleChange}
                  placeholder="e.g. Abdul Rehman"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>
            </div>

            {/* Row 2: CNIC & Date of Birth */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-blue-950" />
                  <span>CNIC / B-Form Number *</span>
                </label>
                <input
                  type="text"
                  required
                  name="cnic"
                  maxLength={15}
                  value={formData.cnic}
                  onChange={handleChange}
                  placeholder="17301-1234567-1"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950 tracking-wider"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">13 digits without dashes (auto-formatted)</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-950" />
                  <span>Date of Birth *</span>
                </label>
                <input
                  type="date"
                  required
                  name="dob"
                  value={formData.dob}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>
            </div>

            {/* Row 3: Phone & Gmail */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-blue-950" />
                  <span>Phone / WhatsApp *</span>
                </label>
                <input
                  type="tel"
                  required
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="0300-1234567"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-950" />
                  <span>Gmail / Email Address *</span>
                </label>
                <input
                  type="email"
                  required
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="candidate@gmail.com"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>
            </div>

            {/* Row 4: Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-blue-950" />
                    <span>Password *</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min. 6 characters"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-950" />
                  <span>Confirm Password *</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-type password"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-950"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Candidate Account...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {intent === 'scholarship'
                        ? 'Create Account & Open Scholarship Form'
                        : intent === 'admission'
                        ? 'Create Account & Open Admission Form'
                        : 'Create Account & View Available Programs'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Login Redirection Footer */}
          <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
            Already have an account?{' '}
            <Link to={loginUrl} className="font-bold text-blue-950 hover:underline">
              Log In to Portal
            </Link>
          </div>

        </div>

        {/* Security & Isolation Disclaimer */}
        <div className="p-4 bg-slate-800/60 border border-slate-700 rounded-2xl text-[11px] text-slate-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Candidate accounts allow prospective students to submit official admission applications and scholarship petitions. Full enrolled student features (courses, LMS tests, roll number slips) activate upon administrative approval.
          </p>
        </div>

      </div>
    </div>
  );
}
