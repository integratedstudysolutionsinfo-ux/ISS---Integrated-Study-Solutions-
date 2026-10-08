import React, { useState, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Lock, 
  Mail, 
  Loader2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  GraduationCap, 
  BookOpen, 
  ShieldCheck, 
  Info,
  ArrowLeft,
  UserPlus,
  Sparkles,
  Award,
  Send
} from 'lucide-react';

type RoleType = 'student' | 'teacher' | 'admin';

interface RoleConfig {
  id: RoleType;
  title: string;
  subtitle: string;
  icon: typeof GraduationCap;
  activeColor: string;
  note: string;
  badge: string;
}

const ROLES: RoleConfig[] = [
  {
    id: 'student',
    title: 'Student',
    subtitle: 'Cadet / Entry Aspirant',
    icon: GraduationCap,
    activeColor: 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-500/50',
    note: 'Access your enrolled academic courses, upcoming mock test schedules, report cards, and monthly fee challans.',
    badge: 'Enrolled Aspirants'
  },
  {
    id: 'teacher',
    title: 'Teacher',
    subtitle: 'Faculty Instructor',
    icon: BookOpen,
    activeColor: 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-sky-500/50',
    note: 'Author examinations, upload batch student marks, post course announcements, and respond to student academic inquiries.',
    badge: 'Academic Faculty'
  },
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Academy Management',
    icon: ShieldCheck,
    activeColor: 'bg-amber-500 text-slate-950 border-amber-500 shadow-md ring-2 ring-amber-400/80',
    note: 'Full administrative authority over student enrollment, faculty records, admissions, fee reconciliation, and announcements.',
    badge: 'Administration'
  }
];

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const intent = searchParams.get('intent') || '';
  const redirectParam = searchParams.get('redirect') || '';
  const testId = searchParams.get('testId') || '';

  const [selectedRole, setSelectedRole] = useState<RoleType>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser, userData, signIn } = useAuth();
  const navigate = useNavigate();

  const getRedirectForUser = (role: string) => {
    if (intent === 'scholarship' || redirectParam === '/scholarships' || redirectParam === '/scholarship') {
      return '/scholarships';
    }
    if (intent === 'admission' || redirectParam === '/apply' || redirectParam === '/admission-form') {
      return '/apply';
    }
    if (intent === 'scholarship-test') {
      return testId ? `/scholarship-test-runner/${testId}` : '/scholarship-tests';
    }
    if (redirectParam) {
      return redirectParam;
    }
    if (role === 'admin') return '/admin';
    if (role === 'teacher') return '/teacher';
    if (role === 'applicant') return '/applicant';
    return '/student';
  };

  // If already authenticated, redirect
  React.useEffect(() => {
    if (currentUser && userData?.role) {
      const target = getRedirectForUser(userData.role);
      navigate(target, { replace: true });
    }
  }, [currentUser, userData, intent, redirectParam, testId, navigate]);

  const handleRoleSelect = (roleId: RoleType) => {
    setSelectedRole(roleId);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Authenticate & resolve user role from Firestore users/{uid}
      const uData = await signIn(cleanEmail, password, selectedRole);
      const actualRole = uData?.role || selectedRole;
      const target = getRedirectForUser(actualRole);
      navigate(target, { replace: true });
    } catch (err: any) {
      console.error('Login error:', err);
      if (
        err?.message === 'Account role not found. Contact Administration.' || 
        err?.message === 'Account role not found. Please contact Administration.'
      ) {
        setError('Account role not found. Please contact Administration.');
      } else if (
        err?.code === 'auth/invalid-credential' || 
        err?.code === 'auth/wrong-password' || 
        err?.code === 'auth/user-not-found'
      ) {
        setError('Invalid credentials. Please check your email and password.');
      } else if (err?.code === 'auth/too-many-requests') {
        setError('Access temporarily disabled due to multiple failed login attempts. Please wait a moment and try again.');
      } else if (err?.code === 'auth/operation-not-allowed') {
        setError('Email/Password provider is disabled in Firebase console.');
      } else {
        setError(err?.message || 'Authentication failed. Please verify your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Infinite looping translation tagline logic (Latin -> English and back)
  const [animationStep, setAnimationStep] = useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setAnimationStep((prev) => (prev + 1) % 7);
    }, 5500);
    return () => clearInterval(interval);
  }, []);

  // Tagline sequence definition
  const word1 = useMemo(() => {
    if (animationStep === 1 || animationStep === 2 || animationStep === 3) {
      return { text: 'Faith & Integrity', isLatin: false };
    }
    return { text: 'Fides', isLatin: true };
  }, [animationStep]);

  const word2 = useMemo(() => {
    if (animationStep === 2 || animationStep === 3 || animationStep === 4) {
      return { text: 'Truth', isLatin: false };
    }
    return { text: 'Veritas', isLatin: true };
  }, [animationStep]);

  const word3 = useMemo(() => {
    if (animationStep === 3 || animationStep === 4 || animationStep === 5) {
      return { text: 'Genius', isLatin: false };
    }
    return { text: 'Ingenium', isLatin: true };
  }, [animationStep]);

  // Philosophical sequence definition matching the 7 tagline states
  const philosophicalLine = useMemo(() => {
    switch (animationStep) {
      case 1:
        return "Integrity is the foundation of every achievement";
      case 2:
      case 4:
        return "Truth illuminates the path to wisdom";
      case 3:
        return "Genius is born from relentless curiosity";
      case 5:
        return "Integrity is the foundation of every achievement";
      case 0:
      case 6:
      default:
        return "Where character is forged before careers";
    }
  }, [animationStep]);

  const latinClass = "font-serif italic text-amber-400 tracking-widest text-lg md:text-2xl inline-block transform hover:scale-105 transition-transform duration-300";
  const englishClass = "font-sans font-medium text-white/90 tracking-wider text-base md:text-xl inline-block transform hover:scale-105 transition-transform duration-300";

  const currentRoleConfig = ROLES.find(r => r.id === selectedRole)!;
  const ActiveIcon = currentRoleConfig.icon;

  return (
    <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 flex flex-col md:grid md:grid-cols-2 md:min-h-screen px-6 pt-12 pb-8 md:py-12 md:px-12 lg:px-20 gap-8 md:gap-12 items-center justify-center font-['Poppins',sans-serif]">
      
      {/* Custom CSS Animation for smooth vertical slide-up transitions and cross-fades */}
      <style>{`
        @keyframes slideUpIn {
          0% {
            transform: translateY(100%);
            opacity: 0;
          }
          100% {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes fadeIn {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
        .animate-slide-up-in {
          animation: slideUpIn 1200ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
          will-change: transform, opacity;
        }
        .animate-fade-in {
          animation: fadeIn 1000ms ease-in-out forwards;
          will-change: opacity;
        }
      `}</style>

      {/* Left Column (Branding) - Left aligned */}
      <div className="flex flex-col items-start text-left justify-center py-2 md:py-8 max-w-xl w-full">
        {/* Welcome to Text */}
        <span className="text-sm md:text-base text-sky-300 font-light tracking-widest uppercase mb-4 block">
          Welcome to
        </span>

        {/* Resized Logo */}
        <img
          src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png"
          alt="Integrated Study Solutions Logo"
          className="h-20 md:h-32 lg:h-40 w-auto object-contain mb-6"
        />

        {/* Academy Name */}
        <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-white tracking-tight uppercase leading-tight mb-4">
          Integrated Study Solutions
        </h1>

        {/* Dynamic Philosophical Line */}
        <p 
          key={philosophicalLine} 
          className="text-xs md:text-sm text-slate-300 font-normal tracking-[0.2em] uppercase mb-4 text-left animate-fade-in"
        >
          {philosophicalLine}
        </p>

        {/* Infinite tagline translation animation */}
        <div className="flex flex-wrap items-center justify-start gap-1 sm:gap-2 min-h-[44px] text-left">
          <div className="overflow-hidden h-8 md:h-10 relative flex items-center justify-start">
            <span 
              key={word1.text} 
              className={`${word1.isLatin ? latinClass : englishClass} animate-slide-up-in block`}
            >
              {word1.text}
            </span>
          </div>
          
          <span className="text-slate-500/70 select-none text-lg md:text-2xl font-serif self-center mx-0.5">,</span>
          
          <div className="overflow-hidden h-8 md:h-10 relative flex items-center justify-start">
            <span 
              key={word2.text} 
              className={`${word2.isLatin ? latinClass : englishClass} animate-slide-up-in block`}
            >
              {word2.text}
            </span>
          </div>
          
          <span className="text-slate-500/70 select-none text-lg md:text-2xl font-serif self-center mx-0.5">,</span>
          
          <div className="overflow-hidden h-8 md:h-10 relative flex items-center justify-start">
            <span 
              key={word3.text} 
              className={`${word3.isLatin ? latinClass : englishClass} animate-slide-up-in block`}
            >
              {word3.text}
            </span>
          </div>
        </div>

        {/* Back to Homepage Button (Desktop only) */}
        <Link
          to="/"
          className="mt-8 hidden md:inline-flex items-center gap-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 px-5 py-2.5 rounded-xl transition-all duration-200 text-sm font-medium w-fit cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Homepage</span>
        </Link>
      </div>

      {/* Right Column (Form) - Centered */}
      <div className="flex flex-col items-center justify-center w-full py-2 md:py-8">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-white/20 space-y-6">
          
          {/* Three Roles Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5 text-center">
              Select Your Portal Role
            </label>
            <div className="grid grid-cols-3 gap-2.5 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
              {ROLES.map((r) => {
                const Icon = r.icon;
                const isSelected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleSelect(r.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isSelected ? r.activeColor : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1" />
                    <span>{r.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Context Badge */}
          <div className="bg-blue-50/80 border border-blue-100 rounded-2xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-blue-950 block mb-0.5">{currentRoleConfig.badge} Portal</span>
              <p className="text-slate-600 text-[11px] leading-relaxed">{currentRoleConfig.note}</p>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-2xl text-xs flex items-center gap-2.5 animate-in fade-in duration-150 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your official email address"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating Role...</span>
                </>
              ) : (
                <>
                  <ActiveIcon className="w-4 h-4 text-amber-400" />
                  <span>Sign In to {currentRoleConfig.title} Portal</span>
                </>
              )}
            </button>
          </form>

          {/* Candidate Registration Callout */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500 mb-2 font-medium">
              Applying for admission or scholarship? Create your candidate account first.
            </p>
            <Link
              to={`/signup${searchParams.toString() ? `?${searchParams.toString()}` : ''}`}
              className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 rounded-xl text-xs font-bold transition-colors shadow-2xs"
            >
              <UserPlus className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>New Candidate? Register / Sign Up Prior to Apply</span>
            </Link>
          </div>

        </div>

        {/* Back to Homepage Button (Mobile only) */}
        <div className="md:hidden mt-6 flex justify-center w-full">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 border border-white/20 px-5 py-2.5 rounded-xl transition-all duration-200 text-sm font-medium w-fit cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Homepage</span>
          </Link>
        </div>
      </div>

    </div>
  );
}
