import React, { useState } from 'react';
import { approveAdmissionAndCreateStudent } from '../../services/adminService';
import { X, Key, ShieldCheck, Loader2, CheckCircle2, User, GraduationCap, Phone, Mail, Award } from 'lucide-react';

interface CreateCredentialsModalProps {
  app: any;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export default function CreateCredentialsModal({
  app,
  onClose,
  onSuccess
}: CreateCredentialsModalProps) {
  const [email, setEmail] = useState(app.email || '');
  const [password, setPassword] = useState('ISS@2026!');
  const [rollNo, setRollNo] = useState(app.rollNo || `ISS-2026-${Math.floor(1000 + Math.random() * 9000)}`);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await approveAdmissionAndCreateStudent(app, email, password, rollNo);
      onSuccess(`Student account approved successfully! Credentials created for ${app.fullName} (${email}). Assigned Roll No: ${result.rollNo}. All personal, academic, and guardian records have been synchronized to the student dossier.`);
    } catch (err: any) {
      console.error("Error creating student credentials:", err);
      setErrorMsg(err.message || 'Failed to create student credentials. Email may already be in use.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-['Poppins',sans-serif] overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200 max-h-[95vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full">
              Registration &amp; Enrollment
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-2">1-Click Register Student</h3>
            <p className="text-xs text-slate-500">Unlocks student portal dashboard and assigns official Roll Number.</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Applicant Summary Card */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-200 border border-slate-300 flex-shrink-0 flex items-center justify-center">
            {app.photoBase64 ? (
              <img src={app.photoBase64} alt={app.fullName} className="w-full h-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-slate-900 truncate">{app.fullName}</h4>
            <p className="text-xs text-slate-500 truncate">Father: <span className="text-slate-700 font-medium">{app.fatherName || 'N/A'}</span></p>
            <p className="text-xs text-blue-900 font-semibold truncate mt-0.5">
              Program: {app.enrolledProgram || app.course || app.programId || 'Academic Coaching'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              Shift: {app.shiftPreference || 'Morning'} | CNIC: {app.cnic || 'N/A'}
            </p>
          </div>
        </div>

        {app.applicantUid ? (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Applicant Account Linked:</strong> Candidate credentials created during application submission will remain exactly the same. Full student portal features (courses, tests, fee challans, dockets) will unlock immediately.
            </div>
          </div>
        ) : null}

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 rounded-xl">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-blue-900" />
              <span>Student Portal Login Email *</span>
            </label>
            <input 
              type="email" 
              required 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
            />
          </div>

          {!app.applicantUid && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-blue-900" />
                <span>Default / Temporary Password *</span>
              </label>
              <input 
                type="text" 
                required 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                placeholder="Minimum 6 characters" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono" 
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-blue-900" />
              <span>Official Assigned Roll Number *</span>
            </label>
            <input 
              type="text" 
              required 
              value={rollNo} 
              onChange={e => setRollNo(e.target.value)} 
              placeholder="e.g. ISS-2026-001" 
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono uppercase" 
            />
            <p className="text-[11px] text-slate-400 mt-1">Auto-generated institutional roll number (editable). Appears on attendance, tests, and ID cards.</p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
            <button 
              type="button" 
              onClick={onClose} 
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Provisioning Account...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Approve &amp; Create Account</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
