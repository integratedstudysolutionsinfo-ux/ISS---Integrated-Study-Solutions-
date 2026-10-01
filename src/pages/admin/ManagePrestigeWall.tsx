import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  fetchPrestigeWallEntries, 
  deletePrestigeWallEntry, 
  PrestigeWallEntry 
} from '../../services/networkService';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { Sparkles, Plus, Edit, Trash2, ArrowLeft, Loader2, Globe, GraduationCap, AlertTriangle } from 'lucide-react';

export default function ManagePrestigeWall() {
  const [entries, setEntries] = useState<PrestigeWallEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PrestigeWallEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchPrestigeWallEntries();
      setEntries(data);
    } catch (err) {
      console.error("Error loading prestige wall entries:", err);
      setToast({ type: 'error', text: 'Failed to load Prestige Wall entries.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      setIsDeleting(true);
      await deletePrestigeWallEntry(deleteTarget.id);
      setEntries(prev => prev.filter(e => e.id !== deleteTarget.id));
      setToast({ type: 'success', text: `Removed "${deleteTarget.institutionName}" from Prestige Wall.` });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Error deleting entry:", err);
      setToast({ type: 'error', text: 'Failed to delete entry.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 font-['Poppins',sans-serif]">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Our Network</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
            Manage Prestige Wall
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Curate the hall of homage and inspirational institutions displayed to students.
          </p>
        </div>

        <Link
          to="/admin/prestige-wall/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          <span>Add Institution Entry</span>
        </Link>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No Prestige Wall entries found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">Add an honored institution to inspire cadets and scholars.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 font-bold">
                  <th className="p-4 sm:p-5">Logo</th>
                  <th className="p-4 sm:p-5">Institution</th>
                  <th className="p-4 sm:p-5">Country</th>
                  <th className="p-4 sm:p-5">Inspired Tribute Line</th>
                  <th className="p-4 sm:p-5 text-center">Order</th>
                  <th className="p-4 sm:p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {entries.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Logo Avatar */}
                    <td className="p-4 sm:p-5">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {item.institutionLogoBase64 ? (
                          <img 
                            src={item.institutionLogoBase64} 
                            alt={item.institutionName} 
                            className="max-h-full max-w-full object-contain" 
                          />
                        ) : (
                          <GraduationCap className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                    </td>

                    {/* Name */}
                    <td className="p-4 sm:p-5 font-serif font-bold text-slate-900">
                      <div>{item.institutionName}</div>
                      {item.featured && (
                        <span className="inline-block px-2 py-0.5 mt-1 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-md border border-amber-200">
                          Featured
                        </span>
                      )}
                    </td>

                    {/* Country */}
                    <td className="p-4 sm:p-5 text-xs text-slate-600 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.country}</span>
                      </span>
                    </td>

                    {/* Inspired Line */}
                    <td className="p-4 sm:p-5 text-xs text-slate-600 max-w-xs font-serif italic truncate" title={item.inspiredLine}>
                      "{item.inspiredLine}"
                    </td>

                    {/* Display Order */}
                    <td className="p-4 sm:p-5 text-center font-mono font-bold text-xs text-slate-500">
                      #{item.displayOrder || 1}
                    </td>

                    {/* Actions */}
                    <td className="p-4 sm:p-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/prestige-wall/edit/${item.id}`)}
                          className="p-2 text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          title="Edit Entry"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                          title="Delete Entry"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Remove from Prestige Wall?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to remove <strong>{deleteTarget.institutionName}</strong>? This cannot be undone.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

    </div>
  );
}
