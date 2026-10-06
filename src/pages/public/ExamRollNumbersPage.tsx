import React, { useState } from 'react';
import { 
  searchInstitutionalAdmitCards, 
  InstitutionalAdmitCard, 
  InstitutionalExam 
} from '../../services/examAdmitCardService';
import { downloadExamAdmitCardPdf } from '../../utils/examAdmitCardPdfGenerator';
import { 
  Search, 
  Ticket, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  Lock, 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  DollarSign, 
  Percent, 
  Phone, 
  MessageSquare,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  FileText
} from 'lucide-react';

export default function ExamRollNumbersPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }>>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await searchInstitutionalAdmitCards(query);
      setResults(res);
    } catch (err) {
      console.error('Error searching admit cards:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Hero Header */}
      <section className="relative py-14 bg-gradient-to-b from-[#0a1428] via-[#0d1e3d] to-[#0a1428] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
            <Ticket className="w-4 h-4 text-amber-400" />
            <span>Institutional Examination Portal</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight mb-3">
            Institutional Exam Admit Cards
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-xs sm:text-sm leading-relaxed">
            Search and download official Roll Number Slips &amp; Admit Cards for Midterms, Final Terms, and Cadet College Mock Examinations.
          </p>

          {/* Search Box */}
          <form onSubmit={handleSearch} className="mt-8 max-w-xl mx-auto">
            <div className="bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-2xl flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  required
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter Student ID, Roll No, or CNIC (e.g. ISS-2026-001)"
                  className="w-full pl-11 pr-4 py-3 bg-white/90 focus:bg-white text-slate-900 placeholder-slate-500 rounded-xl text-xs sm:text-sm outline-none font-medium shadow-inner"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl transition-all shadow-md cursor-pointer shrink-0 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search Slip'}
              </button>
            </div>
          </form>

        </div>
      </section>

      {/* Main Results Container */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        
        {loading ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center shadow-sm">
            <Loader2 className="w-8 h-8 animate-spin text-blue-900 mx-auto mb-3" />
            <p className="text-slate-600 text-sm font-semibold">Verifying student fee records &amp; attendance statistics...</p>
          </div>
        ) : searched && results.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Admit Card Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              No published institutional admit card matching "<strong className="text-slate-800">{query}</strong>" was found. Please ensure you entered the correct Student ID or CNIC, or contact the academic desk.
            </p>
          </div>
        ) : results.length > 0 ? (
          <div className="space-y-8 animate-in fade-in duration-200">
            {results.map(({ card, exam }) => {
              const isEligible = card.eligibilityStatus === 'ELIGIBLE' || card.eligibilityStatus === 'ADMIN_WAIVED';
              
              return (
                <div 
                  key={card.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden"
                >
                  
                  {/* Card Header */}
                  <div className="p-6 sm:p-8 bg-blue-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-bold uppercase tracking-wider mb-2">
                        <span>{exam.sessionTerm} ({exam.academicYear})</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
                        {exam.title}
                      </h2>
                      <p className="text-xs text-slate-300 mt-1 flex items-center gap-3">
                        <span>Reporting Time: <strong>{exam.reportingTime}</strong></span>
                        <span>•</span>
                        <span>Venue: <strong>{exam.venue}</strong></span>
                      </p>
                    </div>

                    {/* Assigned Roll Number Badge */}
                    <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 text-center shrink-0">
                      <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block">
                        Assigned Roll Number
                      </span>
                      <span className="font-mono text-lg sm:text-xl font-black text-white">
                        {card.rollNo}
                      </span>
                    </div>
                  </div>

                  {/* Student Details & Live Clearance Strip */}
                  <div className="p-6 sm:p-8 space-y-6">
                    
                    {/* Bio Data Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">Candidate Name:</span>
                        <span className="font-bold text-slate-900 text-sm">{card.studentName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Father's Name:</span>
                        <span className="font-bold text-slate-900">{card.fatherName}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Program &amp; Batch:</span>
                        <span className="font-bold text-slate-900">{card.programName} ({card.batchName})</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Student ID / Reg No:</span>
                        <span className="font-mono font-bold text-blue-900">{card.rollNo || card.studentId}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">CNIC / B-Form:</span>
                        <span className="font-mono font-bold text-slate-800">{card.cnic}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">Exam Date Span:</span>
                        <span className="font-bold text-slate-800">{exam.startDate} to {exam.endDate}</span>
                      </div>
                    </div>

                    {/* Clearance Status Banner */}
                    {isEligible ? (
                      <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2.5 text-emerald-900">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          <h4 className="font-bold text-sm">
                            Admit Card Active {card.eligibilityStatus === 'ADMIN_WAIVED' ? '(via Admin Waiver Override)' : '& Verified'}
                          </h4>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1 border-t border-emerald-200/60">
                          <div className="flex items-center gap-2">
                            <Percent className={`w-4 h-4 ${card.attendancePercentage >= exam.minAttendanceThreshold ? 'text-emerald-600' : 'text-rose-600'}`} />
                            <span className={card.attendancePercentage >= exam.minAttendanceThreshold ? 'text-emerald-800' : 'text-rose-800'}>
                              Attendance: <strong>{card.attendancePercentage}%</strong> ({card.attendancePercentage >= exam.minAttendanceThreshold ? `Verified >= ${exam.minAttendanceThreshold}%` : `Below Threshold < ${exam.minAttendanceThreshold}%`})
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className={`w-4 h-4 ${card.isFeeCleared ? 'text-emerald-600' : 'text-rose-600'}`} />
                            <span className={card.isFeeCleared ? 'text-emerald-800' : 'text-rose-800'}>
                              Fee Dues: <strong>{card.isFeeCleared ? '100% Cleared' : `PKR ${card.feeBalance.toLocaleString()} Pending`}</strong>
                            </span>
                          </div>
                        </div>

                        {card.eligibilityStatus === 'ADMIN_WAIVED' && (
                          <div className="text-xs text-blue-900 bg-blue-50 p-3 rounded-xl border border-blue-200 flex items-start gap-2">
                            <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                            <div>
                              <strong>Administrative Waiver Approved:</strong> {card.waiverReason || 'Director approved special exam clearance.'}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* STRICT LOCK WITH AUTOMATED CLEARANCE NOTICE */
                      <div className="p-6 bg-rose-50 border-2 border-rose-200 rounded-2xl space-y-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                            <Lock className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-600 bg-rose-100 px-2.5 py-0.5 rounded-full">
                              Slip Release Blocked
                            </span>
                            <h4 className="font-bold text-base text-rose-950 mt-1">
                              Admit Card Issuance On Hold
                            </h4>
                            <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                              Official examination admit card download is currently locked due to institutional clearance requirements. Please review the deficiency breakdown below:
                            </p>
                          </div>
                        </div>

                        {/* Deficiency Checklist */}
                        <div className="space-y-2.5 pt-2">
                          
                          {/* Fee Status Alert */}
                          {!card.isFeeCleared && (
                            <div className="p-3.5 bg-white rounded-xl border border-rose-200 flex items-start gap-3">
                              <DollarSign className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <div className="text-xs">
                                <strong className="text-rose-950 block">Outstanding Fee Dues (PKR {card.feeBalance.toLocaleString()})</strong>
                                <span className="text-slate-600">
                                  Tuition fee clearance is mandatory before admit cards can be printed. Please visit the <strong>Accounts Office (Charsadda Campus)</strong> to deposit your dues and obtain fee clearance slip.
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Attendance Status Alert */}
                          {!card.isAttendanceEligible && (
                            <div className="p-3.5 bg-white rounded-xl border border-rose-200 flex items-start gap-3">
                              <Percent className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <div className="text-xs">
                                <strong className="text-rose-950 block">Low Attendance Record ({card.attendancePercentage}% / Min {exam.minAttendanceThreshold}% Required)</strong>
                                <span className="text-slate-600">
                                  Your current verified attendance is {card.attendancePercentage}% ({card.totalPresentSessions} present out of {card.totalMarkedSessions} sessions). Please contact the <strong>Academic Coordinator</strong> for attendance review.
                                </span>
                              </div>
                            </div>
                          )}

                        </div>

                        {/* Clearance Helpline Strip */}
                        <div className="pt-3 border-t border-rose-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <span className="font-bold text-rose-900">
                            Clearance Desk Helpline:
                          </span>
                          <div className="flex items-center gap-2">
                            <a 
                              href="https://wa.me/923005491203" 
                              target="_blank" 
                              rel="noreferrer"
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp Accounts</span>
                            </a>
                            <a 
                              href="tel:+923005491203"
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call Campus</span>
                            </a>
                          </div>
                        </div>

                      </div>
                    )}

                    {/* Examination Datesheet Table */}
                    <div className="space-y-3">
                      <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-900" />
                        Official Examination Datesheet &amp; Hall Allocation
                      </h4>

                      <div className="border border-slate-200 rounded-2xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                            <tr>
                              <th className="p-3">#</th>
                              <th className="p-3">Subject</th>
                              <th className="p-3">Exam Date</th>
                              <th className="p-3">Paper Timings</th>
                              <th className="p-3">Room / Hall</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {exam.subjects.map((sub, idx) => (
                              <tr key={sub.id || idx} className="hover:bg-slate-50">
                                <td className="p-3 font-bold text-slate-500">{idx + 1}</td>
                                <td className="p-3 font-semibold text-slate-900">{sub.subjectName}</td>
                                <td className="p-3 text-slate-700">{sub.examDate}</td>
                                <td className="p-3 text-slate-700">{sub.startTime} - {sub.endTime}</td>
                                <td className="p-3 font-medium text-blue-950">{sub.roomNo || 'Main Hall'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Download Action */}
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="text-xs text-slate-400">
                        {isEligible ? 'Official PDF includes security QR code & signatures' : 'Download available immediately upon fee / attendance clearance'}
                      </div>

                      {isEligible ? (
                        <button
                          onClick={() => downloadExamAdmitCardPdf(card, exam)}
                          className="px-6 py-3 bg-blue-950 hover:bg-blue-900 text-white font-extrabold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer"
                        >
                          <Download className="w-4 h-4 text-amber-400" />
                          <span>Download Official Admit Card PDF</span>
                        </button>
                      ) : (
                        <button
                          disabled
                          className="px-6 py-3 bg-slate-200 text-slate-400 font-bold text-xs sm:text-sm rounded-xl cursor-not-allowed flex items-center gap-2"
                        >
                          <Lock className="w-4 h-4" />
                          <span>Slip Locked (Clearance Required)</span>
                        </button>
                      )}
                    </div>

                  </div>

                </div>
              );
            })}
          </div>
        ) : null}

      </section>

    </div>
  );
}
