import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Users, BookOpen, UserCheck, HelpCircle, UserPlus, ArrowRight, 
  ShieldCheck, TrendingUp, DollarSign, Loader2, Calendar, Layers, Image as ImageIcon 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const [studentsCount, setStudentsCount] = useState(0);
  const [programsCount, setProgramsCount] = useState(0);
  const [facultyCount, setFacultyCount] = useState(0);
  const [admissionsCount, setAdmissionsCount] = useState(0);
  const [inquiriesCount, setInquiriesCount] = useState(0);
  const [batchesCount, setBatchesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Real-time snapshot listeners for summary metric counters using db from '../../firebase'
    const unsubStudents = onSnapshot(
      collection(db, 'students'), 
      (snapshot) => {
        setStudentsCount(snapshot.size);
        setLoading(false);
      },
      (err) => {
        console.warn("Dashboard students listener error:", err);
        setLoading(false);
      }
    );

    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snapshot) => {
        setProgramsCount(snapshot.size);
      },
      (err) => console.warn("Dashboard programs listener error:", err)
    );

    const unsubBatches = onSnapshot(
      collection(db, 'batches'), 
      (snapshot) => {
        setBatchesCount(snapshot.size);
      },
      (err) => console.warn("Dashboard batches listener error:", err)
    );

    const unsubFaculty = onSnapshot(
      collection(db, 'faculty'), 
      (snapshot) => {
        setFacultyCount(snapshot.size);
      },
      (err) => console.warn("Dashboard faculty listener error:", err)
    );

    const unsubAdmissions = onSnapshot(
      collection(db, 'admission_applications'), 
      (snapshot) => {
        const pending = snapshot.docs.filter(d => {
          const status = String(d.data().status || 'pending').toLowerCase();
          return status === 'pending';
        }).length;
        setAdmissionsCount(pending);
      },
      (err) => console.warn("Dashboard admissions listener error:", err)
    );

    const unsubInquiries = onSnapshot(
      collection(db, 'inquiries'), 
      (snapshot) => {
        const pending = snapshot.docs.filter(d => {
          const status = String(d.data().status || 'pending').toLowerCase();
          return status === 'pending';
        }).length;
        setInquiriesCount(pending);
      },
      (err) => console.warn("Dashboard inquiries listener error:", err)
    );

    return () => {
      unsubStudents();
      unsubPrograms();
      unsubBatches();
      unsubFaculty();
      unsubAdmissions();
      unsubInquiries();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 bg-amber-500/20 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-semibold text-amber-400">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Admin Executive Portal</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold">
            Integrated Study Solutions Command Center
          </h1>
          <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
            Fides, Veritas, Ingenium. Live centralized management for coaching programs, batch allocations, student records, faculty rosters, fee ledgers, and public media.
          </p>
        </div>
      </div>

      {/* Real-time Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <div onClick={() => navigate('/admin/students')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center group-hover:bg-blue-900 group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Real-Time</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Students</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{studentsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/programs')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-slate-900 transition-colors">
              <BookOpen className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Programs</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Coaching Programs</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{programsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/programs')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Calendar className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Active</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Batches</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{batchesCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/faculty')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <UserCheck className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">Faculty</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mentors &amp; Staff</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{facultyCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/admissions')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <UserPlus className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Pending</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">New Admissions</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{admissionsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/inquiries')} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <HelpCircle className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">Action Req</span>
          </div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Helpdesk Tickets</p>
          <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{inquiriesCount}</h3>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <div 
          onClick={() => navigate('/admin/programs')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-50 text-blue-900 rounded-2xl group-hover:bg-blue-900 group-hover:text-white transition-colors">
              <BookOpen className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-blue-900 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="font-serif font-bold text-slate-900 text-lg">Manage Programs &amp; Batches</h3>
          <p className="text-xs text-slate-500 mt-1">Configure academic programs, curriculum timelines, and batch schedules.</p>
        </div>

        <div 
          onClick={() => navigate('/admin/students')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="font-serif font-bold text-slate-900 text-lg">Student Roster &amp; Portals</h3>
          <p className="text-xs text-slate-500 mt-1">Review student profiles, roll numbers, academic statuses, and login keys.</p>
        </div>

        <div 
          onClick={() => navigate('/admin/tests')}
          className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="font-serif font-bold text-slate-900 text-lg">Computer-Based Tests</h3>
          <p className="text-xs text-slate-500 mt-1">Schedule CBT exams, monitor live results, and audit analytics.</p>
        </div>
      </div>
    </div>
  );
}
