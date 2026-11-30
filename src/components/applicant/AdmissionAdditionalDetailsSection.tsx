import React from 'react';

export interface AdmissionAdditionalDetails {
  fatherUnavailable?: boolean;
  motherName?: string;
  guardianName?: string;
  guardianPhone?: string;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyContactPhone?: string;
  currentAddress?: string;
  permanentAddress?: string;
  fatherContact?: string;
  fatherWhatsApp?: string;
  motherContact?: string;
  motherWhatsApp?: string;
  guardianWhatsApp?: string;
  lastCurrentSchool?: string;
  lastCurrentClass?: string;
  lastExamPercentage?: string;
  englishProficiency?: string;
  socialMediaAccounts?: string;
  hobbies?: string;
  allergies?: string;
  medicalCondition?: string;
  parentUndertakingAccepted?: boolean;
  parentUndertakingParentName?: string;
  parentUndertakingDate?: string;
  parentUndertakingAcceptedAt?: string;
}

export const PARENT_UNDERTAKING = 'I, Mr. / Miss / Mrs. _____________________________ s/d/w of _____________________________; hereby, solemnly declare that I shall abide by all the rules and statutes of the institute. I understand that by signing this undertaking, I lawfully acknowledge the legitimate right of the institute to discipline my conduct as may be deemed mandatory by the institute for the discharge of better academic and ethical practices. I also acknowledge that the institute reserves the right of my expulsion in case of any mischief that stands contrary to the established code of conduct of the institute. I, hereby, pledge to abstain from using cell phone and smoking at the institute’s premises. I also pledge to comply by the set standards of the operating procedure of the institute. I understand that this undertaking can be used in a competent court of law as evidence if needed.';

interface Props {
  value: AdmissionAdditionalDetails;
  onChange: (value: AdmissionAdditionalDetails) => void;
  fatherName?: string;
  motherName?: string;
  guardianName?: string;
  permanentAddress?: string;
  currentAddress?: string;
  onAddressChange?: (field: 'permanentAddress' | 'currentAddress', value: string) => void;
  includeUndertaking?: boolean;
}

