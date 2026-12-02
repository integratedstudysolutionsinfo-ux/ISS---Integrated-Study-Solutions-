import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  AlertTriangle, 
  Calendar as CalendarIcon, 
  Filter, 
  Sparkles, 
  BarChart2, 
  FileCheck 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { 
  AttendanceRecord, 
  AttendanceStats, 
  subscribeToAttendanceByStudent,
  calculateAttendanceStatsFromRecords 
} from '../../services/attendanceService';
import { fetchStudentProfile, StudentProfile } from '../../services/studentService';

export default function StudentAttendance() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<AttendanceStats>({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    leaveDays: 0,
    percentage: 100,
    isEligible: true
  });
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  // Resolve the institutional student ID, then keep attendance synchronized live.
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    async function loadStudentData() {
      if (!userData?.uid) {
        setRecords([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const student = await fetchStudentProfile(userData.uid);
        if (cancelled) return;

        if (!student) {
          setProfile(null);
          setRecords([]);
          setStats(calculateAttendanceStatsFromRecords([], selectedMonth));
          setLoading(false);
          return;
        }

        setProfile(student);
        const studentId = student.studentId || student.id || userData.uid;

        unsubscribe = subscribeToAttendanceByStudent(
          studentId,
          (liveRecords) => {
            if (cancelled) return;
            setRecords(liveRecords);
            setStats(calculateAttendanceStatsFromRecords(liveRecords, selectedMonth));
            setLoading(false);
          },
          () => {
            if (!cancelled) setLoading(false);
          }
        );
      } catch (err) {
        console.error('Error loading student attendance:', err);
        if (!cancelled) setLoading(false);
      }
    }

    loadStudentData();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [userData?.uid, selectedMonth]);

  // Months available in history for filter
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    records.forEach(r => {
      if (r.date && r.date.length >= 7) {
        months.add(r.date.substring(0, 7)); // YYYY-MM
      }
    });
    return Array.from(months).sort().reverse();
  }, [records]);

  // Filtered records by month
  const filteredRecords = useMemo(() => {
    if (selectedMonth === 'ALL') return records;
    return records.filter(r => r.date && r.date.startsWith(selectedMonth));
  }, [records, selectedMonth]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Present</span>;
      case 'absent':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300"><XCircle className="w-3.5 h-3.5 text-rose-600" /> Absent</span>;
      case 'late':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300"><Clock className="w-3.5 h-3.5 text-amber-600" /> Late</span>;
      case 'leave':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300"><AlertCircle className="w-3.5 h-3.5 text-slate-600" /> Leave</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 bg-blue-800/60 border border-blue-400/30 px-3 py-1 rounded-full text-xs font-medium text-blue-200 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Academic Performance Tracker</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">My Attendance Standing</h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Monitor your daily class attendance, track your overall percentage, and ensure compliance with the 75% exam eligibility requirement.
          </p>
        </div>
      </div>

      {/* Low Attendance Exam Eligibility Warning Banner */}
      {!stats.isEligible && (
        <div className="p-5 bg-rose-50 border-2 border-rose-500 rounded-2xl shadow-md text-rose-950 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="p-3 bg-rose-600 text-white rounded-xl shrink-0 shadow-sm">
            <AlertTriangle className="w-7 h-7 animate-bounce" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-rose-900">Exam Eligibility Warning: Attendance Below 75%</h3>
            <p className="text-xs text-rose-800 leading-relaxed">
              Your overall attendance is currently <span className="font-extrabold text-rose-950">{stats.percentage}%</span> (Required: 75%). Your exam roll number slip issue is blocked until attendance is improved or cleared by the Admin.
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Overall Percentage Card */}
        <div className={`p-5 rounded-2xl border shadow-xs flex flex-col justify-between ${
          stats.percentage >= 75 ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Overall Attendance</span>
            <BarChart2 className={`w-5 h-5 ${stats.percentage >= 75 ? 'text-emerald-600' : 'text-rose-600'}`} />
          </div>
          <div className="mt-2">
            <h2 className={`text-3xl font-black ${stats.percentage >= 75 ? 'text-emerald-800' : 'text-rose-800'}`}>
              {stats.percentage}%
            </h2>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              {stats.percentage >= 75 ? 'Eligible for Exams' : 'Action Required (<75%)'}
            </p>
          </div>
        </div>

        {/* Present Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Present</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-2">
            <h2 className="text-3xl font-black text-slate-900">{stats.presentDays}</h2>
            <p className="text-[11px] text-slate-400">Out of {stats.totalDays} total days</p>
          </div>
        </div>

        {/* Absent Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Absent</span>
            <XCircle className="w-5 h-5 text-rose-600" />
          </div>
          <div className="mt-2">
            <h2 className="text-3xl font-black text-slate-900">{stats.absentDays}</h2>
            <p className="text-[11px] text-slate-400">Unexcused absences</p>
          </div>
        </div>

        {/* Late Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Late</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2">
            <h2 className="text-3xl font-black text-slate-900">{stats.lateDays}</h2>
            <p className="text-[11px] text-slate-400">Arrived post-roll call</p>
          </div>
        </div>

        {/* Leave Days */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Leave</span>
            <AlertCircle className="w-5 h-5 text-slate-600" />
          </div>
          <div className="mt-2">
            <h2 className="text-3xl font-black text-slate-900">{stats.leaveDays}</h2>
            <p className="text-[11px] text-slate-400">Sanctioned leaves</p>
          </div>
        </div>
      </div>

      {/* Attendance History Section */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-blue-600" />
              Attendance History Table
            </h2>
            <p className="text-xs text-slate-500">Detailed record of your daily attendance entries.</p>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Months</option>
              {availableMonths.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Remarks</th>
                <th className="py-3 px-4">Marked By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRecords.map(rec => (
                <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{rec.date}</td>
                  <td className="py-3 px-4">{getStatusBadge(rec.status)}</td>
                  <td className="py-3 px-4 text-slate-600 italic">{rec.remarks || '—'}</td>
                  <td className="py-3 px-4 text-slate-500 text-[11px] capitalize">{rec.markedByRole || 'Faculty'}</td>
                </tr>
              ))}
              {filteredRecords.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    No attendance records logged for this period.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
