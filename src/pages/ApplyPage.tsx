import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

/**
 * Legacy public admission route.
 *
 * Applicants must complete one of the three canonical application forms
 * from the authenticated applicant portal. Never render the old configurable
 * catch-all admission form on /apply or /admission-form.
 */
export default function ApplyPage() {
  const { currentUser, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;

    if (currentUser) {
      navigate('/applicant', { replace: true });
      return;
    }

    navigate('/signup?intent=admission&redirect=%2Fapplicant', { replace: true });
  }, [currentUser, loading, navigate]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
      <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
      <p className="text-sm font-semibold">Opening your secure application portal…</p>
    </div>
  );
}
