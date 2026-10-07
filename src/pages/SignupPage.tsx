import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  Building2,
  FileCheck
} from 'lucide-react';

export default function SignupPage() {
  const navigate = useNavigate();
  const { currentUser, userData, refreshUserData } = useAuth();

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

  // If already logged in, redirect based on role
  React.useEffect(() => {
    if (currentUser) {
      if (userData?.role === 'applicant') {
        navigate('/applicant', { replace: true });
      } else if (userData?.role === 'student') {
        navigate('/student', { replace: true });
      } else if (userData?.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (userData?.role === 'teacher') {
        navigate('/teacher', { replace: true });
      }
    }
  }, [currentUser, userData, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'cnic') {
      setFormData(prev => ({ ...prev, cnic: formatCnic(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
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

    // Validations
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
            throw new Error('An account with this email already exists. Please log in with your existing password or use another email.');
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
      const existingRole = existingDoc.data()?.role;

      // Preserve role if already a registered student, otherwise set applicant
      const roleToSet = (existingRole === 'student' || existingRole === 'admin' || existingRole === 'teacher')
        ? existingRole
        : 'applicant';

      await setDoc(userRef, {
        uid,
        email: cleanEmail,
        role: roleToSet,
        applicantStatus: 'pending',
        enrollmentStatus: roleToSet === 'student' ? 'admitted' : 'applicant',
        displayName: cleanName,
        fullName: cleanName,
        fatherName: cleanFather,
        cnic: cleanCnic,
        dob: formData.dob,
        phone: cleanPhone,
        updatedAt: serverTimestamp(),
        ...(existingDoc.exists() ? {} : { createdAt: serverTimestamp() })
      }, { merge: true });

      await refreshUserData();
      navigate('/applicant', { replace: true });
    } catch (err: any) {
      console.error('Candidate signup error:', err);
      setErrorMsg(err.message || 'Failed to create candidate account. Please verify your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 font-['Poppins',sans-serif] py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center relative overflow-hidden">
      
      {/* Background Decorative Blur Orbs */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-xl w-full mx-auto relative z-10 space-y-6">
        
        {/* Top Header & Crest */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-200 text-slate-950 font-bold flex items-center justify-center font-serif text-xl shadow-lg group-hover:scale-105 transition">
              ISS
            </div>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-serif tracking-tight mt-3">
            Create Candidate Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto">
            Stage 1 of Admissions: Register your verified institutional identity to browse programs, submit admission forms, and apply for scholarship exams.
          </p>
        </div>

        {/* Process Stepper Indicator */}
        <div className="grid grid-cols-2 gap-3 p-2 bg-slate-800/80 rounded-2xl border border-slate-700/80 text-xs">
          <div className="p-3 bg-blue-900/60 border border-blue-500/40 rounded-xl flex items-center gap-2.5 text-white">
            <div className="w-6 h-6 rounded-full bg-blue-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
              1
            </div>
            <div>
              <strong className="block text-xs font-bold text-sky-200">Stage 1: Signup</strong>
              <span className="text-[10px] text-slate-300">Bio &amp; Credentials</span>
            </div>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-xl flex items-center gap-2.5 text-slate-400">
            <div className="w-6 h-6 rounded-full bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">
              2
            </div>
            <div>
              <strong className="block text-xs font-bold text-slate-300">Stage 2: Application Hub</strong>
              <span className="text-[10px] text-slate-400">Programs &amp; Scholarships</span>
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
            
            {/* Row 1: Name & Father's Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-950" />
                  <span>Full Name *</span>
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
                  <span>Father's Name *</span>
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
                    <span>Create Account &amp; View Programs</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Login Redirection Footer */}
          <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-blue-950 hover:underline">
              Log In to Portal
            </Link>
          </div>

        </div>

        {/* Security & Isolation Disclaimer */}
        <div className="p-4 bg-slate-800/60 border border-slate-700 rounded-2xl text-[11px] text-slate-300 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Candidate accounts allow prospective students to submit admission forms and scholarship petitions. Full student dashboard capabilities (enrolled courses, grades, ID cards) unlock automatically once administrative office registration is completed.
          </p>
        </div>

      </div>
    </div>
  );
}
