import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { CoachingProgram, ProgramBatch } from '../types';
import imageCompression from 'browser-image-compression';
import { generateUniqueRollNumber, isRollNumberTaken } from '../utils/rollNumber';
import { 
  CheckCircle2, Loader2, Upload, User, BookOpen, GraduationCap, 
  ShieldCheck, ArrowRight, Camera, AlertCircle, Phone, Mail, 
  MapPin, Calendar, Heart, Award, Home, Building2, Trash2, 
  Sparkles, Copy, Check 
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { generateDocketNumber } from '../utils/docketIdFormatter';
import DocketIdBadge from '../components/common/DocketIdBadge';

export default function AdmissionForm() {
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);
  const [loadingBatches, setLoadingBatches] = useState(false);

  // Auto-Generated Roll Number State
  const [rollNo, setRollNo] = useState<string>('');
  const [loadingRollNo, setLoadingRollNo] = useState<boolean>(true);
  const [copiedRollNo, setCopiedRollNo] = useState<boolean>(false);

  // Section A: Personal Information
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [cnic, setCnic] = useState('');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [nationality, setNationality] = useState('Pakistani');
  const [domicile, setDomicile] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [sameAddress, setSameAddress] = useState(true);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Section B: Academic Information
  const [previousSchool, setPreviousSchool] = useState('');
  const [lastExamPassed, setLastExamPassed] = useState('Matric (Science)');
  const [obtainedMarks, setObtainedMarks] = useState('');
  const [totalMarks, setTotalMarks] = useState('1100');
  const [passingYear, setPassingYear] = useState('2025');
  const [boardUniversity, setBoardUniversity] = useState('BISE Peshawar');
  const [group, setGroup] = useState('');

  // Section C: Program & Batch Selection
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');

  // Section D: Guardian & Emergency Contact
  const [guardianName, setGuardianName] = useState('');
  const [relationToStudent, setRelationToStudent] = useState('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianCnic, setGuardianCnic] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Photo state & compression
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [successAppId, setSuccessAppId] = useState<string | null>(null);
  const [successDocketNumber, setSuccessDocketNumber] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Generate unique Roll Number on component mount
  useEffect(() => {
    async function initRollNo() {
      try {
        setLoadingRollNo(true);
        const generated = await generateUniqueRollNumber();
        setRollNo(generated);
      } catch (err) {
        console.warn("Failed to generate roll number on mount:", err);
        const fallback = `ISS-${new Date().getFullYear()}-${Math.floor(101 + Math.random() * 898)}`;
        setRollNo(fallback);
      } finally {
        setLoadingRollNo(false);
      }
    }
    initRollNo();
  }, []);

  // 2. Load programs on mount
  useEffect(() => {
    async function fetchPrograms() {
      try {
        const snap = await getDocs(collection(db, 'programs'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CoachingProgram));
        const activePrograms = list.filter(p => p.isActive !== false);
        setPrograms(activePrograms);
        if (activePrograms.length > 0) {
          setSelectedProgramId(activePrograms[0].id);
        }
      } catch (err) {
        console.error("Error loading programs:", err);
      } finally {
        setLoadingPrograms(false);
      }
    }
    fetchPrograms();
  }, []);

  // 3. Load batches when program changes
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
        const activeBatches = list.filter(b => b.isActive !== false);
        setBatches(activeBatches);
        if (activeBatches.length > 0) {
          setSelectedBatchId(activeBatches[0].id);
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

  // Sync father name to guardian if guardian name is blank or identical
  const handleFatherNameChange = (val: string) => {
    setFatherName(val);
    if (!guardianName || guardianName === fatherName) {
      setGuardianName(val);
    }
  };

  // Sync guardian phone to emergency phone if empty
  const handleGuardianPhoneChange = (val: string) => {
    setGuardianPhone(val);
    if (!emergencyContactPhone || emergencyContactPhone === guardianPhone) {
      setEmergencyContactPhone(val);
    }
  };

  // Copy roll number helper
  const handleCopyRollNo = () => {
    if (!rollNo) return;
    navigator.clipboard.writeText(rollNo);
    setCopiedRollNo(true);
    setTimeout(() => setCopiedRollNo(false), 2000);
  };

  // Photo Upload & Compression (strictly under 300KB)
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError(null);

    // Validate type
    const isImage = file.type.startsWith('image/') || /\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name);
    if (!isImage) {
      setPhotoError('Please select a valid image file (JPEG, PNG, WebP).');
      return;
    }

    setCompressing(true);

    try {
      const options = {
        maxSizeMB: 0.28, // strictly under 300KB
        maxWidthOrHeight: 800,
        useWebWorker: true,
        fileType: 'image/jpeg',
      };

      const compressedBlob = await imageCompression(file, options);
      const reader = new FileReader();
      reader.readAsDataURL(compressedBlob);
      reader.onloadend = () => {
        setPhotoBase64(reader.result as string);
        setCompressing(false);
      };
      reader.onerror = () => {
        setPhotoError('Failed to read image after compression.');
        setCompressing(false);
      };
    } catch (err) {
      console.error("Image compression error:", err);
      setPhotoError('Failed to compress image. Please choose another picture.');
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoBase64) {
      setPhotoError('Passport size photograph upload is required.');
      window.scrollTo({ top: 200, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      // Conflict check safeguard: ensure roll number is still unique at submission moment
      let finalRollNo = rollNo;
      if (!finalRollNo || (await isRollNumberTaken(finalRollNo))) {
        finalRollNo = await generateUniqueRollNumber();
        setRollNo(finalRollNo);
      }

      const selectedProg = programs.find(p => p.id === selectedProgramId);
      const selectedBtc = batches.find(b => b.id === selectedBatchId);
      const programTitle = selectedProg?.title || 'Academic Coaching';
      const batchTitle = selectedBtc?.name || 'General Batch';

      const applicationData = {
        // Auto-Generated Application Roll Number
        rollNo: finalRollNo,

        // Section A: Personal Information
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        dob,
        gender,
        cnic: cnic.trim(),
        bloodGroup,
        nationality: nationality.trim() || 'Pakistani',
        domicile: domicile.trim(),
        permanentAddress: permanentAddress.trim(),
        currentAddress: sameAddress ? permanentAddress.trim() : currentAddress.trim(),
        sameAddress,
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        photoBase64,

        // Section B: Academic Information
        previousSchool: previousSchool.trim(),
        lastExamPassed,
        obtainedMarks: Number(obtainedMarks) || 0,
        marksObtained: Number(obtainedMarks) || 0,
        totalMarks: Number(totalMarks) || 1100,
        passingYear,
        yearOfPassing: passingYear,
        boardUniversity: boardUniversity.trim(),
        group: group.trim(),

        // Section C: Program Selection
        programId: selectedProgramId,
        enrolledProgram: programTitle,
        batchId: selectedBatchId || 'general',
        academicBatch: batchTitle,

        // Section D: Guardian & Emergency Contact
        guardianName: guardianName.trim() || fatherName.trim(),
        relationToStudent,
        guardianPhone: guardianPhone.trim(),
        guardianCnic: guardianCnic.trim(),
        emergencyContactName: emergencyContactName.trim() || guardianName.trim(),
        emergencyContactPhone: emergencyContactPhone.trim() || guardianPhone.trim(),

        // Application Status
        docketNumber: generateDocketNumber(),
        status: 'pending',
        rejectionReason: null,
        submittedAt: serverTimestamp(),
        reviewedBy: null,
        reviewedAt: null
      };

      const docRef = await addDoc(collection(db, 'admission_applications'), applicationData);
      setSuccessAppId(docRef.id);
      setSuccessDocketNumber(applicationData.docketNumber);
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
            Application Submitted Successfully
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900">Thank You, {fullName}!</h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            Your admission application has been recorded by Integrated Study Solutions Admissions Committee.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <span className="text-slate-500 font-medium">Official Docket Tracking ID:</span>
              <DocketIdBadge docketNumber={successDocketNumber || successAppId!} size="lg" />
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="text-slate-500 font-medium">Auto-Generated Application Roll Number:</span>
              <span className="text-base font-mono font-extrabold text-sky-600 bg-sky-50 px-3.5 py-1.5 rounded-xl border border-sky-200">
                {rollNo}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Please save or screenshot your Roll Number (<strong className="text-slate-800 font-mono">{rollNo}</strong>). Upon administrative review, this roll number will be confirmed on your Student Dossier and student portal account.
          </p>

          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link to="/" className="px-6 py-3 bg-blue-950 text-white font-bold text-xs rounded-xl shadow-md hover:bg-blue-900 transition-colors">
              Return to Homepage
            </Link>
            <button 
              onClick={() => { 
                setSuccessAppId(null); 
                setPhotoBase64(null); 
                generateUniqueRollNumber().then(setRollNo);
              }} 
              className="px-6 py-3 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Submit Another Application
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 font-['Poppins',sans-serif]">
      
      {/* Page Header */}
      <div className="text-center space-y-3 mb-10">
        <span className="text-xs font-bold uppercase tracking-widest bg-blue-50 text-blue-900 px-4 py-1.5 rounded-full inline-block">
          Official Admissions 2026-2027
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Online Student Admission Form
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto">
          Please fill out the form accurately. All submitted information will be synchronized directly with your official Student Dossier upon admission approval.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-sm text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-xl">
        
        {/* Prominent Auto-Generated Roll Number Card */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-sky-50 via-blue-50 to-indigo-50 border border-sky-200/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-800 bg-sky-100 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-sky-600" />
              <span>Official Institutional Identifier</span>
            </span>
            <h3 className="text-base font-bold text-slate-900">Your Application Roll Number</h3>
            <p className="text-xs text-slate-600 max-w-xl">
              Please note this roll number for your records. It will be verified and permanently registered on your official Student Dossier upon admission approval.
            </p>
          </div>

          <div className="flex-shrink-0 flex items-center sm:flex-col sm:items-end justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="font-mono text-lg sm:text-2xl font-extrabold text-sky-600 bg-white border border-sky-300 px-4 py-2 rounded-xl shadow-xs tracking-wider">
                {loadingRollNo ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                    <span>Assigning...</span>
                  </span>
                ) : (
                  rollNo || 'ISS-2026-PENDING'
                )}
              </div>
              {rollNo && (
                <button
                  type="button"
                  onClick={handleCopyRollNo}
                  className="p-2.5 bg-white border border-sky-200 hover:bg-sky-50 text-sky-700 rounded-xl transition-colors cursor-pointer"
                  title="Copy Roll Number"
                >
                  {copiedRollNo ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              )}
            </div>
            <span className="text-[10px] text-slate-500 font-medium">Standard ISS Format</span>
          </div>
        </div>

        {/* Photo Upload Card */}
        <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-6">
          <div className="w-28 h-36 rounded-xl overflow-hidden bg-slate-200 border-2 border-dashed border-slate-300 flex-shrink-0 flex items-center justify-center relative">
            {photoBase64 ? (
              <img src={photoBase64} alt="Passport Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                <Camera className="w-8 h-8 mb-1" />
                <span className="text-[10px] font-semibold">Passport Photo</span>
              </div>
            )}
            {compressing && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-white animate-spin" />
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2 text-center sm:text-left">
            <h3 className="text-sm font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
              <Camera className="w-4 h-4 text-blue-900" />
              <span>Candidate Passport Photograph *</span>
            </h3>
            <p className="text-xs text-slate-500">
              Upload a recent formal photo with a blue or white background (JPG, PNG, WebP). Image is automatically optimized and compressed under 300KB.
            </p>
            {photoError && <p className="text-xs font-bold text-red-600">{photoError}</p>}
            <div className="pt-1 flex items-center justify-center sm:justify-start gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-950 text-white rounded-xl text-xs font-semibold hover:bg-blue-900 transition-colors cursor-pointer shadow-xs">
                <Upload className="w-3.5 h-3.5" />
                <span>{photoBase64 ? 'Change Photo' : 'Select Photo'}</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePhotoUpload} 
                  className="hidden" 
                />
              </label>
              {photoBase64 && (
                <button 
                  type="button" 
                  onClick={() => setPhotoBase64(null)} 
                  className="inline-flex items-center gap-1 px-3 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Section A: Personal Information */}
        <div className="space-y-4 pt-2">
          <div className="border-b border-slate-200 pb-2 flex items-center gap-2">
            <User className="w-5 h-5 text-blue-950" />
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              Section A: Personal Information
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name (Candidate) *</label>
              <input 
                type="text" 
                required 
                value={fullName} 
                onChange={e => setFullName(e.target.value)} 
                placeholder="e.g. Muhammad Ali" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Father / Guardian Name *</label>
              <input 
                type="text" 
                required 
                value={fatherName} 
                onChange={e => handleFatherNameChange(e.target.value)} 
                placeholder="e.g. Tariq Mehmood" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Date of Birth *</label>
              <input 
                type="date" 
                required 
                value={dob} 
                onChange={e => setDob(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Gender *</label>
              <select 
                value={gender} 
                onChange={e => setGender(e.target.value as any)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">CNIC / B-Form Number *</label>
              <input 
                type="text" 
                required 
                value={cnic} 
                onChange={e => setCnic(e.target.value)} 
                placeholder="17301-1234567-1" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Blood Group *</label>
              <select 
                value={bloodGroup} 
                onChange={e => setBloodGroup(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Nationality *</label>
              <input 
                type="text" 
                required 
                value={nationality} 
                onChange={e => setNationality(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Domicile (District) *</label>
              <input 
                type="text" 
                required 
                value={domicile} 
                onChange={e => setDomicile(e.target.value)} 
                placeholder="e.g. Peshawar, Abbottabad" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Candidate Email *</label>
              <input 
                type="email" 
                required 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                placeholder="student@example.com" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Phone / WhatsApp Number *</label>
              <input 
                type="tel" 
                required 
                value={phone} 
                onChange={e => setPhone(e.target.value)} 
                placeholder="0300-1234567" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Permanent Residential Address *</label>
              <input 
                type="text" 
                required 
                value={permanentAddress} 
                onChange={e => setPermanentAddress(e.target.value)} 
                placeholder="Village / Street, Tehsil & District" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div className="sm:col-span-3">
              <div className="flex items-center gap-2 mb-2">
                <input 
                  type="checkbox" 
                  id="sameAddrCheck" 
                  checked={sameAddress} 
                  onChange={e => setSameAddress(e.target.checked)} 
                  className="w-4 h-4 text-blue-900 rounded-sm focus:ring-blue-500 cursor-pointer"
                />
                <label htmlFor="sameAddrCheck" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Current / Postal Address is the same as Permanent Address
                </label>
              </div>

              {!sameAddress && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Current / Postal Address *</label>
                  <input 
                    type="text" 
                    required={!sameAddress} 
                    value={currentAddress} 
                    onChange={e => setCurrentAddress(e.target.value)} 
                    placeholder="Hostel, apartment or current postal residence" 
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
                  />
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Section B: Academic Information */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="border-b border-slate-200 pb-2 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-950" />
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              Section B: Academic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Previous School / College Name *</label>
              <input 
                type="text" 
                required 
                value={previousSchool} 
                onChange={e => setPreviousSchool(e.target.value)} 
                placeholder="e.g. Cadet College Kohat / Army Public School" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Last Exam Passed *</label>
              <select 
                value={lastExamPassed} 
                onChange={e => setLastExamPassed(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Matric (Science)">Matric (Science)</option>
                <option value="Matric (Arts)">Matric (Arts)</option>
                <option value="FSc Pre-Medical">FSc Pre-Medical</option>
                <option value="FSc Pre-Engineering">FSc Pre-Engineering</option>
                <option value="ICS (Computer Science)">ICS (Computer Science)</option>
                <option value="O-Levels / IGCSE">O-Levels / IGCSE</option>
                <option value="A-Levels">A-Levels</option>
                <option value="Class 8 / 9 (Cadet Prep)">Class 8 / 9 (Cadet Prep)</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Marks Obtained *</label>
              <input 
                type="number" 
                required 
                value={obtainedMarks} 
                onChange={e => setObtainedMarks(e.target.value)} 
                placeholder="e.g. 980" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Total Marks *</label>
              <input 
                type="number" 
                required 
                value={totalMarks} 
                onChange={e => setTotalMarks(e.target.value)} 
                placeholder="1100" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Year of Passing *</label>
              <select 
                value={passingYear} 
                onChange={e => setPassingYear(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="2026">2026 (Appearing)</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
                <option value="2023">2023</option>
                <option value="2022">2022</option>
                <option value="2021">2021</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Board / University *</label>
              <input 
                type="text" 
                required 
                value={boardUniversity} 
                onChange={e => setBoardUniversity(e.target.value)} 
                placeholder="e.g. BISE Peshawar / Federal Board (FBISE)" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Group / Section (Optional)</label>
              <input 
                type="text" 
                value={group} 
                onChange={e => setGroup(e.target.value)} 
                placeholder="e.g. Group A, Section 1" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>
          </div>
        </div>

        {/* Section C: Program & Batch Selection */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="border-b border-slate-200 pb-2 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-950" />
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              Section C: Program &amp; Batch Selection
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Enrolled Coaching Program *</label>
              <select 
                value={selectedProgramId} 
                onChange={e => setSelectedProgramId(e.target.value)} 
                required 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                {loadingPrograms ? (
                  <option value="">Loading programs...</option>
                ) : programs.length > 0 ? (
                  programs.map(p => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))
                ) : (
                  <option value="cadet">Cadet College Entry Preparation</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Designated Batch / Shift</label>
              <select 
                value={selectedBatchId} 
                onChange={e => setSelectedBatchId(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                {loadingBatches ? (
                  <option value="">Loading batches...</option>
                ) : batches.length > 0 ? (
                  batches.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.schedule})</option>
                  ))
                ) : (
                  <option value="batch-general">Morning / Regular Batch</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Section D: Guardian & Emergency Contact */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <div className="border-b border-slate-200 pb-2 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-950" />
            <h2 className="text-base font-bold text-slate-900 uppercase tracking-wide">
              Section D: Guardian &amp; Emergency Contact
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Guardian Name *</label>
              <input 
                type="text" 
                required 
                value={guardianName} 
                onChange={e => setGuardianName(e.target.value)} 
                placeholder="Guardian Full Name" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Relation to Student *</label>
              <select 
                value={relationToStudent} 
                onChange={e => setRelationToStudent(e.target.value)} 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-white"
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Brother">Brother</option>
                <option value="Uncle">Uncle</option>
                <option value="Legal Guardian">Legal Guardian</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Guardian Phone (WhatsApp) *</label>
              <input 
                type="tel" 
                required 
                value={guardianPhone} 
                onChange={e => handleGuardianPhoneChange(e.target.value)} 
                placeholder="0300-1234567" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Guardian CNIC *</label>
              <input 
                type="text" 
                required 
                value={guardianCnic} 
                onChange={e => setGuardianCnic(e.target.value)} 
                placeholder="17301-1234567-1" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Emergency Contact Person *</label>
              <input 
                type="text" 
                required 
                value={emergencyContactName} 
                onChange={e => setEmergencyContactName(e.target.value)} 
                placeholder="Contact Person Name" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Emergency Contact Phone *</label>
              <input 
                type="tel" 
                required 
                value={emergencyContactPhone} 
                onChange={e => setEmergencyContactPhone(e.target.value)} 
                placeholder="0300-1234567" 
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-hidden" 
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 text-center sm:text-left">
            By submitting, you declare that all provided information is accurate and authentic.
          </p>

          <button 
            type="submit" 
            disabled={submitting || compressing} 
            className="w-full sm:w-auto px-8 py-3.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-sm rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Application...</span>
              </>
            ) : (
              <>
                <span>Submit Admission Application</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
}
