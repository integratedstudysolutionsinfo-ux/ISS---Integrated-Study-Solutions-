import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { savePartnerInstitution, PartnerInstitution } from '../../services/networkService';
import imageCompression from 'browser-image-compression';
import { ArrowLeft, Save, Loader2, Upload, Trash2, Handshake, Building2, Globe } from 'lucide-react';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function PartnerForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [partnerName, setPartnerName] = useState('');
  const [partnerLogoBase64, setPartnerLogoBase64] = useState('');
  const [partnershipType, setPartnershipType] = useState('Academic Affiliation');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(1);

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (isEdit && id) {
      async function loadPartner() {
        try {
          setLoadingInitial(true);
          const snap = await getDoc(doc(db, 'partner_institutions', id!));
          if (snap.exists()) {
            const data = snap.data() as PartnerInstitution;
            setPartnerName(data.partnerName || '');
            setPartnerLogoBase64(data.partnerLogoBase64 || '');
            setPartnershipType(data.partnershipType || 'Academic Affiliation');
            setDescription(data.description || '');
            setWebsiteUrl(data.websiteUrl || '');
            setDisplayOrder(data.displayOrder || 1);
          } else {
            setToast({ type: 'error', text: 'Partner institution not found.' });
          }
        } catch (err) {
          console.error("Error loading partner:", err);
          setToast({ type: 'error', text: 'Failed to load partner details.' });
        } finally {
          setLoadingInitial(false);
        }
      }
      loadPartner();
    }
  }, [id, isEdit]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setCompressing(true);
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 800,
        useWebWorker: true,
        fileType: 'image/png'
      };
      const compressedBlob = await imageCompression(file, options);
      const reader = new FileReader();
      reader.readAsDataURL(compressedBlob);
      reader.onloadend = () => {
        setPartnerLogoBase64(reader.result as string);
        setCompressing(false);
      };
    } catch (err) {
      console.error("Compression error:", err);
      setToast({ type: 'error', text: 'Failed to compress image. Please choose another file.' });
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !description.trim()) {
      setToast({ type: 'error', text: 'Please fill in the partner name and description.' });
      return;
    }

    try {
      setSaving(true);
      await savePartnerInstitution({
        partnerName,
        partnerLogoBase64,
        partnershipType,
        description,
        websiteUrl,
        displayOrder: Number(displayOrder) || 1
      }, id);

      setToast({ type: 'success', text: `Partner institution saved successfully.` });
      setTimeout(() => navigate('/admin/partners'), 1200);
    } catch (err) {
      console.error("Save error:", err);
      setToast({ type: 'error', text: 'Failed to save partner institution.' });
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-950 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20 font-['Poppins',sans-serif]">
      
      {/* Back Link */}
      <div>
        <Link 
          to="/admin/partners" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Partner Institutions</span>
        </Link>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl space-y-8">
        
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider mb-2">
            <Handshake className="w-3.5 h-3.5 text-blue-700" />
            <span>Institutional Partner Registry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {isEdit ? 'Edit Partner Institution' : 'Add Partner Institution'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure partner details, type of formal collaboration, and official web link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Logo Card */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 p-2 flex items-center justify-center flex-shrink-0 relative overflow-hidden">
              {partnerLogoBase64 ? (
                <img 
                  src={partnerLogoBase64} 
                  alt="Partner Logo" 
                  className="max-h-full max-w-full object-contain" 
                />
              ) : (
                <Building2 className="w-8 h-8 text-slate-400" />
              )}
              {compressing && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Partner Emblem / Logo</h4>
              <p className="text-xs text-slate-500">Upload official logo (PNG, JPG). Compressed under 300KB.</p>
              
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-950 text-white rounded-xl text-xs font-semibold hover:bg-blue-900 transition-colors cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-sky-400" />
                  <span>{partnerLogoBase64 ? 'Replace Logo' : 'Upload Logo'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>

                {partnerLogoBase64 && (
                  <button 
                    type="button" 
                    onClick={() => setPartnerLogoBase64('')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-semibold hover:bg-red-100 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Partner Organization Name *</label>
              <input 
                type="text" 
                required 
                value={partnerName} 
                onChange={e => setPartnerName(e.target.value)} 
                placeholder="e.g. Pakistan Medical & Dental Council (PMDC)" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Partnership Type *</label>
              <select 
                value={partnershipType} 
                onChange={e => setPartnershipType(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Academic Affiliation">Academic Affiliation</option>
                <option value="Clinical Training Partner">Clinical Training Partner</option>
                <option value="Curriculum Collaborator">Curriculum Collaborator</option>
                <option value="Regulatory Body">Regulatory Body</option>
                <option value="Industry Partner">Industry Partner</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Display Order</label>
              <input 
                type="number" 
                value={displayOrder} 
                onChange={e => setDisplayOrder(Number(e.target.value))} 
                min={1} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Official Website URL</label>
              <input 
                type="url" 
                value={websiteUrl} 
                onChange={e => setWebsiteUrl(e.target.value)} 
                placeholder="https://pmdc.pk" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description of Collaboration *</label>
              <textarea 
                rows={3} 
                required 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="Factual scope of the affiliation (e.g. Statutory regulatory body overseeing curriculum compliance and licensing exams)..." 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden leading-relaxed"
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
            <button 
              type="button" 
              onClick={() => navigate('/admin/partners')} 
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={saving} 
              className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin text-sky-400" /> : <Save className="w-4 h-4 text-sky-400" />}
              <span>{isEdit ? 'Update Partner' : 'Save Partner'}</span>
            </button>
          </div>

        </form>

      </div>

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