export default function AdmissionAdditionalDetailsSection({ value, onChange, fatherName = '', motherName = '', guardianName = '', permanentAddress = '', currentAddress = '', onAddressChange, includeUndertaking = true }: Props) {
  const update = (key: keyof AdmissionAdditionalDetails, val: any) => {
    const next = { ...value, [key]: val };
    if (key === 'parentUndertakingAccepted') {
      if (val) {
        const now = new Date();
        next.parentUndertakingAcceptedAt = now.toISOString();
        next.parentUndertakingDate = `${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}-${now.getFullYear()}`;
        next.parentUndertakingParentName = next.parentUndertakingParentName || next.guardianName || guardianName || fatherName || next.motherName || motherName;
      } else {
        next.parentUndertakingAcceptedAt = '';
        next.parentUndertakingDate = '';
      }
    }
    onChange(next);
  };
  const input = 'w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-200';
  const label = 'block text-xs font-bold text-slate-700 mb-1';
  return <section className="space-y-4">
    <div className="border-b border-slate-200 pb-2"><h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">Family, Contact & Additional Information</h3><p className="text-xs text-slate-500 mt-1">Provide parent/guardian contacts and the following student details.</p></div>
    <div className="rounded-xl border border-slate-200 p-4 space-y-3">
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-800"><input type="checkbox" checked={!!value.fatherUnavailable} onChange={e=>update('fatherUnavailable',e.target.checked)} /> Father is not available / has passed away</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className={label}>Father's Name</label><input className={input} value={fatherName} readOnly placeholder="Enter in personal information" /></div>
        <div><label className={label}>Mother's Name</label><input className={input} value={value.motherName ?? motherName} onChange={e=>update('motherName',e.target.value)} /></div>
        <div><label className={label}>Father Contact Number</label><input className={input} value={value.fatherContact||''} onChange={e=>update('fatherContact',e.target.value)} /></div>
        <div><label className={label}>Father WhatsApp Number</label><input className={input} value={value.fatherWhatsApp||''} onChange={e=>update('fatherWhatsApp',e.target.value)} /></div>
        <div><label className={label}>Mother Contact Number</label><input className={input} value={value.motherContact||''} onChange={e=>update('motherContact',e.target.value)} /></div>
        <div><label className={label}>Mother WhatsApp Number</label><input className={input} value={value.motherWhatsApp||''} onChange={e=>update('motherWhatsApp',e.target.value)} /></div>
        <div><label className={label}>Guardian Name (if father unavailable)</label><input className={input} value={value.guardianName ?? guardianName} onChange={e=>update('guardianName',e.target.value)} /></div>
        <div><label className={label}>Guardian Contact Number</label><input className={input} value={value.guardianPhone||''} onChange={e=>update('guardianPhone',e.target.value)} /></div>
        <div><label className={label}>Guardian WhatsApp Number</label><input className={input} value={value.guardianWhatsApp||''} onChange={e=>update('guardianWhatsApp',e.target.value)} /></div>
        <div><label className={label}>Emergency Contact Name</label><input className={input} value={value.emergencyContactName||''} onChange={e=>update('emergencyContactName',e.target.value)} /></div>
        <div><label className={label}>Emergency Contact Relationship</label><input className={input} value={value.emergencyContactRelation||''} onChange={e=>update('emergencyContactRelation',e.target.value)} /></div>
        <div><label className={label}>Emergency Contact Number</label><input className={input} value={value.emergencyContactPhone||''} onChange={e=>update('emergencyContactPhone',e.target.value)} /></div>
      </div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div><label className={label}>Current Address</label><textarea rows={2} className={input} value={value.currentAddress ?? currentAddress} onChange={e=>{update('currentAddress',e.target.value);onAddressChange?.('currentAddress',e.target.value)}} /></div>
      <div><label className={label}>Permanent Address</label><textarea rows={2} className={input} value={value.permanentAddress ?? permanentAddress} onChange={e=>{update('permanentAddress',e.target.value);onAddressChange?.('permanentAddress',e.target.value)}} /></div>
      <div><label className={label}>Name of Last / Current School or College</label><input className={input} value={value.lastCurrentSchool||''} onChange={e=>update('lastCurrentSchool',e.target.value)} /></div>
      <div><label className={label}>Last / Current Class</label><input className={input} value={value.lastCurrentClass||''} onChange={e=>update('lastCurrentClass',e.target.value)} /></div>
      <div><label className={label}>Last Exam Percentage</label><input type="number" min="0" max="100" step="0.01" className={input} value={value.lastExamPercentage||''} onChange={e=>update('lastExamPercentage',e.target.value)} /></div>
      <div><label className={label}>English Proficiency</label><select className={input} value={value.englishProficiency||''} onChange={e=>update('englishProficiency',e.target.value)}><option value="">Select proficiency</option>{['Very Weak','Weak','Fair','Normal','Good','Very Good','Excellent','Outstanding'].map(x=><option key={x}>{x}</option>)}</select></div>
      <div><label className={label}>Social Media Accounts</label><textarea rows={2} className={input} value={value.socialMediaAccounts||''} onChange={e=>update('socialMediaAccounts',e.target.value)} placeholder="Platform and username / profile link" /></div>
      <div><label className={label}>Hobbies</label><textarea rows={2} className={input} value={value.hobbies||''} onChange={e=>update('hobbies',e.target.value)} /></div>
      <div><label className={label}>Any Allergies?</label><textarea rows={2} className={input} value={value.allergies||''} onChange={e=>update('allergies',e.target.value)} placeholder="Write None if not applicable" /></div>
      <div><label className={label}>Any Medical Condition?</label><textarea rows={2} className={input} value={value.medicalCondition||''} onChange={e=>update('medicalCondition',e.target.value)} placeholder="Write None if not applicable" /></div>
    </div>
    {includeUndertaking && <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 space-y-3">
      <h3 className="font-extrabold text-sm text-amber-950">PARENT / GUARDIAN UNDERTAKING</h3>
      <p className="text-xs leading-6 text-slate-800">UNDERTAKING<br/>{PARENT_UNDERTAKING}</p>
      <div><label className={label}>Parent / Guardian Full Name</label><input className={input} value={value.parentUndertakingParentName||''} onChange={e=>update('parentUndertakingParentName',e.target.value)} placeholder="Enter parent / guardian name" /></div>
      <label className="flex items-start gap-2 text-sm font-bold text-amber-950"><input type="checkbox" className="mt-1" checked={!!value.parentUndertakingAccepted} onChange={e=>update('parentUndertakingAccepted',e.target.checked)} /><span>I have read and accepted the above undertaking on behalf of the parent / guardian.</span></label>
      <div className="text-xs font-semibold text-slate-700">Acceptance: <span className={value.parentUndertakingAccepted?'text-emerald-700':'text-rose-700'}>{value.parentUndertakingAccepted?'READ & ACCEPTED BY PARENT / GUARDIAN':'NOT YET ACCEPTED'}</span> · Date (MM-DD-YYYY): {value.parentUndertakingDate||'Generated automatically on acceptance'}</div>
      <p className="text-[11px] text-slate-600">This checkbox records electronic acknowledgement; it is not a handwritten signature.</p>
    </div>}
  </section>;
}
