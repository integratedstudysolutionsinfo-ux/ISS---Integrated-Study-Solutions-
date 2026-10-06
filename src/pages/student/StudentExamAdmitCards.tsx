import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchStudentPortalAdmitCards, 
  InstitutionalAdmitCard, 
  InstitutionalExam 
} from '../../services/examAdmitCardService';
import { downloadExamAdmitCardPdf } from '../../utils/examAdmitCardPdfGenerator';
import { 
  Ticket, 
  Download, 
  CheckCircle2, 
  Lock, 
  Calendar, 
  Clock, 
  MapPin, 
  Percent, 
  DollarSign, 
  AlertCircle, 
  Loader2,
  FileText,
  MessageSquare,
  Phone
} from 'lucide-react';

export default function StudentExamAdmitCards() {
  const { userData } = useAuth();
  const [admitCards, setAdmitCards] = useState<Array<{ card: InstitutionalAdmitCard; exam: InstitutionalExam }>>([]);
  const [loading, setLoading] = useState(true);

  const studentIdentifier = (userData as any)?.studentId || (userData as any)?.rollNo || (userData as any)?.cnic || userData?.displayName || '';

  useEffect(() => {
    loadAdmitCards();
  }, [studentIdentifier]);

  const loadAdmitCards = async () => {
    try {
      setLoading(true);
      if (studentIdentifier) {
        const res = await fetchStudentPortalAdmitCards(studentIdentifier);
        setAdmitCards(res);
      }
    } catch (err) {
      console.error('Error loading student admit cards:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 text-blue-900 text-xs font-bold uppercase tracking-wider mb-1">
          <Ticket className="w-4 h-4 text-amber-500" />
          <span>Student Examination Portal</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          My Exam Admit Cards &amp; Roll Numbers
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          View your upcoming institutional examination schedules, verify fee and attendance clearance, and download official Admit Cards.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2 border border-slate-200 shadow-xs">
          <Loader2 className="w-5 h-5 animate-spin text-blue-900" />
          <span>Retrieving your examination records &amp; clearance status...</span>
        </div>
      ) : admitCards.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 text-xs border border-slate-200 shadow-xs space-y-3">
          <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No Active Exam Admit Cards</h3>
          <p className="text-slate-400 max-w-md mx-auto">
            There are currently no active institutional examination roll number slips published for your student profile ({studentIdentifier || 'Student'}).
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {admitCards.map(({ card, exam }) => {
            const isEligible = card.eligibilityStatus === 'ELIGIBLE' || card.eligibilityStatus === 'ADMIN_WAIVED';

            return (
              <div key={card.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                
                {/* Header Strip */}
                <div className="p-6 bg-blue-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 bg-amber-400/20 px-2.5 py-0.5 rounded-full">
                      {exam.sessionTerm} • {exam.academicYear}
                    </span>
                    <h2 className="text-xl font-serif font-bold text-white mt-1.5">
                      {exam.title}
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Venue: {exam.venue} • Reporting: {exam.reportingTime}
                    </p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/20 text-center shrink-0">
                    <span className="text-[10px] font-bold uppercase text-amber-400 tracking-wider block">
                      Assigned Roll No
                    </span>
                    <span className="font-mono text-lg font-black text-white">
                      {card.rollNo}
                    </span>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  
                  {/* Clearance Box */}
                  {isEligible ? (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-emerald-950 space-y-1">
                          <strong className="block">Admit Card Active {card.eligibilityStatus === 'ADMIN_WAIVED' ? '(via Admin Waiver Override)' : '& Verified'}</strong>
                          <div className="text-emerald-900 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            <span>Attendance: <strong>{card.attendancePercentage}%</strong> ({card.attendancePercentage >= exam.minAttendanceThreshold ? 'Verified' : `Below ${exam.minAttendanceThreshold}%`})</span>
                            <span>Fee Dues: <strong>{card.isFeeCleared ? 'Cleared' : `PKR ${card.feeBalance.toLocaleString()} Pending`}</strong></span>
                          </div>
                          {card.eligibilityStatus === 'ADMIN_WAIVED' && (
                            <div className="mt-1.5 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-900">
                              <strong>Administrative Waiver Approved:</strong> {card.waiverReason}
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => downloadExamAdmitCardPdf(card, exam)}
                        className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer shrink-0"
                      >
                        <Download className="w-4 h-4 text-amber-400" />
                        <span>Download Admit Card PDF</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl space-y-3">
                      <div className="flex items-start gap-3">
                        <Lock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <strong className="text-rose-950 text-sm block">Admit Card Release Locked</strong>
                          <p className="text-rose-800 mt-1 leading-relaxed">
                            Your examination admit card download is currently on hold. Please clear the following institutional requirements:
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        {!card.isFeeCleared && (
                          <div className="p-3 bg-white rounded-xl border border-rose-200 text-rose-900">
                            <strong>Overdue Fees:</strong> PKR {card.feeBalance.toLocaleString()} pending. Please deposit dues at the Accounts Desk.
                          </div>
                        )}
                        {!card.isAttendanceEligible && (
                          <div className="p-3 bg-white rounded-xl border border-rose-200 text-rose-900">
                            <strong>Low Attendance:</strong> {card.attendancePercentage}% (Min {exam.minAttendanceThreshold}% required).
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-rose-200/80 text-xs">
                        <span className="text-slate-500">Need assistance?</span>
                        <a 
                          href="https://wa.me/923005491203" 
                          target="_blank" 
                          rel="noreferrer"
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg flex items-center gap-1 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Contact Accounts Desk</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Datesheet */}
                  <div className="space-y-2">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">
                      Examination Datesheet
                    </h3>
                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                          <tr>
                            <th className="p-3">#</th>
                            <th className="p-3">Subject</th>
                            <th className="p-3">Date</th>
                            <th className="p-3">Timings</th>
                            <th className="p-3">Room / Hall</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {exam.subjects.map((sub, idx) => (
                            <tr key={sub.id || idx}>
                              <td className="p-3 font-bold text-slate-400">{idx + 1}</td>
                              <td className="p-3 font-semibold text-slate-900">{sub.subjectName}</td>
                              <td className="p-3 text-slate-700">{sub.examDate}</td>
                              <td className="p-3 text-slate-700">{sub.startTime} - {sub.endTime}</td>
                              <td className="p-3 font-bold text-blue-950">{sub.roomNo || 'Main Hall'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
