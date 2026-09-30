import React, { useEffect, useState } from 'react';
import { adminFetchSettings, adminSaveSettings } from '../../services/adminService';
import { Settings as SettingsIcon, Save, CheckCircle2, Loader2, Building, Globe, Image, CreditCard, Landmark, DollarSign } from 'lucide-react';

export default function AdminSettings() {
  const [name, setName] = useState('INTEGRATED STUDY SOLUTIONS (ISS)');
  const [tagline, setTagline] = useState('Integrated Study Solutions — Fides, Veritas, Ingenium');
  const [phone, setPhone] = useState('+92 300 5491203');
  const [email, setEmail] = useState('integratedstudysolutionsinfo@gmail.com');
  const [address, setAddress] = useState('ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda');
  const [logoUrl, setLogoUrl] = useState('https://i.imgur.com/uchKZQE.png');
  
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
  const [whatsapp, setWhatsapp] = useState('+92 300 5491203');
  
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await adminFetchSettings();
        setName(data.name || 'INTEGRATED STUDY SOLUTIONS (ISS)');
        setTagline(data.tagline || 'Integrated Study Solutions — Fides, Veritas, Ingenium');
        setPhone(data.phone || '+92 300 5491203');
        setEmail(data.email || 'integratedstudysolutionsinfo@gmail.com');
        setAddress(data.address || 'ISS Academy Near Ufone Franchise Yousaf Plaza Mardan Road Charsadda');
        setLogoUrl(data.logoUrl || 'https://i.imgur.com/uchKZQE.png');
        
        // Banking fields
        setBankName(data.bankName || 'Bank Al Habib Limited');
        setAccountTitle(data.accountTitle || 'Integrated Study Solutions');
        setAccountNumber(data.accountNumber || '00920084329101');
        setIban(data.iban || 'PK65BAHL00920084329101');
        setJazzCashNumber(data.jazzCashNumber || '03005020980');
        setSupportEmail(data.supportEmail || 'integratedstudysolutionsinfo@gmail.com');

        setFacebook(data.facebook || 'https://facebook.com/IntegratedStudySolutions');
        setInstagram(data.instagram || 'https://instagram.com/iss_academy');
        setWhatsapp(data.whatsapp || '+92 300 5491203');
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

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
        whatsapp
      });
      setSuccessMsg('Academy Hub Settings & Banking Details (settings/academy) updated and synced across PDF invoices, receipts, and public footer!');
      setTimeout(() => setSuccessMsg(''), 4000);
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
          Configure academy name, branding tagline, telephone numbers, banking payment details, and logos stored at <code className="bg-slate-100 px-1.5 py-0.5 rounded text-blue-900 font-mono text-xs">settings/academy</code>.
        </p>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMsg}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200">
        <form onSubmit={handleSave} className="space-y-6">
          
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
                placeholder="/iss-full-logo.png"
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-blue-600 focus:outline-none" 
              />
              <p className="text-[11px] text-slate-500 mt-1">Default: <code className="text-blue-900">/iss-full-logo.png</code> (Embedded as Base64 in PDF vouchers &amp; receipts)</p>
            </div>
          </div>

          {/* Banking & Financial Details Section for PDF Invoices */}
          <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-200/80 space-y-4">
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
                  placeholder="e.g. Bank Al Habib Limited"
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
                  placeholder="e.g. Integrated Study Solutions"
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
                  placeholder="e.g. 00920084329101"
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
                  placeholder="e.g. PK65BAHL00920084329101"
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">JazzCash / EasyPaisa Till &amp; Helpline *</label>
                <input 
                  type="text" 
                  required
                  value={jazzCashNumber} 
                  onChange={(e) => setJazzCashNumber(e.target.value)} 
                  placeholder="e.g. 03005020980"
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Finance / Deposit Receipt Email *</label>
                <input 
                  type="email" 
                  required
                  value={supportEmail} 
                  onChange={(e) => setSupportEmail(e.target.value)} 
                  placeholder="e.g. integratedstudysolutionsinfo@gmail.com"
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
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Contact Telephone / Helpline *</label>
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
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
