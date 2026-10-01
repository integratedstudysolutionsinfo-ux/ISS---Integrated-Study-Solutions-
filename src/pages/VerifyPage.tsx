import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Loader2, 
  Award, 
  Calendar, 
  User, 
  Hash, 
  Building2, 
  IdCard as IdIcon 
} from 'lucide-react';
import { verifyCertificate, seedInitialCertificate } from '../services/certificateService';
import { verifyIdCard } from '../services/idCardService';
import { Certificate, StudentIdCard } from '../types';

export default function VerifyPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState(paramId || '');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [verifiedCert, setVerifiedCert] = useState<Certificate | null>(null);
  const [verifiedIdCard, setVerifiedIdCard] = useState<StudentIdCard | null>(null);

  const performVerification = async (queryToTest: string) => {
    if (!queryToTest.trim()) return;

    try {
      setLoading(true);
      setHasSearched(true);
      setVerifiedCert(null);
      setVerifiedIdCard(null);

      // 1. Try certificate registry
      const certResult = await verifyCertificate(queryToTest);
      if (certResult) {
        setVerifiedCert(certResult);
        return;
      }

      // 2. Try ID Card registry
      const idCardResult = await verifyIdCard(queryToTest);
      if (idCardResult) {
        setVerifiedIdCard(idCardResult);
        return;
      }
    } catch (err) {
      console.error('Error verifying record:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      setSearchQuery(paramId);
      performVerification(paramId);
    }
  }, [paramId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/verify/${encodeURIComponent(searchQuery.trim())}`);
  };

  const isVerified = Boolean(verifiedCert || verifiedIdCard);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Hero Header */}
      <section className="relative py-16 bg-[#0a0e1a] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Official Academy Registry</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white tracking-tight mb-3">
            Credential Verification Portal
          </h1>

          <p className="max-w-xl mx-auto text-slate-300 text-xs sm:text-sm">
            Scan your QR code or enter the Certificate ID or Student Roll Number below to authenticate official issuance.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="max-w-md mx-auto mt-6 flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. ISS-CERT-2026-0001 or ISS-2026-104"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 text-white rounded-xl border border-slate-700 text-xs sm:text-sm focus:border-amber-400 outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer shrink-0"
            >
              Verify
            </button>
          </form>
        </div>
      </section>

      {/* Main Results Container */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-lg">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700">Checking academy database records...</p>
          </div>
        ) : hasSearched && isVerified ? (
          /* Successfully Verified Card */
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in duration-300">
            {/* Top Verification Status Banner */}
            <div className="bg-emerald-600 text-white p-6 sm:p-8 text-center relative">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-xs rounded-full flex items-center justify-center mx-auto mb-3 border-2 border-white/40">
                <CheckCircle2 className="w-10 h-10 text-white" />
              </div>
              <span className="text-[11px] font-black uppercase tracking-widest bg-emerald-700/60 px-3 py-1 rounded-full">
                Authentic & Official
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-2">
                Credential Verified
              </h2>
              <p className="text-xs text-emerald-100 mt-1 max-w-md mx-auto">
                This document is registered in the official records of The Atlas Academy / Integrated Study Solutions.
              </p>
            </div>

            {/* Credential Data Table */}
            <div className="p-6 sm:p-10 space-y-6">
              
              {verifiedCert && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-amber-50/60 rounded-2xl border border-amber-200">
                    <Award className="w-8 h-8 text-amber-600 shrink-0" />
                    <div>
                      <span className="text-xs text-amber-800 font-bold uppercase tracking-wider block">
                        {verifiedCert.certificateType} Certificate
                      </span>
                      <h3 className="text-lg font-serif font-bold text-slate-900">
                        {verifiedCert.title}
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">RECIPIENT NAME</span>
                      <span className="font-bold text-slate-900 text-base">{verifiedCert.studentName}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">ROLL NUMBER</span>
                      <span className="font-bold text-sky-700 font-mono text-base">{verifiedCert.rollNo}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">CERTIFICATE ID</span>
                      <span className="font-mono font-bold text-slate-800">{verifiedCert.certificateNumber}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">ISSUING AUTHORITY</span>
                      <span className="font-bold text-slate-800">{verifiedCert.issuedBy || 'Academy Directorate'}</span>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600">
                    <span className="text-slate-400 block text-[11px] font-bold mb-1">CITATION / CITATION NOTES</span>
                    <p className="italic leading-relaxed">"{verifiedCert.description}"</p>
                  </div>
                </div>
              )}

              {verifiedIdCard && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-sky-50 rounded-2xl border border-sky-200">
                    <IdIcon className="w-8 h-8 text-sky-600 shrink-0" />
                    <div>
                      <span className="text-xs text-sky-800 font-bold uppercase tracking-wider block">
                        Student Identity Card
                      </span>
                      <h3 className="text-lg font-serif font-bold text-slate-900">
                        Active Enrolled Student
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">STUDENT NAME</span>
                      <span className="font-bold text-slate-900 text-base">{verifiedIdCard.studentName}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">ROLL NUMBER</span>
                      <span className="font-bold text-sky-700 font-mono text-base">{verifiedIdCard.rollNo}</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">PROGRAM & BATCH</span>
                      <span className="font-bold text-slate-800">{verifiedIdCard.program} ({verifiedIdCard.batch})</span>
                    </div>

                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[11px] font-bold">VALIDITY</span>
                      <span className="font-bold text-emerald-700">{verifiedIdCard.validUntil || 'Active Session'}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Verification Timestamp: {new Date().toLocaleDateString('en-GB')}</span>
                <span className="text-emerald-600 font-bold">Status: Valid & In Good Standing</span>
              </div>

            </div>
          </div>
        ) : hasSearched && !isVerified ? (
          /* Unverified Warning */
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-red-200 shadow-xl text-center space-y-5 animate-in fade-in duration-300">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-red-600 bg-red-50 px-3 py-1 rounded-full">
                Verification Failed
              </span>
              <h2 className="text-2xl font-serif font-bold text-slate-900 mt-3">
                This certificate or credential could not be verified.
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-2">
                No active certificate or student ID was found matching the identifier: <strong className="text-slate-800 font-mono">{searchQuery}</strong>.
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 max-w-md mx-auto text-left">
              <strong>Possible reasons:</strong>
              <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-500">
                <li>Typo in certificate number or roll number.</li>
                <li>The credential was revoked or has not yet been registered.</li>
                <li>Ensure you typed the exact prefix (e.g. <code>ISS-CERT-2026-0001</code>).</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setHasSearched(false);
              }}
              className="px-6 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              Try Another Identifier
            </button>
          </div>
        ) : (
          /* Neutral Initial State */
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-500 shadow-xs">
            <ShieldCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="font-serif font-bold text-slate-800 text-base">
              Ready to Authenticate
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              Enter any Certificate Number or Student Roll Number in the search box above to verify against our central records.
            </p>
          </div>
        )}
      </section>

    </div>
  );
}
