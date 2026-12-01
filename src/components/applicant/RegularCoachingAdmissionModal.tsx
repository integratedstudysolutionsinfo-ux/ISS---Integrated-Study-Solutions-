import React, { useEffect, useMemo, useState } from 'react';
import { X, Loader2, Upload, Camera, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import { Course } from '../../types';
import { registerApplicantAndSubmitAdmission } from '../../services/applicantService';
import { uploadFileToCloudinary, serializeCloudinaryAsset } from '../../services/cloudinaryUploadService';
import { sanitizeFirestorePayload, validateDocumentUrls } from '../../utils/firestoreSanitizer';

interface RegularProgrammeOption {
  id: string;
  title: string;
  isCatalogueRecord: boolean;
}

const REGULAR_COACHING_DEFAULTS: string[] = [
  ...Array.from({ length: 12 }, (_, index) => `School Tuition — Grade ${index + 1}`),
  'Matric Science Coaching (Grades 9–10)',
  'F.Sc Pre-Medical Coaching',
  'F.Sc Pre-Engineering Coaching',
  'MDCAT Preparation',
  'KMUCAT Preparation',
  'AFNS Preparation',
  'IELTS Academic & General',
  'TOEFL iBT Preparation',
  'Duolingo English Test Preparation',
  'Spoken English & Communication Skills',
  'Other Coaching Programme'
];

interface RegularCoachingAdmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: Course | null;
  courses: Course[];
  user: any;
  userData: any;
  onSuccess: (applicationId: string) => void;
  initialDraft?: any;
}

