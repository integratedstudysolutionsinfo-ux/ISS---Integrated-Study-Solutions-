import React, { useState, useEffect, useMemo } from 'react';
import { 
  UserCheck, 
  Users, 
  BarChart3, 
  Search, 
  Calendar, 
  Save, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  Download, 
  AlertTriangle, 
  ShieldAlert, 
  History, 
  Filter, 
  Edit, 
  Sparkles,
  Check,
  RefreshCw,
  FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StudentProfile } from '../../services/studentService';
import { ProgramBatch } from '../../types';
import { 
  AttendanceStatus, 
  AttendanceRecord, 
  markIndividualAttendance, 
  markBatchAttendance, 
  fetchAttendanceHistory,
  calculateTodayAttendanceSummary,
  fetchDefaultersList,
  DefaulterStudent,
  adminOverrideAttendance,
  fetchAttendanceAuditLogs,
  AuditLogRecord,
  calculateStudentAttendanceStats
} from '../../services/attendanceService';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';

export default function AdminAttendance() {
  const { userData } = useAuth();
  const authorInfo = useMemo(() => ({
    uid: userData?.uid || 'admin-uid',
    name: userData?.displayName || 'Niaz Muhammad (Director)',
    role: 'admin' as const
  }), [userData]);

  const [activeTab, setActiveTab] = useState<'individual' | 'batch' | 'reports' | 'audit'>('individual');

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Tab 1: Individual Marking
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [indivDate, setIndivDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [indivStatus, setIndivStatus] = useState<AttendanceStatus>('present');
  const [indivRemarks, setIndivRemarks] = useState('');
  const [indivSaving, setIndivSaving] = useState(false);
  const [indivSuccess, setIndivSuccess] = useState<string | null>(null);

  // Tab 2: Batch Marking
  const [batchDate, setBatchDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [batchStatuses, setBatchStatuses] = useState<{ [studentId: string]: { status: AttendanceStatus; remarks: string } }>({});
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchSuccess, setBatchSuccess] = useState<string | null>(null);

  // Tab 3: Reports & Analytics
  const [todaySummary, setTodaySummary] = useState({
    totalMarked: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    leaveCount: 0,
    overallPercentage: 0
  });
  const [defaulters, setDefaulters] = useState<DefaulterStudent[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportStudentSearch, setReportStudentSearch] = useState('');
  const [selectedStudentStats, setSelectedStudentStats] = useState<{ student: StudentProfile; stats: any } | null>(null);

  // Override Modal
  const [overrideTarget, setOverrideTarget] = useState<AttendanceRecord | null>(null);
  const [overrideStatus, setOverrideStatus] = useState<AttendanceStatus>('present');
  const [overrideRemarks, setOverrideRemarks] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideSaving, setOverrideSaving] = useState(false);

  // Tab 4: Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Load students & batches
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const sSnap = await getDocs(collection(db, 'students'));
        const sList = sSnap.docs.map(d => ({ id: d.id, studentId: d.id, ...d.data() } as StudentProfile));
        setStudents(sList);

        const bSnap = await getDocs(collection(db, 'batches'));
        const bList = bSnap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramBatch));
        setBatches(bList);
        if (bList.length > 0) {
          setSelectedBatchId(bList[0].id || bList[0].name);
        }
      } catch (err) {
        console.error('Error loading data for admin attendance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filtered students for individual search
  const searchedStudents = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    return students.filter(s => 
      (s.fullName || '').toLowerCase().includes(q) ||
      (s.rollNo || '').toLowerCase().includes(q) ||
      (s.academicBatch || s.batch || '').toLowerCase().includes(q)
    ).slice(0, 10);
  }, [searchQuery, students]);

  // Students in selected batch
  const batchStudents = useMemo(() => {
    if (!selectedBatchId) return students;
    return students.filter(s => {
      const sBatch = (s.batchId || s.academicBatch || s.batch || '').toLowerCase();
      const selBatch = selectedBatchId.toLowerCase();
      return sBatch === selBatch || sBatch.includes(selBatch) || selBatch.includes(sBatch);
    });
  }, [students, selectedBatchId]);

  useEffect(() => {
    const initial: { [studentId: string]: { status: AttendanceStatus; remarks: string } } = {};
    batchStudents.forEach(s => {
      const sId = s.studentId || s.id || '';
      initial[sId] = { status: 'present', remarks: '' };
    });
    setBatchStatuses(initial);
  }, [batchStudents, selectedBatchId]);

  // Individual Marking submit
  const handleSaveIndividual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setIndivSaving(true);
    setIndivSuccess(null);
    try {
      await markIndividualAttendance({
        date: indivDate,
        student: selectedStudent,
        status: indivStatus,
        remarks: indivRemarks,
        author: authorInfo
      });
      setIndivSuccess(`Attendance saved for ${selectedStudent.fullName} as ${indivStatus.toUpperCase()}.`);
      setIndivRemarks('');
      setTimeout(() => setIndivSuccess(null), 4000);
    } catch (err) {
      console.error('Failed to save individual attendance:', err);
      alert('Failed to save attendance record.');
    } finally {
      setIndivSaving(false);
    }
  };

  const handleMarkAllPresent = () => {
    const updated = { ...batchStatuses };
    batchStudents.forEach(s => {
      const sId = s.studentId || s.id || '';
      updated[sId] = { status: 'present', remarks: updated[sId]?.remarks || '' };
    });
    setBatchStatuses(updated);
  };

  const handleSaveBatch = async () => {
    if (batchStudents.length === 0) {
      alert('No students found in this batch.');
      return;
    }
    setBatchSaving(true);
    setBatchSuccess(null);
    try {
      const recordsToSave = batchStudents.map(s => {
        const sId = s.studentId || s.id || '';
        const st = batchStatuses[sId] || { status: 'present', remarks: '' };
        return {
          student: s,
          status: st.status,
          remarks: st.remarks
        };
      });

      const res = await markBatchAttendance({
        batchId: selectedBatchId,
        date: batchDate,
        records: recordsToSave,
        author: authorInfo
      });

      setBatchSuccess(`Successfully saved batch attendance for ${batchStudents.length} students.`);
      setTimeout(() => setBatchSuccess(null), 5000);
    } catch (err) {
      console.error('Failed to save batch attendance:', err);
      alert('Error saving batch attendance.');
    } finally {
      setBatchSaving(false);
    }
  };

  // Load Reports & Analytics
  const loadReports = async () => {
    setReportsLoading(true);
    try {
      const summary = await calculateTodayAttendanceSummary();
      setTodaySummary(summary);

      const defs = await fetchDefaultersList(75);
      setDefaulters(defs);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setReportsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'reports') {
      loadReports();
    } else if (activeTab === 'audit') {
      loadAuditLogs();
    }
  }, [activeTab]);

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const logs = await fetchAttendanceAuditLogs();
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  // Export CSV Report
  const handleExportCSV = () => {
    if (defaulters.length === 0) {
      alert('No defaulter records to export.');
      return;
    }
    const headers = ['Student ID', 'Student Name', 'Roll No', 'Batch', 'Attendance %', 'Total Days', 'Attended Days', 'Absent Days'];
    const rows = defaulters.map(d => [
      d.studentId,
      `"${d.studentName}"`,
      d.rollNo,
      `"${d.batch}"`,
      `${d.percentage}%`,
      d.totalDays,
      d.presentDays,
      d.absentDays
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ISS_Attendance_Defaulters_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Admin Override Save
  const handleSaveOverride = async () => {
    if (!overrideTarget || !overrideReason.trim()) {
      alert('Please provide a valid reason for manual override.');
      return;
    }
    setOverrideSaving(true);
    try {
      await adminOverrideAttendance({
        docId: overrideTarget.id,
        newStatus: overrideStatus,
        remarks: overrideRemarks,
        reason: overrideReason,
        adminUser: authorInfo
      });
      alert('Attendance record successfully overridden.');
      setOverrideTarget(null);
      setOverrideReason('');
      loadReports();
    } catch (err) {
      console.error('Error in override:', err);
      alert('Failed to override record.');
    } finally {
      setOverrideSaving(false);
    }
  };

  // Search single student stats for report
  const handleInspectStudentStats = async (student: StudentProfile) => {
    const sId = student.studentId || student.id || '';
    if (!sId) return;
    const stats = await calculateStudentAttendanceStats(sId);
    setSelectedStudentStats({ student, stats });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-amber-600 via-slate-900 to-blue-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 bg-amber-500/30 border border-amber-400/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-300 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Administrator Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">Academy Attendance Command</h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Manage attendance across all programs, view real-time analytics, identify defaulters below 75%, and execute audited administrative overrides.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('individual')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'individual'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Individual Marking</span>
          <span className="bg-slate-950 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Primary</span>
        </button>

        <button
          onClick={() => setActiveTab('batch')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'batch'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Batch Marking</span>
        </button>

        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Reports &amp; Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'audit'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Audit Trail</span>
        </button>
      </div>

      {/* Tab 1: Individual Student Marking (PRIMARY METHOD) */}
      {activeTab === 'individual' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Search Column */}
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Search className="w-5 h-5 text-amber-600" />
              1. Search Student
            </h2>
            <p className="text-xs text-slate-500">
              Type student name, roll number, or batch to select.
            </p>

            <div className="relative">
              <input
                type="text"
                placeholder="Search by name, Roll No..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {searchedStudents.length === 0 && searchQuery.trim() !== '' && (
                <div className="p-4 text-center text-xs text-slate-500">
                  No student matched search criteria.
                </div>
              )}
              {searchedStudents.map(student => {
                const sId = student.studentId || student.id;
                const isSelected = selectedStudent && (selectedStudent.studentId || selectedStudent.id) === sId;
                return (
                  <div
                    key={sId}
                    onClick={() => {
                      setSelectedStudent(student);
                      setIndivSuccess(null);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected 
                        ? 'border-amber-500 bg-amber-50/80 shadow-xs' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {student.photoBase64 ? (
                        <img src={student.photoBase64} alt={student.fullName} className="w-10 h-10 rounded-full object-cover border" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-sm">
                          {(student.fullName || 'S').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{student.fullName}</h4>
                        <p className="text-xs text-slate-500">Roll No: {student.rollNo || 'N/A'} • {student.academicBatch || student.batch || 'Batch'}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-5 h-5 text-amber-600" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Mark Form Panel */}
          <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              2. Quick Attendance Marking Panel
            </h2>

            {selectedStudent ? (
              <form onSubmit={handleSaveIndividual} className="space-y-6">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                  {selectedStudent.photoBase64 ? (
                    <img src={selectedStudent.photoBase64} alt={selectedStudent.fullName} className="w-14 h-14 rounded-xl object-cover border" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xl">
                      {(selectedStudent.fullName || 'S').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-slate-900">{selectedStudent.fullName}</h3>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                      <span className="bg-slate-200 px-2.5 py-0.5 rounded-md font-semibold">Roll No: {selectedStudent.rollNo || 'N/A'}</span>
                      <span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-md font-semibold">Batch: {selectedStudent.academicBatch || selectedStudent.batch || 'General'}</span>
                      <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-md font-semibold">Program: {selectedStudent.enrolledProgram || 'Coaching'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Attendance Date</label>
                  <div className="relative max-w-xs">
                    <input
                      type="date"
                      value={indivDate}
                      onChange={(e) => setIndivDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      required
                    />
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">Select Status</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => setIndivStatus('present')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 font-bold text-xs transition-all cursor-pointer ${
                        indivStatus === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-300'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Present</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIndivStatus('absent')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 font-bold text-xs transition-all cursor-pointer ${
                        indivStatus === 'absent'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-300'
                          : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                      }`}
                    >
                      <XCircle className="w-5 h-5" />
                      <span>Absent</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIndivStatus('late')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 font-bold text-xs transition-all cursor-pointer ${
                        indivStatus === 'late'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-md ring-2 ring-amber-300'
                          : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <Clock className="w-5 h-5" />
                      <span>Late</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIndivStatus('leave')}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 font-bold text-xs transition-all cursor-pointer ${
                        indivStatus === 'leave'
                          ? 'bg-slate-700 text-white border-slate-700 shadow-md ring-2 ring-slate-400'
                          : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      <AlertCircle className="w-5 h-5" />
                      <span>Leave</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Remarks (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Approved leave request, Medical cert presented..."
                    value={indivRemarks}
                    onChange={(e) => setIndivRemarks(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                {indivSuccess && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{indivSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={indivSaving}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{indivSaving ? 'Saving Record...' : 'Save Attendance Record'}</span>
                </button>
              </form>
            ) : (
              <div className="py-16 text-center space-y-3 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <Search className="w-10 h-10 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-700">No Student Selected</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Use the search panel on the left to select a student by name or roll number.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Batch Marking */}
      {activeTab === 'batch' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Admin Batch Attendance Marking</h2>
              <p className="text-xs text-slate-500">Select any batch to mark attendance for all enrolled students.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Select Batch</label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {batches.map(b => (
                    <option key={b.id} value={b.id || b.name}>{b.name}</option>
                  ))}
                  {batches.length === 0 && <option value="General">General Academic Batch</option>}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Date</label>
                <input
                  type="date"
                  value={batchDate}
                  onChange={(e) => setBatchDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="mt-4 md:mt-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark All Present</span>
              </button>
            </div>
          </div>

          {batchSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{batchSuccess}</span>
            </div>
          )}

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Student Info</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4 text-center">Status Toggle</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {batchStudents.map((student, idx) => {
                  const sId = student.studentId || student.id || '';
                  const current = batchStatuses[sId] || { status: 'present', remarks: '' };

                  return (
                    <tr key={sId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {student.photoBase64 ? (
                            <img src={student.photoBase64} alt={student.fullName} className="w-8 h-8 rounded-full object-cover border" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-xs">
                              {(student.fullName || 'S').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="font-bold text-slate-900">{student.fullName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{student.rollNo || 'N/A'}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setBatchStatuses(prev => ({ ...prev, [sId]: { ...current, status: 'present' } }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              current.status === 'present'
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => setBatchStatuses(prev => ({ ...prev, [sId]: { ...current, status: 'absent' } }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              current.status === 'absent'
                                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            onClick={() => setBatchStatuses(prev => ({ ...prev, [sId]: { ...current, status: 'late' } }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              current.status === 'late'
                                ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            Late
                          </button>
                          <button
                            type="button"
                            onClick={() => setBatchStatuses(prev => ({ ...prev, [sId]: { ...current, status: 'leave' } }))}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                              current.status === 'leave'
                                ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            Leave
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          placeholder="Optional remark..."
                          value={current.remarks}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBatchStatuses(prev => ({ ...prev, [sId]: { ...current, remarks: val } }));
                          }}
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </td>
                    </tr>
                  );
                })}
                {batchStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No students found in this batch.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveBatch}
              disabled={batchSaving || batchStudents.length === 0}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{batchSaving ? 'Saving Batch Attendance...' : 'Save Batch Attendance'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Reports & Analytics */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Today's Present %</p>
                <h3 className="text-2xl font-black text-slate-900">{todaySummary.overallPercentage}%</h3>
                <p className="text-[11px] text-slate-400">{todaySummary.presentCount} present today</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-rose-100 text-rose-700 rounded-xl">
                <XCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Total Absent Today</p>
                <h3 className="text-2xl font-black text-slate-900">{todaySummary.absentCount}</h3>
                <p className="text-[11px] text-slate-400">Notified in app</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Late Arrivals Today</p>
                <h3 className="text-2xl font-black text-slate-900">{todaySummary.lateCount}</h3>
                <p className="text-[11px] text-slate-400">{todaySummary.leaveCount} on leave</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-red-100 text-red-700 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase">Defaulters (&lt; 75%)</p>
                <h3 className="text-2xl font-black text-rose-700">{defaulters.length}</h3>
                <p className="text-[11px] text-slate-400">Blocked from exam hall</p>
              </div>
            </div>
          </div>

          {/* Defaulters Section */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  Attendance Defaulters (&lt; 75% Threshold)
                </h2>
                <p className="text-xs text-slate-500">Students with attendance below 75% are automatically restricted from exam roll numbers.</p>
              </div>

              <button
                onClick={handleExportCSV}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Defaulters CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-rose-50 border-b border-rose-100 font-bold text-rose-900 uppercase">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Roll No</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4">Attendance %</th>
                    <th className="py-3 px-4">Total Days</th>
                    <th className="py-3 px-4">Attended</th>
                    <th className="py-3 px-4">Absent</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {defaulters.map(def => (
                    <tr key={def.studentId} className="hover:bg-rose-50/40 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{def.studentName}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{def.rollNo}</td>
                      <td className="py-3 px-4 text-slate-600">{def.batch}</td>
                      <td className="py-3 px-4 font-black text-rose-700 text-sm">{def.percentage}%</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{def.totalDays}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">{def.presentDays}</td>
                      <td className="py-3 px-4 font-semibold text-rose-700">{def.absentDays}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">
                          Exam Blocked
                        </span>
                      </td>
                    </tr>
                  ))}
                  {defaulters.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-emerald-700 font-medium">
                        🎉 Great news! No students are currently below the 75% attendance threshold.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Audit Trail */}
      {activeTab === 'audit' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-blue-600" />
                Attendance Security &amp; Audit Trail Logs
              </h2>
              <p className="text-xs text-slate-500">Exhaustive record of all attendance entries, batch saves, and manual admin overrides.</p>
            </div>

            <button
              onClick={loadAuditLogs}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${auditLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Change Date &amp; Time</th>
                  <th className="py-3.5 px-4">Student Name &amp; Roll No</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4 text-center">Previous Status</th>
                  <th className="py-3.5 px-4 text-center">New Status</th>
                  <th className="py-3.5 px-4">Changed By</th>
                  <th className="py-3.5 px-4">Remarks / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log, idx) => {
                  const details = log.details || {};
                  const dateFriendly = details.date ? (
                    (() => {
                      const parts = details.date.split('-');
                      if (parts.length !== 3) return details.date;
                      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                      return `${parseInt(parts[2], 10)} ${months[parseInt(parts[1], 10) - 1] || parts[1]} ${parts[0]}`;
                    })()
                  ) : '';

                  const getStatusLabel = (statusStr: string) => {
                    if (!statusStr) return <span className="text-slate-400 font-medium">-</span>;
                    const statusVal = statusStr.toLowerCase();
                    if (statusVal === 'present') {
                      return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">Present</span>;
                    }
                    if (statusVal === 'absent') {
                      return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200">Absent</span>;
                    }
                    if (statusVal === 'late') {
                      return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">Late</span>;
                    }
                    if (statusVal === 'leave') {
                      return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-800 border border-slate-200">Leave</span>;
                    }
                    return <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-50 text-slate-600 border border-slate-200 uppercase">{statusStr}</span>;
                  };

                  let actionLabel = 'Manual Entry';
                  let actionClass = 'bg-blue-50 text-blue-700 border-blue-200';
                  if (log.action === 'ATTENDANCE_UPDATED') {
                    actionLabel = 'Status Override';
                    actionClass = 'bg-indigo-50 text-indigo-700 border-indigo-200';
                  } else if (log.action === 'ADMIN_ATTENDANCE_OVERRIDE') {
                    actionLabel = 'Admin Override';
                    actionClass = 'bg-amber-50 text-amber-700 border-amber-200';
                  }

                  return (
                    <tr key={log.id || idx} className="hover:bg-slate-50 even:bg-slate-50/40 transition-colors">
                      <td className="py-3 px-4 text-slate-500 font-medium whitespace-nowrap">
                        {log.timestamp?.seconds ? (
                          new Date(log.timestamp.seconds * 1000).toLocaleString('en-US', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true
                          })
                        ) : 'Just now'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900">{details.studentName || 'Unknown Student'}</span>
                          <span className="text-[10px] text-slate-500 font-semibold">Roll: {details.studentRollNo || 'N/A'} {dateFriendly && `• Date: ${dateFriendly}`}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold border rounded-md uppercase ${actionClass}`}>
                          {actionLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusLabel(details.previousStatus || details.oldStatus || '')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusLabel(details.status || details.newStatus || '')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900">{log.performedByName || 'Admin'}</span>
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 font-extrabold">{log.performedByRole}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium max-w-xs truncate" title={details.remarks || details.overrideReason || ''}>
                        {details.remarks || details.overrideReason || <span className="text-slate-400">-</span>}
                      </td>
                    </tr>
                  );
                })}
                {auditLogs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 font-medium font-sans">
                      No attendance changes have been logged yet. Audit trails will appear here once attendance is modified.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
