import React, { useEffect, useState } from 'react';
import { adminFetchSettings, adminSaveSettings } from '../../services/adminService';
import { normalizeAcademySettings, DEFAULT_ACADEMY_SETTINGS } from '../../services/db';
import { 
  Settings as SettingsIcon, 
  Save, 
  CheckCircle2, 
  Loader2, 
  Building, 
  Globe, 
  Image, 
  Landmark, 
  FileText,
  Target,
  ShieldCheck,
  History,
  Sparkles,
  Plus,
  Trash2,
  ListCollapse
} from 'lucide-react';

export default function AdminSettings() {
  const [name, setName] = useState('INTEGRATED STUDY SOLUTIONS (ISS)');
  const [tagline, setTagline] = useState('Integrated Study Solutions — Fides, Veritas, Ingenium');
  const [phone, setPhone] = useState('+92 300 5020980');
  const [email, setEmail] = useState('integratedstudysolutionsinfo@gmail.com');
  const [address, setAddress] = useState('ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda');
  const [logoUrl, setLogoUrl] = useState('/isslogo.jpg');
  
  // Banking & Financial Settings
  const [bankName, setBankName] = useState('Bank Al Habib Limited');
  const [accountTitle, setAccountTitle] = useState('Integrated Study Solutions');
  const [accountNumber, setAccountNumber] = useState('00920084329101');
  const [iban, setIban] = useState('PK65BAHL00920084329101');
  const [jazzCashNumber, setJazzCashNumber] = useState('03005020980');
  const [supportEmail, setSupportEmail] = useState('integratedstudysolutionsinfo@gmail.com');

  // Social handles
  const [facebook, setFacebook] = useState('https://facebook.com/IntegratedStudySolutions');
  const [instagram, setInstagram] = useState('https://instagram.com/iss_academy');
  const [whatsapp, setWhatsapp] = useState('+92 300 5020980');

  // Dynamic About Us Page Content (Mission/Vision/Intro)
  const [aboutIntro, setAboutIntro] = useState('');
  const [aboutHistory, setAboutHistory] = useState('');
  const [aboutMission, setAboutMission] = useState('');
  const [aboutVision, setAboutVision] = useState('');

  // 1. History & Establishment Subfields
  const [historyBadge, setHistoryBadge] = useState('OUR HISTORY & ESTABLISHMENT');
  const [historyHeading, setHistoryHeading] = useState('Excellence Grounded in Dedication & Proven Pedagogy');
  const [historyParagraph, setHistoryParagraph] = useState('');
  const [historyStat1Value, setHistoryStat1Value] = useState('3,500+');
  const [historyStat1Label, setHistoryStat1Label] = useState('Students Mentored');
  const [historyStat2Value, setHistoryStat2Value] = useState('Top 1%');
  const [historyStat2Label, setHistoryStat2Label] = useState('Selection Rate');
  const [historyCampusImageUrl, setHistoryCampusImageUrl] = useState('');
  const [historyCampusCaptionTitle, setHistoryCampusCaptionTitle] = useState('Integrated Study Solutions — Fides, Veritas, Ingenium');
  const [historyCampusCaptionText, setHistoryCampusCaptionText] = useState('Guiding principles of academic rigor and character building.');

  // 2. Campus Infrastructure Subfields
  const [infraBadge, setInfraBadge] = useState('CAMPUS INFRASTRUCTURE');
  const [infraHeading, setInfraHeading] = useState('Modern Facilities Built for Purpose');
  const [infraItems, setInfraItems] = useState<Array<{ id: string; title: string; description: string; color: string }>>([]);
  
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await adminFetchSettings();
        setName(data.name || 'INTEGRATED STUDY SOLUTIONS (ISS)');
        setTagline(data.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium');
        const normalizedSettings = normalizeAcademySettings(data);
        setPhone(normalizedSettings.phone || DEFAULT_ACADEMY_SETTINGS.phone);
        setEmail(data.email || 'integratedstudysolutionsinfo@gmail.com');
        const cleanLogoUrl = (!data.logoUrl || data.logoUrl.includes('AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE')) ? '/isslogo.jpg' : data.logoUrl;
        setLogoUrl(cleanLogoUrl);
        
        // Banking fields
        setBankName(data.bankName || 'Bank Al Habib Limited');
        setAccountTitle(data.accountTitle || 'Integrated Study Solutions');
        setAccountNumber(data.accountNumber || '00920084329101');
        setIban(data.iban || 'PK65BAHL00920084329101');
        setJazzCashNumber(data.jazzCashNumber || '03005020980');
        setSupportEmail(data.supportEmail || 'integratedstudysolutionsinfo@gmail.com');

        setFacebook(data.facebook || 'https://facebook.com/IntegratedStudySolutions');
        setInstagram(data.instagram || 'https://instagram.com/iss_academy');
        setWhatsapp(normalizedSettings.whatsapp || '');

        // About Us Page Content
        setAboutIntro(data.aboutIntro || '');
        setAboutHistory(data.aboutHistory || '');
        setAboutMission(data.aboutMission || '');
        setAboutVision(data.aboutVision || '');

        // History Subfields
        setHistoryBadge(data.history?.badge || 'OUR HISTORY & ESTABLISHMENT');
        setHistoryHeading(data.history?.heading || 'Excellence Grounded in Dedication & Proven Pedagogy');
        setHistoryParagraph(data.history?.paragraph || data.aboutHistory || '');
        setHistoryStat1Value(data.history?.statCard1?.value || '3,500+');
        setHistoryStat1Label(data.history?.statCard1?.label || 'Students Mentored');
        setHistoryStat2Value(data.history?.statCard2?.value || 'Top 1%');
        setHistoryStat2Label(data.history?.statCard2?.label || 'Selection Rate');
        setHistoryCampusImageUrl(data.history?.campusImageUrl || 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800');
        setHistoryCampusCaptionTitle(data.history?.campusCaptionTitle || 'Integrated Study Solutions — Fides, Veritas, Ingenium');
        setHistoryCampusCaptionText(data.history?.campusCaptionText || 'Guiding principles of academic rigor and character building.');

        // Infrastructure Subfields
        setInfraBadge(data.infrastructure?.badge || 'CAMPUS INFRASTRUCTURE');
        setInfraHeading(data.infrastructure?.heading || 'Modern Facilities Built for Purpose');
        setInfraItems(data.infrastructure?.items || [
          { id: "1", title: "Computer-Based Testing Lab", description: "Equipped with computerized testing terminals for MDCAT, Cadet College, and intelligence mock tests simulating official examination conditions.", color: "blue" },
          { id: "2", title: "Air-Conditioned Lecture Theatres", description: "Smart interactive lecture rooms with audiovisual aids, comfortable ergonomic seating, and distraction-free academic focus.", color: "amber" },
          { id: "3", title: "Personalized Doubt Counters", description: "Dedicated mentor consultation desks where students resolve complex problem-solving questions one-on-one with faculty.", color: "green" }
        ]);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleAddInfraItem = () => {
    const newItem = {
      id: `infra-${Date.now()}`,
      title: '',
      description: '',
      color: 'blue'
    };
    setInfraItems(prev => [...prev, newItem]);
  };

  const handleRemoveInfraItem = (itemId: string) => {
    setInfraItems(prev => prev.filter(item => item.id !== itemId));
  };

  const handleUpdateInfraItem = (itemId: string, field: string, value: string) => {
    setInfraItems(prev => prev.map(item => {
      if (item.id === itemId) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await adminSaveSettings({
        name,
        tagline,
        phone,
        email,
        address,
        logoUrl,
        bankName,
        accountTitle,
        accountNumber,
        iban,
        jazzCashNumber,
        supportEmail,
        facebook,
        instagram,
        whatsapp,
        aboutIntro,
        aboutHistory: historyParagraph || aboutHistory, // keep in sync
        aboutMission,
        aboutVision,
        history: {
          badge: historyBadge,
          heading: historyHeading,
          paragraph: historyParagraph,
          statCard1: { value: historyStat1Value, label: historyStat1Label },
          statCard2: { value: historyStat2Value, label: historyStat2Label },
          campusImageUrl: historyCampusImageUrl,
          campusCaptionTitle: historyCampusCaptionTitle,
          campusCaptionText: historyCampusCaptionText
        },
        infrastructure: {
          badge: infraBadge,
          heading: infraHeading,
          items: infraItems
        }
      });
      setSuccessMsg('Academy Hub Settings & About Us Page Content (settings/academy) updated and synced successfully!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setSuccessMsg(''), 4500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-blue-900" />
          <span>Global Academy Settings Hub</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure academy name, branding tagline, telephone numbers, banking payment details, and About Us contents stored at <code className="bg-slate-100 px-1.5 py-0.5 rounded text-blue-900 font-mono text-xs">settings/academy</code>.
        </p>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMsg}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200">
        <form onSubmit={handleSave} className="space-y-8">
          
          {/* Academy Branding Section */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
              <Building className="w-4 h-4 text-blue-900" />
              <span>Academy Branding &amp; Identity</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Official Academy Name *</label>
                <input 
                  type="text" 
                  required
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Motto / Tagline *</label>
                <input 
                  type="text" 
                  required
                  value={tagline} 
                  onChange={(e) => setTagline(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Image className="w-3.5 h-3.5 text-slate-500" />
                <span>Academy Logo Image URL</span>
              </label>
              <input 
                type="text" 
                required
                value={logoUrl} 
                onChange={(e) => setLogoUrl(e.target.value)} 
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
            </div>
          </div>

          {/* Banking & Financial Details Section */}
          <div className="bg-emerald-50/30 p-5 rounded-2xl border border-emerald-200/80 space-y-4">
            <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-2 border-b border-emerald-200/80 pb-2">
              <Landmark className="w-4 h-4 text-emerald-800" />
              <span>Official Bank Accounts &amp; PDF Voucher Instructions</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Bank Name *</label>
                <input 
                  type="text" 
                  required
                  value={bankName} 
                  onChange={(e) => setBankName(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Account Title *</label>
                <input 
                  type="text" 
                  required
                  value={accountTitle} 
                  onChange={(e) => setAccountTitle(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Account Number *</label>
                <input 
                  type="text" 
                  required
                  value={accountNumber} 
                  onChange={(e) => setAccountNumber(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">IBAN Number *</label>
                <input 
                  type="text" 
                  required
                  value={iban} 
                  onChange={(e) => setIban(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">JazzCash Till &amp; Helpline *</label>
                <input 
                  type="text" 
                  required
                  value={jazzCashNumber} 
                  onChange={(e) => setJazzCashNumber(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Finance Receipt Email *</label>
                <input 
                  type="email" 
                  required
                  value={supportEmail} 
                  onChange={(e) => setSupportEmail(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>
            </div>
          </div>

          {/* Contact Details Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
              <Globe className="w-4 h-4 text-blue-900" />
              <span>Campus Contact &amp; Location</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Contact Telephone *</label>
                <input 
                  type="text" 
                  required
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Official Email Address *</label>
                <input 
                  type="email" 
                  required
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Campus Physical Address *</label>
              <input 
                type="text" 
                required
                value={address} 
                onChange={(e) => setAddress(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
            </div>
          </div>

          {/* Social Media Section */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Facebook Page URL</label>
              <input 
                type="url" 
                value={facebook} 
                onChange={(e) => setFacebook(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Instagram Handle URL</label>
              <input 
                type="url" 
                value={instagram} 
                onChange={(e) => setInstagram(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">WhatsApp Support Line</label>
              <input 
                type="text" 
                value={whatsapp} 
                onChange={(e) => setWhatsapp(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
            </div>
          </div>

          {/* SECTION: About Us — History & Establishment */}
          <div className="bg-amber-50/30 p-5 sm:p-6 rounded-2xl border border-amber-200/80 space-y-5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-amber-200/60 pb-3">
              <History className="w-4 h-4 text-amber-600" />
              <span>About Us — History &amp; Establishment</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Section Badge</label>
                <input 
                  type="text" 
                  value={historyBadge} 
                  onChange={(e) => setHistoryBadge(e.target.value)} 
                  placeholder="OUR HISTORY & ESTABLISHMENT"
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Main Heading</label>
                <input 
                  type="text" 
                  value={historyHeading} 
                  onChange={(e) => setHistoryHeading(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Narrative Paragraph (Large)</label>
              <textarea 
                rows={5} 
                value={historyParagraph} 
                onChange={(e) => setHistoryParagraph(e.target.value)} 
                placeholder="Narrate the history and establishment of the academy..."
                className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none resize-none" 
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-100 pt-4">
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Stat Card 1 (Blue)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Value</label>
                    <input 
                      type="text" 
                      value={historyStat1Value} 
                      onChange={(e) => setHistoryStat1Value(e.target.value)} 
                      placeholder="e.g. 3,500+"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Label</label>
                    <input 
                      type="text" 
                      value={historyStat1Label} 
                      onChange={(e) => setHistoryStat1Label(e.target.value)} 
                      placeholder="e.g. Students Mentored"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Stat Card 2 (Amber)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Value</label>
                    <input 
                      type="text" 
                      value={historyStat2Value} 
                      onChange={(e) => setHistoryStat2Value(e.target.value)} 
                      placeholder="e.g. Top 1%"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-bold" 
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Label</label>
                    <input 
                      type="text" 
                      value={historyStat2Label} 
                      onChange={(e) => setHistoryStat2Label(e.target.value)} 
                      placeholder="e.g. Selection Rate"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Campus Image URL</label>
                <input 
                  type="text" 
                  value={historyCampusImageUrl} 
                  onChange={(e) => setHistoryCampusImageUrl(e.target.value)} 
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Overlay Caption Title</label>
                <input 
                  type="text" 
                  value={historyCampusCaptionTitle} 
                  onChange={(e) => setHistoryCampusCaptionTitle(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Overlay Caption Text</label>
                <input 
                  type="text" 
                  value={historyCampusCaptionText} 
                  onChange={(e) => setHistoryCampusCaptionText(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none" 
                />
              </div>
            </div>
          </div>

          {/* SECTION: Campus Infrastructure */}
          <div className="bg-slate-50 p-5 sm:p-6 rounded-2xl border border-slate-200/80 space-y-5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-3">
              <ListCollapse className="w-4 h-4 text-blue-900" />
              <span>Campus Infrastructure Facilities</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Infrastructure Badge</label>
                <input 
                  type="text" 
                  value={infraBadge} 
                  onChange={(e) => setInfraBadge(e.target.value)} 
                  placeholder="CAMPUS INFRASTRUCTURE"
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Infrastructure Main Heading</label>
                <input 
                  type="text" 
                  value={infraHeading} 
                  onChange={(e) => setInfraHeading(e.target.value)} 
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>
            </div>

            {/* Dynamic list editor */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Facility Cards ({infraItems.length})</span>
                <button
                  type="button"
                  onClick={handleAddInfraItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-900 text-white hover:bg-blue-800 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Facility Card</span>
                </button>
              </div>

              {infraItems.length === 0 ? (
                <div className="text-center py-6 bg-white border border-dashed border-slate-300 rounded-xl text-xs text-slate-500">
                  No infrastructure cards defined yet. Tap "Add Facility Card" above to build lists.
                </div>
              ) : (
                <div className="space-y-4">
                  {infraItems.map((item, index) => (
                    <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-4 items-start sm:items-center relative">
                      <span className="absolute -top-2.5 -left-1 px-2 py-0.5 bg-slate-900 text-white rounded text-[9px] font-bold">
                        Facility #{index + 1}
                      </span>
                      
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-3 w-full">
                        <div className="sm:col-span-1">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Title</label>
                          <input 
                            type="text" 
                            required
                            value={item.title} 
                            onChange={(e) => handleUpdateInfraItem(item.id, 'title', e.target.value)} 
                            placeholder="Computer-Based Testing Lab"
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Description</label>
                          <input 
                            type="text" 
                            required
                            value={item.description} 
                            onChange={(e) => handleUpdateInfraItem(item.id, 'description', e.target.value)} 
                            placeholder="Equipped with computerized testing terminals..."
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                          />
                        </div>
                        <div className="sm:col-span-1">
                          <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Bullet Dot Color</label>
                          <select 
                            value={item.color} 
                            onChange={(e) => handleUpdateInfraItem(item.id, 'color', e.target.value)} 
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                          >
                            <option value="blue">Blue</option>
                            <option value="amber">Amber</option>
                            <option value="green">Green</option>
                            <option value="red">Red</option>
                            <option value="purple">Purple</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveInfraItem(item.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer self-end sm:self-center"
                        title="Remove Facility"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Core About Us Narrative Fields */}
          <div className="bg-amber-50/20 p-5 sm:p-6 rounded-2xl border border-amber-200/50 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/40 pb-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                <span>About Us — Narrative Blocks</span>
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Introduction Paragraph (aboutIntro)</span>
                </label>
                <textarea
                  rows={4}
                  value={aboutIntro}
                  onChange={(e) => setAboutIntro(e.target.value)}
                  placeholder="A short introductory paragraph..."
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Our Mission (aboutMission)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={aboutMission}
                    onChange={(e) => setAboutMission(e.target.value)}
                    placeholder="Our core purpose..."
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-900" />
                    <span>Our Vision (aboutVision)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={aboutVision}
                    onChange={(e) => setAboutVision(e.target.value)}
                    placeholder="Our long term aspiration..."
                    className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-all shadow-md disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-amber-400" />}
              <span>Save &amp; Sync Academy Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
