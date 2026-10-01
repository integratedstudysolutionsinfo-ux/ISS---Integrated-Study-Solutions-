import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  fetchPartnerInstitutions, 
  deletePartnerInstitution, 
  PartnerInstitution 
} from '../../services/networkService';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { Handshake, Plus, Edit, Trash2, Loader2, ExternalLink, Building2, AlertTriangle } from 'lucide-react';

export default function ManagePartners() {
  const [partners, setPartners] = useState<PartnerInstitution[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<PartnerInstitution | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchPartnerInstitutions();
      setPartners(data);
    } catch (err) {
      console.error("Error loading partners:", err);
      setToast({ type: 'error', text: 'Failed to load partner institutions.' });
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
      await deletePartnerInstitution(deleteTarget.id);
      setPartners(prev => prev.filter(p => p.id !== deleteTarget.id));
      setToast({ type: 'success', text: `Removed "${deleteTarget.partnerName}" from partners.` });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Error deleting partner:", err);
      setToast({ type: 'error', text: 'Failed to delete partner.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 pb-16 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider mb-2">
            <Handshake className="w-3.5 h-3.5 text-blue-700" />
            <span>Our Network</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Manage Partner Institutions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Maintain official hospital training partners, academic affiliations, and regulatory collaborators.
          </p>
        </div>

        <Link
          to="/admin/partners/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-sky-400" />
          <span>Add Partner Institution</span>
        </Link>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-blue-950 animate-spin" />
          </div>
        ) : partners.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No partner institutions found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">Register accredited hospital or institutional collaborations.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 font-bold">
                  <th className="p-4 sm:p-5">Emblem</th>
                  <th className="p-4 sm:p-5">Partner Name</th>
                  <th className="p-4 sm:p-5">Partnership Type</th>
                  <th className="p-4 sm:p-5">Collaboration Scope</th>
                  <th className="p-4 sm:p-5 text-center">Order</th>
                  <th className="p-4 sm:p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {partners.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Logo */}
                    <td className="p-4 sm:p-5">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {item.partnerLogoBase64 ? (
                          <img 
                            src={item.partnerLogoBase64} 
                            alt={item.partnerName} 
                            className="max-h-full max-w-full object-contain" 
                          />
                        ) : (
                          <Building2 className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                    </td>

                    {/* Name & Website */}
                    <td className="p-4 sm:p-5 font-bold text-slate-900">
                      <div>{item.partnerName}</div>
                      {item.websiteUrl && (
                        <a 
                          href={item.websiteUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-sky-600 hover:text-sky-700 mt-1 font-normal"
                        >
                          <span>{item.websiteUrl.replace(/^https?:\/\//, '')}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>

                    {/* Partnership Type */}
                    <td className="p-4 sm:p-5 text-xs">
                      <span className="inline-block px-2.5 py-1 rounded-full font-bold bg-slate-100 text-slate-800 text-[11px]">
                        {item.partnershipType}
                      </span>
                    </td>

                    {/* Description */}
                    <td className="p-4 sm:p-5 text-xs text-slate-600 max-w-xs truncate" title={item.description}>
                      {item.description}
                    </td>

                    {/* Display Order */}
                    <td className="p-4 sm:p-5 text-center font-mono font-bold text-xs text-slate-500">
                      #{item.displayOrder || 1}
                    </td>

                    {/* Actions */}
                    <td className="p-4 sm:p-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/partners/edit/${item.id}`)}
                          className="p-2 text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          title="Edit Partner"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                          title="Delete Partner"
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
              <h3 className="text-lg font-bold text-slate-900">Remove Partner Institution?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to remove <strong>{deleteTarget.partnerName}</strong>? This cannot be undone.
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
