import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Course, getPaymentFrequencyMeta } from '../types';
import { 
  registerApplicantAndSubmitAdmission, 
  saveAdmissionDraft,
  subscribeToApplicantDrafts,
  formatCnic, 
  cleanCnicDigits 
} from '../services/applicantService';
import {
  FormFieldConfig,
  DocumentRequirement,
  DEFAULT_ADMISSION_FIELDS,
  DEFAULT_ADMISSION_DOCS,
  subscribeFormConfig
} from '../services/formConfigService';
import imageCompression from 'browser-image-compression';
import { uploadFileToCloudinary, serializeCloudinaryAsset } from '../services/cloudinaryUploadService';
import { sanitizeFirestorePayload, validateDocumentUrls } from '../utils/firestoreSanitizer';
import { UploadProgressIndicator } from './common/UploadProgressIndicator';
import AdmissionAdditionalDetailsSection, { AdmissionAdditionalDetails } from './applicant/AdmissionAdditionalDetailsSection';
import { 
  CheckCircle2, 
  Loader2, 
  Camera, 
  Upload, 
  ShieldCheck, 
  Lock, 
  User, 
  CreditCard, 
  Calendar, 
  Phone, 
  Mail, 
  FileText, 
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  Check,
  X,
  FileCheck,
  Layers,
  ChevronRight
} from 'lucide-react';

const REGULAR_COACHING_DEFAULT_PROGRAMS = [
  ...Array.from({ length: 12 }, (_, index) => `School Tuition — Grade ${index + 1}`),
  'Matric Science Coaching (Grades 9–10)', 'F.Sc Pre-Medical Coaching',
  'F.Sc Pre-Engineering Coaching', 'MDCAT Preparation', 'KMUCAT Preparation',
  'AFNS Preparation', 'IELTS Academic & General', 'TOEFL iBT Preparation',
  'Duolingo English Test Preparation', 'Spoken English & Communication Skills',
  'Other Coaching Programme'
];

