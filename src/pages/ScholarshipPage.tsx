import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Legacy scholarship URL compatibility route.
 * All scholarship applicants use the single canonical scholarship application
 * in the authenticated Applicant Portal. The old configurable public form is
 * intentionally no longer rendered.
 */
export default function ScholarshipPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    if (currentUser) {
      navigate('/applicant', { replace: true });
    } else {
      navigate('/signup?intent=scholarship&pathway=scholarship&redirect=%2Fapplicant', { replace: true });
    }
  }, [currentUser, navigate]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-600">
      <Loader2 className="h-8 w-8 animate-spin text-blue-900" />
      <p className="text-sm font-semibold">Opening the official scholarship application…</p>
    </div>
  );
}
