import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp, 
  collection, 
  getDocs 
} from 'firebase/firestore';
import { db, firebaseConfig, auth as mainAuth } from '../../firebase';
import { getAllBatches } from '../../services/programService';
import { ProgramBatch } from '../../types';
import imageCompression from 'browser-image-compression';
import { 
  User, 
  BookOpen, 
  Award, 
  Lock, 
  Settings, 
  ArrowLeft, 
  Upload, 
  Loader2, 
  Mail,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export default function FacultyForm() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  // Batches from Firestore
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Status and Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // -------------------------------------------------------------
  // FORM FIELDS
  // -------------------------------------------------------------
  
  // Section A: Personal Information
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [fatherHusbandName, setFatherHusbandName] = useState('');
  const [cnic, setCnic] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [maritalStatus, setMaritalStatus] = useState('Single');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [nationality, setNationality] = useState('Pakistani');
  const [residentialAddress, setResidentialAddress] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Section B: Professional Information
  const [designation, setDesignation] = useState('Lecturer');
  const [department, setDepartment] = useState('Biology');
  const [qualification, setQualification] = useState('');
  const [specializations, setSpecializations] = useState(''); // Comma-separated
  const [experienceYears, setExperienceYears] = useState<number>(0);
  const [previousInstitutions, setPreviousInstitutions] = useState('');
  const [dateOfJoining, setDateOfJoining] = useState(new Date().toISOString().split('T')[0]);
  const [employmentType, setEmploymentType] = useState('Full-Time');

  // Section C: Bio & Achievements
  const [bio, setBio] = useState('');
  const [keyAchievements, setKeyAchievements] = useState('');
  const [publications, setPublications] = useState('');

  // Section D: Login Credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Section E: Additional Settings
  const [status, setStatus] = useState<'Active' | 'On Leave' | 'Resigned'>('Active');
  const [displayOnWebsite, setDisplayOnWebsite] = useState(true);
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);

  // Phone number of teacher for public display (contact number)
  const [phone, setPhone] = useState('');

  // Load Initial Batches & existing Faculty data
  useEffect(() => {
    async function loadInitialData() {
      try {
        const batchList = await getAllBatches();
        setBatches(batchList);

        if (isEditMode && id) {
          const docRef = await getDoc(doc(db, 'faculty', id));
          if (docRef.exists()) {
            const data = docRef.data();
            setPhotoBase64(data.photoBase64 || data.photoUrl || '');
            setFullName(data.fullName || data.name || '');
            setFatherHusbandName(data.fatherHusbandName || '');
            setCnic(data.cnic || '');
            setDob(data.dob || '');
            setGender(data.gender || 'Male');
            setMaritalStatus(data.maritalStatus || 'Single');
            setBloodGroup(data.bloodGroup || 'A+');
            setNationality(data.nationality || 'Pakistani');
            setResidentialAddress(data.residentialAddress || '');
            setEmergencyContactName(data.emergencyContactName || '');
            setEmergencyContactPhone(data.emergencyContactPhone || '');

            setDesignation(data.designation || 'Lecturer');
            setDepartment(data.department || data.subject || 'Biology');
            setQualification(data.qualification || '');
            setSpecializations(Array.isArray(data.specializations) ? data.specializations.join(', ') : data.specializations || '');
            setExperienceYears(Number(data.experienceYears || data.experience || 0));
            setPreviousInstitutions(data.previousInstitutions || '');
            setDateOfJoining(data.dateOfJoining || '');
            setEmploymentType(data.employmentType || 'Full-Time');

            setBio(data.bio || '');
            setKeyAchievements(data.keyAchievements || '');
            setPublications(data.publications || '');

            setEmail(data.email || '');
            setPhone(data.phone || '');
            setStatus(data.status || 'Active');
            setDisplayOnWebsite(data.displayOnWebsite !== undefined ? data.displayOnWebsite : true);
            setSelectedBatches(data.assignedBatches || []);
          } else {
            setErrorMessage('Faculty profile not found.');
          }
        }
      } catch (err) {
        console.error("Error loading faculty form data:", err);
        setErrorMessage('Failed to load initial form metadata.');
      } finally {
        setLoadingInitial(false);
      }
    }
    loadInitialData();
  }, [isEditMode, id]);

  // Image change, compression, conversion to Base64
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPhotoError('');

    // Validate size (under 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Image file size must be less than 10MB.');
      return;
    }

    // Validate type
    if (!file.type.startsWith('image/')) {
      setPhotoError('Only image files are allowed.');
      return;
    }

    setCompressingPhoto(true);
    try {
      const options = {
        maxSizeMB: 0.3, // Compresses to under 300KB
        maxWidthOrHeight: 600,
        useWebWorker: true,
      };
      const compressedFile = await imageCompression(file, options);
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoBase64(reader.result as string);
        setCompressingPhoto(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Image compression error:", err);
      setPhotoError('Failed to compress image. Please try another photo.');
      setCompressingPhoto(false);
    }
  };

  const handleBatchToggle = (batchId: string) => {
    setSelectedBatches(prev => 
      prev.includes(batchId) ? prev.filter(b => b !== batchId) : [...prev, batchId]
    );
  };

  const handlePasswordReset = async () => {
    if (!email) return;
    try {
      await sendPasswordResetEmail(mainAuth, email);
      setSuccessMessage('Password reset instructions sent to faculty email.');
      setErrorMessage('');
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Failed to send password reset email.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    // Validation
    if (!fullName.trim()) {
      setErrorMessage('Full name is required.');
      return;
    }
    if (!cnic.trim() || !/^\d{5}-\d{7}-\d{1}$/.test(cnic.trim())) {
      setErrorMessage('A valid CNIC is required in format: 12345-1234567-1');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Official Email Address is required.');
      return;
    }

    if (!isEditMode) {
      if (!password) {
        setErrorMessage('Temporary password is required for new accounts.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password must be at least 6 characters.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      let facultyUid = id || '';

      if (!isEditMode) {
        // Create secondary auth account
        let secondaryApp = getApps().find(app => app.name === 'Secondary');
        if (!secondaryApp) {
          secondaryApp = initializeApp(firebaseConfig, 'Secondary');
        }
        const secondaryAuth = getAuth(secondaryApp);

        const userCredential = await createUserWithEmailAndPassword(
          secondaryAuth,
          email.trim().toLowerCase(),
          password
        );
        facultyUid = userCredential.user.uid;

        // Sign out secondary account immediately
        await signOut(secondaryAuth);

        // Create user role doc
        await setDoc(doc(db, 'users', facultyUid), {
          uid: facultyUid,
          email: email.trim().toLowerCase(),
          role: 'teacher',
          displayName: fullName.trim(),
          fullName: fullName.trim(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        // Edit mode: update user display name if changed
        await setDoc(doc(db, 'users', facultyUid), {
          displayName: fullName.trim(),
          fullName: fullName.trim(),
          updatedAt: serverTimestamp()
        }, { merge: true });
      }

      // Convert specializations to array
      const specsArray = specializations.split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      const facultyProfilePayload = {
        userId: facultyUid,
        facultyId: facultyUid,
        id: facultyUid,
        fullName: fullName.trim(),
        name: fullName.trim(), // fallback compatibility
        fatherHusbandName: fatherHusbandName.trim(),
        cnic: cnic.trim(),
        dob,
        gender,
        maritalStatus,
        bloodGroup,
        nationality,
        residentialAddress: residentialAddress.trim(),
        emergencyContactName: emergencyContactName.trim(),
        emergencyContactPhone: emergencyContactPhone.trim(),

        designation,
        department,
        subject: department, // compatibility
        qualification: qualification.trim(),
        specializations: specsArray,
        experienceYears: Number(experienceYears),
        experience: `${experienceYears} Years Experience`, // compatibility
        previousInstitutions: previousInstitutions.trim(),
        dateOfJoining,
        employmentType,

        bio: bio.substring(0, 500),
        keyAchievements: keyAchievements.trim(),
        publications: publications.trim(),

        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        photoBase64,
        photoUrl: photoBase64, // compatibility

        status,
        displayOnWebsite,
        assignedBatches: selectedBatches,
        createdAt: isEditMode ? serverTimestamp() : serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Save faculty document
      await setDoc(doc(db, 'faculty', facultyUid), facultyProfilePayload, { merge: true });

      setSuccessMessage(isEditMode ? 'Faculty profile updated successfully!' : 'Faculty account created successfully!');
      
      setTimeout(() => {
        navigate('/admin/faculty');
      }, 1500);

    } catch (err: any) {
      console.error("Onboarding error:", err);
      if (err?.code === 'auth/email-already-in-use') {
        setErrorMessage('This email is already registered.');
      } else if (err?.code === 'auth/weak-password') {
        setErrorMessage('Password must be at least 6 characters.');
      } else {
        setErrorMessage(err.message || 'An error occurred. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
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
    <div className="max-w-4xl mx-auto px-4 py-8 font-['Poppins',sans-serif] space-y-8">
      {/* Back Header */}
      <div className="flex items-center justify-between">
        <Link 
          to="/admin/faculty" 
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Faculty Ledger</span>
        </Link>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          {isEditMode ? 'Edit Mode' : 'Registration Mode'}
        </span>
      </div>

      {/* Form Card */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl p-8 space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-slate-900">
            {isEditMode ? 'Edit Faculty Member' : 'Faculty Onboarding System'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isEditMode 
              ? 'Update internal credentials and public profiles for the faculty member.' 
              : 'Create official credentials, store secure residential parameters, and setup website listings.'}
          </p>
        </div>

        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm font-semibold animate-pulse">
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-10">

          {/* SECTION A: PERSONAL INFORMATION */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <User className="w-5 h-5 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">A. Personal Information</h3>
            </div>

            {/* Profile Photo base64 */}
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-28 h-28 rounded-full border-2 border-slate-200 shadow-inner bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                {photoBase64 ? (
                  <img src={photoBase64} alt="Faculty avatar preview" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 text-slate-400" />
                )}
                {compressingPhoto && (
                  <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                  </div>
                )}
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <label className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer shadow-md transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Profile Photo</span>
                  <input 
                    type="file" 
                    className="hidden" 
                    accept="image/png, image/jpeg, image/jpg, image/heic"
                    onChange={handlePhotoUpload} 
                  />
                </label>
                <p className="text-[10px] text-slate-400">Supported formats: JPG, PNG, HEIC. Size compressed to under 300KB automatically.</p>
                {photoError && <p className="text-xs text-red-600 font-semibold">{photoError}</p>}
              </div>
            </div>

            {/* Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Full Name <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                  placeholder="e.g., Prof. Dr. Ahmed Ali" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Father / Husband Name</label>
                <input 
                  type="text" 
                  value={fatherHusbandName} 
                  onChange={(e) => setFatherHusbandName(e.target.value)} 
                  placeholder="e.g., Muhammad Ali" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">CNIC Number <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required 
                  value={cnic} 
                  onChange={(e) => setCnic(e.target.value)} 
                  placeholder="Format: 12345-1234567-1" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date of Birth</label>
                <input 
                  type="date" 
                  value={dob} 
                  onChange={(e) => setDob(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Gender</label>
                <select 
                  value={gender} 
                  onChange={(e) => setGender(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Marital Status</label>
                <select 
                  value={maritalStatus} 
                  onChange={(e) => setMaritalStatus(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Blood Group</label>
                <select 
                  value={bloodGroup} 
                  onChange={(e) => setBloodGroup(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Nationality</label>
                <input 
                  type="text" 
                  value={nationality} 
                  onChange={(e) => setNationality(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Complete Residential Address</label>
                <textarea 
                  rows={2} 
                  value={residentialAddress} 
                  onChange={(e) => setResidentialAddress(e.target.value)} 
                  placeholder="House #, Street #, Sector/Mohalla, City" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Emergency Contact Name</label>
                <input 
                  type="text" 
                  value={emergencyContactName} 
                  onChange={(e) => setEmergencyContactName(e.target.value)} 
                  placeholder="e.g., Brother, Spouse Name" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Emergency Contact Phone</label>
                <input 
                  type="tel" 
                  value={emergencyContactPhone} 
                  onChange={(e) => setEmergencyContactPhone(e.target.value)} 
                  placeholder="e.g., +92 300 1234567" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>
            </div>
          </div>

          {/* SECTION B: PROFESSIONAL INFORMATION */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <BookOpen className="w-5 h-5 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">B. Professional Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Designation</label>
                <select 
                  value={designation} 
                  onChange={(e) => setDesignation(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Principal">Principal</option>
                  <option value="Senior Instructor">Senior Instructor</option>
                  <option value="Lecturer">Lecturer</option>
                  <option value="Teaching Assistant">Teaching Assistant</option>
                  <option value="Lab Instructor">Lab Instructor</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Department / Subject</label>
                <select 
                  value={department} 
                  onChange={(e) => setDepartment(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Biology">Biology</option>
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="English">English</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Urdu">Urdu</option>
                  <option value="Islamic Studies">Islamic Studies</option>
                  <option value="Pakistan Studies">Pakistan Studies</option>
                  <option value="Political Science">Political Science</option>
                  <option value="History">History</option>
                  <option value="Philosophy">Philosophy</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Highest Qualification</label>
                <input 
                  type="text" 
                  value={qualification} 
                  onChange={(e) => setQualification(e.target.value)} 
                  placeholder="e.g., M.Phil Biology, University of Peshawar" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Specializations (comma-separated tags)</label>
                <input 
                  type="text" 
                  value={specializations} 
                  onChange={(e) => setSpecializations(e.target.value)} 
                  placeholder="e.g., Genetics, Organic Chemistry, Analytical Logic" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Total Years of Experience</label>
                <input 
                  type="number" 
                  value={experienceYears} 
                  onChange={(e) => setExperienceYears(Number(e.target.value))} 
                  min={0}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Date of Joining at ISS</label>
                <input 
                  type="date" 
                  value={dateOfJoining} 
                  onChange={(e) => setDateOfJoining(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Employment Type</label>
                <select 
                  value={employmentType} 
                  onChange={(e) => setEmploymentType(e.target.value)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Visiting">Visiting</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Public Contact Phone <span className="text-red-500">*</span></label>
                <input 
                  type="tel" 
                  required
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  placeholder="e.g., +92 300 1234567" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Previous Institutions</label>
                <textarea 
                  rows={2} 
                  value={previousInstitutions} 
                  onChange={(e) => setPreviousInstitutions(e.target.value)} 
                  placeholder="e.g., Army Burn Hall College Abbottabad, Peshawar Model School" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" 
                />
              </div>
            </div>
          </div>

          {/* SECTION C: BIO & ACHIEVEMENTS */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Award className="w-5 h-5 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">C. Bio & Achievements</h3>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Short Bio (Shown on public Faculty page) <span className="text-red-500">*</span></label>
                  <span className="text-[10px] font-bold text-slate-400">{bio.length}/500 chars</span>
                </div>
                <textarea 
                  rows={3} 
                  required
                  maxLength={500}
                  value={bio} 
                  onChange={(e) => setBio(e.target.value)} 
                  placeholder="Introduce the faculty member's credentials and pedagogical focus (max 500 characters)..." 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Key Achievements (Internal records only)</label>
                <textarea 
                  rows={2} 
                  value={keyAchievements} 
                  onChange={(e) => setKeyAchievements(e.target.value)} 
                  placeholder="Awards, certifications, honors..." 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Publications (Internal records only)</label>
                <textarea 
                  rows={2} 
                  value={publications} 
                  onChange={(e) => setPublications(e.target.value)} 
                  placeholder="Books, research journals, academic contributions..." 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none" 
                />
              </div>
            </div>
          </div>

          {/* SECTION D: LOGIN CREDENTIALS */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Lock className="w-5 h-5 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">D. Login Credentials</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Official Email Address <span className="text-red-500">*</span></label>
                <input 
                  type="email" 
                  required 
                  disabled={isEditMode}
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  placeholder="e.g., ahmedali@iss.edu.pk" 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400" 
                />
              </div>

              {!isEditMode ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Temporary Password <span className="text-red-500">*</span></label>
                    <input 
                      type="password" 
                      required 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      placeholder="Min 6 characters" 
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Confirm Temporary Password <span className="text-red-500">*</span></label>
                    <input 
                      type="password" 
                      required 
                      value={confirmPassword} 
                      onChange={(e) => setConfirmPassword(e.target.value)} 
                      placeholder="Confirm password" 
                      className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" 
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-col justify-end">
                  <button 
                    type="button" 
                    onClick={handlePasswordReset}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold rounded-xl text-xs uppercase tracking-wider transition-colors self-start cursor-pointer"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Send Password Reset Email</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* SECTION E: ADDITIONAL SETTINGS */}
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <Settings className="w-5 h-5 text-blue-900" />
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider">E. Additional Settings</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Faculty Status</label>
                <select 
                  value={status} 
                  onChange={(e) => setStatus(e.target.value as any)} 
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Resigned">Resigned</option>
                </select>
              </div>

              <div className="flex items-center h-full pt-6">
                <label className="inline-flex items-center gap-3 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={displayOnWebsite} 
                    onChange={(e) => setDisplayOnWebsite(e.target.checked)}
                    className="w-4 h-4 text-blue-900 border-slate-300 rounded-sm focus:ring-blue-600" 
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Display on Public Website</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Toggle to show or hide profile from search engine pages.</span>
                  </div>
                </label>
              </div>

              <div className="md:col-span-2 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Assigned Batches</label>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Select the cohort batches this mentor governs.</span>
                </div>
                {batches.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No batches configured in database.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[180px] overflow-y-auto p-4 border border-slate-200 rounded-2xl bg-slate-50/50">
                    {batches.map((b) => (
                      <label key={b.id} className="flex items-start gap-3 p-2 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors">
                        <input 
                          type="checkbox" 
                          checked={selectedBatches.includes(b.id || '')}
                          onChange={() => handleBatchToggle(b.id || '')}
                          className="w-4 h-4 text-blue-900 border-slate-300 rounded-sm focus:ring-blue-600 mt-0.5" 
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-800 block">{(b as any).name || (b as any).batchName}</span>
                          <span className="text-[10px] text-slate-500 block">{(b as any).programTitle || (b as any).programName || 'General Program'}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-4 pt-6 border-t border-slate-100">
            <button 
              type="button" 
              onClick={() => navigate('/admin/faculty')} 
              className="flex-1 sm:flex-initial px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl text-sm transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting} 
              className="flex-1 sm:flex-initial px-8 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-2xl text-sm transition-colors shadow-lg shadow-blue-950/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Onboarding Faculty...</span>
                </>
              ) : (
                <span>{isEditMode ? 'Update Profile' : 'Onboard Faculty Member'}</span>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
