import React, { useEffect, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Download, 
  Star, 
  Check, 
  X, 
  Loader2, 
  Upload, 
  FileText,
  Calendar,
  Sparkles
} from 'lucide-react';
import { ProspectusVersion } from '../../types';
import { 
  getProspectuses, 
  addProspectus, 
  setCurrentProspectus, 
  deleteProspectus 
} from '../../services/prospectusService';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManageProspectus() {
  const [prospectuses, setProspectuses] = useState<ProspectusVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    year: '2026-27',
    description: '',
    pdfUrl: '',
    coverImageBase64: '',
    isCurrent: true
  });
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [pdfFileName, setPdfFileName] = useState('');

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const list = await getProspectuses();
      setProspectuses(list);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to load prospectuses.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setFormData({
      title: '',
      year: '2026-27',
      description: '',
      pdfUrl: '',
      coverImageBase64: '',
      isCurrent: true
    });
    setPdfFileName('');
    setModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingCover(true);
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 1000,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, coverImageBase64: reader.result as string }));
        setUploadingCover(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to process cover image.' });
      setUploadingCover(false);
    }
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPdfFileName(file.name);
    setUploadingPdf(true);

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, pdfUrl: reader.result as string }));
      setUploadingPdf(false);
    };
    reader.onerror = () => {
      setToast({ type: 'error', text: 'Error reading PDF file.' });
      setUploadingPdf(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.pdfUrl) {
      setToast({ type: 'error', text: 'Please provide title and attach a PDF document.' });
      return;
    }

    try {
      setSaving(true);
      await addProspectus({
        title: formData.title.trim(),
        year: formData.year.trim(),
        description: formData.description.trim(),
        pdfUrl: formData.pdfUrl,
        coverImageBase64: formData.coverImageBase64,
        isCurrent: formData.isCurrent,
        uploadedBy: 'Academy Admin'
      });

      setToast({ type: 'success', text: 'Prospectus version uploaded successfully.' });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to save prospectus.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSetCurrent = async (item: ProspectusVersion) => {
    if (!item.id) return;
    try {
      await setCurrentProspectus(item.id);
      setToast({ type: 'success', text: `"${item.title}" is now the active official prospectus.` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to update current prospectus.' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteProspectus(deleteTarget.id);
      setToast({ type: 'success', text: 'Prospectus version removed.' });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete prospectus.' });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-3.5 h-3.5 text-amber-600" />
            <span>Publications</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Academy Prospectus
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload and distribute official curriculum booklets, admissions criteria, and academic handbooks.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-sky-600/20 inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Upload New Prospectus</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-sky-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading publications...</span>
          </div>
        ) : prospectuses.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No prospectus editions uploaded yet.</p>
            <button
              onClick={openAddModal}
              className="mt-3 text-xs text-sky-600 font-bold hover:underline cursor-pointer"
            >
              Upload the current academic guide
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4">Publication / Cover</th>
                  <th className="py-3.5 px-4">Session Year</th>
                  <th className="py-3.5 px-4 text-center">Official Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prospectuses.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Cover & Title */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-16 rounded-lg overflow-hidden bg-slate-900 border border-slate-200 shrink-0 flex items-center justify-center text-white">
                          {item.coverImageBase64 ? (
                            <img
                              src={item.coverImageBase64}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <FileText className="w-6 h-6 text-amber-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900">{item.title}</div>
                          <p className="text-[11px] text-slate-500 line-clamp-1 max-w-md">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Year */}
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">
                      {item.year}
                    </td>

                    {/* Current Status Toggle */}
                    <td className="py-3.5 px-4 text-center">
                      {item.isCurrent ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-100 border border-sky-300 text-sky-800 text-xs font-bold rounded-full">
                          <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                          <span>Active Current Edition</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetCurrent(item)}
                          className="px-2.5 py-1 text-[11px] text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors font-medium border border-slate-200 cursor-pointer"
                        >
                          Set as Current
                        </button>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={item.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={`${item.title}.pdf`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors inline-block"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => setDeleteTarget({ id: item.id!, name: item.title })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete"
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

      {/* Upload Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-5">
              <div>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  Upload Prospectus Edition
                </h3>
                <p className="text-xs text-slate-500">
                  Provide session details, upload the PDF booklet and cover image.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prospectus Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. 2026-27 Official Academy Prospectus"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Session / Academic Year *
                </label>
                <input
                  type="text"
                  required
                  value={formData.year}
                  onChange={(e) => setFormData(p => ({ ...p, year: e.target.value }))}
                  placeholder="e.g. 2026-27"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description / Table of Contents Overview
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))}
                  placeholder="Summary of Cadet College syllabi, fee breakdown, physical fitness benchmarks..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500 text-xs sm:text-sm"
                />
              </div>

              {/* PDF Document Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  PDF Document Upload *
                </label>
                <label className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-4 text-center block cursor-pointer bg-slate-50 transition-colors">
                  {uploadingPdf ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin text-sky-600" />
                      <span className="text-xs font-bold text-slate-700">Attaching PDF file...</span>
                    </div>
                  ) : formData.pdfUrl ? (
                    <div className="flex items-center justify-center gap-2 text-emerald-700 font-bold text-xs">
                      <Check className="w-4 h-4" />
                      <span>PDF Document Attached: {pdfFileName || 'Ready'}</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-2">
                      <FileText className="w-8 h-8 text-sky-600 mb-1" />
                      <span className="text-xs font-bold text-slate-700">Click to select PDF file</span>
                      <span className="text-[11px] text-slate-400">Standard prospectus booklet</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={handlePdfUpload}
                    disabled={uploadingPdf}
                  />
                </label>
              </div>

              {/* Cover Image Upload */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cover Image (Optional - preview thumbnail)
                </label>
                <div className="flex items-center gap-4">
                  {formData.coverImageBase64 && (
                    <img
                      src={formData.coverImageBase64}
                      alt="Cover Preview"
                      className="w-12 h-16 object-cover rounded-lg border border-slate-200"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer transition-colors">
                    {uploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                    <span>{formData.coverImageBase64 ? 'Change Cover' : 'Upload Cover Thumbnail'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverUpload}
                      disabled={uploadingCover}
                    />
                  </label>
                </div>
              </div>

              {/* Set as Current Toggle */}
              <div className="pt-2">
                <label className="flex items-center gap-3 p-3 bg-sky-50 border border-sky-200 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isCurrent}
                    onChange={(e) => setFormData(p => ({ ...p, isCurrent: e.target.checked }))}
                    className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500"
                  />
                  <div>
                    <span className="font-bold text-xs text-sky-900 block">
                      Set as Active Current Prospectus
                    </span>
                    <span className="text-[11px] text-sky-700">
                      Featured on the public /prospectus page and primary download CTAs.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !formData.pdfUrl}
                  className="px-6 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Save & Publish</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <ConfirmDeleteModal
          isOpen={Boolean(deleteTarget)}
          itemName={deleteTarget.name}
          itemType="Prospectus Edition"
          onConfirm={confirmDelete}
          onClose={() => setDeleteTarget(null)}
          isDeleting={isDeleting}
        />
      )}

      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

    </div>
  );
}
