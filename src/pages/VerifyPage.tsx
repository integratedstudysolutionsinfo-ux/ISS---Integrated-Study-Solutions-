import React from 'react';
import { ShieldCheck, Award, GraduationCap, BadgeCheck } from 'lucide-react';
import UniversalTrustVerifier from '../components/public/UniversalTrustVerifier';

export default function VerifyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Hero Header */}
      <section className="relative py-16 bg-[#0a0e1a] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-amber-400 font-bold" />
            <span>Official ISS Trust Registry</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-black text-white tracking-tight leading-tight">
            Universal Verification Service
          </h1>

          <p className="max-w-xl mx-auto text-slate-300 text-xs sm:text-sm leading-relaxed">
            Verify issued academic credentials, active student identity profiles, official merit results, or examination clearance status instantly using our central secure database.
          </p>
        </div>
      </section>

      {/* Verification Workspace */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <UniversalTrustVerifier />
      </section>

      {/* trust markers strip */}
      <section className="bg-slate-100 py-10 border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center text-xs">
          
          <div className="space-y-2 p-4">
            <div className="w-10 h-10 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <Award className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 text-sm">Secure Signatures</h4>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Every certificate carries a cryptographic registry stamp that can be searched for original recipient credentials.
            </p>
          </div>

          <div className="space-y-2 p-4">
            <div className="w-10 h-10 bg-blue-100 text-blue-900 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 text-sm">Active Roster Check</h4>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Instantly lookup valid enrollment, active batch status, and academic program records from our live ledger.
            </p>
          </div>

          <div className="space-y-2 p-4">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 text-sm">CBT Exam Clearance</h4>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Check and verify diagnostic results, scholarship test rankings, and exam hall entry pass clearance statuses.
            </p>
          </div>

        </div>
      </section>

    </div>
  );
}
