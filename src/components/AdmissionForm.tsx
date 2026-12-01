import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Retired legacy configurable admission form.
 *
 * The old implementation merged Firestore form_configs into a catch-all
 * admission form. The only supported application workflows are now the
 * fixed Cadet College, Regular Coaching, Competitive Exams, English Language and Scholarship forms.
 *
 * Keep this compatibility component as a redirect so any stale import or
 * cached route cannot render the retired form.
 */
export default function AdmissionForm() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate('/applicant', { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-[40vh] flex items-center justify-center px-4">
      <p className="text-sm font-semibold text-slate-600">Opening the secure application portal…</p>
    </div>
  );
}