export default function AdmissionForm() {
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);

  // Dynamic Form Config State (Realtime subscription)
  const [formFields, setFormFields] = useState<FormFieldConfig[]>(DEFAULT_ADMISSION_FIELDS);
  const [docRequirements, setDocRequirements] = useState<DocumentRequirement[]>(DEFAULT_ADMISSION_DOCS);
  const [configLoading, setConfigLoading] = useState(true);

  // Standard Form Data
  const [formData, setFormData] = useState({
    name: userData?.displayName || userData?.fullName || '',
    fatherName: userData?.fatherName || '',
    cnic: userData?.cnic || '',
    dob: userData?.dob || '',
    phone: userData?.phone || '',
    email: currentUser?.email || userData?.email || '',
    password: '',
    confirmPassword: '',
    course: '',
    programId: '',
    shiftPreference: 'Morning' as 'Morning' | 'Evening' | 'Weekend',
    message: ''
  });

  const isRegularCoachingApplicant = (userData?.admissionPathway || userData?.admissionType) === 'regular_coaching';
  const regularCoachingFieldIds = ['name', 'fatherName', 'phone', 'email', 'previousSchool', 'program', 'shiftPreference', 'message'];
  const visibleFormFields = isRegularCoachingApplicant ? formFields.filter(field => regularCoachingFieldIds.includes(field.id)) : formFields;
  const programSelectOptions = isRegularCoachingApplicant
    ? [...courses, ...REGULAR_COACHING_DEFAULT_PROGRAMS
        .filter(title => !courses.some(course => (course.title || course.name || '').trim().toLowerCase() === title.toLowerCase()))
        .map((title, index) => ({ id: `regular-default-${index + 1}`, title, name: title, slug: `regular-default-${index + 1}`, category: 'Regular Coaching', duration: 'As per programme schedule', fee: 0, description: 'Regular Coaching programme' } as Course))]
    : courses;

  // Dynamic / Custom Field Responses (including Yes/No choices)
  const [customValues, setCustomValues] = useState<Record<string, any>>({});
  const [additionalDetails, setAdditionalDetails] = useState<AdmissionAdditionalDetails>({});

  // Dynamic Uploaded Documents (stores secure HTTPS download URLs)
  const [uploadedDocs, setUploadedDocs] = useState<Record<string, string>>({});
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadingSlots, setUploadingSlots] = useState<Record<string, boolean>>({});
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [compressingSlot, setCompressingSlot] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState(0);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // 1. Subscribe to Dynamic Form Schema from Firestore
  useEffect(() => {
    const unsubscribeConfig = subscribeFormConfig('admission', (config) => {
      if (config.fields && config.fields.length > 0) {
        setFormFields(config.fields);
      }
      if (config.documentRequirements && config.documentRequirements.length > 0) {
        setDocRequirements(config.documentRequirements);
      }
      setConfigLoading(false);
    });

    return () => unsubscribeConfig();
  }, []);

  // 2. Pre-fill Auth User Data
  useEffect(() => {
    if (userData || currentUser) {
      setFormData(prev => ({
        ...prev,
        name: prev.name || userData?.displayName || userData?.fullName || currentUser?.displayName || '',
        fatherName: prev.fatherName || userData?.fatherName || '',
        cnic: prev.cnic || userData?.cnic || '',
        dob: prev.dob || userData?.dob || '',
        phone: prev.phone || userData?.phone || '',
        email: prev.email || currentUser?.email || userData?.email || ''
      }));
    }
  }, [userData, currentUser]);

  // 3. Restore the latest applicant-owned draft from Firestore on every device.
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid) { setDraftReady(true); return; }
    setDraftReady(false);
    let restored = false;
    const unsubscribeDrafts = subscribeToApplicantDrafts(uid, currentUser?.email || '', (drafts) => {
      if (restored) return;
      restored = true;
      const draft = [...drafts].sort((a: any, b: any) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0))[0];
      if (draft) {
        setDraftId(draft.id || null);
        setFormData(prev => ({ ...prev, name: draft.fullName || draft.name || prev.name, fatherName: draft.fatherName || prev.fatherName, cnic: draft.cnic || prev.cnic, dob: draft.dob || prev.dob, phone: draft.phone || prev.phone, email: draft.email || prev.email, course: draft.course || prev.course, programId: draft.programId || prev.programId, shiftPreference: draft.shiftPreference || prev.shiftPreference, message: draft.message || prev.message }));
        setCustomValues(draft.customFields || {});
        setAdditionalDetails({ ...draft });
        setUploadedDocs(draft.dynamicDocuments || {
          ...(draft.photoBase64 ? { photo: draft.photoBase64 } : {}),
          ...(draft.candidateCnicDoc ? { candidateCnicDoc: draft.candidateCnicDoc } : {}),
          ...(draft.parentCnicDoc ? { parentCnicDoc: draft.parentCnicDoc } : {}),
          ...(draft.lastExamDmcDoc ? { lastExamDmcDoc: draft.lastExamDmcDoc } : {}),
          ...(draft.slcDoc ? { slcDoc: draft.slcDoc } : {}),
          ...(draft.feeChallanDoc ? { feeChallanDoc: draft.feeChallanDoc } : {}),
          ...(draft.nocEquivalenceDoc ? { nocEquivalenceDoc: draft.nocEquivalenceDoc } : {})
        });
        setActiveSection(Math.max(0, Math.min(4, Number(draft.currentStep || 1) - 1)));
      }
      setDraftReady(true);
    });
    return () => unsubscribeDrafts();
  }, [currentUser?.uid]);

  // Auto-save applicant-owned drafts. Passwords are never written to Firestore.
  useEffect(() => {
    if (!currentUser?.uid || !draftReady || successId) return;
    const timer = window.setTimeout(async () => {
      setSavingDraft(true);
      try {
        const draftPayload = sanitizeFirestorePayload({
          name: formData.name, fatherName: formData.fatherName, cnic: formData.cnic, dob: formData.dob,
          phone: formData.phone, email: formData.email, course: formData.course, programId: formData.programId,
          shiftPreference: formData.shiftPreference, message: formData.message,
          ...additionalDetails,
          admissionPathway: (isRegularCoachingApplicant ? 'regular_coaching' : 'cadet_college') as 'regular_coaching' | 'cadet_college',
          admissionType: (isRegularCoachingApplicant ? 'regular_coaching' : 'cadet_college') as 'regular_coaching' | 'cadet_college',
          customFields: customValues, dynamicDocuments: uploadedDocs,
          photoBase64: uploadedDocs.photo || '', candidateCnicDoc: uploadedDocs.candidateCnicDoc || '',
          parentCnicDoc: uploadedDocs.parentCnicDoc || '', lastExamDmcDoc: uploadedDocs.lastExamDmcDoc || '',
          slcDoc: uploadedDocs.slcDoc || '', feeChallanDoc: uploadedDocs.feeChallanDoc || '',
          nocEquivalenceDoc: uploadedDocs.nocEquivalenceDoc || ''
        });
        const savedId = await saveAdmissionDraft(draftPayload, activeSection + 1, draftId || undefined, currentUser.uid);
        if (savedId) setDraftId(savedId);
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch (error: any) {
        setErrorMsg(error?.message || 'Your draft could not be saved. Please check your connection and try again.');
      } finally { setSavingDraft(false); }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [currentUser?.uid, draftReady, successId, formData, customValues, additionalDetails, uploadedDocs, activeSection, draftId]);

  // 3. Load Courses / Programs
  useEffect(() => {
    let unsubCourses = () => {};

    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => ({
            id: d.id,
            title: d.data().title || d.id,
            name: d.data().title || d.id,
            slug: d.data().slug || d.id,
            category: d.data().categoryName || 'Coaching',
            duration: d.data().duration || '',
            fee: d.data().totalFee || 0,
            paymentFrequency: d.data().paymentFrequency || 'total-course',
            description: d.data().description || ''
          } as Course));
          setCourses(list);
          const urlParams = new URLSearchParams(window.location.search);
          const requestedProgram = urlParams.get('program') || urlParams.get('course');
          let matched = isRegularCoachingApplicant ? undefined : list[0];
          if (requestedProgram) {
            const found = list.find(c => 
              (c.title && c.title.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.slug && c.slug.toLowerCase() === requestedProgram.toLowerCase()) ||
              (c.name && c.name.toLowerCase() === requestedProgram.toLowerCase())
            );
            if (found) matched = found;
          }
          if (matched) {
            setFormData(prev => ({
              ...prev,
              course: prev.course || matched.title || matched.name || '',
              programId: prev.programId || matched.id
            }));
          }
        } else {
          unsubCourses = onSnapshot(
            collection(db, 'courses'), 
            (cSnap) => {
              const cList = cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
              setCourses(cList);
              if (cList.length > 0) {
                setFormData(prev => ({ 
                  ...prev, 
                  course: prev.course || cList[0]?.title || cList[0]?.name || '',
                  programId: prev.programId || cList[0]?.id
                }));
              }
            }
          );
        }
      }
    );

    return () => {
      unsubPrograms();
      unsubCourses();
    };
  }, []);

  // Direct-to-Cloud Upload Handler with client compression and real-time progress
  const handleDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotId: string,
    slotTitle: string
  ) => {
    const inputElement = e.currentTarget;
    const file = inputElement.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    if (slotId === 'photo' && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a JPG, PNG or WEBP passport-size photograph.');
      e.target.value = '';
      return;
    }
    if (slotId === 'photo' && file.size > 5 * 1024 * 1024) {
      setErrorMsg('Passport photograph must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(`"${slotTitle}" exceeds the 10MB maximum limit. Please select a smaller document or photo.`);
      inputElement.value = '';
      return;
    }

    // Local instant preview
    const localUrl = URL.createObjectURL(file);
    setPreviewUrls(prev => ({ ...prev, [slotId]: localUrl }));
    setUploadingSlots(prev => ({ ...prev, [slotId]: true }));
    setUploadProgress(prev => ({ ...prev, [slotId]: 10 }));
    setCompressingSlot(slotTitle);

    try {
      const ownerUid = currentUser?.uid;
      if (!ownerUid) throw new Error('Please sign in before uploading admission documents.');
      const asset = await uploadFileToCloudinary(
        file,
        'admission',
        ownerUid,
        (percent) => {
          setUploadProgress(prev => ({ ...prev, [slotId]: percent }));
          if (percent > 20) {
            setCompressingSlot(null);
          }
        }
      );
      // Store private Cloudinary metadata only; the document is never made public.
      setUploadedDocs(prev => ({ ...prev, [slotId]: serializeCloudinaryAsset(asset) }));
    } catch (err: any) {
      // Do not log provider response details or document metadata in the browser console.
      setErrorMsg(err.message || `We could not securely upload "${slotTitle}". Please try again.`);
      // Rollback preview
      setPreviewUrls(prev => {
        const next = { ...prev };
        delete next[slotId];
        return next;
      });
    } finally {
      inputElement.value = '';
      setCompressingSlot(null);
      setUploadingSlots(prev => ({ ...prev, [slotId]: false }));
    }
  };

  const handleRemoveDoc = (slotId: string) => {
    setUploadedDocs(prev => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
    setPreviewUrls(prev => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
    setUploadProgress(prev => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const handleCnicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCnic(e.target.value);
    setFormData(prev => ({ ...prev, cnic: formatted }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validate standard CNIC if present in fields
    const cnicConfig = formFields.find(f => f.id === 'cnic');
    if (cnicConfig && cnicConfig.required) {
      const cnicDigits = cleanCnicDigits(formData.cnic);
      if (cnicDigits.length !== 13) {
        setActiveSection(0);
        setErrorMsg('Please enter a valid 13-digit CNIC or B-Form Number (e.g. 17301-1234567-1).');
        return;
      }
    }

    // Validate Password if unauthenticated
    if (!currentUser) {
      if (!formData.password || formData.password.length < 6) {
        setActiveSection(0);
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setActiveSection(0);
        setErrorMsg('Passwords do not match. Please verify your password.');
        return;
      }
    }

    // Validate every configured required field across all wizard sections.
    for (const field of visibleFormFields) {
      if (!field.required) continue;
      if (field.id === 'fatherName' && additionalDetails.fatherUnavailable) continue;
      if (field.id === 'guardianName' && !additionalDetails.fatherUnavailable) continue;
      let value: any;
      if (field.id === 'name') value = formData.name;
      else if (field.id === 'fatherName') value = formData.fatherName;
      else if (field.id === 'cnic') value = formData.cnic;
      else if (field.id === 'dob') value = formData.dob;
      else if (field.id === 'phone') value = formData.phone;
      else if (field.id === 'email') value = formData.email;
      else if (field.id === 'program') value = formData.course;
      else if (field.id === 'shiftPreference') value = formData.shiftPreference;
      else if (field.id === 'motherName') value = additionalDetails.motherName || customValues.motherName;
      else if (field.id === 'guardianName') value = additionalDetails.guardianName || customValues.guardianName;
      else if (field.id === 'emergencyContact') value = additionalDetails.emergencyContactPhone || customValues.emergencyContact;
      else value = customValues[field.id] ?? (additionalDetails as any)[field.id];
      if (field.type === 'yes_no' && value !== 'Yes' && value !== 'No') {
        setActiveSection(['name','fatherName','cnic','dob','gender','phone','email','religion','nationality','domicile'].includes(field.id) ? 0 : ['previousSchool','lastClassPassed','lastPassingYear','program','shiftPreference'].includes(field.id) ? 1 : 2);
        setErrorMsg(`Please select Yes or No for "${field.label}".`);
        return;
      }
      if (value === undefined || value === null || String(value).trim() === '') {
        setActiveSection(['name','fatherName','cnic','dob','gender','phone','email','religion','nationality','domicile'].includes(field.id) ? 0 : ['previousSchool','lastClassPassed','lastPassingYear','program','shiftPreference'].includes(field.id) ? 1 : 2);
        setErrorMsg(`"${field.label}" is required.`);
        return;
      }
    }

    if (!isRegularCoachingApplicant && additionalDetails.fatherUnavailable && (!additionalDetails.guardianName?.trim() || !(additionalDetails.guardianPhone?.trim() || additionalDetails.guardianWhatsApp?.trim()))) {
      setActiveSection(2);
      setErrorMsg('When father is unavailable, please provide the guardian name and a guardian contact or WhatsApp number.'); return;
    }
    if (!isRegularCoachingApplicant && (!additionalDetails.parentUndertakingAccepted || !additionalDetails.parentUndertakingParentName?.trim())) {
      setActiveSection(2);
      setErrorMsg('A parent / guardian must read and accept the undertaking and enter their full name.');
      return;
    }
    if (additionalDetails.lastExamPercentage && (Number(additionalDetails.lastExamPercentage) < 0 || Number(additionalDetails.lastExamPercentage) > 100)) {
      setActiveSection(2);
      setErrorMsg('Last exam percentage must be between 0 and 100.'); return;
    }
    // A passport-size photograph is mandatory on every admission route.
    if (!uploadedDocs['photo'] || uploadingSlots['photo']) {
      setActiveSection(3);
      setErrorMsg('Please upload your passport-size photograph on a plain white background before submitting. Female applicants may wear niqab in their photograph.');
      return;
    }
    const requiredIdentityDocs = !isRegularCoachingApplicant ? ["fatherCnicFrontDoc","fatherCnicBackDoc","motherCnicFrontDoc","motherCnicBackDoc","studentBFormDoc"] : [];
    const missingIdentityDoc = requiredIdentityDocs.find(id => !uploadedDocs[id] || uploadingSlots[id]);
    if (missingIdentityDoc) {
      const labels: Record<string, string> = { fatherCnicFrontDoc: 'Father CNIC front side', fatherCnicBackDoc: 'Father CNIC back side', motherCnicFrontDoc: 'Mother CNIC front side', motherCnicBackDoc: 'Mother CNIC back side', studentBFormDoc: 'Student B-Form / CRC' };
      setActiveSection(3);
      setErrorMsg(`Please upload the mandatory ${labels[missingIdentityDoc]}.`);
      return;
    }

    setSubmitting(true);

    try {
      // Guard clause: ensure uploaded documents only contain valid HTTPS URLs
      validateDocumentUrls(uploadedDocs, 'Admission Document');

      const rawPayload = {
        name: formData.name,
        fatherName: additionalDetails.fatherUnavailable ? '' : formData.fatherName,
        ...{
          ...additionalDetails,
          motherName: additionalDetails.motherName || customValues.motherName || '',
          guardianName: additionalDetails.guardianName || customValues.guardianName || ''
        },
        cnic: formData.cnic,
        dob: formData.dob,
        phone: formData.phone,
        email: formData.email,
        password: formData.password || undefined,
        gender: customValues.gender || 'Male',
        religion: customValues.religion || 'Islam',
        nationality: customValues.nationality || 'Pakistani',
        domicile: customValues.domicile || '',
        previousSchool: customValues.previousSchool || additionalDetails.lastCurrentSchool || '',
        lastClassPassed: customValues.lastClassPassed || additionalDetails.lastCurrentClass || '',
        lastPassingYear: customValues.lastPassingYear || '',
        course: formData.course,
        programId: formData.programId,
        shiftPreference: formData.shiftPreference,
        message: formData.message,
        admissionPathway: (isCadetPathway ? 'cadet_college' : 'regular_coaching') as 'cadet_college' | 'regular_coaching',
        // Map legacy slots for backward compatibility
        photoBase64: uploadedDocs['photo'] || '',
        candidateCnicDoc: uploadedDocs['candidateCnicDoc'] || '',
        parentCnicDoc: uploadedDocs['parentCnicDoc'] || '',
        lastExamDmcDoc: uploadedDocs['lastExamDmcDoc'] || '',
        // Full dynamic payload
        customFields: customValues || {},
        dynamicDocuments: uploadedDocs || {}
      };

      const sanitizedPayload = sanitizeFirestorePayload(rawPayload);
      const result = await registerApplicantAndSubmitAdmission(sanitizedPayload, currentUser?.uid);

      setSuccessId(result.applicationId);
    } catch (err: any) {
      console.error('Admission submit error:', err);
      setErrorMsg(err.message || 'Failed to submit admission application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAndContinue = async () => {
    if (currentUser?.uid) {
      setSavingDraft(true);
      try {
        const draftPayload = sanitizeFirestorePayload({
          name: formData.name, fatherName: formData.fatherName, cnic: formData.cnic, dob: formData.dob,
          phone: formData.phone, email: formData.email, course: formData.course, programId: formData.programId,
          shiftPreference: formData.shiftPreference, message: formData.message,
          admissionPathway: (isCadetPathway ? 'cadet_college' : 'regular_coaching') as 'cadet_college' | 'regular_coaching',
          ...additionalDetails, customFields: customValues, dynamicDocuments: uploadedDocs,
          photoBase64: uploadedDocs.photo || '', candidateCnicDoc: uploadedDocs.candidateCnicDoc || '',
          parentCnicDoc: uploadedDocs.parentCnicDoc || '', lastExamDmcDoc: uploadedDocs.lastExamDmcDoc || '',
          slcDoc: uploadedDocs.slcDoc || '', feeChallanDoc: uploadedDocs.feeChallanDoc || '',
          nocEquivalenceDoc: uploadedDocs.nocEquivalenceDoc || ''
        });
        const savedId = await saveAdmissionDraft(draftPayload, activeSection + 2, draftId || undefined, currentUser.uid);
        if (savedId) setDraftId(savedId);
        setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch (error: any) {
        setErrorMsg(error?.message || 'Your draft could not be saved. Please try again before continuing.');
        return;
      } finally {
        setSavingDraft(false);
      }
    }
    setActiveSection(value => Math.min(4, value + 1));
  };

  // Render an individual dynamic field in arranged order
  const renderField = (field: FormFieldConfig) => {
    const isRequired = field.required;

    // 1. Full Name
    if (field.id === 'name') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="text" 
            required={isRequired}
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            placeholder={field.placeholder || 'e.g. Muhammad Hamza'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 2. Father Name
    if (field.id === 'fatherName') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="text" 
            required={isRequired && !additionalDetails.fatherUnavailable}
            value={formData.fatherName}
            onChange={e => setFormData({ ...formData, fatherName: e.target.value })}
            placeholder={field.placeholder || 'e.g. Niaz Muhammad'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 3. CNIC
    if (field.id === 'cnic') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="text" 
            required={isRequired}
            maxLength={15}
            value={formData.cnic}
            onChange={handleCnicChange}
            placeholder={field.placeholder || '17301-1234567-1'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-mono font-bold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 4. Date of Birth
    if (field.id === 'dob') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="date" 
            required={isRequired}
            value={formData.dob}
            onChange={e => setFormData({ ...formData, dob: e.target.value })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 5. Phone
    if (field.id === 'phone') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="tel" 
            required={isRequired}
            value={formData.phone}
            onChange={e => setFormData({ ...formData, phone: e.target.value })}
            placeholder={field.placeholder || '0300-1234567'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 6. Email
    if (field.id === 'email') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <input 
            type="email" 
            required={isRequired}
            disabled={Boolean(currentUser)}
            value={formData.email}
            onChange={e => setFormData({ ...formData, email: e.target.value })}
            placeholder={field.placeholder || 'student@example.com'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition disabled:opacity-75"
          />
        </div>
      );
    }

    // 7. Coaching Program
    if (field.id === 'program') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <select 
            required={isRequired}
            value={formData.course}
            onChange={e => {
              const selCourse = programSelectOptions.find(c => (c.title || c.name) === e.target.value);
              setFormData({ 
                ...formData, 
                course: e.target.value,
                programId: selCourse?.id || ''
              });
            }}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          >
            {programSelectOptions.map(c => {
              const freqMeta = getPaymentFrequencyMeta(c.paymentFrequency);
              const feeStr = c.fee ? ` · PKR ${Number(c.fee).toLocaleString()} ${freqMeta.key !== 'total-course' ? freqMeta.suffix : '(Full Course)'}` : '';
              return (
                <option key={c.id} value={c.title || c.name}>
                  {c.title || c.name} ({c.category || 'Coaching'}{feeStr})
                </option>
              );
            })}
          </select>
        </div>
      );
    }

    // 8. Shift Preference
    if (field.id === 'shiftPreference') {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <select 
            required={isRequired}
            value={formData.shiftPreference}
            onChange={e => setFormData({ ...formData, shiftPreference: e.target.value as any })}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          >
            <option value="Morning">Morning Cohort (08:30 AM - 01:30 PM)</option>
            <option value="Evening">Evening Cohort (03:30 PM - 07:30 PM)</option>
            <option value="Weekend">Weekend Modular Track (Sat &amp; Sun)</option>
          </select>
        </div>
      );
    }

    // 9. Additional Notes / Message
    if (field.id === 'message') {
      return (
        <div key={field.id} className="sm:col-span-2 space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <textarea 
            rows={2}
            required={isRequired}
            value={formData.message}
            onChange={e => setFormData({ ...formData, message: e.target.value })}
            placeholder={field.placeholder || 'Any special notes, transportation needs, or queries...'}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 10. Yes / No (Boolean Choice Buttons) - First-Class implementation
    if (field.type === 'yes_no') {
      const currentChoice = customValues[field.id];
      return (
        <div key={field.id} className="sm:col-span-2 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
              {field.label} {isRequired && <span className="text-rose-500">*</span>}
            </label>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
              Choice Selection
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setCustomValues(prev => ({ ...prev, [field.id]: 'Yes' }))}
              className={`py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border cursor-pointer ${
                currentChoice === 'Yes'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 hover:border-slate-400'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>Yes</span>
            </button>

            <button
              type="button"
              onClick={() => setCustomValues(prev => ({ ...prev, [field.id]: 'No' }))}
              className={`py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border cursor-pointer ${
                currentChoice === 'No'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 hover:border-slate-400'
              }`}
            >
              <X className="w-4 h-4" />
              <span>No</span>
            </button>
          </div>

          {isRequired && !currentChoice && (
            <p className="text-[10px] text-amber-700 font-semibold italic">
              * Please click either Yes or No to proceed.
            </p>
          )}
        </div>
      );
    }

    // 11. Custom Textarea
    if (field.type === 'textarea') {
      return (
        <div key={field.id} className="sm:col-span-2 space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <textarea 
            rows={2}
            required={isRequired}
            value={customValues[field.id] || ''}
            onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          />
        </div>
      );
    }

    // 12. Custom Select
    if (field.type === 'select' && field.options && field.options.length > 0) {
      return (
        <div key={field.id} className="space-y-1">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            {field.label} {isRequired && <span className="text-rose-500">*</span>}
          </label>
          <select 
            required={isRequired}
            value={customValues[field.id] || ''}
            onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
          >
            <option value="">Select option...</option>
            {field.options.map((opt, i) => (
              <option key={i} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      );
    }

    // 13. Custom Text / Number / Date inputs
    return (
      <div key={field.id} className="space-y-1">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
          {field.label} {isRequired && <span className="text-rose-500">*</span>}
        </label>
        <input 
          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
          required={isRequired}
          value={customValues[field.id] || ''}
          onChange={e => setCustomValues(prev => ({ ...prev, [field.id]: e.target.value }))}
          placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}...`}
          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
        />
      </div>
    );
  };

  const personalFieldIds = ['name', 'fatherName', 'cnic', 'dob', 'gender', 'phone', 'email', 'religion', 'nationality', 'domicile'];
  const academicFieldIds = ['previousSchool', 'lastClassPassed', 'lastPassingYear', 'program', 'shiftPreference'];
  const familyFieldIds = ['motherName', 'guardianName', 'emergencyContact'];
  const personalFields = visibleFormFields.filter(field => personalFieldIds.includes(field.id));
  const academicFields = visibleFormFields.filter(field => academicFieldIds.includes(field.id));
  const familyCustomFields = visibleFormFields.filter(field => !personalFieldIds.includes(field.id) && !academicFieldIds.includes(field.id) && !familyFieldIds.includes(field.id));
  const isCadetPathway = !isRegularCoachingApplicant;
  const sections = [
    { title: 'Personal Profile', subtitle: 'Identity and contact details', icon: User },
    { title: 'Academic & Program', subtitle: 'Education and course selection', icon: Layers },
    { title: 'Family & Additional', subtitle: 'Guardian, address and declarations', icon: ShieldCheck },
    { title: 'Documents', subtitle: 'Photograph and supporting records', icon: Upload },
    { title: 'Review & Submit', subtitle: 'Check your application before submission', icon: FileCheck }
  ];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 relative overflow-hidden font-['Poppins',sans-serif]">
      <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-blue-100 to-transparent rounded-bl-full pointer-events-none opacity-60"></div>
      
      {/* Header */}
      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
          <span>Official Candidate Enrolment Docket</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-serif">
          Academy Admission Application
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
          Please fill out the form accurately according to your academic records. All documentation is reviewed by the admissions committee.
        </p>
      </div>

      {successId ? (
        <div className="p-8 text-center space-y-6 bg-emerald-50/60 rounded-3xl border border-emerald-200 animate-in fade-in">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
              Admission Application Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
              Your admission application and uploaded documentation have been successfully recorded with the academy registrar. Your file is now under formal verification.
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-200 max-w-md mx-auto text-left space-y-2 shadow-xs">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Application Docket ID:</span>
              <span className="font-mono font-bold text-blue-900">{successId}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Selected Program:</span>
              <span className="font-bold text-slate-800">{formData.course}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-semibold">Review Status:</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[11px] uppercase tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                <span>Verification Pending</span>
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link 
              to="/applicant"
              className="w-full sm:w-auto px-6 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl text-xs sm:text-sm transition shadow-md flex items-center justify-center gap-2"
            >
              <span>Go to Candidate Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button 
              type="button"
              onClick={() => {
                setSuccessId(null);
                setCustomValues({});
                setUploadedDocs({});
              }}
              className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs sm:text-sm transition"
            >
              Submit Another Application
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3 mb-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-slate-800">Application progress</p><p className="text-[11px] text-slate-500 mt-0.5">Open any section whenever you need to edit it.</p></div><span className="text-xs font-bold text-blue-900 tabular-nums">{activeSection + 1} / {sections.length}</span></div>
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden mb-4"><div className="h-full rounded-full bg-blue-900 transition-all" style={{ width: (((activeSection + 1) / sections.length) * 100) + '%' }} /></div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">{sections.map((section, index) => { const Icon = section.icon; return <button key={section.title} type="button" onClick={() => setActiveSection(index)} className={'text-left rounded-xl border px-3 py-3 transition ' + (activeSection === index ? 'bg-blue-950 border-blue-950 text-white shadow-md' : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300')}><div className="flex items-center gap-2"><Icon className={'w-4 h-4 shrink-0 ' + (activeSection === index ? 'text-amber-300' : 'text-blue-900')} /><span className="text-[11px] font-extrabold leading-tight">{index + 1}. {section.title}</span></div><p className={'hidden sm:block text-[9px] mt-1 leading-snug ' + (activeSection === index ? 'text-blue-100' : 'text-slate-400')}>{section.subtitle}</p></button>; })}</div>
            <div className="flex items-center justify-between gap-2 mt-3 text-[10px] font-semibold text-slate-500"><span>{savingDraft ? 'Saving your progress…' : lastSavedAt ? 'Draft saved at ' + lastSavedAt : draftReady ? 'Your progress will be saved automatically.' : 'Restoring your saved application…'}</span>{draftId && <span className="font-mono">Draft: {draftId.slice(0, 8).toUpperCase()}</span>}</div>
          </div>

          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeSection === 0 && <section className="space-y-5"><div className="border-b border-slate-100 pb-3"><h4 className="text-sm font-black uppercase tracking-wider text-slate-900">Personal profile</h4><p className="text-xs text-slate-500 mt-1">Enter the candidate’s identity and primary contact details.</p></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{personalFields.map(field => renderField(field))}</div></section>}

          {activeSection === 1 && <section className="space-y-5"><div className="border-b border-slate-100 pb-3"><h4 className="text-sm font-black uppercase tracking-wider text-slate-900">Academic background & program</h4><p className="text-xs text-slate-500 mt-1">Provide your previous education and choose the program and preferred shift.</p></div><div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs font-semibold text-blue-950">{isCadetPathway ? 'Cadet College admission pathway' : 'Regular Coaching admission pathway'} <span className="font-normal text-blue-800">· Requirements are tailored to the selected program.</span></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{academicFields.map(field => renderField(field))}</div></section>}

          {activeSection === 2 && <section className="space-y-5"><AdmissionAdditionalDetailsSection value={additionalDetails} onChange={setAdditionalDetails} fatherName={formData.fatherName} motherName={String(customValues.motherName || '')} guardianName={String(customValues.guardianName || '')} permanentAddress={String(additionalDetails.permanentAddress || '')} currentAddress={String(additionalDetails.currentAddress || '')} />{familyCustomFields.length > 0 && <div className="space-y-3"><h4 className="text-xs font-black uppercase tracking-wider text-slate-800">Additional configured questions</h4><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{familyCustomFields.map(field => renderField(field))}</div></div>}</section>}

          {/* Section: Candidate Account Credentials (shown with the personal profile) */}
          {activeSection === 0 && !currentUser && (
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Lock className="w-4 h-4 text-blue-900" />
                <span>2. Create Candidate Portal Login</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Create Password *
                  </label>
                  <div className="relative">
                    <input 
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      placeholder="At least 6 characters"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Confirm Password *
                  </label>
                  <input 
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="Re-enter password"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs font-semibold focus:outline-hidden focus:border-blue-900 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>
          )}

          {activeSection === 3 && <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-2 gap-1">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Upload className="w-4 h-4 text-blue-900" />
                  <span>{currentUser ? '2' : '3'}. Passport Photograph & Supporting Documents</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  A passport-size photograph on a plain white background is mandatory. Female applicants may wear niqab. Other supporting documents may be submitted later if permitted by the admissions office.
                </p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0 self-start sm:self-auto">
                Passport Photograph Required
              </span>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h5 className="text-xs font-black text-slate-900">Passport-Size Photograph <span className="text-rose-600">*</span></h5>
                  <p className="text-[11px] text-slate-600 mt-1">Recent, clear photograph on a plain white background. Female applicants may upload their photograph wearing niqab; niqab is permitted. JPG, PNG or WEBP, maximum 5 MB.</p>
                </div>
                <span className="text-[10px] font-extrabold rounded-full bg-rose-100 text-rose-700 px-2 py-1">Required</span>
              </div>
              {previewUrls['photo'] ? (
                <div className="flex items-center gap-3">
                  <img src={previewUrls['photo']} alt="Passport photograph preview" className="w-20 h-24 rounded-lg object-cover border border-slate-300 bg-white" />
                  <button type="button" onClick={() => handleRemoveDoc('photo')} className="text-xs font-bold text-rose-700 underline">Replace photograph</button>
                </div>
              ) : uploadedDocs['photo'] ? (
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold"><CheckCircle2 className="w-4 h-4" /> Photograph uploaded privately</div>
              ) : null}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => handleDocUpload(e, 'photo', 'Passport Photograph')} className="block w-full text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-900 file:px-3 file:py-2 file:text-white" />
              {uploadingSlots['photo'] && <p className="text-xs text-blue-800 font-semibold">Uploading photograph: {uploadProgress['photo'] || 0}%</p>}
            </div>


            {isCadetPathway && <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
              <div><h5 className="text-xs font-black text-slate-900">Mandatory Identity Documents <span className="text-rose-600">*</span></h5><p className="text-[11px] text-slate-600 mt-1">Upload clear front and back images separately. All five files are required before submission (JPG, PNG, WEBP or PDF; maximum 10 MB each).</p></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[["fatherCnicFrontDoc","Father CNIC — Front Side"],["fatherCnicBackDoc","Father CNIC — Back Side"],["motherCnicFrontDoc","Mother CNIC — Front Side"],["motherCnicBackDoc","Mother CNIC — Back Side"],["studentBFormDoc","Student B-Form / CRC"]].map(([id, title]) => (
                  <div key={id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-slate-800">{title}</span><span className="text-[9px] font-extrabold text-rose-700 bg-rose-50 px-2 py-1 rounded-full">Required</span></div>
                    {previewUrls[id] ? <div className="flex items-center gap-2"><img src={previewUrls[id]} alt={title} className="w-16 h-14 object-cover rounded-lg border" /><button type="button" onClick={() => handleRemoveDoc(id)} className="text-xs font-bold text-rose-700 underline">Replace / remove</button></div> : uploadedDocs[id] ? <p className="text-xs font-bold text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-4 h-4"/> Uploaded privately</p> : <p className="text-[10px] text-slate-500">No file uploaded</p>}
                    <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={uploadingSlots[id] || submitting} onChange={e => handleDocUpload(e, id, title)} className="block w-full text-[10px] file:mr-2 file:rounded-lg file:border-0 file:bg-blue-900 file:px-3 file:py-2 file:text-white" />
                    {uploadingSlots[id] && <p className="text-[10px] text-blue-800 font-semibold">Uploading: {uploadProgress[id] || 0}%</p>}
                  </div>
                ))}
              </div>
            </div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {docRequirements.filter(slot => !['photo', 'candidateCnicDoc', 'parentCnicDoc'].includes(slot.id)).map((slot, index) => {
                const isUploaded = Boolean(uploadedDocs[slot.id]);
                return (
                  <div 
                    key={slot.id} 
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${
                      isUploaded 
                        ? 'bg-emerald-50/40 border-emerald-300 shadow-xs' 
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-slate-900 block truncate">
                          {index + 1}. {slot.title}
                        </span>
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 bg-slate-200 text-slate-600">
                          Optional
                        </span>
                      </div>
                      {slot.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {slot.description}
                        </p>
                      )}
                    </div>

                    {/* Preview / Upload Box */}
                    <div className="space-y-2">
                      <div className="h-28 rounded-xl border border-slate-300 bg-white flex items-center justify-center overflow-hidden relative">
                        {previewUrls[slot.id] ? (
                          <img 
                            src={previewUrls[slot.id]} 
                            alt={slot.title} 
                            className="w-full h-full object-cover" 
                          />
                        ) : isUploaded ? (
                          <div className="flex flex-col items-center justify-center gap-2 text-emerald-700">
                            <CheckCircle2 className="w-8 h-8" />
                            <span className="text-xs font-bold">Uploaded securely</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-400 text-center p-2">
                            <Camera className="w-7 h-7 mb-1 text-slate-300" />
                            <span className="text-[10px] font-semibold text-slate-400">Not Uploaded</span>
                          </div>
                        )}
                        {isUploaded && !uploadingSlots[slot.id] && (
                          <span className="absolute top-1.5 right-1.5 bg-emerald-600/90 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shadow-xs">
                            <Check className="w-2.5 h-2.5" /> Securely stored
                          </span>
                        )}
                      </div>

                      {/* Per-card direct upload progress indicator */}
                      {uploadingSlots[slot.id] && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold text-blue-900">
                            <span className="flex items-center gap-1">
                              <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                              <span>Uploading securely...</span>
                            </span>
                            <span>{uploadProgress[slot.id] || 15}%</span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-blue-600 h-full transition-all duration-300 rounded-full" 
                              style={{ width: `${uploadProgress[slot.id] || 15}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <label className="flex-1 block cursor-pointer">
                          <input 
                            type="file" 
                            accept="image/*,application/pdf"
                            disabled={uploadingSlots[slot.id] || submitting}
                            onChange={e => handleDocUpload(e, slot.id, slot.title)}
                            className="hidden"
                          />
                          <span className={`w-full py-2 px-3 text-center rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs ${
                            uploadingSlots[slot.id]
                              ? 'bg-blue-300 text-white cursor-wait'
                              : isUploaded 
                              ? 'bg-slate-800 hover:bg-slate-700 text-white' 
                              : 'bg-blue-900 hover:bg-blue-800 text-white'
                          }`}>
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingSlots[slot.id]
                                ? `Uploading (${uploadProgress[slot.id] || 10}%)...`
                                : isUploaded 
                                ? 'Change File' 
                                : 'Upload Doc'}
                            </span>
                          </span>
                        </label>

                        {isUploaded && !uploadingSlots[slot.id] && (
                          <button
                            type="button"
                            onClick={() => handleRemoveDoc(slot.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200 transition cursor-pointer"
                            title="Remove Document"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {compressingSlot && (
              <UploadProgressIndicator label={`Optimizing & Compressing ${compressingSlot}...`} subtext="Client-side resizing and compression for instant cloud upload (<300KB)" />
            )}
          </div>}

          {activeSection === 4 && <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4"><div><h4 className="text-sm font-black text-slate-900 uppercase tracking-wider">Review your application</h4><p className="text-xs text-slate-500 mt-1">You can return to any section above to make changes before submitting.</p></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">Candidate</span><strong className="text-slate-900">{formData.name || 'Not provided'}</strong></div><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">CNIC / B-Form</span><strong className="text-slate-900">{formData.cnic || 'Not provided'}</strong></div><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">Email</span><strong className="text-slate-900 break-all">{formData.email || 'Not provided'}</strong></div><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">Selected program</span><strong className="text-slate-900">{formData.course || 'Not selected'}</strong></div><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">Documents uploaded</span><strong className="text-slate-900">{Object.keys(uploadedDocs).filter(key => Boolean(uploadedDocs[key])).length} file(s)</strong></div><div className="rounded-xl bg-white border border-slate-200 p-3"><span className="text-slate-500 block">Draft status</span><strong className="text-emerald-700">{lastSavedAt ? 'Saved' : 'Saving / not yet saved'}</strong></div></div><p className="text-[11px] leading-relaxed text-slate-600">By submitting, you certify that all entered particulars and attached credentials are authentic. Final submission will be checked for all mandatory fields and documents.</p></div>}

          {/* Section navigation and final submission */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
            {Object.values(uploadingSlots).some(Boolean) && (
              <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-semibold flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-amber-600 shrink-0" />
                <span>Documents are currently uploading to cloud storage. The submit button will be ready in a moment.</span>
              </div>
            )}

            {activeSection > 0 && <button type="button" onClick={() => setActiveSection(value => value - 1)} className="px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50">Previous section</button>}
            {activeSection < 4 ? <button type="button" onClick={handleSaveAndContinue} disabled={savingDraft} className="flex-1 py-3.5 disabled:opacity-60 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 text-sm">Save & Continue <ArrowRight className="w-4 h-4" /></button> : <button 
              type="submit" 
              disabled={submitting || Boolean(compressingSlot) || Object.values(uploadingSlots).some(Boolean)}
              className="w-full py-4 bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 hover:from-blue-900 hover:to-slate-800 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-sm sm:text-base disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                  <span>Saving Admission Record (Fast &lt;1s)...</span>
                </>
              ) : Object.values(uploadingSlots).some(Boolean) ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                  <span>Uploading Documents to Cloud...</span>
                </>
              ) : (
                <>
                  <FileCheck className="w-5 h-5 text-amber-400" />
                  <span>Submit Verified Admission Application</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>}
          </div>
        </form>
      )}
    </div>
  );
}
