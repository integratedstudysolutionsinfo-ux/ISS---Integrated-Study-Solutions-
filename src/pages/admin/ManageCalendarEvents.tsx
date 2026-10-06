import React, { useEffect, useState } from 'react';
import { 
  fetchAcademicCalendar, 
  saveAcademicCalendarItem, 
  deleteAcademicCalendarItem,
  AcademicCalendarItem 
} from '../../services/calendarEventService';
import { 
  Calendar, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  Sparkles, 
  Search, 
  Filter, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2,
  Clock,
  Layers
} from 'lucide-react';

export default function ManageCalendarEvents() {
  const [items, setItems] = useState<AcademicCalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<AcademicCalendarItem>>({
    title: '',
    date: new Date().toISOString().split('T')[0],
    endDate: '',
    category: 'Academic',
    description: '',
    isHighlighted: true,
    affectedPrograms: ['All Programs']
  });

  // Notification State
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showNotify = (type: 'success' | 'error', msg: string) => {
    setNotification({ type, msg });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchAcademicCalendar();
      setItems(data);
    } catch (err) {
      console.error('Error loading calendar items:', err);
      showNotify('error', 'Failed to load academic calendar data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem.title?.trim() || !editingItem.date) {
      showNotify('error', 'Event Title and Date are required.');
      return;
    }

    try {
      setProcessing(true);
      await saveAcademicCalendarItem(editingItem);
      showNotify('success', `Academic calendar event "${editingItem.title}" saved successfully!`);
      setModalOpen(false);
      setEditingItem({
        title: '',
        date: new Date().toISOString().split('T')[0],
        endDate: '',
        category: 'Academic',
        description: '',
        isHighlighted: true,
        affectedPrograms: ['All Programs']
      });
      await loadData();
    } catch (err: any) {
      console.error('Save error:', err);
      showNotify('error', err.message || 'Failed to save academic calendar item.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete calendar event "${title}"?`)) return;
    try {
      setProcessing(true);
      await deleteAcademicCalendarItem(id);
      showNotify('success', `Deleted "${title}" from academic calendar.`);
      await loadData();
    } catch (err: any) {
      showNotify('error', err.message || 'Failed to delete calendar item.');
    } finally {
      setProcessing(false);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
    const matchesQuery = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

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
            <Calendar className="w-4 h-4 text-amber-500" />
            <span>Academic Affairs Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-extrabold text-slate-900">
            Academic Calendar Manager
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage institutional term schedules, examination dates, sports galas, and 1-day advance dashboard alerts.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingItem({
              title: '',
              date: new Date().toISOString().split('T')[0],
              endDate: '',
              category: 'Academic',
              description: '',
              isHighlighted: true,
              affectedPrograms: ['All Programs']
            });
            setModalOpen(true);
          }}
          className="px-5 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          <span>Add Calendar Event</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search calendar events..."
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {['ALL', 'Exam', 'Holiday', 'Sports', 'Admission', 'Academic', 'Special'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                categoryFilter === cat ? 'bg-blue-950 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events Table / Roster */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2 border border-slate-200">
          <Loader2 className="w-5 h-5 animate-spin text-blue-900" />
          <span>Loading academic calendar events...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center text-slate-500 text-xs border border-slate-200 space-y-2">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-800 text-sm">No Academic Calendar Events Found</p>
          <p className="text-slate-400">Click "Add Calendar Event" to populate the institutional schedule.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3.5 px-5">Date / Span</th>
                  <th className="py-3.5 px-5">Event Title &amp; Category</th>
                  <th className="py-3.5 px-5">Description</th>
                  <th className="py-3.5 px-5">1-Day Alert</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Date */}
                    <td className="py-4 px-5 whitespace-nowrap font-mono font-bold text-slate-900">
                      {item.date} {item.endDate ? `to ${item.endDate}` : ''}
                    </td>

                    {/* Title & Category */}
                    <td className="py-4 px-5 max-w-xs">
                      <div className="font-bold text-slate-900 text-sm">{item.title}</div>
                      <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                        {item.category}
                      </span>
                    </td>

                    {/* Description */}
                    <td className="py-4 px-5 max-w-md text-slate-600 line-clamp-2">
                      {item.description || 'No description provided.'}
                    </td>

                    {/* Highlight Flag */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      {item.isHighlighted ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          <span>Active 1-Day Alert</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Standard</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => {
                          setEditingItem(item);
                          setModalOpen(true);
                        }}
                        className="p-2 text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                        title="Edit Calendar Event"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(item.id, item.title)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="Delete Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          ADD / EDIT MODAL
      ========================================================================= */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider bg-blue-50 px-3 py-1 rounded-full">
                  Academic Schedule
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  {editingItem.id ? 'Edit Calendar Event' : 'Add Calendar Event'}
                </h3>
              </div>
              <button 
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.title || ''}
                  onChange={e => setEditingItem({ ...editingItem, title: e.target.value })}
                  placeholder="e.g. Midterm Examinations Spring 2026"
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
                    value={editingItem.date || ''}
                    onChange={e => setEditingItem({ ...editingItem, date: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={editingItem.endDate || ''}
                    onChange={e => setEditingItem({ ...editingItem, endDate: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Category *
                </label>
                <select
                  value={editingItem.category || 'Academic'}
                  onChange={e => setEditingItem({ ...editingItem, category: e.target.value as any })}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                >
                  <option value="Exam">Exam</option>
                  <option value="Holiday">Holiday</option>
                  <option value="Sports">Sports</option>
                  <option value="Admission">Admission</option>
                  <option value="Academic">Academic</option>
                  <option value="Special">Special</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editingItem.description || ''}
                  onChange={e => setEditingItem({ ...editingItem, description: e.target.value })}
                  placeholder="Detailed event note..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-200">
                <input
                  type="checkbox"
                  id="isHighlighted"
                  checked={Boolean(editingItem.isHighlighted)}
                  onChange={e => setEditingItem({ ...editingItem, isHighlighted: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded-md focus:ring-amber-500 cursor-pointer"
                />
                <label htmlFor="isHighlighted" className="text-xs font-bold text-amber-950 cursor-pointer">
                  Enable 1-Day Advance Dashboard Alert Banner
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                >
                  {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Save Calendar Event</span>}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
