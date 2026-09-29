import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  CheckCircle2, 
  Info 
} from 'lucide-react';
import Logo from '../components/Logo';

type RoleType = 'student' | 'teacher' | 'admin';

interface RoleConfig {
  id: RoleType;
  title: string;
  subtitle: string;
  defaultEmail: string;
  defaultPass: string;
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
    defaultEmail: 'student@iss.edu.pk',
    defaultPass: 'Student12345!',
    icon: GraduationCap,
    activeColor: 'bg-blue-900 text-white border-blue-900 shadow-md ring-2 ring-blue-500/50',
    note: 'Access your enrolled academic courses, upcoming mock test schedules, report cards, and monthly fee challans.',
    badge: 'Enrolled Aspirants'
  },
  {
    id: 'teacher',
    title: 'Teacher',
    subtitle: 'Faculty Instructor',
    defaultEmail: 'teacher@iss.edu.pk',
    defaultPass: 'Teacher12345!',
    icon: BookOpen,
    activeColor: 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-sky-500/50',
    note: 'Author examinations, upload batch student marks, post course announcements, and respond to student academic inquiries.',
    badge: 'Academic Faculty'
  },
  {
    id: 'admin',
    title: 'Admin',
    subtitle: 'Academy Management',
    defaultEmail: 'admin@iss.edu.pk',
    defaultPass: 'Admin12345!',
    icon: ShieldCheck,
    activeColor: 'bg-amber-500 text-slate-950 border-amber-500 shadow-md ring-2 ring-amber-400/80',
    note: 'Full administrative authority over student enrollment, faculty records, admissions, fee reconciliation, and announcements.',
    badge: 'Administration'
  }
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<RoleType>('student');
  const [email, setEmail] = useState('student@iss.edu.pk');
  const [password, setPassword] = useState('Student12345!');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser, userData, signIn } = useAuth();
  const navigate = useNavigate();

  // If already authenticated, redirect immediately to specific portal based on role
  React.useEffect(() => {
    if (currentUser && userData?.role) {
      if (userData.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (userData.role === 'teacher') {
        navigate('/teacher', { replace: true });
      } else if (userData.role === 'student') {
        navigate('/student', { replace: true });
      }
    }
  }, [currentUser, userData, navigate]);

  const handleRoleSelect = (roleId: RoleType) => {
    setSelectedRole(roleId);
    setError('');
    const target = ROLES.find(r => r.id === roleId);
    if (target) {
      setEmail(target.defaultEmail);
      setPassword(target.defaultPass);
    }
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
      const uData = await signIn(cleanEmail, password);
      // Explicit redirect based on verified user role from Firestore
      if (uData.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (uData.role === 'teacher') {
        navigate('/teacher', { replace: true });
      } else if (uData.role === 'student') {
        navigate('/student', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch (err: any) {
      console.error('Login error:', err);
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password' || err?.code === 'auth/user-not-found') {
        setError(`Invalid credentials for ${selectedRole.toUpperCase()} login. Please verify your email and password, or re-select the role above to reset default credentials.`);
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

  const currentRoleConfig = ROLES.find(r => r.id === selectedRole)!;
  const ActiveIcon = currentRoleConfig.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 font-['Poppins',sans-serif]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
        <div className="inline-block bg-white p-4 rounded-2xl shadow-xl mb-4">
          <Logo />
        </div>
        <h2 className="text-3xl font-serif font-bold text-white tracking-wide">
          Academy Portal Access
        </h2>
        <p className="mt-2 text-sm text-blue-200">
          Integrated Study Solutions — Fides, Veritas, Ingenium
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur-xl py-8 px-6 shadow-2xl sm:rounded-3xl sm:px-10 border border-white/20 space-y-6">
          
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
                    className={`
                      relative flex flex-col items-center justify-center py-3 px-2 rounded-xl transition-all cursor-pointer border
                      ${isSelected 
                        ? `${r.activeColor} scale-[1.02]` 
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs'}
                    `}
                  >
                    {isSelected && (
                      <div className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                    )}
                    <Icon className={`w-5 h-5 mb-1 ${isSelected ? (r.id === 'admin' ? 'text-slate-900' : 'text-white') : 'text-slate-500'}`} />
                    <span className="text-xs font-bold tracking-wide">
                      {r.title}
                    </span>
                    <span className={`text-[10px] hidden sm:block ${isSelected ? (r.id === 'admin' ? 'text-slate-800' : 'text-slate-200') : 'text-slate-400'}`}>
                      {r.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prominently Noted Role Context Box */}
          <div className={`p-4 rounded-2xl border transition-all animate-in fade-in duration-200 ${
            selectedRole === 'admin' 
              ? 'bg-amber-50/80 border-amber-200 text-amber-950' 
              : (selectedRole === 'teacher' 
                  ? 'bg-sky-50/80 border-sky-200 text-slate-900' 
                  : 'bg-blue-50/80 border-blue-200 text-blue-950')
          }`}>
            <div className="flex items-center gap-2 mb-1.5">
              <ActiveIcon className={`w-4 h-4 shrink-0 ${
                selectedRole === 'admin' ? 'text-amber-700' : (selectedRole === 'teacher' ? 'text-sky-700' : 'text-blue-700')
              }`} />
              <span className="text-xs font-bold uppercase tracking-wider">
                {currentRoleConfig.title} Portal Selected
              </span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">
              {currentRoleConfig.note}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 font-medium leading-relaxed">{error}</p>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Email Address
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
                  className="block w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm font-medium bg-white"
                  placeholder="name@iss.edu.pk"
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
                  className="block w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent text-sm font-medium bg-white"
                  placeholder="Enter your password"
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

            {/* The ONLY Login Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`
                  w-full flex justify-center items-center py-3.5 px-4 rounded-xl shadow-md text-sm font-bold transition-all cursor-pointer disabled:opacity-50
                  ${selectedRole === 'admin' 
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 focus:ring-amber-500' 
                    : (selectedRole === 'teacher' 
                        ? 'bg-slate-800 hover:bg-slate-700 text-white focus:ring-slate-700' 
                        : 'bg-blue-900 hover:bg-blue-800 text-white focus:ring-blue-900')}
                `}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In as {currentRoleConfig.title}</span>
                )}
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Info className="w-3.5 h-3.5 text-slate-400" />
              <span>Accounts are verified and managed by Academy Administration.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center">
        <a href="/" className="text-xs text-blue-200 hover:text-white font-medium transition-colors">
          ← Return to ISS Public Website
        </a>
      </div>
    </div>
  );
}
