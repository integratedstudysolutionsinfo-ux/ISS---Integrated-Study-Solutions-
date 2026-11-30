import React, { useState, useEffect, useMemo } from 'react';
import { 
  UserCheck, 
  Users, 
  History, 
  Search, 
  Calendar, 
  Save, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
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
  fetchAttendanceHistory 
} from '../../services/attendanceService';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';

export default function TeacherAttendance() {
  const { userData } = useAuth();
  const authorInfo = useMemo(() => ({
    uid: userData?.uid || 'teacher-uid',
    name: userData?.displayName || 'Faculty Mentor',
    role: 'teacher' as const
  }), [userData]);

  const [activeTab, setActiveTab] = useState<'individual' | 'batch' | 'history'>('individual');
  
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loading, setLoading] = useState(true);

  // Individual Marking State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [indivDate, setIndivDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [indivStatus, setIndivStatus] = useState<AttendanceStatus>('present');
  const [indivRemarks, setIndivRemarks] = useState('');
  const [indivSaving, setIndivSaving] = useState(false);
  const [indivSuccess, setIndivSuccess] = useState<string | null>(null);

  // Batch Marking State
  const [batchDate, setBatchDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [batchStatuses, setBatchStatuses] = useState<{ [studentId: string]: { status: AttendanceStatus; remarks: string } }>({});
  const [batchSaving, setBatchSaving] = useState(false);
  const [batchSuccess, setBatchSuccess] = useState<string | null>(null);
  const [overwriteModal, setOverwriteModal] = useState<{ show: boolean; count: number } | null>(null);

  // History State
  const [historyRecords, setHistoryRecords] = useState<AttendanceRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilterDate, setHistoryFilterDate] = useState<string>('');
  const [historyFilterBatch, setHistoryFilterBatch] = useState<string>('ALL');
  const [historySearch, setHistorySearch] = useState<string>('');
  
  // Edit History Record
  const [editRecord, setEditRecord] = useState<AttendanceRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('present');
  const [editRemarks, setEditRemarks] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  // Load students and batches
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const assignedCourseIds = userData?.assignedCourseIds || [];
        const sSnap = assignedCourseIds.length
          ? await getDocs(query(collection(db, 'students'), where('courseIds', 'array-contains-any', assignedCourseIds.slice(0, 30))))
          : null;
        const sList = sSnap ? sSnap.docs.map(d => ({ id: d.id, studentId: d.id, ...d.data() } as StudentProfile)) : [];
        setStudents(sList);

        const bSnap = await getDocs(collection(db, 'batches'));
        const bList = bSnap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramBatch));
        setBatches(bList);
        if (bList.length > 0) {
          setSelectedBatchId(bList[0].id || bList[0].name);
        }
      } catch (err) {
        console.error('Error loading data for attendance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [userData]);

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

  // Students in selected batch for batch marking
  const batchStudents = useMemo(() => {
    if (!selectedBatchId) return students;
    return students.filter(s => {
      const sBatch = (s.batchId || s.academicBatch || s.batch || '').toLowerCase();
      const selBatch = selectedBatchId.toLowerCase();
      return sBatch === selBatch || sBatch.includes(selBatch) || selBatch.includes(sBatch);
    });
  }, [students, selectedBatchId]);

  // Initialize batch statuses when batchStudents changes
  useEffect(() => {
    const initial: { [studentId: string]: { status: AttendanceStatus; remarks: string } } = {};
    batchStudents.forEach(s => {
      const sId = s.studentId || s.id || '';
      initial[sId] = { status: 'present', remarks: '' };
    });
    setBatchStatuses(initial);
  }, [batchStudents, selectedBatchId]);

  // Handle individual marking submit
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
      setIndivSuccess(`Attendance saved successfully for ${selectedStudent.fullName} as ${indivStatus.toUpperCase()}.`);
      setIndivRemarks('');
      setTimeout(() => setIndivSuccess(null), 4000);
    } catch (err) {
      console.error('Failed to save individual attendance:', err);
      alert('Failed to save attendance record. Please try again.');
    } finally {
      setIndivSaving(false);
    }
  };

  // Mark All Present in Batch
  const handleMarkAllPresent = () => {
    const updated = { ...batchStatuses };
    batchStudents.forEach(s => {
      const sId = s.studentId || s.id || '';
      updated[sId] = { status: 'present', remarks: updated[sId]?.remarks || '' };
    });
    setBatchStatuses(updated);
  };

  // Handle batch marking submit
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

      setBatchSuccess(`Successfully marked attendance for ${batchStudents.length} students (${res.updatedCount} new, ${res.overwrittenCount} updated).`);
      setTimeout(() => setBatchSuccess(null), 5000);
    } catch (err) {
      console.error('Failed to save batch attendance:', err);
      alert('Error saving batch attendance.');
    } finally {
      setBatchSaving(false);
    }
  };

  // Load history records
  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const records = await fetchAttendanceHistory({
        date: historyFilterDate || undefined,
        batchId: historyFilterBatch !== 'ALL' ? historyFilterBatch : undefined,
        markedBy: userData?.uid,
      });
      setHistoryRecords(records);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory();
    }
  }, [activeTab, historyFilterDate, historyFilterBatch]);

  // Filtered history
  const filteredHistory = useMemo(() => {
    if (!historySearch.trim()) return historyRecords;
    const q = historySearch.toLowerCase();
    return historyRecords.filter(r => 
      (r.studentName || '').toLowerCase().includes(q) ||
      (r.rollNo || '').toLowerCase().includes(q) ||
      (r.date || '').includes(q) ||
      (r.remarks || '').toLowerCase().includes(q)
    );
  }, [historyRecords, historySearch]);

  // Save edit history record
  const handleSaveEditHistory = async () => {
    if (!editRecord) return;
    setEditSaving(true);
    try {
      const s = students.find(st => (st.studentId || st.id) === editRecord.studentId);
      if (s) {
        await markIndividualAttendance({
          date: editRecord.date,
          student: s,
          status: editStatus,
          remarks: editRemarks,
          author: authorInfo
        });
      }
      setEditRecord(null);
      loadHistory();
    } catch (err) {
      console.error('Failed to edit record:', err);
      alert('Error updating attendance record.');
    } finally {
      setEditSaving(false);
    }
  };

  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case 'present':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Present</span>;
      case 'absent':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300"><XCircle className="w-3.5 h-3.5 text-rose-600" /> Absent</span>;
      case 'late':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300"><Clock className="w-3.5 h-3.5 text-amber-600" /> Late</span>;
      case 'leave':
        return <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-300"><AlertCircle className="w-3.5 h-3.5 text-slate-600" /> Leave</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 bg-blue-800/60 border border-blue-400/30 px-3 py-1 rounded-full text-xs font-medium text-blue-200 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Faculty Attendance Management</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">Student Attendance Portal</h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Mark daily attendance for individual students or entire batches, review past logs, and automatically enforce the 75% exam eligibility threshold.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('individual')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'individual'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Individual Marking</span>
          <span className="bg-amber-400 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Primary</span>
        </button>

        <button
          onClick={() => setActiveTab('batch')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'batch'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Batch Marking</span>
          <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Quick</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Attendance History &amp; Logs</span>
        </button>
      </div>

      {/* Tab 1: Individual Student Marking (PRIMARY METHOD) */}
      {activeTab === 'individual' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Search Column */}
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-600" />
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
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>

            {/* Results Dropdown / List */}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {searchedStudents.length === 0 && searchQuery.trim() !== '' && (
                <div className="p-4 text-center text-xs text-slate-500">
                  No matching student found.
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
                        ? 'border-blue-500 bg-blue-50/80 shadow-xs' 
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {student.photoBase64 ? (
                        <img src={student.photoBase64} alt={student.fullName} className="w-10 h-10 rounded-full object-cover border" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                          {(student.fullName || 'S').charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{student.fullName}</h4>
                        <p className="text-xs text-slate-500">Roll No: {student.rollNo || 'N/A'} • {student.academicBatch || student.batch || 'Batch'}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-5 h-5 text-blue-600" />}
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
                {/* Student Highlight Banner */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                  {selectedStudent.photoBase64 ? (
                    <img src={selectedStudent.photoBase64} alt={selectedStudent.fullName} className="w-14 h-14 rounded-xl object-cover border" />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center text-xl">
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

                {/* Date Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Attendance Date</label>
                  <div className="relative max-w-xs">
                    <input
                      type="date"
                      value={indivDate}
                      onChange={(e) => setIndivDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  </div>
                </div>

                {/* Status Options */}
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

                {/* Remarks Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Remarks (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Arrived 20 mins late due to transport, Medical leave doc submitted..."
                    value={indivRemarks}
                    onChange={(e) => setIndivRemarks(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
                  Use the search panel on the left to select a student by name or roll number to mark individual attendance.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Batch Marking (SECONDARY METHOD) */}
      {activeTab === 'batch' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Batch Attendance Marking</h2>
              <p className="text-xs text-slate-500">Quickly mark attendance for all enrolled students in a batch at once.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Select Batch</label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

          {/* Student Batch Table */}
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
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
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
                          className="w-full px-2.5 py-1 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </td>
                    </tr>
                  );
                })}
                {batchStudents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No students found in this batch. Select a different batch above.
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
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{batchSaving ? 'Saving Batch Attendance...' : 'Save Batch Attendance'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: History View */}
      {activeTab === 'history' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Attendance History &amp; Logs</h2>
              <p className="text-xs text-slate-500">Filter and view past attendance records marked across batches.</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Filter Date</label>
                <input
                  type="date"
                  value={historyFilterDate}
                  onChange={(e) => setHistoryFilterDate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Filter Batch</label>
                <select
                  value={historyFilterBatch}
                  onChange={(e) => setHistoryFilterBatch(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50"
                >
                  <option value="ALL">All Batches</option>
                  {batches.map(b => (
                    <option key={b.id} value={b.id || b.name}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4">
                <button
                  onClick={loadHistory}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                  title="Refresh History"
                >
                  <RefreshCw className={`w-4 h-4 ${historyLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          <div className="relative max-w-sm">
            <input
              type="text"
              placeholder="Search history by student or roll no..."
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Remarks</th>
                  <th className="py-3 px-4">Marked By</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredHistory.map(rec => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{rec.date}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{rec.studentName}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{rec.rollNo}</td>
                    <td className="py-3 px-4 text-slate-600">{rec.batchId}</td>
                    <td className="py-3 px-4">{getStatusBadge(rec.status)}</td>
                    <td className="py-3 px-4 text-slate-600 italic">{rec.remarks || '—'}</td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">{rec.markedByName || 'Faculty'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => {
                          setEditRecord(rec);
                          setEditStatus(rec.status);
                          setEditRemarks(rec.remarks || '');
                        }}
                        className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition-colors cursor-pointer"
                        title="Edit Record"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      No attendance records found for the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Record Modal */}
      {editRecord && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Edit Attendance Record</h3>
            <p className="text-xs text-slate-500">
              Editing record for <span className="font-bold text-slate-900">{editRecord.studentName}</span> on <span className="font-bold">{editRecord.date}</span>.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <div className="grid grid-cols-2 gap-2">
                {(['present', 'absent', 'late', 'leave'] as AttendanceStatus[]).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEditStatus(st)}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs capitalize cursor-pointer ${
                      editStatus === st ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Remarks</label>
              <input
                type="text"
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditRecord(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEditHistory}
                disabled={editSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer disabled:opacity-50"
              >
                {editSaving ? 'Saving...' : 'Update Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
