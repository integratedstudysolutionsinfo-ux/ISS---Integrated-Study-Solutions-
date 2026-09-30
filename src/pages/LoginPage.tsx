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
  Info 
} from 'lucide-react';
import Logo from '../components/Logo';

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
  const [selectedRole, setSelectedRole] = useState<RoleType>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currentUser, userData, signIn, signOut } = useAuth();
  const navigate = useNavigate();

  // If already authenticated and the selected portal tab matches their account role, redirect
  React.useEffect(() => {
    if (currentUser && userData?.role) {
      if (userData.role === selectedRole) {
        if (userData.role === 'admin') {
          navigate('/admin', { replace: true });
        } else if (userData.role === 'teacher') {
          navigate('/teacher', { replace: true });
        } else if (userData.role === 'student') {
          navigate('/student', { replace: true });
        }
      }
    }
  }, [currentUser, userData, selectedRole, navigate]);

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
      // Authenticate & fetch user's document from users/{uid}
      const uData = await signIn(cleanEmail, password);
      const actualRole = uData?.role;

      if (!actualRole || !['admin', 'teacher', 'student'].includes(actualRole)) {
        await signOut();
        setError('Account role not found. Please contact Administration.');
        return;
      }

      // STRICT ROLE-TAB MATCHING VERIFICATION
      if (selectedRole !== actualRole) {
        // Log user out immediately
        await signOut();

        const roleLabelMap: Record<RoleType, string> = {
          admin: 'Admin',
          teacher: 'Teacher',
          student: 'Student'
        };

        const actualRoleLabel = roleLabelMap[actualRole] || actualRole;

        setError(`Unauthorized Access: You are registered as an ${actualRoleLabel}. Please select the correct portal tab.`);
        return;
      }

      // Redirect if role tab matches actual role from Firestore users/{uid}
      if (actualRole === 'admin') {
        navigate('/admin', { replace: true });
      } else if (actualRole === 'teacher') {
        navigate('/teacher', { replace: true });
      } else if (actualRole === 'student') {
        navigate('/student', { replace: true });
      }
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

        </div>
      </div>
    </div>
  );
}
