import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { savePrestigeWallEntry, PrestigeWallEntry } from '../../services/networkService';
import imageCompression from 'browser-image-compression';
import { ArrowLeft, Save, Loader2, Upload, Camera, Trash2, Sparkles, Globe, GraduationCap } from 'lucide-react';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function PrestigeWallForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [institutionName, setInstitutionName] = useState('');
  const [institutionLogoBase64, setInstitutionLogoBase64] = useState('');
  const [country, setCountry] = useState('United States');
  const [inspiredLine, setInspiredLine] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [featured, setFeatured] = useState<boolean>(true);

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (isEdit && id) {
      async function loadEntry() {
        try {
          setLoadingInitial(true);
          const snap = await getDoc(doc(db, 'prestige_wall', id!));
          if (snap.exists()) {
            const data = snap.data() as PrestigeWallEntry;
            setInstitutionName(data.institutionName || '');
            setInstitutionLogoBase64(data.institutionLogoBase64 || '');
            setCountry(data.country || 'United States');
            setInspiredLine(data.inspiredLine || '');
            setDisplayOrder(data.displayOrder || 1);
            setFeatured(data.featured ?? true);
          } else {
            setToast({ type: 'error', text: 'Prestige Wall entry not found.' });
          }
        } catch (err) {
          console.error("Error loading entry:", err);
          setToast({ type: 'error', text: 'Failed to load entry details.' });
        } finally {
          setLoadingInitial(false);
        }
      }
      loadEntry();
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
        setInstitutionLogoBase64(reader.result as string);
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
    if (!institutionName.trim() || !inspiredLine.trim()) {
      setToast({ type: 'error', text: 'Please fill in the institution name and inspired line.' });
      return;
    }

    try {
      setSaving(true);
      await savePrestigeWallEntry({
        institutionName,
        institutionLogoBase64,
        country,
        inspiredLine,
        displayOrder: Number(displayOrder) || 1,
        featured
      }, id);

      setToast({ type: 'success', text: `Prestige Wall entry saved successfully.` });
      setTimeout(() => navigate('/admin/prestige-wall'), 1200);
    } catch (err) {
      console.error("Save error:", err);
      setToast({ type: 'error', text: 'Failed to save entry.' });
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20 font-['Poppins',sans-serif]">
      
      {/* Back button */}
      <div>
        <Link 
          to="/admin/prestige-wall" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Prestige Wall</span>
        </Link>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl space-y-8">
        
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Tribute Wall Registry</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900">
            {isEdit ? 'Edit Tribute Institution' : 'Add Tribute Institution'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Specify the institutional details and reverent philosophical line honoring this historic seat of excellence.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Logo Upload Card */}
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 p-2 flex items-center justify-center flex-shrink-0 relative overflow-hidden">
              {institutionLogoBase64 ? (
                <img 
                  src={institutionLogoBase64} 
                  alt="Institution Logo" 
                  className="max-h-full max-w-full object-contain" 
                />
              ) : (
                <GraduationCap className="w-8 h-8 text-slate-400" />
              )}
              {compressing && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Institution Crest / Logo</h4>
              <p className="text-xs text-slate-500">Upload a crisp PNG, SVG, or JPEG emblem. Automatically compressed under 300KB.</p>
              
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-950 text-white rounded-xl text-xs font-semibold hover:bg-blue-900 transition-colors cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>{institutionLogoBase64 ? 'Replace Crest' : 'Upload Crest'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>

                {institutionLogoBase64 && (
                  <button 
                    type="button" 
                    onClick={() => setInstitutionLogoBase64('')}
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
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Institution Name *</label>
              <input 
                type="text" 
                required 
                value={institutionName} 
                onChange={e => setInstitutionName(e.target.value)} 
                placeholder="e.g. Harvard University" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Country *</label>
              <input 
                type="text" 
                required 
                value={country} 
                onChange={e => setCountry(e.target.value)} 
                placeholder="e.g. United States, United Kingdom, Pakistan" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Display Order</label>
              <input 
                type="number" 
                value={displayOrder} 
                onChange={e => setDisplayOrder(Number(e.target.value))} 
                min={1} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Inspired Tribute Line (Philosophical Reverence) *</label>
              <textarea 
                rows={3} 
                required 
                value={inspiredLine} 
                onChange={e => setInspiredLine(e.target.value)} 
                placeholder="e.g. For nearly four centuries, Harvard has defined the pursuit of truth (Veritas) and set the global benchmark for intellectual discipline." 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-hidden leading-relaxed font-serif"
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-3 pt-2">
              <input 
                type="checkbox" 
                id="featuredCheck" 
                checked={featured} 
                onChange={e => setFeatured(e.target.checked)} 
                className="w-4 h-4 text-amber-600 rounded-sm focus:ring-amber-500 cursor-pointer"
              />
              <label htmlFor="featuredCheck" className="text-xs font-semibold text-slate-700 cursor-pointer">
                Highlight as Featured Institution on Tribute Wall
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
            <button 
              type="button" 
              onClick={() => navigate('/admin/prestige-wall')} 
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={saving} 
              className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <Save className="w-4 h-4 text-amber-400" />}
              <span>{isEdit ? 'Update Entry' : 'Save Entry'}</span>
            </button>
          </div>

        </form>

      </div>

      <ToastNotification toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
