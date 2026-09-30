import React, { useState } from 'react';
import { 
  Search, 
  UserCheck, 
  Award, 
  CreditCard, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  PhoneCall, 
  Sparkles, 
  ShieldCheck 
} from 'lucide-react';
import { 
  searchParentStudentRecords, 
  fetchParentDashboardDetails, 
  StudentAcademicSummary 
} from '../services/parentService';
import ScheduleMeetingModal from '../components/ScheduleMeetingModal';

export default function ParentHall() {
  const [studentName, setStudentName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [rollNo, setRollNo] = useState('');
  
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [summaryData, setSummaryData] = useState<StudentAcademicSummary | null>(null);

  const [expandResults, setExpandResults] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !guardianName.trim()) {
      setSearchError('Please provide both Student Full Name and Guardian Full Name.');
      return;
    }

    setSearching(true);
    setSearchError(null);
    setSummaryData(null);

    try {
      const student = await searchParentStudentRecords(studentName, guardianName, rollNo);
      if (!student) {
        setSearchError('No matching record found. Please check the spelling or contact the academy office for assistance.');
      } else {
        const details = await fetchParentDashboardDetails(student);
        setSummaryData(details);
      }
    } catch (err) {
      console.error('Parent Hall Search Error:', err);
      setSearchError('An error occurred while retrieving records. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const getFeeBadge = (status: string) => {
    switch (status) {
      case 'Cleared':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">Cleared</span>;
      case 'Partial':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">Partial Balance</span>;
      case 'Overdue':
        return <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">Overdue</span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 font-['Poppins',sans-serif] pb-20">
      
      {/* Top Welcome Header */}
      <div className="bg-gradient-to-b from-[#0A0E1A] via-[#0F172A] to-[#1E293B] pt-12 pb-16 px-4 sm:px-8 border-b border-slate-800 text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto space-y-4 relative z-10">
          
          {/* Logo */}
          <img 
            src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
            alt="Integrated Study Solutions Logo" 
            className="w-48 sm:w-64 h-auto mx-auto object-contain drop-shadow-md"
          />

          <h1 className="text-3xl sm:text-5xl font-serif font-extrabold text-white tracking-wide">
            Integrated Study Solutions
          </h1>

          {/* Tagline with tapered lines */}
          <div className="flex items-center justify-center gap-4 text-center mt-2">
            <div 
              className="h-2 w-16 sm:w-20 md:w-28 bg-amber-400 shrink-0" 
              style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
            ></div>
            <span className="text-amber-400 font-serif italic tracking-widest text-xl sm:text-2xl md:text-3xl drop-shadow-md">
              Fides, Veritas, Ingenium
            </span>
            <div 
              className="h-2 w-16 sm:w-20 md:w-28 bg-amber-400 shrink-0" 
              style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
            ></div>
          </div>

          <div className="pt-4 max-w-2xl mx-auto">
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed font-normal bg-slate-800/40 p-4 rounded-2xl border border-slate-700/50 backdrop-blur-sm shadow-inner">
              Welcome, Respected Parents. At ISS, we believe in a strong partnership between the academy and the home. Use the portal below to view your child's academic progress and connect with us for a one-on-one meeting.
            </p>
          </div>
        </div>
      </div>

      {/* Search Container */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-200 space-y-6">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-900 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>Parent Verification Portal</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Access Your Child's Records</h2>
            <p className="text-xs sm:text-sm text-slate-500">Please enter the details exactly as registered at the academy.</p>
          </div>

          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Student Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Muhammad Yaseen Shahid"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 bg-slate-50 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Shahid Gul"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 bg-slate-50 font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Roll Number (Optional)</label>
              <input
                type="text"
                placeholder="e.g., ISS-2026-418"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 bg-slate-50 font-medium"
              />
            </div>

            {searchError && (
              <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 font-medium">
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>{searchError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={searching}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-3.5 rounded-xl font-extrabold text-sm uppercase tracking-wider shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Search className="w-5 h-5" />
              <span>{searching ? 'Verifying Records...' : 'Search Records'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Student Record Dashboard (Displayed after successful search) */}
      {summaryData && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-12 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Header Verified Banner */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-3xl shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div>
                <span className="text-[10px] font-black bg-emerald-500 text-slate-950 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Verified Student Profile
                </span>
                <h2 className="text-2xl font-black text-white mt-1">{summaryData.student.fullName}</h2>
                <p className="text-xs text-slate-400">
                  Roll No: <span className="font-bold text-amber-400">{summaryData.student.rollNo || 'N/A'}</span> • Batch: <span className="text-slate-300">{summaryData.student.academicBatch || summaryData.student.batch || 'General'}</span>
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-md transition-all flex items-center gap-2 cursor-pointer shrink-0"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Schedule 1-on-1 Meeting</span>
            </button>
          </div>

          {/* Grid Layout: Attendance, Results, Fee */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Card A: Attendance Summary */}
            <div className="bg-white text-slate-900 p-6 rounded-3xl border border-slate-200 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-blue-600" />
                  A. Attendance Summary
                </h3>
                <span className={`text-xl font-black ${
                  summaryData.attendance.percentage >= 75 ? 'text-emerald-700' : 'text-rose-700'
                }`}>
                  {summaryData.attendance.percentage}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                <div 
                  className={`h-full transition-all duration-500 ${
                    summaryData.attendance.percentage >= 75 ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, summaryData.attendance.percentage))}%` }}
                ></div>
              </div>

              {!summaryData.attendance.isEligible && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Attendance below required 75% threshold.</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-100">
                  <span className="block font-black text-emerald-800 text-lg">{summaryData.attendance.presentDays}</span>
                  <span className="text-[10px] font-bold text-emerald-700 uppercase">Present</span>
                </div>
                <div className="p-2.5 bg-rose-50 rounded-xl border border-rose-100">
                  <span className="block font-black text-rose-800 text-lg">{summaryData.attendance.absentDays}</span>
                  <span className="text-[10px] font-bold text-rose-700 uppercase">Absent</span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-100">
                  <span className="block font-black text-amber-800 text-lg">{summaryData.attendance.lateDays}</span>
                  <span className="text-[10px] font-bold text-amber-700 uppercase">Late</span>
                </div>
              </div>
            </div>

            {/* Card B: Academic Results Summary */}
            <div className="bg-white text-slate-900 p-6 rounded-3xl border border-slate-200 shadow-xl space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  B. Academic Results Summary
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {summaryData.results.length} Recent Assessments
                </span>
              </div>

              <div className="space-y-3">
                {(expandResults ? summaryData.results : summaryData.results.slice(0, 3)).map((res, i) => (
                  <div key={res.id || i} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{res.testName}</h4>
                      <p className="text-[11px] text-slate-500">{res.subject} • Date: {res.date}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-slate-900">{res.score} / {res.totalMarks}</span>
                      <span className={`block text-[11px] font-bold ${
                        res.percentage >= 80 ? 'text-emerald-600' : res.percentage >= 60 ? 'text-blue-600' : 'text-amber-600'
                      }`}>
                        {res.percentage}% Score
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {summaryData.results.length > 3 && (
                <button
                  onClick={() => setExpandResults(!expandResults)}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1 mx-auto cursor-pointer"
                >
                  <span>{expandResults ? 'Show Less' : 'View All Results'}</span>
                  {expandResults ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              )}
            </div>

          </div>

          {/* Card C: Fee Status Summary */}
          <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-emerald-600" />
                  C. Fee Status Summary
                </h3>
                <p className="text-xs text-slate-500">Official fee ledger overview for the current academic session.</p>
              </div>
              {getFeeBadge(summaryData.fee.status)}
            </div>

            <div className="flex items-center justify-center py-6">
              {summaryData.fee.balance <= 0 ? (
                <div className="bg-emerald-100 text-emerald-800 px-6 py-3 rounded-full font-bold text-sm tracking-wide inline-flex items-center gap-2 shadow-xs border border-emerald-300">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Dues are Cleared</span>
                </div>
              ) : (
                <div className="bg-rose-100 text-rose-800 px-6 py-3 rounded-full font-bold text-sm tracking-wide inline-flex items-center gap-2 shadow-xs border border-rose-300 animate-pulse">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <span>Dues are Pending</span>
                </div>
              )}
            </div>

            <p className="text-[11px] text-slate-500 italic text-center pt-2">
              Note: For detailed fee inquiries, please contact the academy accounts office.
            </p>
          </div>

          {/* Bottom Call To Action Button */}
          <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-8 rounded-3xl border border-slate-800 text-center space-y-4 shadow-2xl">
            <h3 className="text-xl font-extrabold text-white">Need to discuss your child's progress?</h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
              Our Academic Director &amp; Principal are available for dedicated 1-on-1 counseling meetings with parents.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider shadow-xl transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <PhoneCall className="w-5 h-5" />
              <span>Schedule a 1-on-1 Meeting with the Principal</span>
            </button>
          </div>

        </div>
      )}

      {/* Schedule Meeting Modal */}
      {summaryData && (
        <ScheduleMeetingModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          guardianName={guardianName || summaryData.student.guardianName || summaryData.student.parentName || ''}
          studentName={summaryData.student.fullName || ''}
          rollNo={summaryData.student.rollNo || ''}
        />
      )}
    </div>
  );
}
