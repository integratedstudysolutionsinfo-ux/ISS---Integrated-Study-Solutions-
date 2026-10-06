import React, { useEffect, useState } from 'react';
import { 
  Megaphone, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  X, 
  Eye, 
  ExternalLink, 
  RefreshCw, 
  Sparkles, 
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Layers
} from 'lucide-react';
import { 
  NewsTickerItem, 
  fetchAdminNewsTickerItems, 
  saveNewsTickerItem, 
  deleteNewsTickerItem, 
  toggleNewsTickerActive,
  DEFAULT_TICKER_ITEMS 
} from '../../services/newsTickerService';

export default function ManageNewsTicker() {
  const [items, setItems] = useState<NewsTickerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Partial<NewsTickerItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminNewsTickerItems();
      setItems(data);
    } catch (err) {
      console.error('Error loading news ticker items:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNewModal = () => {
    setErrorMsg('');
    setEditingItem({
      headline: '',
      badgeText: 'ANNOUNCEMENT',
      badgeColor: 'amber',
      linkUrl: '/apply',
      isActive: true,
      order: items.length + 1
    });
    setModalOpen(true);
  };

  const openEditModal = (item: NewsTickerItem) => {
    setErrorMsg('');
    setEditingItem({ ...item });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.headline?.trim()) {
      setErrorMsg('Headline text is required.');
      return;
    }

    try {
      setSaving(true);
      setErrorMsg('');
      await saveNewsTickerItem(editingItem);
      setSuccessMsg('News ticker announcement saved successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
      setModalOpen(false);
      setEditingItem(null);
      await loadData();
    } catch (err) {
      console.error('Error saving news ticker:', err);
      setErrorMsg('Failed to save announcement. Please check permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this news ticker item?')) return;
    try {
      await deleteNewsTickerItem(id);
      setSuccessMsg('News ticker item deleted.');
      setTimeout(() => setSuccessMsg(''), 3000);
      await loadData();
    } catch (err) {
      console.error('Error deleting news ticker:', err);
      alert('Failed to delete item.');
    }
  };

  const handleToggle = async (item: NewsTickerItem) => {
    try {
      await toggleNewsTickerActive(item.id, !item.isActive);
      await loadData();
    } catch (err) {
      console.error('Error toggling active state:', err);
    }
  };

  const handleSeedDefaults = async () => {
    if (!window.confirm('Seed default news ticker items to Firestore?')) return;
    try {
      setLoading(true);
      for (const item of DEFAULT_TICKER_ITEMS) {
        await saveNewsTickerItem(item);
      }
      setSuccessMsg('Default ticker items restored.');
      setTimeout(() => setSuccessMsg(''), 3000);
      await loadData();
    } catch (err) {
      console.error('Error seeding defaults:', err);
      alert('Failed to seed defaults.');
    } finally {
      setLoading(false);
    }
  };

  const getBadgeStyle = (color?: string) => {
    switch (color) {
      case 'amber':
        return 'bg-amber-400 text-slate-950 font-black';
      case 'rose':
        return 'bg-rose-500 text-white font-bold';
      case 'emerald':
        return 'bg-emerald-500 text-white font-bold';
      case 'blue':
        return 'bg-sky-500 text-slate-950 font-bold';
      case 'purple':
        return 'bg-purple-500 text-white font-bold';
      default:
        return 'bg-amber-400 text-slate-950 font-bold';
    }
  };

  const activeItems = items.filter(i => i.isActive);

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-amber-600 text-xs font-bold uppercase tracking-wider mb-1">
            <Megaphone className="w-4 h-4" />
            <span>Portal Ticker Administration</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            News Ticker Manager
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage live broadcast announcements ticker displayed across the top header of all public pages.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSeedDefaults}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Restore default announcements"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Restore Defaults</span>
          </button>

          <button
            onClick={openNewModal}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Announcement</span>
          </button>
        </div>
      </div>

      {/* Live Preview Strip */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-md">
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-800">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            Live Ticker Preview ({activeItems.length} Active Headlines)
          </span>
          <span className="text-[10px] text-slate-400">Updates sync in real-time to public portal</span>
        </div>

        {activeItems.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">No active announcements. Default fallback items will show to visitors.</p>
        ) : (
          <div className="flex items-center gap-4 overflow-x-auto py-1.5 scrollbar-thin">
            {activeItems.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-xs shrink-0 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
                <span className={`px-2 py-0.5 rounded text-[10px] tracking-wider uppercase ${getBadgeStyle(item.badgeColor)}`}>
                  {item.badgeText}
                </span>
                <span className="text-slate-200 font-medium max-w-xs truncate">{item.headline}</span>
                {item.linkUrl && (
                  <span className="text-amber-400 text-[10px] underline flex items-center gap-0.5">
                    <span>Link</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Messages */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Announcements Table / Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-600" />
            All Configured Headlines ({items.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            Loading news ticker headlines...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            No headlines created yet. Click "Add Announcement" to create one.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <div 
                key={item.id} 
                className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors ${!item.isActive ? 'opacity-60 bg-slate-50/40' : ''}`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className={`mt-0.5 px-2.5 py-1 rounded text-[10px] tracking-wider uppercase shrink-0 ${getBadgeStyle(item.badgeColor)}`}>
                    {item.badgeText}
                  </span>

                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 leading-snug">
                      {item.headline}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      {item.linkUrl && (
                        <span className="flex items-center gap-1 text-sky-600 font-mono text-[11px]">
                          <ExternalLink className="w-3 h-3" />
                          <span>{item.linkUrl}</span>
                        </span>
                      )}
                      <span>Order: #{item.order || idx + 1}</span>
                      <span className={item.isActive ? 'text-emerald-600 font-bold' : 'text-slate-400 font-medium'}>
                        {item.isActive ? '● Active' : '○ Disabled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => handleToggle(item)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      item.isActive 
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    {item.isActive ? 'Enabled' : 'Disabled'}
                  </button>

                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                    title="Edit headline"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Delete item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-150">
            
            <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-amber-400" />
                <h3 className="font-serif font-bold text-base">
                  {editingItem.id ? 'Edit Ticker Announcement' : 'New Ticker Announcement'}
                </h3>
              </div>
              <button 
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="m-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Headline Text *
                </label>
                <textarea
                  required
                  rows={3}
                  value={editingItem.headline || ''}
                  onChange={(e) => setEditingItem(prev => ({ ...prev, headline: e.target.value }))}
                  placeholder="e.g. Official Scholarship Entrance Test Announced • Submit Application & Download Slip"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    required
                    value={editingItem.badgeText || ''}
                    onChange={(e) => setEditingItem(prev => ({ ...prev, badgeText: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ADMISSIONS OPEN"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 uppercase font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Badge Theme Color
                  </label>
                  <select
                    value={editingItem.badgeColor || 'amber'}
                    onChange={(e) => setEditingItem(prev => ({ ...prev, badgeColor: e.target.value as any }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 font-semibold"
                  >
                    <option value="amber">Amber Gold</option>
                    <option value="rose">Rose Red (Urgent)</option>
                    <option value="emerald">Emerald Green</option>
                    <option value="blue">Sky Blue</option>
                    <option value="purple">Royal Purple</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Clickable Destination Link (Optional)
                </label>
                <input
                  type="text"
                  value={editingItem.linkUrl || ''}
                  onChange={(e) => setEditingItem(prev => ({ ...prev, linkUrl: e.target.value }))}
                  placeholder="e.g. /scholarship-tests or /apply"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 font-mono text-[11px]"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Relative portal routes like /apply, /scholarships, /scholarship-tests, /results
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Display Priority Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingItem.order || 1}
                    onChange={(e) => setEditingItem(prev => ({ ...prev, order: parseInt(e.target.value) || 1 }))}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-slate-900"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editingItem.isActive !== false}
                      onChange={(e) => setEditingItem(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
                    />
                    <span className="font-bold text-slate-700">Active Immediately</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Headline'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
