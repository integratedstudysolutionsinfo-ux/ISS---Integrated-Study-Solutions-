import React from 'react';
import { ShieldCheck, Award, GraduationCap } from 'lucide-react';
import UniversalTrustVerifier from '../../components/public/UniversalTrustVerifier';

export default function AdminVerifyPage() {
  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* Header Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-900 text-xs font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>Secure Registry Desk</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold text-slate-900">
            Universal Trust Verifier
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Scan and authenticate official Certificates, Student ID cards, Examination Admit Cards, and Result Grade sheets in real-time.
          </p>
        </div>
      </div>

      {/* Main Verifier Work Panel */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <UniversalTrustVerifier />
      </div>

    </div>
  );
}
