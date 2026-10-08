import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Settings, 
  HelpCircle,
  Sparkles,
  ShieldCheck
} from 'lucide-react';

export interface FormFieldConfig {
  id: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'file';
  required: boolean;
  placeholder?: string;
  options?: string[]; // For select type
  isCustom?: boolean;
}

export interface DocumentRequirement {
  id: string;
  title: string;
  description: string;
  required: boolean;
}

const DEFAULT_ADMISSION_FIELDS: FormFieldConfig[] = [
  { id: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. Muhammad Hamza' },
  { id: 'fatherName', label: "Father's Name", type: 'text', required: true, placeholder: 'e.g. Niaz Muhammad' },
  { id: 'cnic', label: 'CNIC / B-Form Number', type: 'text', required: true, placeholder: '17301-1234567-1' },
  { id: 'dob', label: 'Date of Birth', type: 'date', required: true },
  { id: 'phone', label: 'Phone / WhatsApp Number', type: 'text', required: true, placeholder: '0300-1234567' },
  { id: 'email', label: 'Email Address', type: 'text', required: true, placeholder: 'student@example.com' },
  { id: 'program', label: 'Select Coaching Program', type: 'select', required: true },
  { id: 'shiftPreference', label: 'Shift Preference', type: 'select', required: true, options: ['Morning', 'Evening', 'Weekend'] },
  { id: 'message', label: 'Additional Notes / Statement of Purpose', type: 'textarea', required: false, placeholder: 'Any special information...' }
];

const DEFAULT_ADMISSION_DOCS: DocumentRequirement[] = [
  { id: 'photo', title: 'Passport Size Photograph', description: 'Recent passport size photo with blue or white background', required: true },
  { id: 'candidateCnicDoc', title: 'Candidate CNIC / B-Form Scan', description: 'Clear scan or photo of Student CNIC or Form-B', required: true },
  { id: 'parentCnicDoc', title: "Father / Guardian CNIC Scan", description: 'Clear scan of Father or Guardian CNIC card', required: true },
  { id: 'lastExamDmcDoc', title: 'Last Exam DMC / Transcript', description: 'Previous grade card, DMC, or degree certificate', required: true }
];

const DEFAULT_SCHOLARSHIP_FIELDS: FormFieldConfig[] = [
  { id: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. Ayesha Khan' },
  { id: 'fatherName', label: "Father's Name", type: 'text', required: true, placeholder: 'e.g. Tariq Khan' },
  { id: 'cnic', label: 'CNIC / B-Form Number', type: 'text', required: true, placeholder: '17301-1234567-1' },
  { id: 'email', label: 'Email Address', type: 'text', required: true, placeholder: 'student@example.com' },
  { id: 'phone', label: 'Phone Number', type: 'text', required: true, placeholder: '0300-1234567' },
  { id: 'testCategory', label: 'Scholarship Category / Test', type: 'select', required: true },
  { id: 'academicPercentage', label: 'Previous Exam Percentage / GPA', type: 'number', required: true, placeholder: 'e.g. 88.5' }
];

const DEFAULT_SCHOLARSHIP_DOCS: DocumentRequirement[] = [
  { id: 'photo', title: 'Passport Size Photograph', description: 'Recent photograph for Roll Number Slip', required: true },
  { id: 'cnicDoc', title: 'CNIC / B-Form Copy', description: 'Student CNIC or Form-B', required: true },
  { id: 'dmcDoc', title: 'Last Academic Result / DMC', description: 'Previous transcript or report card', required: true }
];

export default function ManageFormBuilder() {
  const [activeTab, setActiveTab] = useState<'admission' | 'scholarship'>('admission');
  
  // Admission Form State
  const [admissionFields, setAdmissionFields] = useState<FormFieldConfig[]>(DEFAULT_ADMISSION_FIELDS);
  const [admissionDocs, setAdmissionDocs] = useState<DocumentRequirement[]>(DEFAULT_ADMISSION_DOCS);

  // Scholarship Form State
  const [scholarshipFields, setScholarshipFields] = useState<FormFieldConfig[]>(DEFAULT_SCHOLARSHIP_FIELDS);
  const [scholarshipDocs, setScholarshipDocs] = useState<DocumentRequirement[]>(DEFAULT_SCHOLARSHIP_DOCS);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Field Modal State
  const [showAddFieldModal, setShowAddFieldModal] = useState(false);
  const [newField, setNewField] = useState<Partial<FormFieldConfig>>({
    label: '',
    type: 'text',
    required: false,
    placeholder: ''
  });

  // New Doc Modal State
  const [showAddDocModal, setShowAddDocModal] = useState(false);
  const [newDoc, setNewDoc] = useState<Partial<DocumentRequirement>>({
    title: '',
    description: '',
    required: true
  });

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    setLoading(true);
    try {
      const admSnap = await getDoc(doc(db, 'form_configs', 'admission'));
      if (admSnap.exists()) {
        const data = admSnap.data();
        if (data.fields) setAdmissionFields(data.fields);
        if (data.documentRequirements) setAdmissionDocs(data.documentRequirements);
      }

      const schSnap = await getDoc(doc(db, 'form_configs', 'scholarship'));
      if (schSnap.exists()) {
        const data = schSnap.data();
        if (data.fields) setScholarshipFields(data.fields);
        if (data.documentRequirements) setScholarshipDocs(data.documentRequirements);
      }
    } catch (err) {
      console.error("Error loading form configs:", err);
      setErrorMsg("Failed to load form configurations from Firestore.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      if (activeTab === 'admission') {
        await setDoc(doc(db, 'form_configs', 'admission'), {
          fields: admissionFields,
          documentRequirements: admissionDocs,
          updatedAt: serverTimestamp()
        });
      } else {
        await setDoc(doc(db, 'form_configs', 'scholarship'), {
          fields: scholarshipFields,
          documentRequirements: scholarshipDocs,
          updatedAt: serverTimestamp()
        });
      }

      setSuccessMsg(`${activeTab === 'admission' ? 'Admission' : 'Scholarship'} Form configuration successfully updated in Firestore! All applicant portal forms will now render these dynamic changes.`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error("Error saving form config:", err);
      setErrorMsg(err.message || "Failed to save configuration to Firestore.");
    } finally {
      setSaving(false);
    }
  };

  const addCustomField = () => {
    if (!newField.label) {
      alert('Please enter a field label.');
      return;
    }
    const id = 'custom_' + Date.now();
    const fieldToAdd: FormFieldConfig = {
      id,
      label: newField.label,
      type: (newField.type as any) || 'text',
      required: !!newField.required,
      placeholder: newField.placeholder || '',
      isCustom: true
    };

    if (activeTab === 'admission') {
      setAdmissionFields([...admissionFields, fieldToAdd]);
    } else {
      setScholarshipFields([...scholarshipFields, fieldToAdd]);
    }

    setNewField({ label: '', type: 'text', required: false, placeholder: '' });
    setShowAddFieldModal(false);
  };

  const removeField = (id: string) => {
    if (activeTab === 'admission') {
      setAdmissionFields(admissionFields.filter(f => f.id !== id));
    } else {
      setScholarshipFields(scholarshipFields.filter(f => f.id !== id));
    }
  };

  const toggleFieldRequired = (id: string) => {
    if (activeTab === 'admission') {
      setAdmissionFields(admissionFields.map(f => f.id === id ? { ...f, required: !f.required } : f));
    } else {
      setScholarshipFields(scholarshipFields.map(f => f.id === id ? { ...f, required: !f.required } : f));
    }
  };

  const addDocumentRequirement = () => {
    if (!newDoc.title) {
      alert('Please enter a document title.');
      return;
    }
    const id = 'doc_' + Date.now();
    const docToAdd: DocumentRequirement = {
      id,
      title: newDoc.title,
      description: newDoc.description || '',
      required: !!newDoc.required
    };

    if (activeTab === 'admission') {
      setAdmissionDocs([...admissionDocs, docToAdd]);
    } else {
      setScholarshipDocs([...scholarshipDocs, docToAdd]);
    }

    setNewDoc({ title: '', description: '', required: true });
    setShowAddDocModal(false);
  };

  const removeDocumentRequirement = (id: string) => {
    if (activeTab === 'admission') {
      setAdmissionDocs(admissionDocs.filter(d => d.id !== id));
    } else {
      setScholarshipDocs(scholarshipDocs.filter(d => d.id !== id));
    }
  };

  const toggleDocRequired = (id: string) => {
    if (activeTab === 'admission') {
      setAdmissionDocs(admissionDocs.map(d => d.id === id ? { ...d, required: !d.required } : d));
    } else {
      setScholarshipDocs(scholarshipDocs.map(d => d.id === id ? { ...d, required: !d.required } : d));
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-10 h-10 text-blue-900 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading form configurations from Firestore...</p>
      </div>
    );
  }

  const currentFields = activeTab === 'admission' ? admissionFields : scholarshipFields;
  const currentDocs = activeTab === 'admission' ? admissionDocs : scholarshipDocs;

  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6 font-['Poppins',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            <Settings className="w-3.5 h-3.5 text-amber-500" />
            <span>Dynamic Form Builder &amp; Schema Control</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-serif">
            Manage Admission &amp; Scholarship Forms
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Add, edit, or delete form fields, toggle mandatory requirements, and add document upload requirements. All changes are instantly synced to Firestore.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-2xl transition shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-amber-400" />}
          <span>{saving ? 'Saving to Firestore...' : 'Save Form Schema'}</span>
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl text-xs font-bold flex items-center gap-3 animate-in fade-in shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 p-4 rounded-2xl text-xs font-bold flex items-center gap-3 animate-in fade-in shadow-xs">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('admission')}
          className={`pb-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'admission'
              ? 'border-blue-900 text-blue-950'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Admission Application Form</span>
        </button>
        <button
          onClick={() => setActiveTab('scholarship')}
          className={`pb-3 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 cursor-pointer ${
            activeTab === 'scholarship'
              ? 'border-blue-900 text-blue-950'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span>Scholarship Registration Form</span>
        </button>
      </div>

      {/* Form Fields Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-serif">
              {activeTab === 'admission' ? 'Admission Form Fields' : 'Scholarship Form Fields'}
            </h3>
            <p className="text-xs text-slate-500">
              Configure fields shown to candidates when submitting their applications.
            </p>
          </div>
          <button
            onClick={() => setShowAddFieldModal(true)}
            className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Field</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider font-black">
                <th className="p-3.5">Field Label</th>
                <th className="p-3.5">Field ID</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5 text-center">Mandatory / Required</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {currentFields.map((field) => (
                <tr key={field.id} className="hover:bg-slate-50/50 transition">
                  <td className="p-3.5 font-bold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span>{field.label}</span>
                      {field.isCustom && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full">Custom</span>
                      )}
                    </div>
                    {field.placeholder && (
                      <p className="text-[11px] text-slate-400 font-normal">Placeholder: "{field.placeholder}"</p>
                    )}
                  </td>
                  <td className="p-3.5 font-mono text-slate-600 font-medium">
                    {field.id}
                  </td>
                  <td className="p-3.5 capitalize text-slate-700 font-medium">
                    {field.type}
                  </td>
                  <td className="p-3.5 text-center">
                    <button
                      onClick={() => toggleFieldRequired(field.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer transition ${
                        field.required 
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {field.required ? 'Required (Mandatory)' : 'Optional'}
                    </button>
                  </td>
                  <td className="p-3.5 text-right">
                    {field.isCustom ? (
                      <button
                        onClick={() => removeField(field.id)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg transition cursor-pointer"
                        title="Delete Field"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">Default Field</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Document Upload Requirements Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-serif">
              Required Documentation Slots
            </h3>
            <p className="text-xs text-slate-500">
              Configure which documents students are required to upload during submission.
            </p>
          </div>
          <button
            onClick={() => setShowAddDocModal(true)}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>Add Document Requirement</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentDocs.map((doc) => (
            <div key={doc.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">{doc.title}</h4>
                  <button
                    onClick={() => toggleDocRequired(doc.id)}
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full cursor-pointer ${
                      doc.required ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {doc.required ? 'Mandatory' : 'Optional'}
                  </button>
                </div>
                <p className="text-xs text-slate-600">{doc.description}</p>
                <p className="text-[10px] font-mono text-slate-400">Slot ID: {doc.id}</p>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-200">
                <button
                  onClick={() => removeDocumentRequirement(doc.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 rounded-lg transition flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Document</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Field Modal */}
      {showAddFieldModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 font-serif">Add Custom Form Field</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Field Label *</label>
                <input 
                  type="text" 
                  value={newField.label || ''} 
                  onChange={e => setNewField({ ...newField, label: e.target.value })}
                  placeholder="e.g. Guardian Occupation"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Field Type</label>
                <select 
                  value={newField.type || 'text'}
                  onChange={e => setNewField({ ...newField, type: e.target.value as any })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                >
                  <option value="text">Text Input</option>
                  <option value="number">Number</option>
                  <option value="date">Date</option>
                  <option value="textarea">Textarea (Multiline)</option>
                  <option value="file">File Upload</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Placeholder Text</label>
                <input 
                  type="text" 
                  value={newField.placeholder || ''} 
                  onChange={e => setNewField({ ...newField, placeholder: e.target.value })}
                  placeholder="e.g. Enter guardian occupation..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="reqCheck"
                  checked={!!newField.required}
                  onChange={e => setNewField({ ...newField, required: e.target.checked })}
                  className="w-4 h-4 text-blue-900 rounded border-slate-300"
                />
                <label htmlFor="reqCheck" className="text-xs font-bold text-slate-800">Make this field mandatory (required)</label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => setShowAddFieldModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={addCustomField}
                className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md"
              >
                Add Field
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Document Modal */}
      {showAddDocModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 font-serif">Add Required Document Slot</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Document Title *</label>
                <input 
                  type="text" 
                  value={newDoc.title || ''} 
                  onChange={e => setNewDoc({ ...newDoc, title: e.target.value })}
                  placeholder="e.g. Domicile Certificate"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Description / Instructions</label>
                <input 
                  type="text" 
                  value={newDoc.description || ''} 
                  onChange={e => setNewDoc({ ...newDoc, description: e.target.value })}
                  placeholder="e.g. Official district domicile certificate..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="docReqCheck"
                  checked={!!newDoc.required}
                  onChange={e => setNewDoc({ ...newDoc, required: e.target.checked })}
                  className="w-4 h-4 text-blue-900 rounded border-slate-300"
                />
                <label htmlFor="docReqCheck" className="text-xs font-bold text-slate-800">Mandatory Document (Required for submission)</label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button 
                onClick={() => setShowAddDocModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button 
                onClick={addDocumentRequirement}
                className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md"
              >
                Add Document Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
