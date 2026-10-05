import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Users, BookOpen, UserCheck, HelpCircle, UserPlus, ArrowRight, 
  ShieldCheck, TrendingUp, DollarSign, Loader2, Calendar, Layers, Image as ImageIcon,
  Mail, Send, Sparkles, CheckCircle2, AlertCircle, X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const [studentsCount, setStudentsCount] = useState(0);
  const [programsCount, setProgramsCount] = useState(0);
  const [facultyCount, setFacultyCount] = useState(0);
  const [admissionsCount, setAdmissionsCount] = useState(0);
  const [inquiriesCount, setInquiriesCount] = useState(0);
  const [batchesCount, setBatchesCount] = useState(0);
  const [subscribersCount, setSubscribersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Newsletter Dispatch State
  const [isNewsletterModalOpen, setIsNewsletterModalOpen] = useState(false);
  const [sendingNewsletter, setSendingNewsletter] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [newsletterTitle, setNewsletterTitle] = useState('INTEGRATED STUDY SOLUTIONS (ISS) — Monthly Gazette');
  const [updatesText, setUpdatesText] = useState('• MDCAT and Cadet College examination prep modules updated\n• High-Scorers recognition ceremony scheduled\n• 4-Volume study kits handed over to enrolled batches');
  const [eventsText, setEventsText] = useState('• Sunday Grand Mock Exam (09:00 AM - 12:30 PM)\n• Doubt Clearing Masterclass (Wednesday 04:00 PM)\n• Parent Academic Review Session (Last Saturday)');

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

    const unsubSubscribers = onSnapshot(
      collection(db, 'subscribers'),
      (snapshot) => {
        setSubscribersCount(snapshot.size);
      },
      (err) => console.warn("Dashboard subscribers listener error:", err)
    );

    return () => {
      unsubStudents();
      unsubPrograms();
      unsubBatches();
      unsubFaculty();
      unsubAdmissions();
      unsubInquiries();
      unsubSubscribers();
    };
  }, []);

  const handleSendNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingNewsletter(true);
    setDispatchStatus(null);

    try {
      const updates = updatesText.split('\n').map(l => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
      const events = eventsText.split('\n').map(l => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);

      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customTitle: newsletterTitle,
          updates,
          events,
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchStatus({
          type: 'success',
          message: data.message || 'Newsletter successfully generated and emailed to all subscribers with PDF attachment!'
        });
      } else {
        setDispatchStatus({
          type: 'error',
          message: data.message || 'Failed to dispatch newsletter.'
        });
      }
    } catch (err: any) {
      setDispatchStatus({
        type: 'error',
        message: err.message || 'Network error occurred while connecting to newsletter server.'
      });
    } finally {
      setSendingNewsletter(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-slate-400 gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
        <p className="text-sm font-medium">Loading administrative dashboard metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-['Poppins',sans-serif]">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg border border-blue-800/40">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl">
          <span className="text-amber-400 text-xs font-bold uppercase tracking-wider mb-2 block">
            Executive Command &amp; Analytics
          </span>
          <h1 className="text-3xl font-extrabold font-serif tracking-tight">
            Integrated Study Solutions Management
          </h1>
          <p className="text-blue-200 text-xs sm:text-sm mt-2 leading-relaxed">
            Live overview of registered students, active coaching programs, admissions pipeline, fee vouchers, and monthly automated newsletters.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div onClick={() => navigate('/admin/students')} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center group-hover:bg-blue-900 group-hover:text-white transition-colors">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded">Roster</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Enrolled</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">{studentsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/programs')} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">{batchesCount} Batches</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Programs</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">{programsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/faculty')} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Faculty</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Mentors</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">{facultyCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/admissions')} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <UserPlus className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">Pending</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Admissions</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">{admissionsCount}</h3>
        </div>

        <div onClick={() => navigate('/admin/inquiries')} className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer hover:border-blue-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:bg-rose-600 group-hover:text-white transition-colors">
              <HelpCircle className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">Tickets</span>
          </div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Inquiries</p>
          <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">{inquiriesCount}</h3>
        </div>

        <div onClick={() => setIsNewsletterModalOpen(true)} className="bg-gradient-to-br from-blue-50 to-amber-50/50 rounded-2xl p-5 shadow-xs border border-blue-200 cursor-pointer hover:border-amber-400 transition-all group">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-900 text-amber-400 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors shadow-2xs">
              <Mail className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-blue-900 bg-white border border-blue-200 px-2 py-0.5 rounded">Gmail</span>
          </div>
          <p className="text-[11px] font-bold text-blue-950 uppercase tracking-wider">Subscribers</p>
          <h3 className="text-2xl font-extrabold text-blue-950 mt-0.5">{subscribersCount}</h3>
        </div>
      </div>

      {/* Monthly Newsletter Dispatch Banner Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Automated Gazette Engine</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 font-serif">
            Monthly Newsletter Dispatcher ({subscribersCount} Active Subscribers)
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
            Generate and dispatch the official A4 PDF publication to all registered students and subscribers via Gmail using Nodemailer &amp; PDFKit.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsNewsletterModalOpen(true)}
            className="px-6 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4 text-amber-400" />
            <span>Generate &amp; Dispatch Newsletter</span>
          </button>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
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

      {/* DISPATCH NEWSLETTER MODAL */}
      {isNewsletterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto font-['Poppins',sans-serif]">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 font-serif flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-900" />
                  Dispatch Monthly PDF Newsletter
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sender: <strong className="text-blue-950">integratedstudysolutionsinfo@gmail.com</strong> ({subscribersCount} Recipients)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewsletterModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendNewsletter} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Newsletter Title
                </label>
                <input
                  type="text"
                  value={newsletterTitle}
                  onChange={(e) => setNewsletterTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Latest Academy Updates (One bullet per line)
                </label>
                <textarea
                  rows={3}
                  value={updatesText}
                  onChange={(e) => setUpdatesText(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Upcoming Events &amp; Grand Tests (One bullet per line)
                </label>
                <textarea
                  rows={3}
                  value={eventsText}
                  onChange={(e) => setEventsText(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              {dispatchStatus && (
                <div className={`p-4 rounded-2xl text-xs font-semibold flex items-start gap-2.5 ${
                  dispatchStatus.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' 
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}>
                  {dispatchStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">{dispatchStatus.message}</div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewsletterModalOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={sendingNewsletter}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {sendingNewsletter ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Generating PDF &amp; Emailing...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-amber-400" />
                      <span>Dispatch to All Subscribers</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
