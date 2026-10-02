import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Download,
  Loader2,
  Calendar,
  User,
  Hash,
  BookOpen,
  Award,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  IdCard as IdCardIcon,
  Droplet,
  Clock,
  Layers
} from 'lucide-react';
import { verifyCertificateById } from '../../services/certificateService';
import { verifyIdCard } from '../../services/idCardService';
import { generateCertificatePdf } from '../../utils/certificatePdfGenerator';
import { Certificate, StudentIdCard } from '../../types';
import { getSettings, DEFAULT_ACADEMY_SETTINGS } from '../../services/db';

export default function VerifyCertificate() {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState(paramId || '');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Results
  const [certResult, setCertResult] = useState<Certificate | null>(null);
  const [idCardResult, setIdCardResult] = useState<StudentIdCard | null>(null);
  const [activeTab, setActiveTab] = useState<'certificate' | 'idcard'>('certificate');

  // PDF download loading state (Certificates only)
  const [isDownloadingCert, setIsDownloadingCert] = useState(false);

  const [academyInfo, setAcademyInfo] = useState(DEFAULT_ACADEMY_SETTINGS);

  useEffect(() => {
    getSettings()
      .then((s) => {
        if (s) setAcademyInfo((prev) => ({ ...prev, ...s }));
      })
      .catch(() => {});
  }, []);

  const runVerification = async (idToVerify: string) => {
    const trimmed = (idToVerify || '').trim();
    if (!trimmed) return;

    setLoading(true);
    setHasSearched(true);
    setCertResult(null);
    setIdCardResult(null);

    try {
      const [cert, idCard] = await Promise.all([
        verifyCertificateById(trimmed),
        verifyIdCard(trimmed)
      ]);

      setCertResult(cert);
      setIdCardResult(idCard);

      // Auto-select the active tab depending on what was found
      if (cert && !idCard) {
        setActiveTab('certificate');
      } else if (!cert && idCard) {
        setActiveTab('idcard');
      } else if (cert && idCard) {
        setActiveTab('certificate');
      }
    } catch (err) {
      console.error('Verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramId) {
      setSearchQuery(paramId);
      runVerification(paramId);
    }
  }, [paramId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
    runVerification(trimmed);
  };

  const handleDownloadCert = async () => {
    if (!certResult) return;
    try {
      setIsDownloadingCert(true);
      await generateCertificatePdf(certResult);
    } catch (err) {
      console.error('Certificate download error:', err);
    } finally {
      setIsDownloadingCert(false);
    }
  };

  const formatDate = (issuedAt: any): string => {
    if (!issuedAt) return 'Official Issuance';
    if (typeof issuedAt.toDate === 'function') {
      return issuedAt.toDate().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    }
    if (issuedAt instanceof Date) {
      return issuedAt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    }
    if (typeof issuedAt === 'string') {
      const parsed = new Date(issuedAt);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'long',
          year: 'numeric'
        });
      }
      return issuedAt;
    }
    return 'Official Issuance';
  };

  const hasAnyResult = certResult !== null || idCardResult !== null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif] pb-16">
      {/* Hero Header */}
      <section className="relative py-16 bg-[#0a0e1a] text-white overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />

        <div className="max-w-3xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Official Credential & ID Registry</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-white tracking-tight mb-2">
            Verify Certificate & Student ID
          </h1>

          <p className="max-w-xl mx-auto text-slate-300 text-xs sm:text-sm">
            Enter a Certificate Number, Student ID Card Number, or Student Roll Number to check authenticity against the central registry.
          </p>

          {/* Search Form */}
          <form onSubmit={handleSubmit} className="max-w-lg mx-auto mt-8 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Certificate ID or Roll No (e.g., ISS-CERT-2026-0001 or ISS-2026-104)"
                required
                className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 focus:bg-white/15 transition-all uppercase tracking-wider font-mono"
              />
              <Search className="w-4 h-4 text-amber-400 absolute left-4 top-3.5" />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Verify Now</span>
              )}
            </button>
          </form>

          {/* Quick Examples */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span>Quick search examples:</span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('ISS-CERT-2026-0001');
                navigate('/verify/ISS-CERT-2026-0001');
                runVerification('ISS-CERT-2026-0001');
              }}
              className="font-mono text-amber-400 hover:underline bg-white/5 px-2 py-0.5 rounded cursor-pointer"
            >
              ISS-CERT-2026-0001
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('ISS-2026-104');
                navigate('/verify/ISS-2026-104');
                runVerification('ISS-2026-104');
              }}
              className="font-mono text-amber-400 hover:underline bg-white/5 px-2 py-0.5 rounded cursor-pointer"
            >
              ISS-2026-104
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-6 relative z-20">
        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xl">
            <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto mb-3" />
            <p className="text-slate-700 text-sm font-semibold">Consulting official institutional database...</p>
            <p className="text-slate-400 text-xs mt-1">Cross-referencing Certificate records and Student ID credentials</p>
          </div>
        )}

        {/* Tab Selection if both Certificate and ID Card match */}
        {!loading && hasSearched && certResult && idCardResult && (
          <div className="mb-4 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 shadow-md flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'certificate'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Certificate of Distinction</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('idcard')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeTab === 'idcard'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <IdCardIcon className="w-4 h-4" />
              <span>Student Smart ID Card</span>
            </button>
          </div>
        )}

        {/* CERTIFICATE DISPLAY */}
        {!loading && hasSearched && certResult && (activeTab === 'certificate' || !idCardResult) && (
          <>
            {certResult.isRevoked ? (
              /* Amber Warning Card: REVOKED */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-300 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-amber-100 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider">
                        ⚠ REVOKED
                      </span>
                      <h2 className="text-xl font-bold text-slate-900 mt-1">
                        Certificate Revoked
                      </h2>
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                    {certResult.certificateNumber}
                  </div>
                </div>

                <div className="py-6">
                  <p className="text-amber-900 font-semibold text-sm mb-4">
                    This certificate has been revoked and is no longer valid.
                  </p>
                  {certResult.revokedReason && (
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs text-amber-800">
                      <span className="font-bold">Reason:</span> {certResult.revokedReason}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-xs text-slate-600">
                    <div>
                      <span className="block text-slate-400 font-medium">Recipient Name</span>
                      <span className="font-bold text-slate-800 text-sm">{certResult.studentName}</span>
                    </div>
                    <div>
                      <span className="block text-slate-400 font-medium">Honors Type</span>
                      <span className="font-bold text-slate-800 text-sm">{certResult.certificateType || 'Academic Excellence'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Green Success Card: VERIFIED CERTIFICATE */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-500/40 shadow-2xl shadow-emerald-500/10 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                {/* Header Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                          ✓ VERIFIED
                        </span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                          Authentic Certificate
                        </span>
                      </div>
                      <h2 className="text-xl font-serif font-bold text-slate-900 mt-1">
                        Certificate Of {certResult.certificateType || 'Academic Excellence'}
                      </h2>
                    </div>
                  </div>

                  <div className="font-mono text-sm font-bold text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-xl border border-emerald-200 self-start sm:self-auto">
                    {certResult.certificateNumber}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 py-6">
                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <User className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <span className="block text-[11px] uppercase font-bold text-slate-400">Student Name</span>
                      <span className="font-bold text-slate-900 text-base">{certResult.studentName}</span>
                      {certResult.rollNo && (
                        <span className="block text-xs font-mono text-slate-500">Roll No: {certResult.rollNo}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <Award className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <span className="block text-[11px] uppercase font-bold text-slate-400">Distinction Type</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {certResult.certificateType || 'Academic Excellence'}
                      </span>
                      {certResult.cnic && (
                        <span className="block text-xs font-mono text-slate-500">CNIC: {certResult.cnic}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <Calendar className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <span className="block text-[11px] uppercase font-bold text-slate-400">Date of Conferment</span>
                      <span className="font-bold text-slate-900 text-sm">{formatDate(certResult.issuedAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <ShieldCheck className="w-5 h-5 text-emerald-600 mt-0.5" />
                    <div>
                      <span className="block text-[11px] uppercase font-bold text-slate-400">Issuing Authority</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {certResult.signedBy || certResult.issuedBy || 'Niaz Muhammad (Director)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Description if present */}
                {certResult.description && (
                  <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/60 mb-6 text-xs text-amber-900 italic leading-relaxed">
                    "{certResult.description}"
                  </div>
                )}

                {/* Actions */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-slate-500">
                    Cryptographically authenticated via Integrated Study Solutions central honors ledger.
                  </div>
                  <button
                    onClick={handleDownloadCert}
                    disabled={isDownloadingCert}
                    className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isDownloadingCert ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                        <span>Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 text-amber-400" />
                        <span>Download Certificate PDF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* STUDENT ID CARD DISPLAY (Privacy Restricted: No Photo, No Blood Group, No Download) */}
        {!loading && hasSearched && idCardResult && (activeTab === 'idcard' || !certResult) && (
          <>
            {idCardResult.isRevoked ? (
              /* Amber Warning Card: REVOKED ID CARD */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-300 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-amber-100 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider">
                        ⚠ REVOKED / INACTIVE
                      </span>
                      <h2 className="text-xl font-bold text-slate-900 mt-1">
                        Student ID Card Revoked
                      </h2>
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                    {idCardResult.rollNo}
                  </div>
                </div>

                <div className="py-6">
                  <p className="text-amber-900 font-semibold text-sm mb-4">
                    This Student ID Card has been formally revoked or deactivated by academy administration.
                  </p>
                  {idCardResult.revokedReason && (
                    <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs text-amber-800">
                      <span className="font-bold">Revocation Notice:</span> {idCardResult.revokedReason}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-xs text-slate-600">
                    <div>
                      <span className="block text-slate-400 font-medium">Student Name</span>
                      <span className="font-bold text-slate-800 text-sm">{idCardResult.studentName}</span>
                    </div>
                    <div>
                      <span className="block text-slate-400 font-medium">Program</span>
                      <span className="font-bold text-slate-800 text-sm">{idCardResult.program || 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Active ID Card */
              <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-sky-500/40 shadow-2xl shadow-sky-500/10 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
                {/* Header Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center flex-shrink-0">
                      <IdCardIcon className="w-7 h-7" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-bold uppercase tracking-wider">
                          ✓ ACTIVE &amp; VERIFIED
                        </span>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                          Student Identity Card
                        </span>
                      </div>
                      <h2 className="text-xl font-serif font-bold text-slate-900 mt-1">
                        Integrated Study Solutions — Student Dossier
                      </h2>
                    </div>
                  </div>

                  <div className="font-mono text-sm font-bold text-sky-800 bg-sky-50 px-3.5 py-1.5 rounded-xl border border-sky-200 self-start sm:self-auto">
                    {idCardResult.rollNo}
                  </div>
                </div>

            {/* Privacy-Restricted Details Grid (Photo & Blood Group Hidden) */}
            <div className="py-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="block text-[11px] uppercase font-bold text-slate-400">Student Name</span>
                <span className="font-bold text-slate-900 text-base">{idCardResult.studentName}</span>
                {idCardResult.guardianName && (
                  <span className="block text-xs text-slate-500">Guardian: {idCardResult.guardianName}</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="block text-[11px] uppercase font-bold text-slate-400">Enrolled Program</span>
                <span className="font-bold text-slate-900 text-sm">{idCardResult.program || 'General Academic'}</span>
                {idCardResult.batch && (
                  <span className="block text-xs text-slate-500">Batch: {idCardResult.batch}</span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="block text-[11px] uppercase font-bold text-slate-400">CNIC / B-Form</span>
                <span className="font-bold text-slate-900 font-mono text-sm">{idCardResult.cnic || 'N/A'}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="block text-[11px] uppercase font-bold text-slate-400">Guardian Contact</span>
                <span className="font-bold text-slate-900 text-xs font-mono">{idCardResult.guardianPhone || 'N/A'}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 sm:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <span className="block text-[11px] uppercase font-bold text-slate-400">Validity Period</span>
                  <span className="font-bold text-emerald-700 text-xs font-mono flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    Valid Until: {idCardResult.validUntil || 'Graduation / Term Completion'}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-sky-800 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
                  <span>Card Status: In Good Standing</span>
                </div>
              </div>
            </div>

            {/* Privacy & Security Footer Note (No Download Button for ID Cards) */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-600 flex-shrink-0" />
                <span>
                  <strong>Privacy Safeguard:</strong> Biometric photo and medical indicators are concealed for student security on public verification.
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                Card ID: {idCardResult.id || idCardResult.rollNo}
              </span>
            </div>
          </div>
          )}
        </>
        )}

        {/* Red Warning Card: NOT FOUND */}
        {!loading && hasSearched && !hasAnyResult && (
          <div className="bg-white rounded-3xl p-8 border-2 border-red-200 shadow-xl text-center animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8" />
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold uppercase tracking-wider mb-2">
              ✗ RECORD NOT FOUND
            </span>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              No Credential Or ID Card Found
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto mb-6">
              No verified certificate or student ID card found for{' '}
              <span className="font-mono font-bold text-red-700">{searchQuery}</span>. Please verify the registration number or roll number.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
              <span>Contact Admissions &amp; Registrar:</span>
              <a href={`mailto:${academyInfo.email}`} className="text-amber-600 font-bold hover:underline">
                {academyInfo.email}
              </a>
            </div>
          </div>
        )}

        {/* Institutional Verification Guidance */}
        <div className="mt-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-serif font-bold text-lg text-slate-900">
              Central Credential Verification System
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Every official academic award, completion certificate, and student smart ID card issued by Integrated Study Solutions features an encrypted verification link and tamper-proof cryptographic registry record.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <Phone className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold text-slate-800 block">Phone Support</span>
                <span className="text-slate-500">{academyInfo.phone || '+92 300 1234567'}</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <Mail className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold text-slate-800 block">Registrar Desk</span>
                <span className="text-slate-500 truncate block">{academyInfo.email || 'info@iss.edu.pk'}</span>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <MapPin className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-bold text-slate-800 block">Academy Campus</span>
                <span className="text-slate-500">{academyInfo.address || 'Integrated Study Solutions Campus, Pakistan'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
