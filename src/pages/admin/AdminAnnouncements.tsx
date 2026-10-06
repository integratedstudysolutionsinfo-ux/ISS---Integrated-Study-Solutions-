import React, { useEffect, useState } from 'react';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { adminSaveAnnouncement } from '../../services/adminService';
import { fetchAnnouncements, Announcement } from '../../services/studentService';
import { 
  fetchAdminNewsTickerItems, 
  saveNewsTickerItem, 
  deleteNewsTickerItem, 
  toggleNewsTickerActive, 
  NewsTickerItem 
} from '../../services/newsTickerService';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { 
  Bell, 
  Plus, 
  Trash2, 
  Edit, 
  Loader2, 
  Megaphone, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  ExternalLink,
  Layers
} from 'lucide-react';

export default function AdminAnnouncements() {
  const [activeTab, setActiveTab] = useState<'announcements' | 'ticker'>('ticker');

  // Announcements state
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Exam');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; type: 'announcement' | 'ticker' } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // News Ticker state
  const [tickerItems, setTickerItems] = useState<NewsTickerItem[]>([]);
  const [loadingTicker, setLoadingTicker] = useState(true);
  const [isTickerModalOpen, setIsTickerModalOpen] = useState(false);
  const [editingTickerId, setEditingTickerId] = useState<string | null>(null);
  const [tickerHeadline, setTickerHeadline] = useState('');
  const [tickerBadgeText, setTickerBadgeText] = useState('ADMISSIONS OPEN');
  const [tickerBadgeColor, setTickerBadgeColor] = useState<NewsTickerItem['badgeColor']>('amber');
  const [tickerLinkUrl, setTickerLinkUrl] = useState('');
  const [tickerIsActive, setTickerIsActive] = useState(true);
  const [tickerOrder, setTickerOrder] = useState(1);
  const [isSubmittingTicker, setIsSubmittingTicker] = useState(false);

  async function loadAnnouncements() {
    try {
      setLoadingAnnouncements(true);
      const data = await fetchAnnouncements();
      setAnnouncements(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAnnouncements(false);
    }
  }

  async function loadTickerItems() {
    try {
      setLoadingTicker(true);
      const data = await fetchAdminNewsTickerItems();
      setTickerItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTicker(false);
    }
  }

  useEffect(() => {
    loadAnnouncements();
    loadTickerItems();
  }, []);

  // Handlers for Announcements
  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setCategory('Exam');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title || '');
    setContent(ann.content || '');
    setCategory(ann.category || 'Exam');
    setIsModalOpen(true);
  };

  const handleSubmitAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await adminSaveAnnouncement({ 
        id: editingId || `a-${Date.now()}`, 
        title, 
        content, 
        category, 
        date: new Date().toISOString().split('T')[0] 
      }, editingId || undefined);

      setIsModalOpen(false);
      setSuccessMsg(`Announcement successfully ${editingId ? 'updated' : 'published across student portals and public website'}!`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await loadAnnouncements();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handlers for News Ticker
  const handleOpenCreateTicker = () => {
    setEditingTickerId(null);
    setTickerHeadline('');
    setTickerBadgeText('ADMISSIONS OPEN');
    setTickerBadgeColor('amber');
    setTickerLinkUrl('');
    setTickerIsActive(true);
    setTickerOrder(tickerItems.length + 1);
    setIsTickerModalOpen(true);
  };

  const handleOpenEditTicker = (item: NewsTickerItem) => {
    setEditingTickerId(item.id);
    setTickerHeadline(item.headline);
    setTickerBadgeText(item.badgeText);
    setTickerBadgeColor(item.badgeColor);
    setTickerLinkUrl(item.linkUrl || '');
    setTickerIsActive(item.isActive);
    setTickerOrder(item.order || 1);
    setIsTickerModalOpen(true);
  };

  const handleSubmitTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tickerHeadline.trim()) return;

    try {
      setIsSubmittingTicker(true);
      await saveNewsTickerItem({
        id: editingTickerId || undefined,
        headline: tickerHeadline.trim(),
        badgeText: tickerBadgeText.trim().toUpperCase(),
        badgeColor: tickerBadgeColor,
        linkUrl: tickerLinkUrl.trim(),
        isActive: tickerIsActive,
        order: Number(tickerOrder) || 1
      });

      setIsTickerModalOpen(false);
      setToast({ type: 'success', text: `News Ticker headline ${editingTickerId ? 'updated' : 'added'} successfully!` });
      await loadTickerItems();
    } catch (err: any) {
      console.error(err);
      setToast({ type: 'error', text: err.message || 'Failed to save news ticker headline.' });
    } finally {
      setIsSubmittingTicker(false);
    }
  };

  const handleToggleTicker = async (item: NewsTickerItem) => {
    try {
      const nextState = !item.isActive;
      await toggleNewsTickerActive(item.id, nextState);
      setTickerItems(prev => prev.map(t => t.id === item.id ? { ...t, isActive: nextState } : t));
      setToast({ type: 'success', text: `Headline ${nextState ? 'activated on ticker' : 'hidden from ticker'}.` });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update ticker status.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'ticker') {
        await deleteNewsTickerItem(deleteTarget.id);
        setTickerItems(prev => prev.filter(t => t.id !== deleteTarget.id));
        setToast({ type: 'success', text: 'News ticker item deleted successfully.' });
      } else {
        await deleteDoc(doc(db, 'announcements', deleteTarget.id));
        setAnnouncements(prev => prev.filter(a => a.id !== deleteTarget.id));
        setToast({ type: 'success', text: 'Announcement deleted successfully.' });
      }
    } catch (err) {
      console.error("Delete error:", err);
      setToast({ type: 'error', text: 'Failed to delete item.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const getBadgeStyle = (color: NewsTickerItem['badgeColor']) => {
    switch (color) {
      case 'rose': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'emerald': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'blue': return 'bg-sky-100 text-sky-800 border-sky-300';
      case 'purple': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'amber':
      default: return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  const announcementColumns = [
    { header: 'Title', accessor: 'title' as keyof Announcement, className: 'font-bold text-slate-900' },
    { header: 'Category', accessor: 'category' as keyof Announcement, className: 'font-semibold text-blue-900' },
    { header: 'Date', accessor: 'date' as keyof Announcement },
    { header: 'Content Preview', accessor: (row: Announcement) => <span className="line-clamp-1 max-w-md">{row.content}</span> },
    {
      header: 'Actions',
      accessor: (row: Announcement) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row)} 
            className="p-1.5 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            title="Edit Announcement"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id, name: row.title, type: 'announcement' })} 
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Announcement"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider mb-2">
            <Megaphone className="w-3.5 h-3.5 text-blue-900" />
            Academy Communications
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <span>Announcements &amp; News Ticker Bar</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage both the sitewide scrolling news ticker and campus circulars published across student and public portals.
          </p>
        </div>

        {/* Action Button depending on Tab */}
        <div>
          {activeTab === 'ticker' ? (
            <button
              onClick={handleOpenCreateTicker}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Ticker Headline</span>
            </button>
          ) : (
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 bg-blue-950 hover:bg-blue-900 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>New Announcement</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-6 text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('ticker')}
          className={`py-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'ticker'
              ? 'border-amber-500 text-amber-700 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Megaphone className="w-4 h-4 text-amber-600" />
          <span>Live News Ticker Bar ({tickerItems.filter(t => t.isActive).length} Active)</span>
        </button>

        <button
          onClick={() => setActiveTab('announcements')}
          className={`py-3 border-b-2 flex items-center gap-2 cursor-pointer transition-colors ${
            activeTab === 'announcements'
              ? 'border-blue-950 text-blue-950 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Bell className="w-4 h-4 text-blue-900" />
          <span>Campus Circulars &amp; Notices ({announcements.length})</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold">
          {successMsg}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: NEWS TICKER BAR MANAGEMENT */}
      {/* ========================================================================= */}
      {activeTab === 'ticker' && (
        <div className="space-y-6">
          
          {/* Live Preview Box */}
          <div className="bg-slate-900 rounded-2xl p-4 border border-amber-500/30 text-white space-y-2">
            <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Live News Ticker Preview (Sitewide Below Header)
              </span>
              <span className="text-slate-400 font-normal">Active Headlines: {tickerItems.filter(t => t.isActive).length}</span>
            </div>

            <div className="bg-blue-950/80 border border-blue-900 rounded-xl px-4 py-2.5 flex items-center gap-3 overflow-hidden text-xs">
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold text-[10px] tracking-wider uppercase shrink-0">
                Latest Updates
              </span>

              <div className="flex-1 truncate space-x-6 text-slate-200">
                {tickerItems.filter(t => t.isActive).map(t => (
                  <span key={t.id} className="inline-flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase border ${getBadgeStyle(t.badgeColor)}`}>
                      {t.badgeText}
                    </span>
                    <span className="font-semibold">{t.headline}</span>
                    <span className="text-amber-400 text-xs">✦</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Ticker Items Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Configured Ticker Headlines</h3>
                <p className="text-xs text-slate-500">Enable, disable, or edit ticker items displayed in the public horizontal marquee.</p>
              </div>
              <button
                onClick={handleOpenCreateTicker}
                className="px-3.5 py-1.5 bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                + Add Headline
              </button>
            </div>

            {loadingTicker ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                <p className="text-xs font-bold">Loading ticker items...</p>
              </div>
            ) : tickerItems.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No ticker headlines configured yet. Click "Add Ticker Headline" above to create one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Category Badge</th>
                      <th className="py-3 px-4">Headline Text</th>
                      <th className="py-3 px-4">Target Link</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                    {tickerItems.map((item, index) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-500">
                          #{item.order || index + 1}
                        </td>

                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${getBadgeStyle(item.badgeColor)}`}>
                            {item.badgeText}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-semibold text-slate-900 max-w-md">
                          {item.headline}
                        </td>

                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {item.linkUrl ? (
                            <span className="text-blue-700 font-medium flex items-center gap-1">
                              <span>{item.linkUrl}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">None (Plain text)</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => handleToggleTicker(item)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border cursor-pointer transition-colors ${
                              item.isActive 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' 
                                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {item.isActive ? 'Active' : 'Hidden'}
                          </button>
                        </td>

                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditTicker(item)}
                              className="p-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Headline"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget({ id: item.id, name: item.headline, type: 'ticker' })}
                              className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                              title="Delete Headline"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: GENERAL CAMPUS CIRCULARS */}
      {/* ========================================================================= */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <DataTable
            data={announcements}
            columns={announcementColumns}
            searchKey="title"
            searchPlaceholder="Search announcement title..."
            pageSize={5}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* NEWS TICKER MODAL (Create / Edit) */}
      {/* ========================================================================= */}
      {isTickerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingTickerId ? 'Edit News Ticker Headline' : 'Add News Ticker Headline'}
                  </h3>
                  <p className="text-xs text-slate-500">Displayed in the sitewide marquee below navbar</p>
                </div>
              </div>
              <button 
                onClick={() => setIsTickerModalOpen(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitTicker} className="space-y-4 text-xs font-medium text-slate-700">
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Headline Text *
                </label>
                <input
                  type="text"
                  required
                  value={tickerHeadline}
                  onChange={e => setTickerHeadline(e.target.value)}
                  placeholder="e.g. Admissions Open for Cadet College Entry Test & F.Sc Coaching 2026-27"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-900 focus:outline-none text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Badge Category Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={tickerBadgeText}
                    onChange={e => setTickerBadgeText(e.target.value.toUpperCase())}
                    placeholder="ADMISSIONS OPEN"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold uppercase focus:ring-2 focus:ring-blue-900 focus:outline-none text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['ADMISSIONS', 'SCHOLARSHIP', 'URGENT', 'EXAM NOTICE', 'RESULTS OUT'].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setTickerBadgeText(preset)}
                        className="text-[9px] px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 font-semibold cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Badge Color Theme *
                  </label>
                  <select
                    value={tickerBadgeColor}
                    onChange={e => setTickerBadgeColor(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-900 focus:outline-none bg-white text-slate-900"
                  >
                    <option value="amber">Amber / Gold (Standard)</option>
                    <option value="emerald">Emerald Green (Success / Verified)</option>
                    <option value="rose">Rose Red (Urgent / Alert)</option>
                    <option value="blue">Sky Blue (Academic / General)</option>
                    <option value="purple">Purple (Distinction / Special)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                  Target Page Link (Optional)
                </label>
                <input
                  type="text"
                  value={tickerLinkUrl}
                  onChange={e => setTickerLinkUrl(e.target.value)}
                  placeholder="e.g. /scholarship-tests or /apply"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-900 focus:outline-none text-slate-900"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[
                    { label: 'Scholarship Tests', url: '/scholarship-tests' },
                    { label: 'Roll Number Slips', url: '/scholarship-roll-numbers' },
                    { label: 'Apply Online', url: '/apply' },
                    { label: 'Results', url: '/scholarship-results' },
                    { label: 'Courses', url: '/courses' }
                  ].map(p => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setTickerLinkUrl(p.url)}
                      className="text-[9px] px-2 py-0.5 bg-blue-50 text-blue-900 hover:bg-blue-100 rounded font-semibold cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={tickerOrder}
                    onChange={e => setTickerOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-mono font-bold focus:ring-2 focus:ring-blue-900 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tickerIsActive}
                      onChange={e => setTickerIsActive(e.target.checked)}
                      className="w-4 h-4 text-amber-500 rounded border-slate-300 focus:ring-amber-500"
                    />
                    <span className="text-xs font-bold text-slate-900">Show on Live Ticker</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTickerModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTicker}
                  className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmittingTicker && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingTickerId ? 'Save Changes' : 'Add to News Ticker'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ANNOUNCEMENT MODAL */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">Campus Broadcast</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{editingId ? 'Edit Circular' : 'New Circular / Notice'}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold">✕</button>
            </div>

            <form onSubmit={handleSubmitAnnouncement} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Notice Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cadet College Hasan Abdal Mock Schedule"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Target Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                >
                  <option value="Exam">Exam / Test Series Notice</option>
                  <option value="Admission">Admissions Alert</option>
                  <option value="Holiday">Academy Holiday / Schedule</option>
                  <option value="General">General Campus Notice</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Detailed Message *</label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write announcement body..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Publishing...' : (editingId ? 'Save Changes' : 'Publish Announcement')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.name || ''}
        itemType={deleteTarget?.type === 'ticker' ? 'ticker headline' : 'announcement'}
        isDeleting={isDeleting}
      />

      {/* Toast Notification */}
      <ToastNotification
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