export default function RegularCoachingAdmissionModal({
  isOpen, onClose, program, courses, user, userData, onSuccess, initialDraft
}: RegularCoachingAdmissionModalProps) {
  const initialProgramId = program?.id || initialDraft?.programId || '';
  const [fullName, setFullName] = useState(userData?.fullName || userData?.displayName || user?.displayName || '');
  const [fatherName, setFatherName] = useState(userData?.fatherName || '');
  const [cnic, setCnic] = useState(userData?.cnic || '');
  const [dob, setDob] = useState(userData?.dob || '');
  const [phone, setPhone] = useState(userData?.phone || '');
  const [email, setEmail] = useState(user?.email || userData?.email || '');
  const [previousSchool, setPreviousSchool] = useState(initialDraft?.previousSchool || '');
  const [lastCurrentClass, setLastCurrentClass] = useState(initialDraft?.lastCurrentClass || '');
  const [selectedProgramId, setSelectedProgramId] = useState(initialProgramId);
  const [otherProgramme, setOtherProgramme] = useState('');
  const [shiftPreference, setShiftPreference] = useState<'Morning' | 'Evening' | 'Weekend'>(initialDraft?.shiftPreference || 'Morning');
  const [message, setMessage] = useState(initialDraft?.message || '');
  const [photoAsset, setPhotoAsset] = useState(initialDraft?.photoBase64 || userData?.photoBase64 || '');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const programmeOptions = useMemo<RegularProgrammeOption[]>(() => {
    const sourceCourses = program && !courses.some(item => item.id === program.id) ? [program, ...courses] : courses;
    const options: RegularProgrammeOption[] = sourceCourses.map(item => ({
      id: item.id,
      title: item.title || item.name || item.id,
      isCatalogueRecord: true
    }));
    const existingTitles = new Set(options.map(item => item.title.trim().toLowerCase()));
    REGULAR_COACHING_DEFAULTS.forEach((title, index) => {
      if (!existingTitles.has(title.trim().toLowerCase())) {
        options.push({ id: `__regular_default_${index + 1}`, title, isCatalogueRecord: false });
      }
    });
    return options;
  }, [courses, program]);

  const selectedProgram = useMemo(
    () => programmeOptions.find(item => item.id === selectedProgramId) || null,
    [programmeOptions, selectedProgramId]
  );

  useEffect(() => {
    if (!isOpen) return;
    setFullName(initialDraft?.fullName || initialDraft?.name || userData?.fullName || userData?.displayName || user?.displayName || '');
    setFatherName(initialDraft?.fatherName || userData?.fatherName || '');
    setCnic(initialDraft?.cnic || userData?.cnic || '');
    setDob(initialDraft?.dob || userData?.dob || '');
    setPhone(initialDraft?.phone || userData?.phone || '');
    setEmail(initialDraft?.email || user?.email || userData?.email || '');
    setSelectedProgramId(program?.id || initialDraft?.programId || programmeOptions[0]?.id || '');
    setPhotoAsset(initialDraft?.photoBase64 || userData?.photoBase64 || '');
    setPhotoPreview(null);
  }, [isOpen, userData, user, program, initialDraft, programmeOptions]);

  if (!isOpen) return null;

  const handlePhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPG, PNG or WEBP passport-size photograph.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('The passport-size photograph must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    if (!user?.uid) {
      setError('Please sign in again before uploading your photograph.');
      return;
    }
    setUploadingPhoto(true);
    setPhotoPreview(URL.createObjectURL(file));
    try {
      const asset = await uploadFileToCloudinary(file, 'admission', user.uid, undefined, 10);
      setPhotoAsset(serializeCloudinaryAsset(asset));
    } catch {
      setPhotoAsset('');
      setPhotoPreview(null);
      setError('We could not upload your photograph. Please try again.');
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!fullName.trim() || !fatherName.trim() || !cnic.trim() || !dob || !phone.trim() || !email.trim()) {
      setError('Please complete all required personal and contact details.');
      return;
    }
    if (cnic.replace(/\D/g, '').length !== 13) {
      setError('Please enter a valid 13-digit CNIC / B-Form number.');
      return;
    }
    if (!previousSchool.trim()) {
      setError('Please enter your current or previous school / college.');
      return;
    }
    if (!selectedProgram) {
      setError('Please select the coaching class or programme you want to join.');
      return;
    }
    if (selectedProgram.title === 'Other Coaching Programme' && !otherProgramme.trim()) {
      setError('Please specify the coaching programme you want to join.');
      return;
    }
    if (!photoAsset || uploadingPhoto) {
      setError('Please upload your passport-size photograph. This is the only mandatory document for Regular Coaching.');
      return;
    }

    setSubmitting(true);
    try {
      validateDocumentUrls({ passportPhoto: photoAsset }, 'Passport Photograph');
      const payload = sanitizeFirestorePayload<import('../../services/applicantService').ApplicantRegistrationPayload>({
        admissionPathway: 'regular_coaching',
        admissionType: 'regular_coaching',
        name: fullName.trim(),
        fatherName: fatherName.trim(),
        cnic,
        dob,
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        previousSchool: previousSchool.trim(),
        lastCurrentSchool: previousSchool.trim(),
        lastCurrentClass: lastCurrentClass.trim(),
        course: selectedProgram.title === 'Other Coaching Programme' ? otherProgramme.trim() : selectedProgram.title,
        programId: selectedProgram.isCatalogueRecord ? selectedProgram.id : '',
        shiftPreference,
        message: message.trim(),
        photoBase64: photoAsset,
        declarationAgreed: true,
        applicantSignature: fullName.trim(),
        dynamicDocuments: { photo: photoAsset }
      });
      const result = await registerApplicantAndSubmitAdmission(payload, user?.uid);
      onSuccess(result.applicationId);
    } catch (err: any) {
      setError(err?.message || 'We could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-800 focus:ring-2 focus:ring-blue-100';
  const labelClass = 'mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/65 p-3 backdrop-blur-sm">
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between bg-gradient-to-r from-blue-950 to-slate-900 px-5 py-5 text-white sm:px-7">
          <div>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest">Regular Coaching Admission</span>
            <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">Your Coaching Application</h2>
            <p className="mt-1 text-xs text-blue-100">A short application for school classes, entry-test preparation and language programmes.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20" aria-label="Close admission form"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
          {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className={labelClass}>Student's Full Name *</label><input className={fieldClass} value={fullName} onChange={e => setFullName(e.target.value)} required /></div>
            <div><label className={labelClass}>Father's / Guardian's Name *</label><input className={fieldClass} value={fatherName} onChange={e => setFatherName(e.target.value)} required /></div>
            <div><label className={labelClass}>CNIC / B-Form Number *</label><input className={fieldClass} value={cnic} onChange={e => setCnic(e.target.value)} required /></div>
            <div><label className={labelClass}>Date of Birth *</label><input className={fieldClass} type="date" value={dob} onChange={e => setDob(e.target.value)} required /></div>
            <div><label className={labelClass}>Mobile / WhatsApp *</label><input className={fieldClass} type="tel" value={phone} onChange={e => setPhone(e.target.value)} required /></div>
            <div><label className={labelClass}>Email Address *</label><input className={fieldClass} type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
            <div><label className={labelClass}>Current / Previous School or College *</label><input className={fieldClass} value={previousSchool} onChange={e => setPreviousSchool(e.target.value)} required placeholder="Institution name" /></div>
            <div><label className={labelClass}>Current Class / Last Class Passed</label><input className={fieldClass} value={lastCurrentClass} onChange={e => setLastCurrentClass(e.target.value)} placeholder="e.g. Grade 10, F.Sc Part I" /></div>
            <div className="sm:col-span-2"><label className={labelClass}>Select Coaching Class / Programme *</label><select className={fieldClass} value={selectedProgramId} onChange={e => setSelectedProgramId(e.target.value)} required><option value="">Choose a programme</option>{programmeOptions.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></div>
            {selectedProgram?.title === 'Other Coaching Programme' && <div className="sm:col-span-2"><label className={labelClass}>Specify Your Programme *</label><input className={fieldClass} value={otherProgramme} onChange={e => setOtherProgramme(e.target.value)} placeholder="Enter the course or coaching programme" required /></div>}
            <div><label className={labelClass}>Preferred Class Shift *</label><select className={fieldClass} value={shiftPreference} onChange={e => setShiftPreference(e.target.value as any)}><option>Morning</option><option>Evening</option><option>Weekend</option></select></div>
            <div><label className={labelClass}>Additional Notes (Optional)</label><input className={fieldClass} value={message} onChange={e => setMessage(e.target.value)} placeholder="Any request for the admissions team" /></div>
          </div>

          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h3 className="flex items-center gap-2 text-sm font-extrabold text-blue-950"><Camera className="h-4 w-4" />Passport-Size Photograph *</h3><p className="mt-1 text-xs text-slate-600">Recent photograph on a plain white background. JPG, PNG or WEBP; maximum 5 MB.</p></div>
              <span className="rounded-full bg-rose-100 px-3 py-1 text-[10px] font-extrabold uppercase text-rose-700">Only required document</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {photoPreview ? <img src={photoPreview} alt="Passport photo preview" className="h-24 w-20 rounded-lg border border-slate-300 bg-white object-cover" /> : photoAsset ? <div className="flex items-center gap-2 text-xs font-bold text-emerald-700"><CheckCircle2 className="h-5 w-5" />Photo already uploaded</div> : null}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-900">
                {uploadingPhoto ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {uploadingPhoto ? 'Uploading securely...' : photoAsset ? 'Replace photograph' : 'Upload photograph'}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} disabled={uploadingPhoto || submitting} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={submitting || uploadingPhoto} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-950 px-6 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              {submitting ? 'Submitting application...' : 'Submit Regular Coaching Application'}
            </button>
          </div>
          <p className="text-center text-[10px] text-slate-500">No parent CNIC, student B-Form, DMC or other supporting document is mandatory for Regular Coaching.</p>
        </form>
      </div>
    </div>
  );
}
