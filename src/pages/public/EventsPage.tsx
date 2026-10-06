import React, { useEffect, useState } from 'react';
import { 
  fetchUpcomingEvents, 
  registerStudentForEvent, 
  requestOrLookupEventPass,
  UpcomingEvent,
  EventPassRequest
} from '../../services/calendarEventService';
import { downloadEventPassPdf } from '../../utils/eventPassPdfGenerator';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Ticket, 
  UserCheck, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2, 
  Search, 
  ShieldCheck, 
  FileText, 
  Building2,
  ExternalLink,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export default function EventsPage() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Register Modal State
  const [registerEvent, setRegisterEvent] = useState<UpcomingEvent | null>(null);
  const [regForm, setRegForm] = useState({
    studentName: '',
    fatherName: '',
    cnic: '',
    studentId: ''
  });
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regResult, setRegSubmittingResult] = useState<{ success: boolean; msg: string; regNo?: string } | null>(null);

  // Get Pass Modal State
  const [passEvent, setPassEvent] = useState<UpcomingEvent | null>(null);
  const [passForm, setPassForm] = useState({
    studentName: '',
    fatherName: '',
    cnic: '',
    studentId: ''
  });
  const [passSubmitting, setPassSubmitting] = useState(false);
  const [passResult, setPassResult] = useState<{ 
    status: 'under_review' | 'approved' | 'rejected' | 'not_verified'; 
    passData?: EventPassRequest; 
    msg: string 
  } | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      console.error('Error loading upcoming events:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerEvent) return;
    setRegSubmitting(true);
    setRegSubmittingResult(null);

    try {
      const res = await registerStudentForEvent(registerEvent, regForm);
      setRegSubmittingResult({
        success: res.success,
        msg: res.message,
        regNo: res.registrationNo
      });
    } catch (err: any) {
      console.error('Registration submit error:', err);
      setRegSubmittingResult({
        success: false,
        msg: "You aren't registered in institutional records please visit Student Affairs Office."
      });
    } finally {
      setRegSubmitting(false);
    }
  };

  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passEvent) return;
    setPassSubmitting(true);
    setPassResult(null);

    try {
      const res = await requestOrLookupEventPass(passEvent, passForm);
      setPassResult({
        status: res.status,
        passData: res.passData,
        msg: res.message
      });
    } catch (err: any) {
      console.error('Pass request error:', err);
      setPassResult({
        status: 'not_verified',
        msg: "You aren't registered in institutional records please visit Student Affairs Office."
      });
    } finally {
      setPassSubmitting(false);
    }
  };

  const filteredEvents = events.filter(e => 
    searchQuery === '' ||
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.venue.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 font-['Poppins',sans-serif] pb-20">
      
      {/* Hero Header */}
      <section className="bg-gradient-to-b from-blue-950 via-slate-900 to-blue-900 text-white py-14 px-4 sm:px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto space-y-4 relative z-10 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/30 text-amber-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            <Ticket className="w-3.5 h-3.5" />
            <span>Institutional Functions &amp; Pass Portal</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-black text-white tracking-tight">
            Upcoming Campus Events
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Register for academic seminars, character development workshops, and sports galas. Download official entry passes for institutional access.
          </p>
        </div>
      </section>

      {/* Main Events Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 space-y-8">
        
        {/* Search Bar */}
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xl flex items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search upcoming events, seminars, workshops, venue..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Events Cards Grid */}
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 space-y-2 border border-slate-200">
            <div className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto" />
            <p>Retrieving upcoming institutional events...</p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center space-y-3 border border-slate-200">
            <Ticket className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Upcoming Events Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No campus events matched your search query. Please check back later.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredEvents.map(event => (
              <div 
                key={event.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between"
              >
                {/* Event Card Header */}
                <div className="p-6 bg-gradient-to-r from-blue-950 to-slate-900 text-white space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-400/30">
                      {event.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-300">
                      {event.status}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold font-serif text-white leading-snug">
                    {event.title}
                  </h3>

                  <div className="space-y-1 text-xs text-slate-300 pt-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{event.eventDate}</span>
                      <span className="text-slate-500">•</span>
                      <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{event.eventTime}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                  </div>
                </div>

                {/* Event Card Body */}
                <div className="p-6 space-y-6 flex-1 flex flex-col justify-between">
                  
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {event.description}
                  </p>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                    
                    {event.requiresRegistration && (
                      <button
                        onClick={() => {
                          setRegisterEvent(event);
                          setRegSubmittingResult(null);
                        }}
                        className="px-4 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4 text-amber-400" />
                        <span>Register Now</span>
                      </button>
                    )}

                    {event.requiresPass && (
                      <button
                        onClick={() => {
                          setPassEvent(event);
                          setPassResult(null);
                        }}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>Get Pass / Status</span>
                      </button>
                    )}

                  </div>

                </div>
              </div>
            ))}
          </div>
        )}

      </main>

      {/* =========================================================================
          REGISTER NOW MODAL
      ========================================================================= */}
      {registerEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-['Poppins',sans-serif]">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-blue-900 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider">
                  Event Participation
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">Register Now</h3>
                <p className="text-xs text-slate-500 truncate max-w-xs">{registerEvent.title}</p>
              </div>
              <button 
                onClick={() => setRegisterEvent(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {regResult ? (
              <div className="space-y-4">
                {regResult.success ? (
                  <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2.5 text-emerald-950 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Registration Verified &amp; Logged</span>
                    </div>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      {regResult.msg}
                    </p>
                    <div className="p-3 bg-white rounded-xl border border-emerald-200 text-center font-mono text-base font-black text-emerald-950">
                      {regResult.regNo}
                    </div>
                  </div>
                ) : (
                  <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2.5 text-rose-950 font-bold text-sm">
                      <AlertCircle className="w-5 h-5 text-rose-600" />
                      <span>Institutional Record Verification Failed</span>
                    </div>
                    <p className="text-xs text-rose-900 leading-relaxed">
                      {regResult.msg}
                    </p>
                  </div>
                )}

                <button
                  onClick={() => setRegisterEvent(null)}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.studentName}
                    onChange={e => setRegForm({ ...regForm, studentName: e.target.value })}
                    placeholder="e.g. MUHAMMAD YASEEN SHAHID"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Father's Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.fatherName}
                    onChange={e => setRegForm({ ...regForm, fatherName: e.target.value })}
                    placeholder="e.g. SHAHID GUL"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      CNIC / B-Form Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.cnic}
                      onChange={e => setRegForm({ ...regForm, cnic: e.target.value })}
                      placeholder="17101-9364576-7"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Student ID / Reg No *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.studentId}
                      onChange={e => setRegForm({ ...regForm, studentId: e.target.value })}
                      placeholder="e.g. ISS-2026-001"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setRegisterEvent(null)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={regSubmitting}
                    className="flex-1 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  >
                    {regSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Student Record...</span>
                      </>
                    ) : (
                      <span>Submit Registration</span>
                    )}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* =========================================================================
          GET PASS MODAL
      ========================================================================= */}
      {passEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-['Poppins',sans-serif]">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-wider">
                  Official Entry Clearance
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">Get Event Pass</h3>
                <p className="text-xs text-slate-500 truncate max-w-xs">{passEvent.title}</p>
              </div>
              <button 
                onClick={() => setPassEvent(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {passResult ? (
              <div className="space-y-4">
                {passResult.status === 'approved' && passResult.passData ? (
                  <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2.5 text-emerald-950 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Event Pass Approved!</span>
                    </div>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      {passResult.msg}
                    </p>
                    <div className="p-3 bg-white rounded-xl border border-emerald-200 text-center font-mono text-sm font-bold text-emerald-950">
                      Pass Ref: {passResult.passData.passNo}
                    </div>

                    <button
                      onClick={() => downloadEventPassPdf(passResult.passData!, passEvent)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download Official Pass PDF</span>
                    </button>
                  </div>
                ) : passResult.status === 'under_review' ? (
                  <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2.5 text-amber-950 font-bold text-sm">
                      <Clock className="w-5 h-5 text-amber-600 animate-spin" />
                      <span>Request Under Administrative Review</span>
                    </div>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      {passResult.msg}
                    </p>
                  </div>
                ) : (
                  <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2.5 text-rose-950 font-bold text-sm">
                      <AlertCircle className="w-5 h-5 text-rose-600" />
                      <span>Request Decision Notice</span>
                    </div>
                    <p className="text-xs text-rose-900 leading-relaxed">
                      {passResult.msg}
                    </p>
                  </div>
                )}

                <button
                  onClick={() => setPassEvent(null)}
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <form onSubmit={handlePassSubmit} className="space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Enter your student credentials below to request or check the status of your official event pass.
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={passForm.studentName}
                    onChange={e => setPassForm({ ...passForm, studentName: e.target.value })}
                    placeholder="e.g. MUHAMMAD YASEEN SHAHID"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Father's Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={passForm.fatherName}
                    onChange={e => setPassForm({ ...passForm, fatherName: e.target.value })}
                    placeholder="e.g. SHAHID GUL"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      CNIC / B-Form Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={passForm.cnic}
                      onChange={e => setPassForm({ ...passForm, cnic: e.target.value })}
                      placeholder="17101-9364576-7"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Student ID / Reg No *
                    </label>
                    <input
                      type="text"
                      required
                      value={passForm.studentId}
                      onChange={e => setPassForm({ ...passForm, studentId: e.target.value })}
                      placeholder="e.g. ISS-2026-001"
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-hidden font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPassEvent(null)}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={passSubmitting}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  >
                    {passSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Record...</span>
                      </>
                    ) : (
                      <span>Request / Check Pass</span>
                    )}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
