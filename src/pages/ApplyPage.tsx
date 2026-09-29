import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { CoachingProgram, ProgramBatch } from '../types';
import imageCompression from 'browser-image-compression';
import { CheckCircle2, Loader2, Upload, User, BookOpen, GraduationCap, ShieldCheck, ArrowRight, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ApplyPage() {
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadingBatches, setLoadingBatches] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [cnic, setCnic] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  // Academic Details
  const [lastSchool, setLastSchool] = useState('');
  const [lastExam, setLastExam] = useState('');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [totalMarks, setTotalMarks] = useState('');
  const [passingYear, setPassingYear] = useState('');

  // Program & Batch
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');

  // Photo
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [successAppId, setSuccessAppId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load programs on mount
  useEffect(() => {
    async function fetchPrograms() {
      try {
        const snap = await getDocs(collection(db, 'programs'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CoachingProgram));
        setPrograms(list.filter(p => p.isActive !== false));
        if (list.length > 0) {
          setSelectedProgramId(list[0].id);
        }
      } catch (err) {
        console.error("Error loading programs:", err);
      } finally {
        setLoadingPrograms(false);
      }
    }
    fetchPrograms();
  }, []);

  // Load batches when program changes
  useEffect(() => {
    if (!selectedProgramId) {
      setBatches([]);
      return;
    }
    async function fetchBatches() {
      setLoadingBatches(true);
      try {
        const q = query(collection(db, 'batches'), where('programId', '==', selectedProgramId));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramBatch));
        setBatches(list.filter(b => b.isActive !== false));
        if (list.length > 0) {
          setSelectedBatchId(list[0].id);
        } else {
          setSelectedBatchId('');
        }
      } catch (err) {
        console.error("Error loading batches:", err);
      } finally {
        setLoadingBatches(false);
      }
    }
    fetchBatches();
  }, [selectedProgramId]);

  // Handle Photo Upload with Validation and Compression to < 300KB
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);

    // 1. File Type Check (JPG, PNG, HEIC, WEBP or generic image/*)
    const isImage = file.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name);
    if (!isImage) {
      setErrorMsg('Please upload an image file (JPG, PNG, or HEIC).');
      return;
    }

    // 2. File Size Check (Under 10MB)
    const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_SIZE_BYTES) {
      setErrorMsg('Please choose a smaller file under 10MB or take a new photo.');
      return;
    }

    setCompressing(true);

    try {
      const options = {
        maxSizeMB: 0.3, // under 300KB
        maxWidthOrHeight: 800,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);
      setPhotoFile(compressedFile);

      // Convert to Base64
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
        setCompressing(false);
      };
      reader.onerror = () => {
        setErrorMsg('Failed to process uploaded image.');
        setCompressing(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Image compression error:", err);
      setErrorMsg('Failed to compress image. Please try a smaller photo.');
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoPreview) {
      setErrorMsg('Passport size photograph upload is required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const docRef = await addDoc(collection(db, 'admission_applications'), {
        fullName,
        fatherName,
        cnic,
        dob,
        gender,
        phone,
        email,
        address,
        lastSchool,
        lastExam,
        obtainedMarks: Number(obtainedMarks) || 0,
        totalMarks: Number(totalMarks) || 0,
        passingYear,
        programId: selectedProgramId,
        batchId: selectedBatchId || 'general',
        photoBase64: photoPreview,
        status: 'pending',
        rejectionReason: null,
        submittedAt: serverTimestamp(),
        reviewedBy: null,
        reviewedAt: null
      });

      setSuccessAppId(docRef.id);
    } catch (err: any) {
      console.error("Admission submission error:", err);
      setErrorMsg(err.message || 'Failed to submit admission application. Please check your network and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successAppId) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 font-['Poppins',sans-serif]">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-8 sm:p-12 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
            Application Submitted Successfully
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">Thank You, {fullName}!</h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            Your admission application has been received by ISS Academy Admissions Committee. Your Application Tracking ID is <strong className="text-slate-900">{successAppId}</strong>. We will review your credentials and contact you via phone/email.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link to="/" className="px-6 py-3 bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md hover:bg-blue-800 transition-colors">
              Return to Homepage
            </Link>
            <button onClick={() => { setSuccessAppId(null); setPhotoPreview(null); }} className="px-6 py-3 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer">
              Submit Another Application
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 font-['Poppins',sans-serif]">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white p-8 sm:p-12 rounded-3xl shadow-xl mb-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <span className="text-xs font-bold uppercase tracking-widest bg-blue-800 text-amber-400 px-3 py-1 rounded-full inline-block mb-3">
          Official Admissions 2026
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
          Student Admission Application
        </h1>
        <p className="text-sm sm:text-base text-blue-200 max-w-2xl leading-relaxed">
          Complete the official admission form below for Cadet College entry tests, ISSB, MDCAT, School & College Tuition, or Professional Language programs.
        </p>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl mb-8 text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-10">
        
        {/* Section 1: Personal Details */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">1</div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Personal Information</h3>
              <p className="text-xs text-slate-500">Provide official candidate particulars as per B-Form / CNIC</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Full Name *</label>
              <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="e.g. Muhammad Ali Khan" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Father's Name *</label>
              <input type="text" required value={fatherName} onChange={e => setFatherName(e.target.value)} placeholder="e.g. Ahmed Khan" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">CNIC / B-Form Number *</label>
              <input type="text" required value={cnic} onChange={e => setCnic(e.target.value)} placeholder="37405-1234567-1" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date of Birth *</label>
              <input type="date" required value={dob} onChange={e => setDob(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Gender *</label>
              <select value={gender} onChange={e => setGender(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Phone / WhatsApp *</label>
              <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="+92 300 1234567" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Email Address *</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="student@example.com" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Complete Residential Address *</label>
              <textarea rows={2} required value={address} onChange={e => setAddress(e.target.value)} placeholder="House #, Street #, Sector / Area, City" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" />
            </div>
          </div>
        </div>

        {/* Section 2: Academic Details */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">2</div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Academic Background</h3>
              <p className="text-xs text-slate-500">Provide details of your most recent educational qualification</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Last School / College Attended *</label>
              <input type="text" required value={lastSchool} onChange={e => setLastSchool(e.target.value)} placeholder="e.g. FFC Grammar School / Army Public College" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Last Exam Passed *</label>
              <input type="text" required value={lastExam} onChange={e => setLastExam(e.target.value)} placeholder="e.g. Matric / FSc Part-1 / O-Levels" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Obtained Marks *</label>
              <input type="number" required value={obtainedMarks} onChange={e => setObtainedMarks(e.target.value)} placeholder="e.g. 950" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Total Marks *</label>
              <input type="number" required value={totalMarks} onChange={e => setTotalMarks(e.target.value)} placeholder="e.g. 1100" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Year of Passing *</label>
              <input type="text" required value={passingYear} onChange={e => setPassingYear(e.target.value)} placeholder="e.g. 2025" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
            </div>
          </div>
        </div>

        {/* Section 3: Program & Batch Selection */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">3</div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Program & Batch Selection</h3>
              <p className="text-xs text-slate-500">Choose your desired coaching program and shift</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Select Program *</label>
              {loadingPrograms ? (
                <div className="py-3 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-900" /> Loading programs...
                </div>
              ) : (
                <select value={selectedProgramId} onChange={e => setSelectedProgramId(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white">
                  {programs.map(prog => (
                    <option key={prog.id} value={prog.id}>{prog.title} (PKR {prog.totalFee?.toLocaleString()})</option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Preferred Batch *</label>
              {loadingBatches ? (
                <div className="py-3 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-900" /> Loading batches...
                </div>
              ) : batches.length === 0 ? (
                <input type="text" disabled value="Standard Morning Batch" className="w-full px-4 py-3 border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-500" />
              ) : (
                <select value={selectedBatchId} onChange={e => setSelectedBatchId(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white">
                  {batches.map(batch => (
                    <option key={batch.id} value={batch.id}>{batch.name} ({batch.schedule})</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Passport Size Photo Upload */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">4</div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Passport Size Photograph *</h3>
              <p className="text-xs text-slate-500">Upload candidate passport photograph (Auto-compressed to under 300KB)</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-32 h-36 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center overflow-hidden shrink-0 relative">
              {photoPreview ? (
                <img src={photoPreview} alt="Passport Preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-2">
                  <Camera className="w-8 h-8 text-slate-400 mx-auto mb-1" />
                  <span className="text-[10px] text-slate-500 font-medium">No Photo</span>
                </div>
              )}
              {compressing && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs font-bold gap-1">
                  <Loader2 className="w-4 h-4 animate-spin" /> Compressing...
                </div>
              )}
            </div>

            <div className="flex-1 space-y-3">
              <label className="block">
                <span className="sr-only">Upload Passport Photo</span>
                <input 
                  type="file" 
                  accept="image/png, image/jpeg, image/jpg, image/heic, image/*" 
                  onChange={handlePhotoUpload}
                  className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-900 file:text-white hover:file:bg-blue-800 file:cursor-pointer cursor-pointer" 
                />
              </label>
              <p className="text-xs text-slate-500 leading-relaxed">
                Take a new photo or choose one from your gallery/files. Max size: 10MB. Accepted formats: JPG, PNG, HEIC.
              </p>
            </div>
          </div>
        </div>

        <div className="text-center pt-4">
          <button 
            type="submit" 
            disabled={submitting || compressing || !photoPreview}
            className="w-full sm:w-auto px-10 py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-2xl shadow-xl transition-all disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2 text-base"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Submitting Application...
              </>
            ) : (
              <>
                Submit Official Admission Application <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
}
