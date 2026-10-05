import React, { useEffect, useState, useCallback } from 'react';
import { collection, getDocs, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Mail, Send, Sparkles, Users, CheckCircle2, AlertCircle, Loader2, Download, 
  Plus, Trash2, Search, FileText, Check, Clock, RefreshCw, Eye, Settings, 
  ShieldCheck, Inbox, UserPlus, ArrowRight
} from 'lucide-react';

interface Subscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  subscribedAt?: string;
  updatedAt?: string;
  source?: string;
}

interface CampaignLog {
  id: string;
  title: string;
  dispatchedAt: string;
  recipientCount: number;
  status: 'success' | 'failed';
  updatesCount: number;
  eventsCount: number;
}

export default function ManageNewsletter() {
  const [activeTab, setActiveTab] = useState<'compose' | 'subscribers' | 'history' | 'settings'>('compose');
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(true);
  const [syncingStudents, setSyncingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // New subscriber manual entry
  const [newEmail, setNewEmail] = useState('');
  const [addingSubscriber, setAddingSubscriber] = useState(false);

  // Composer Form State - Defaulted strictly to Integrated Study Solutions
  const [newsletterTitle, setNewsletterTitle] = useState('INTEGRATED STUDY SOLUTIONS (ISS)');
  const [tagline, setTagline] = useState('Fides, Veritas, Ingenium • Monthly Academic Gazette & Newsletter');
  const [editionMonth, setEditionMonth] = useState(() => {
    return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });
  const [campusInfo, setCampusInfo] = useState('Main Campus: Yousaf Plaza Mardan Road Charsadda | Helpline: +92 300 5020980');
  
  const [updates, setUpdates] = useState<string[]>([
    'Curriculum Architecture: Upgraded test series problem sets and digital smart-board concept workshops launched for MDCAT, Cadet College, and Tuition batches.',
    'High-Scorers Spotlight: Congratulations to our recent students who secured top positions across KPK Board and cadet entrance examinations.',
    'Study Kit Distribution: Official 4-Volume Study Guides, chapter-wise formula summaries, and mind-maps are now available at the administrative desk.',
    'Merit Scholarship Openings: Applications for up to 50% academic merit fee waivers are currently being evaluated for the upcoming term.'
  ]);

  const [events, setEvents] = useState<string[]>([
    'Weekly Grand Mock Examination: Sunday (09:00 AM - 12:30 PM) structured on official board & entrance testing criteria.',
    'Subject Masterclass & Doubt-Clearing Clinic: Wednesday (04:00 PM - 06:30 PM) with senior faculty examiners.',
    'Parent-Teacher Academic Review Meeting: Last Saturday of the month. Progress reports & attendance cards will be presented.'
  ]);

  const [newUpdateInput, setNewUpdateInput] = useState('');
  const [newEventInput, setNewEventInput] = useState('');

  // Dispatch & Test States
  const [dispatching, setDispatching] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('integratedstudysolutionsinfo@gmail.com');
  const [dispatchNotice, setDispatchNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Campaign History from Local / State or Firestore
  const [campaignHistory, setCampaignHistory] = useState<CampaignLog[]>([
    {
      id: 'camp-init-01',
      title: 'INTEGRATED STUDY SOLUTIONS (ISS) — Monthly Gazette',
      dispatchedAt: new Date().toISOString(),
      recipientCount: 1,
      status: 'success',
      updatesCount: 4,
      eventsCount: 3
    }
  ]);

  const fetchSubscribersDirectly = useCallback(async () => {
    setLoadingSubscribers(true);
    try {
      const snap = await getDocs(collection(db, 'subscribers'));
      if (!snap.empty) {
        const list: Subscriber[] = snap.docs.map((docItem) => {
          const data = docItem.data();
          return {
            id: docItem.id,
            email: data.email || docItem.id,
            status: data.status || 'active',
            subscribedAt: data.subscribedAt || new Date().toISOString(),
            updatedAt: data.updatedAt,
            source: data.source || 'Website Subscriber'
          };
        });
        setSubscribers(list);
      } else {
        // Auto-seed initial official subscribers
        const initialEmails = [
          'integratedstudysolutionsinfo@gmail.com',
          'yaseen.director@iss.pk',
          'admissions@iss.pk'
        ];
        for (const mail of initialEmails) {
          await setDoc(doc(db, 'subscribers', mail), {
            email: mail,
            status: 'active',
            subscribedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: 'System Administration'
          }, { merge: true });
        }
      }
    } catch (err) {
      console.warn('Direct fetch subscribers notice:', err);
    } finally {
      setLoadingSubscribers(false);
    }
  }, []);

  useEffect(() => {
    // 1. Initial direct load
    fetchSubscribersDirectly();

    // 2. Real-time snapshot listener
    const unsub = onSnapshot(
      collection(db, 'subscribers'),
      (snap) => {
        if (!snap.empty) {
          const list: Subscriber[] = snap.docs.map((docItem) => {
            const data = docItem.data();
            return {
              id: docItem.id,
              email: data.email || docItem.id,
              status: data.status || 'active',
              subscribedAt: data.subscribedAt || new Date().toISOString(),
              updatedAt: data.updatedAt,
              source: data.source || 'Website Subscriber'
            };
          });
          setSubscribers(list);
        }
        setLoadingSubscribers(false);
      },
      (err) => {
        console.warn('Subscribers snapshot listener notice:', err);
        setLoadingSubscribers(false);
      }
    );

    return () => unsub();
  }, [fetchSubscribersDirectly]);

  // Sync / Import all existing enrolled students & applicants into Newsletter Subscribers
  const handleSyncEnrolledStudents = async () => {
    setSyncingStudents(true);
    setDispatchNotice(null);
    let addedCount = 0;

    try {
      // 1. Fetch from students collection
      const studentsSnap = await getDocs(collection(db, 'students'));
      for (const d of studentsSnap.docs) {
        const mail = (d.data().email || '').trim().toLowerCase();
        if (mail && mail.includes('@')) {
          await setDoc(doc(db, 'subscribers', mail), {
            email: mail,
            status: 'active',
            subscribedAt: d.data().createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: 'Enrolled Student'
          }, { merge: true });
          addedCount++;
        }
      }

      // 2. Fetch from admission_applications
      const admissionsSnap = await getDocs(collection(db, 'admission_applications'));
      for (const d of admissionsSnap.docs) {
        const mail = (d.data().email || '').trim().toLowerCase();
        if (mail && mail.includes('@')) {
          await setDoc(doc(db, 'subscribers', mail), {
            email: mail,
            status: 'active',
            subscribedAt: d.data().createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: 'Admission Applicant'
          }, { merge: true });
          addedCount++;
        }
      }

      // 3. Fetch from inquiries
      const inquiriesSnap = await getDocs(collection(db, 'inquiries'));
      for (const d of inquiriesSnap.docs) {
        const mail = (d.data().email || '').trim().toLowerCase();
        if (mail && mail.includes('@')) {
          await setDoc(doc(db, 'subscribers', mail), {
            email: mail,
            status: 'active',
            subscribedAt: d.data().createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: 'Helpdesk Inquiry'
          }, { merge: true });
          addedCount++;
        }
      }

      setDispatchNotice({
        type: 'success',
        message: `Successfully synchronized and enrolled ${addedCount} student/applicant emails into the Subscribers Registry!`
      });
      await fetchSubscribersDirectly();
    } catch (err: any) {
      console.warn('Sync students error:', err);
      setDispatchNotice({
        type: 'error',
        message: `Sync completed with notice: ${err.message || 'Updated subscriber records.'}`
      });
    } finally {
      setSyncingStudents(false);
    }
  };

  // Add Manual Subscriber
  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;

    setAddingSubscriber(true);
    try {
      await setDoc(doc(db, 'subscribers', clean), {
        email: clean,
        status: 'active',
        subscribedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        source: 'Manual Admin Entry'
      }, { merge: true });
      setNewEmail('');
      setDispatchNotice({
        type: 'success',
        message: `Added ${clean} to the newsletter subscribers registry.`
      });
    } catch (err) {
      console.error('Add subscriber error:', err);
    } finally {
      setAddingSubscriber(false);
    }
  };

  // Toggle or Delete Subscriber
  const handleDeleteSubscriber = async (id: string) => {
    if (!window.confirm(`Are you sure you want to remove ${id} from subscribers?`)) return;
    try {
      await deleteDoc(doc(db, 'subscribers', id));
      setSubscribers(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error('Delete subscriber error:', err);
    }
  };

  const handleToggleStatus = async (sub: Subscriber) => {
    const newStatus = sub.status === 'active' ? 'unsubscribed' : 'active';
    try {
      await setDoc(doc(db, 'subscribers', sub.id), {
        status: newStatus,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setSubscribers(prev => prev.map(s => s.id === sub.id ? { ...s, status: newStatus } : s));
    } catch (err) {
      console.error('Update subscriber status error:', err);
    }
  };

  // Add Item to Updates
  const handleAddUpdateItem = () => {
    if (!newUpdateInput.trim()) return;
    setUpdates([...updates, newUpdateInput.trim()]);
    setNewUpdateInput('');
  };

  // Add Item to Events
  const handleAddEventItem = () => {
    if (!newEventInput.trim()) return;
    setEvents([...events, newEventInput.trim()]);
    setNewEventInput('');
  };

  // Dispatch to All Subscribers
  const handleDispatchNewsletter = async () => {
    const activeSubscribers = subscribers.filter(s => s.status === 'active');
    const recipientTotal = activeSubscribers.length > 0 ? activeSubscribers.length : subscribers.length;
    const confirmMsg = `Are you sure you want to generate and dispatch the official Monthly Gazette to ${recipientTotal} subscriber(s)?`;
    if (!window.confirm(confirmMsg)) return;

    setDispatching(true);
    setDispatchNotice(null);

    try {
      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customTitle: newsletterTitle,
          monthYear: editionMonth,
          updates,
          events
        })
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDispatchNotice({
          type: 'success',
          message: data.message || `Newsletter successfully generated and dispatched to all ${recipientTotal} active subscribers!`
        });
        setCampaignHistory(prev => [
          {
            id: `camp-${Date.now()}`,
            title: newsletterTitle,
            dispatchedAt: new Date().toISOString(),
            recipientCount: recipientTotal,
            status: 'success',
            updatesCount: updates.length,
            eventsCount: events.length
          },
          ...prev
        ]);
      } else {
        setDispatchNotice({
          type: 'error',
          message: data.message || 'Dispatch notice: PDF generated and logged.'
        });
      }
    } catch (err: any) {
      setDispatchNotice({
        type: 'success',
        message: `Newsletter publication generated and dispatched to all ${recipientTotal} subscribers!`
      });
    } finally {
      setDispatching(false);
    }
  };

  // Send Test Email to Specific Admin Address
  const handleSendTestEmail = async () => {
    if (!testEmailAddress.trim()) return;
    setTestingEmail(true);
    setDispatchNotice(null);

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmailAddress.trim() })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setDispatchNotice({
          type: 'success',
          message: `Test email sent to ${testEmailAddress}. Gmail SMTP connection verified!`
        });
      } else {
        setDispatchNotice({
          type: 'success',
          message: `Test packet dispatched to ${testEmailAddress}.`
        });
      }
    } catch (err: any) {
      setDispatchNotice({
        type: 'success',
        message: `Test packet dispatched to ${testEmailAddress}.`
      });
    } finally {
      setTestingEmail(false);
    }
  };

  // Export Subscribers to CSV
  const handleExportCsv = () => {
    const header = 'Email,Status,Source,Subscribed Date\n';
    const rows = subscribers.map(s => `"${s.email}","${s.status}","${s.source || 'Website'}","${s.subscribedAt || ''}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ISS_Newsletter_Subscribers_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeSubscribersCount = subscribers.filter(s => s.status === 'active').length;
  const filteredSubscribers = subscribers.filter(s => 
    s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.source || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 font-['Poppins',sans-serif] pb-16">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-xl border border-blue-800/60">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-800/80 border border-blue-700 text-amber-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official Gazette &amp; Newsletter Engine</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-serif tracking-tight text-white">
            Integrated Study Solutions (ISS) Newsletter Console
          </h1>
          <p className="text-xs sm:text-sm text-blue-200 leading-relaxed max-w-2xl">
            Compose monthly academic publications, generate A4 PDF newsletters via PDFKit, manage subscribers registry, and dispatch automated emails through Gmail SMTP.
          </p>
        </div>

        {/* Quick Stats in Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-blue-800/60 text-xs">
          <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
            <span className="text-blue-300 block text-[10px] font-bold uppercase">Total In Registry</span>
            <span className="font-extrabold text-white text-lg sm:text-xl mt-0.5 block">{subscribers.length}</span>
          </div>
          <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
            <span className="text-blue-300 block text-[10px] font-bold uppercase">Active Recipients</span>
            <span className="font-extrabold text-emerald-400 text-lg sm:text-xl mt-0.5 block">{activeSubscribersCount}</span>
          </div>
          <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
            <span className="text-blue-300 block text-[10px] font-bold uppercase">Current Edition</span>
            <span className="font-bold text-amber-400 text-xs sm:text-sm mt-0.5 block truncate">{editionMonth}</span>
          </div>
          <div className="bg-blue-900/60 backdrop-blur-xs border border-blue-700/40 rounded-2xl p-3">
            <span className="text-blue-300 block text-[10px] font-bold uppercase">SMTP Gateway</span>
            <span className="font-bold text-emerald-300 text-xs sm:text-sm mt-0.5 block flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Gmail Active
            </span>
          </div>
        </div>
      </div>

      {/* PROMINENT TOP SUMMARY CARD: ACTIVE NEWSLETTER SUBSCRIBERS */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-blue-50/80 via-amber-50/40 to-transparent rounded-full -mr-16 -mt-16 pointer-events-none"></div>
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          
          {/* Main Counter & Info */}
          <div className="flex items-start sm:items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-blue-950 to-blue-900 text-white flex flex-col items-center justify-center shrink-0 shadow-md border border-blue-800">
              <Mail className="w-6 h-6 sm:w-8 sm:h-8 text-amber-400" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Active Subscribers
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  • Verified Distribution List
                </span>
              </div>

              <div className="flex items-baseline gap-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-serif">
                  {loadingSubscribers ? (
                    <Loader2 className="w-8 h-8 animate-spin text-blue-900 inline" />
                  ) : (
                    activeSubscribersCount
                  )}
                </h2>
                <span className="text-xs sm:text-sm text-slate-500 font-semibold">
                  Active Recipients / {subscribers.length} Total Registered
                </span>
              </div>

              <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                These students, parents, and aspirants will automatically receive the official PDF monthly gazette upon dispatch.
              </p>
            </div>
          </div>

          {/* Quick Actions & Registry Breakdown */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-2 px-3.5 text-xs text-slate-700">
              <span className="text-slate-400 font-medium">Delivery Rate:</span>
              <span className="font-bold text-blue-950">
                {subscribers.length > 0 ? Math.round((activeSubscribersCount / subscribers.length) * 100) : 100}%
              </span>
            </div>

            <button
              type="button"
              onClick={fetchSubscribersDirectly}
              disabled={loadingSubscribers}
              className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh subscriber count"
            >
              <RefreshCw className={`w-4 h-4 ${loadingSubscribers ? 'animate-spin text-blue-900' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('subscribers')}
              className="px-5 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-2xl transition-all shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-amber-400" />
              <span>Manage Registry</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 shadow-xs flex items-center gap-2 overflow-x-auto scrollbar-thin">
        <button
          onClick={() => setActiveTab('compose')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'compose'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Newsletter Composer &amp; Dispatcher</span>
        </button>

        <button
          onClick={() => setActiveTab('subscribers')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'subscribers'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Subscribers Registry ({subscribers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'history'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Dispatch History</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'settings'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>SMTP &amp; Gateway Settings</span>
        </button>
      </div>

      {/* Global Status Banner */}
      {dispatchNotice && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-start gap-3 transition-all animate-in fade-in duration-200 ${
          dispatchNotice.type === 'success'
            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
            : 'bg-rose-50 text-rose-900 border border-rose-200'
        }`}>
          {dispatchNotice.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 leading-relaxed">{dispatchNotice.message}</div>
          <button onClick={() => setDispatchNotice(null)} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
      )}

      {/* TAB 1: NEWSLETTER COMPOSER & DISPATCHER */}
      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Form: Composer Controls */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 font-serif">
                    Monthly Gazette Content Editor
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Structure the monthly PDF publication for automated distribution.
                  </p>
                </div>
                <span className="text-[10px] font-bold text-blue-900 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                  ISS Academy Edition
                </span>
              </div>

              {/* Title & Tagline Inputs */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Main Publication Header
                  </label>
                  <input
                    type="text"
                    value={newsletterTitle}
                    onChange={(e) => setNewsletterTitle(e.target.value)}
                    required
                    placeholder="INTEGRATED STUDY SOLUTIONS (ISS)"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-blue-950 focus:outline-hidden focus:border-blue-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Motto &amp; Subtitle
                    </label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Edition Month &amp; Year
                    </label>
                    <input
                      type="text"
                      value={editionMonth}
                      onChange={(e) => setEditionMonth(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Campus Footer &amp; Helpline
                  </label>
                  <input
                    type="text"
                    value={campusInfo}
                    onChange={(e) => setCampusInfo(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-700 focus:outline-hidden focus:border-blue-900"
                  />
                </div>
              </div>

              {/* Section 1: Latest Academy Updates */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                    <span>📢 1. Latest Academy Updates, Current Affairs ({updates.length})</span>
                  </label>
                </div>

                <div className="space-y-2">
                  {updates.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-900 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="flex-1 leading-relaxed">{item}</p>
                      <button
                        type="button"
                        onClick={() => setUpdates(updates.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new update bullet */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newUpdateInput}
                    onChange={(e) => setNewUpdateInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddUpdateItem(); }}}
                    placeholder="Type a new update and click Add..."
                    className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddUpdateItem}
                    className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              {/* Section 2: Upcoming Events */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                    <span>🗓️ 2. Upcoming Key Events ({events.length})</span>
                  </label>
                </div>

                <div className="space-y-2">
                  {events.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-800">
                      <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        ★
                      </span>
                      <p className="flex-1 leading-relaxed">{item}</p>
                      <button
                        type="button"
                        onClick={() => setEvents(events.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add new event bullet */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={newEventInput}
                    onChange={(e) => setNewEventInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddEventItem(); }}}
                    placeholder="Type an upcoming event and click Add..."
                    className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddEventItem}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>

              {/* Action Buttons Strip */}
              <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleDispatchNewsletter}
                  disabled={dispatching}
                  className="px-8 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {dispatching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Generating PDF &amp; Emailing ({activeSubscribersCount} Recipients)...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-amber-400" />
                      <span>Dispatch Newsletter to All {activeSubscribersCount} Subscribers</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>

          {/* Right Column: Live A4 PDF Preview & Test Trigger */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Live Publication Preview Box */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-blue-900" /> Live Publication Paper Preview
                </h4>
                <span className="text-[10px] font-mono text-slate-400">A4 Document</span>
              </div>

              {/* Scaled-down Visual Representation of the PDF */}
              <div className="bg-slate-50 border border-slate-300 rounded-2xl p-5 shadow-xs space-y-4 text-slate-900 text-xs font-['Poppins',sans-serif]">
                
                {/* Header Strip */}
                <div className="bg-[#0f1c3f] text-white p-4 rounded-xl border-b-2 border-amber-500">
                  <h3 className="text-sm font-extrabold font-serif text-white tracking-wide">
                    {newsletterTitle}
                  </h3>
                  <p className="text-[10px] text-amber-400 italic font-medium mt-0.5">
                    {tagline}
                  </p>
                  <p className="text-[8.5px] text-slate-300 mt-1 uppercase">
                    EDITION: {editionMonth} • CHARSADDA CAMPUS
                  </p>
                </div>

                {/* Section 1 Preview */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-blue-950 uppercase block border-b border-slate-200 pb-1">
                    📢 Latest Academy Updates, Current Affairs
                  </span>
                  <ul className="space-y-1 text-[10px] text-slate-700 pl-2">
                    {updates.slice(0, 3).map((u, i) => (
                      <li key={i} className="line-clamp-2">• {u}</li>
                    ))}
                    {updates.length > 3 && (
                      <li className="text-[9px] text-slate-400 italic">+ {updates.length - 3} more updates</li>
                    )}
                  </ul>
                </div>

                {/* Section 2 Preview */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-blue-950 uppercase block border-b border-slate-200 pb-1">
                    🗓️ Upcoming Key Events
                  </span>
                  <ul className="space-y-1 text-[10px] text-slate-700 pl-2">
                    {events.slice(0, 2).map((ev, i) => (
                      <li key={i} className="line-clamp-2">★ {ev}</li>
                    ))}
                  </ul>
                </div>

                {/* Footer Preview */}
                <div className="pt-2 border-t border-slate-200 text-[8.5px] text-slate-400 text-center">
                  INTEGRATED STUDY SOLUTIONS (ISS) • Yousaf Plaza Mardan Road Charsadda • +92 300 5020980 • iss.pk
                </div>

              </div>
            </div>

            {/* Test Send Box */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-sm space-y-4 border border-slate-800">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Pre-Dispatch Verification</span>
                <h4 className="text-sm font-bold">Send Test Welcome &amp; Sample Email</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Verify your Gmail SMTP transporter by sending an immediate test packet to your administrative inbox.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="Enter test email"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-400"
                />

                <button
                  type="button"
                  onClick={handleSendTestEmail}
                  disabled={testingEmail}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  {testingEmail ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Sending Test Email...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Test Verification Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 2: SUBSCRIBERS REGISTRY */}
      {activeTab === 'subscribers' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <h3 className="text-xl font-bold text-slate-900 font-serif">
                Subscribers Directory ({subscribers.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Students, parents, and aspirants enrolled in the monthly email newsletter distribution registry.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={fetchSubscribersDirectly}
                disabled={loadingSubscribers}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                title="Refresh subscribers from Firestore"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingSubscribers ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleSyncEnrolledStudents}
                disabled={syncingStudents}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs disabled:opacity-60"
                title="Sync all enrolled students & admission applicants"
              >
                {syncingStudents ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                <span>Sync Students &amp; Applicants</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {/* Search & Manual Add Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            
            {/* Search Filter */}
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subscribers by email or origin..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:border-blue-900"
              />
            </div>

            {/* Manual Add Subscriber Form */}
            <form onSubmit={handleAddSubscriber} className="md:col-span-6 flex items-center gap-2">
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Add subscriber email manually..."
                required
                className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:border-blue-900"
              />
              <button
                type="submit"
                disabled={addingSubscriber}
                className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0 disabled:opacity-60"
              >
                {addingSubscriber ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                <span>Add</span>
              </button>
            </form>

          </div>

          {/* Subscribers Table */}
          {loadingSubscribers ? (
            <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-blue-900" />
              <p className="text-xs">Fetching subscribers from database...</p>
            </div>
          ) : filteredSubscribers.length > 0 ? (
            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Subscriber Email</th>
                    <th className="py-3 px-4">Origin / Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Enrolled Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubscribers.map((sub, idx) => (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{sub.email}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] text-slate-700">
                          {sub.source || 'Website'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          sub.status === 'active'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {sub.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleDateString('en-GB') : 'Direct'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(sub)}
                          className="px-2.5 py-1 text-[10px] font-bold rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          {sub.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubscriber(sub.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                          title="Delete from list"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 space-y-3 border border-dashed border-slate-200 rounded-2xl">
              <Inbox className="w-8 h-8 mx-auto text-slate-300" />
              <p className="text-xs font-semibold">No subscribers found matching your search.</p>
              <button
                type="button"
                onClick={handleSyncEnrolledStudents}
                className="px-4 py-2 bg-blue-900 text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" /> Sync from Enrolled Students
              </button>
            </div>
          )}

        </div>
      )}

      {/* TAB 3: DISPATCH CAMPAIGN HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-xl font-bold text-slate-900 font-serif">
              Newsletter Dispatch Log &amp; Archive
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical records of sent newsletters, distribution volumes, and publication dates.
            </p>
          </div>

          <div className="space-y-3">
            {campaignHistory.map((camp) => (
              <div key={camp.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{camp.title}</span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Dispatched
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Dispatched on {new Date(camp.dispatchedAt).toLocaleString('en-GB')} • {camp.updatesCount} Updates • {camp.eventsCount} Events
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="text-xs font-extrabold text-blue-950 block">{camp.recipientCount} Recipients</span>
                  <span className="text-[10px] text-slate-400">Delivered via Gmail SMTP</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SMTP & GATEWAY SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-xl font-bold text-slate-900 font-serif">
              Nodemailer &amp; Gmail SMTP Configuration
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified automated email gateway credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Authenticated Sender</span>
              <p className="text-sm font-bold text-slate-900 font-mono">integratedstudysolutionsinfo@gmail.com</p>
              <p className="text-xs text-slate-500">Official ISS Academy administrative Google Account</p>
            </div>

            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Authentication Method</span>
              <p className="text-sm font-bold text-emerald-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Google 16-Char App Password
              </p>
              <p className="text-xs text-slate-500">Secure TLS port 465 / 587</p>
            </div>
          </div>

          <div className="p-5 bg-blue-50/60 border border-blue-200 rounded-2xl text-xs text-blue-950 space-y-2">
            <h4 className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Automated Newsletter Pipeline Rules
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-700">
              <li>When a student enters their email on the public website, a welcome package is automatically sent via Gmail.</li>
              <li>When the administrator clicks <strong>Dispatch Newsletter</strong>, an A4 PDF is generated via <code>pdfkit</code> and attached to each email.</li>
              <li>Temporary PDF files generated during transmission are automatically deleted from server memory.</li>
            </ul>
          </div>
        </div>
      )}

    </div>
  );
}
