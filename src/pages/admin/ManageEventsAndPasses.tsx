import React, { useEffect, useState } from 'react';
import { 
  fetchUpcomingEvents, 
  saveUpcomingEvent, 
  deleteUpcomingEvent,
  fetchAllEventRegistrations,
  fetchAllEventPassRequests,
  updateEventPassStatus,
  UpcomingEvent,
  EventRegistration,
  EventPassRequest
} from '../../services/calendarEventService';
import { 
  Ticket, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  Search, 
  Filter, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2,
  Clock,
  UserCheck,
  Calendar,
  MapPin,
  Building2,
  Layers,
  FileText,
  QrCode
} from 'lucide-react';
import GatekeeperScanner from '../../components/admin/GatekeeperScanner';

export default function ManageEventsAndPasses() {
  const [activeTab, setActiveTab] = useState<'EVENTS' | 'REGISTRATIONS' | 'PASSES' | 'SCANNER'>('EVENTS');
  
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [passRequests, setPassRequests] = useState<EventPassRequest[]>([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Event Modal State
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingItem] = useState<Partial<UpcomingEvent>>({
    title: '',
    eventDate: new Date().toISOString().split('T')[0],
    eventTime: '10:00 AM PKT',
    venue: 'ISS Main Auditorium, Charsadda Campus',
    category: 'Seminar',
    description: '',
    requiresRegistration: true,
    requiresPass: true,
    status: 'Upcoming'
  });

  // Rejection Reason Modal
  const [rejectPassId, setRejectPassId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('Institutional review desk decision.');

  // Notification State
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showNotify = (type: 'success' | 'error', msg: string) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [evts, regs, passes] = await Promise.all([
        fetchUpcomingEvents(),
        fetchAllEventRegistrations(),
        fetchAllEventPassRequests()
      ]);
      setEvents(evts);
      setRegistrations(regs);
      setPassRequests(passes);
    } catch (err) {
      console.error('Error loading events management data:', err);
      showNotify('error', 'Failed to load event data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent.title?.trim() || !editingEvent.eventDate) {
      showNotify('error', 'Event Title and Date are required.');
      return;
    }

    try {
      setProcessing(true);
      await saveUpcomingEvent(editingEvent);
      showNotify('success', `Event "${editingEvent.title}" saved successfully!`);
      setEventModalOpen(false);
      await loadAllData();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to save event.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDeleteEvent = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete event "${title}"?`)) return;
    try {
      setProcessing(true);
      await deleteUpcomingEvent(id);
      showNotify('success', `Deleted event "${title}".`);
      await loadAllData();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to delete event.');
    } finally {
      setProcessing(false);
    }
  };

  const handleApprovePass = async (passId: string) => {
    try {
      setProcessing(true);
      await updateEventPassStatus(passId, 'approved');
      showNotify('success', 'Event Pass APPROVED! Student can now download pass PDF.');
      await loadAllData();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to approve pass.');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectPassId) return;

    try {
      setProcessing(true);
      await updateEventPassStatus(rejectPassId, 'rejected', 'Executive Admin', rejectReason);
      showNotify('success', 'Event Pass request rejected.');
      setRejectPassId(null);
      await loadAllData();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to reject pass.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* Notifications */}
      {notification && (
        <div className={`p-4 rounded-2xl flex items-center justify-between shadow-md text-xs font-bold animate-in fade-in duration-200 ${
          notification.type === 'success' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-rose-950 text-rose-300 border border-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-rose-400" />}
            <span>{notification.msg}</span>
          </div>
          <button onClick={() => setNotification(null)} className="cursor-pointer">✕</button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-900 text-xs font-bold uppercase tracking-wider mb-1">
            <Ticket className="w-4 h-4 text-amber-500" />
            <span>Campus Event Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold text-slate-900">
            Events &amp; Pass Approval Manager
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage upcoming institutional events, verify student registrations, and review/approve entry pass requests.
          </p>
        </div>

        {activeTab === 'EVENTS' && (
          <button
            onClick={() => {
              setEditingItem({
                title: '',
                eventDate: new Date().toISOString().split('T')[0],
                eventTime: '10:00 AM PKT',
                venue: 'ISS Main Auditorium, Charsadda Campus',
                category: 'Seminar',
                description: '',
                requiresRegistration: true,
                requiresPass: true,
                status: 'Upcoming'
              });
              setEventModalOpen(true);
            }}
            className="px-5 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Create New Event</span>
          </button>
        )}
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-3 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('EVENTS')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'EVENTS' ? 'bg-blue-950 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Upcoming Events ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('REGISTRATIONS')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'REGISTRATIONS' ? 'bg-blue-950 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4 text-emerald-400" />
          <span>Event Registrations ({registrations.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('PASSES')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'PASSES' ? 'bg-blue-950 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Ticket className="w-4 h-4 text-amber-400" />
          <span>Pass Requests ({passRequests.length})</span>
          {passRequests.filter(p => p.status === 'under_review').length > 0 && (
            <span className="ml-1 text-[10px] bg-rose-500 text-white font-black px-2 py-0.5 rounded-full animate-pulse">
              {passRequests.filter(p => p.status === 'under_review').length} Pending
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('SCANNER')}
          className={`px-5 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'SCANNER' ? 'bg-blue-950 text-white shadow-md' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <QrCode className="w-4 h-4 text-blue-400" />
          <span>Gatekeeper Scanner</span>
        </button>
      </div>

      {/* SEARCH BAR */}
      {activeTab !== 'SCANNER' && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search events, registrations, or pass requests..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 1: UPCOMING EVENTS LIST
      ========================================================================= */}
      {activeTab === 'EVENTS' && (
        <div className="space-y-4">
          {events.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center text-slate-400 text-xs border border-slate-200">
              No campus events created yet. Click "Create New Event" above.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map(evt => (
                <div key={evt.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-900 px-2.5 py-0.5 rounded-full border border-blue-200">
                        {evt.category}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10px]">
                        {evt.requiresRegistration && <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md font-bold">Register Now On</span>}
                        {evt.requiresPass && <span className="bg-amber-50 text-amber-900 px-2 py-0.5 rounded-md font-bold">Get Pass On</span>}
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 font-serif">{evt.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{evt.description}</p>
                    
                    <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                      <div>Date &amp; Time: <span className="font-bold text-slate-800">{evt.eventDate} ({evt.eventTime})</span></div>
                      <div>Venue: <span className="font-medium text-slate-800">{evt.venue}</span></div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      onClick={() => {
                        setEditingItem(evt);
                        setEventModalOpen(true);
                      }}
                      className="p-2 text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                      title="Edit Event"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteEvent(evt.id, evt.title)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                      title="Delete Event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: EVENT REGISTRATIONS LIST
      ========================================================================= */}
      {activeTab === 'REGISTRATIONS' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-5">Registration No</th>
                  <th className="py-3.5 px-5">Student Name &amp; Father</th>
                  <th className="py-3.5 px-5">Student ID / CNIC</th>
                  <th className="py-3.5 px-5">Event Title</th>
                  <th className="py-3.5 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      No event registrations submitted yet.
                    </td>
                  </tr>
                ) : (
                  registrations.map(reg => (
                    <tr key={reg.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-blue-900">{reg.registrationNo}</td>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{reg.studentName}</div>
                        <div className="text-[11px] text-slate-400">Father: {reg.fatherName}</div>
                      </td>
                      <td className="py-3.5 px-5 font-mono">
                        <div>{reg.studentId}</div>
                        <div className="text-[11px] text-slate-400">{reg.cnic}</div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800 max-w-xs truncate">{reg.eventTitle}</td>
                      <td className="py-3.5 px-5">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          VERIFIED RECORD
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: PASS REQUESTS MANAGER
      ========================================================================= */}
      {activeTab === 'PASSES' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-5">Pass Ref</th>
                  <th className="py-3.5 px-5">Student Name &amp; Father</th>
                  <th className="py-3.5 px-5">Student ID / CNIC</th>
                  <th className="py-3.5 px-5">Event Title</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {passRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No event pass requests submitted yet.
                    </td>
                  </tr>
                ) : (
                  passRequests.map(pass => (
                    <tr key={pass.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-mono font-bold text-blue-900">{pass.passNo}</td>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{pass.studentName}</div>
                        <div className="text-[11px] text-slate-400">Father: {pass.fatherName}</div>
                      </td>
                      <td className="py-3.5 px-5 font-mono">
                        <div>{pass.studentId}</div>
                        <div className="text-[11px] text-slate-400">{pass.cnic}</div>
                      </td>
                      <td className="py-3.5 px-5 font-semibold text-slate-800 max-w-xs truncate">{pass.eventTitle}</td>
                      <td className="py-3.5 px-5">
                        {pass.status === 'approved' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            APPROVED
                          </span>
                        ) : pass.status === 'rejected' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                            REJECTED
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-300 animate-pulse">
                            UNDER REVIEW
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                        {pass.status !== 'approved' && (
                          <button
                            onClick={() => handleApprovePass(pass.id)}
                            disabled={processing}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] rounded-xl cursor-pointer transition-colors"
                          >
                            Approve Pass
                          </button>
                        )}
                        {pass.status !== 'rejected' && (
                          <button
                            onClick={() => setRejectPassId(pass.id)}
                            disabled={processing}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] rounded-xl cursor-pointer transition-colors"
                          >
                            Reject
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: GATEKEEPER PASS SCANNER
      ========================================================================= */}
      {activeTab === 'SCANNER' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs animate-in fade-in duration-200">
          <GatekeeperScanner />
        </div>
      )}

      {/* CREATE / EDIT EVENT MODAL */}
      {eventModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider bg-blue-50 px-3 py-1 rounded-full">
                  Campus Event Setup
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  {editingEvent.id ? 'Edit Upcoming Event' : 'Create Upcoming Event'}
                </h3>
              </div>
              <button onClick={() => setEventModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold">✕</button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingEvent.title || ''}
                  onChange={e => setEditingItem({ ...editingEvent, title: e.target.value })}
                  placeholder="e.g. Science &amp; Robotics Exhibition 2026"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={editingEvent.eventDate || ''}
                    onChange={e => setEditingItem({ ...editingEvent, eventDate: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Event Timings *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingEvent.eventTime || ''}
                    onChange={e => setEditingItem({ ...editingEvent, eventTime: e.target.value })}
                    placeholder="e.g. 09:30 AM PKT"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Venue *
                </label>
                <input
                  type="text"
                  required
                  value={editingEvent.venue || ''}
                  onChange={e => setEditingItem({ ...editingEvent, venue: e.target.value })}
                  placeholder="e.g. ISS Main Auditorium, Charsadda Campus"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category *
                  </label>
                  <select
                    value={editingEvent.category || 'Seminar'}
                    onChange={e => setEditingItem({ ...editingEvent, category: e.target.value as any })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  >
                    <option value="Seminar">Seminar</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Annual Function">Annual Function</option>
                    <option value="Sports Gala">Sports Gala</option>
                    <option value="Competition">Competition</option>
                    <option value="Orientation">Orientation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Status
                  </label>
                  <select
                    value={editingEvent.status || 'Upcoming'}
                    onChange={e => setEditingItem({ ...editingEvent, status: e.target.value as any })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Event Overview &amp; Description
                </label>
                <textarea
                  rows={3}
                  value={editingEvent.description || ''}
                  onChange={e => setEditingItem({ ...editingEvent, description: e.target.value })}
                  placeholder="Details for attendees..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>

              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Registration &amp; Entry Pass Configuration
                </span>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="reqReg"
                    checked={Boolean(editingEvent.requiresRegistration)}
                    onChange={e => setEditingItem({ ...editingEvent, requiresRegistration: e.target.checked })}
                    className="w-4 h-4 text-blue-900 rounded-md cursor-pointer"
                  />
                  <label htmlFor="reqReg" className="text-xs font-semibold text-slate-800 cursor-pointer">
                    Enable "Register Now" Button (Requires Verification)
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="reqPass"
                    checked={Boolean(editingEvent.requiresPass)}
                    onChange={e => setEditingItem({ ...editingEvent, requiresPass: e.target.checked })}
                    className="w-4 h-4 text-emerald-600 rounded-md cursor-pointer"
                  />
                  <label htmlFor="reqPass" className="text-xs font-semibold text-slate-800 cursor-pointer">
                    Enable "Get Pass" Button (Requires Admin Review)
                  </label>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                >
                  {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Save Campus Event</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REJECT PASS REASON MODAL */}
      {rejectPassId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Reject Pass Request</h3>
            <form onSubmit={handleRejectPassSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Rejection Reason</label>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-rose-600 focus:outline-hidden"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRejectPassId(null)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
