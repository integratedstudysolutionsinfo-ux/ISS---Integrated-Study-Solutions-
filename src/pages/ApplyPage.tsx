import React, { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AdmissionFormComponent from '../components/AdmissionForm';
import { 
  ShieldCheck, 
  UserPlus, 
  ArrowRight, 
  Loader2, 
  CheckCircle2, 
  Lock, 
  GraduationCap, 
  FileText,
  Sparkles
} from 'lucide-react';

export default function ApplyPage() {
  const { currentUser, userData, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // If not logged in once auth finishes initializing, redirect to signup with intent=admission
  useEffect(() => {
    if (!loading && !currentUser) {
      const redirectUrl = `/signup?intent=admission&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      navigate(redirectUrl, { replace: true });
    }
  }, [currentUser, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-slate-500 gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-10 h-10 text-blue-900 animate-spin" />
        <p className="text-sm font-semibold text-slate-700">Checking Candidate Authentication Status...</p>
      </div>
    );
  }

  // Unauthenticated fallback gate
  if (!currentUser) {
    const signupUrl = `/signup?intent=admission&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    const loginUrl = `/login?intent=admission&redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;

    return (
      <div className="min-h-[80vh] bg-slate-900 py-16 px-4 font-['Poppins',sans-serif] flex items-center justify-center">
        <div className="max-w-xl w-full mx-auto bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-slate-100 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
            <Lock className="w-8 h-8 text-amber-600" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest bg-amber-50 text-amber-800 px-3 py-1 rounded-full border border-amber-200">
              Candidate Registration Required
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900">
              Sign Up Prior to Submitting Admission Form
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              To apply for coaching cohorts, please create your verified candidate profile. Existing candidates can log in directly.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              to={signupUrl}
              className="w-full py-3.5 px-6 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-2xl shadow-lg transition flex items-center justify-center gap-2 text-sm"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Candidate Account (Sign Up)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to={loginUrl}
              className="w-full py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-2xl transition flex items-center justify-center gap-2 text-xs"
            >
              <span>Already registered? Log in with your email &amp; password</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Candidate: Render full interactive Admission Form
  return (
    <div className="min-h-screen bg-slate-50 py-10 font-['Poppins',sans-serif]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Candidate Verified Header Bar */}
        <div className="mb-6 p-4 bg-blue-950 text-white rounded-2xl border border-blue-900 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center justify-center shrink-0 font-serif">
              ISS
            </div>
            <div>
              <div className="text-xs text-sky-300 font-bold uppercase tracking-wider">
                Verified Candidate Profile
              </div>
              <div className="text-sm font-extrabold text-white">
                {userData?.displayName || userData?.fullName || currentUser?.displayName || 'Logged-In Candidate'}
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

        <AdmissionFormComponent />
      </div>
    </div>
  );
}
