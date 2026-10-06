import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { 
  fetchPublicScholarshipTests, 
  checkCnicAlreadyAttempted, 
  createScholarshipRegistration,
  verifyRollNumberForTest,
  formatCnic,
  ScholarshipRegistration
} from '../../services/scholarshipTestService';
import { CbtTest } from '../../services/testService';
import { 
  Award, 
  Clock, 
  FileText, 
  Key, 
  ShieldCheck, 
  ArrowRight, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  User,
  X,
  Calendar,
  MapPin,
  Ticket,
  Upload,
  Camera,
  Check,
  Phone,
  Mail,
  GraduationCap,
  Building2,
  Sparkles
} from 'lucide-react';

export default function ScholarshipTestsPage() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);

  // Apply Modal State
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyTest, setApplyTest] = useState<CbtTest | null>(null);
  const [applyName, setApplyName] = useState('');
  const [applyFatherName, setApplyFatherName] = useState('');
  const [applyCnic, setApplyCnic] = useState('');
  const [applyPhone, setApplyPhone] = useState('');
  const [applyEmail, setApplyEmail] = useState('');
  const [applyGender, setApplyGender] = useState('MALE');
  const [applyClass, setApplyClass] = useState('Matric / Class 10');
  const [applyInstitute, setApplyInstitute] = useState('');
  const [applyPhotoBase64, setApplyPhotoBase64] = useState<string>('');
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [applySuccess, setApplySuccess] = useState<ScholarshipRegistration | null>(null);
  const [applyError, setApplyError] = useState('');

  // Start Test Gatekeeper Modal State
  const [startModalOpen, setStartModalOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<CbtTest | null>(null);
  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [cnic, setCnic] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadTests() {
      try {
        setLoading(true);
        const data = await fetchPublicScholarshipTests();
        setTests(data);
      } catch (err) {
        console.error('Error loading scholarship tests:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTests();
  }, []);

  // Handle Photo File Upload with Compression
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const options = {
        maxSizeMB: 0.15, // max 150kb
        maxWidthOrHeight: 400,
        useWebWorker: true
      };
      const compressedFile = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setApplyPhotoBase64(reader.result as string);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error('Photo compression error:', err);
      setApplyError('Failed to process image. Please try a different photo.');
    }
  };

  const handleOpenApplyModal = (test: CbtTest) => {
    setApplyTest(test);
    setApplyName('');
    setApplyFatherName('');
    setApplyCnic('');
    setApplyPhone('');
    setApplyEmail('');
    setApplyGender('MALE');
    setApplyClass('Matric / Class 10');
    setApplyInstitute('');
    setApplyPhotoBase64('');
    setApplyError('');
    setApplySuccess(null);
    setApplyModalOpen(true);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTest) return;

    if (!applyName.trim() || !applyFatherName.trim() || !applyCnic.trim() || !applyPhone.trim()) {
      setApplyError('Please fill in all mandatory fields marked with an asterisk (*).');
      return;
    }

    if (applyCnic.replace(/\D/g, '').length < 13) {
      setApplyError('Please enter a valid 13-digit CNIC / B-Form number.');
      return;
    }

    try {
      setIsSubmittingApp(true);
      setApplyError('');

      const reg = await createScholarshipRegistration({
        testId: applyTest.id,
        testTitle: applyTest.title,
        subject: applyTest.subject,
        studentName: applyName,
        fatherName: applyFatherName,
        cnic: applyCnic,
        phone: applyPhone,
        email: applyEmail,
        gender: applyGender,
        currentClassOrDegree: applyClass,
        currentInstitute: applyInstitute,
        applicantPhotoUrl: applyPhotoBase64,
        testDate: applyTest.testDate || new Date().toISOString().split('T')[0],
        testTime: applyTest.testTime || '10:00 AM PKT',
        reportingTime: applyTest.reportingTime || '09:15 AM PKT',
        venue: applyTest.examVenue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda',
        examMode: applyTest.examMode || 'ONLINE_CBT'
      });

      setApplySuccess(reg);
    } catch (err: any) {
      console.error(err);
      setApplyError(err.message || 'Failed to submit application. Please check your data and try again.');
    } finally {
      setIsSubmittingApp(false);
    }
  };

  const handleOpenStartModal = (test: CbtTest) => {
    setSelectedTest(test);
    setStudentName('');
    setFatherName('');
    setCnic('');
    setRollNumber('');
    setAccessKey('');
    setErrorMsg('');
    setStartModalOpen(true);
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTest) return;

    if (!studentName.trim() || !fatherName.trim() || !cnic.trim() || !rollNumber.trim() || !accessKey.trim()) {
      setErrorMsg('Please fill in all required fields (Name, Father Name, CNIC, Roll Number, and Access Key).');
      return;
    }

    if (cnic.replace(/\D/g, '').length < 13) {
      setErrorMsg('Please enter a valid 13-digit CNIC / B-Form number.');
      return;
    }

    if (accessKey.trim().toUpperCase() !== (selectedTest.scholarshipAccessKey || '').trim().toUpperCase()) {
      setErrorMsg('Invalid Scholarship Access Key. Please check with the institute administration.');
      return;
    }

    try {
      setChecking(true);
      setErrorMsg('');

      // 1. Check if CNIC already attempted the exam
      const attemptCheck = await checkCnicAlreadyAttempted(selectedTest.id, cnic);
      if (attemptCheck.attempted) {
        setErrorMsg(`This CNIC (${formatCnic(cnic)}) has already completed this scholarship exam. Multiple attempts are strictly prohibited.`);
        setChecking(false);
        return;
      }

      // 2. Mandatory Verification: verify roll number assigned by admin matches
      const verifyRes = await verifyRollNumberForTest(selectedTest.id, cnic, rollNumber);
      if (!verifyRes.valid) {
        setErrorMsg(verifyRes.message || 'Roll Number verification failed. Please check your assigned Roll Number Slip.');
        setChecking(false);
        return;
      }

      // Store guest candidate details in sessionStorage to be read by the TestRunner
      sessionStorage.setItem('iss_scholarship_guest', JSON.stringify({
        testId: selectedTest.id,
        testTitle: selectedTest.title,
        studentName: studentName.trim(),
        fatherName: fatherName.trim(),
        cnic: formatCnic(cnic),
        rollNumber: rollNumber.trim().toUpperCase(),
        passingPercentage: selectedTest.passingPercentage || 50
      }));

      setStartModalOpen(false);
      navigate(`/scholarship-test-runner/${selectedTest.id}`);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to verify exam session.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 md:px-8 font-['Poppins',sans-serif]">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Hero Banner */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-3xl p-8 md:p-12 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" /> Merit Scholarship Entrance Portal
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Official Scholarship Entrance Tests
            </h1>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
              Explore announced scholarship test dates, apply online to secure your examination seat, download your official Roll Number Slip, and take computer-based entrance tests.
            </p>
          </div>
        </div>

        {/* Quick Announcement / Navigation Bar */}
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Ticket className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs md:text-sm font-bold text-slate-900">
                Already Applied for a Scholarship Test?
              </h4>
              <p className="text-[11px] text-slate-600">
                Search your CNIC to view and download your official Roll Number Slip with photo &amp; venue details.
              </p>
            </div>
          </div>

          <Link
            to="/scholarship-roll-numbers"
            className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-xs transition-colors shrink-0"
          >
            <span>Search &amp; Download Slip</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Tests Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
            <p className="text-xs font-bold">Loading active scholarship tests...</p>
          </div>
        ) : tests.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Active Scholarship Tests Announced</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Please check back soon or contact the ISS campus office at Yousaf Plaza, Mardan Road, Charsadda for upcoming scholarship schedules.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tests.map(test => (
              <div 
                key={test.id} 
                className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all p-6 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  {/* Badge Row */}
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-900 text-[11px] font-bold uppercase tracking-wider border border-blue-100">
                      {test.subject || 'Comprehensive Test'}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {test.durationMinutes || 45} Mins
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-950 transition-colors">
                    {test.title}
                  </h3>

                  {/* Scheduled Announcement Details */}
                  <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-amber-600" /> Exam Date:
                      </span>
                      <strong className="text-slate-900">{test.testDate || 'As Scheduled'}</strong>
                    </div>

                    <div className="flex items-center justify-between text-slate-700">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-blue-900" /> Start Time:
                      </span>
                      <strong className="text-slate-900">{test.testTime || '10:00 AM PKT'}</strong>
                    </div>

                    <div className="flex items-center justify-between text-slate-700">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-rose-600" /> Reporting:
                      </span>
                      <strong className="text-rose-700 font-bold">{test.reportingTime || '09:15 AM PKT'}</strong>
                    </div>

                    <div className="pt-1 border-t border-slate-200/60 flex items-start gap-1.5 text-[11px] text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span className="truncate" title={test.examVenue || 'ISS Main Campus, Charsadda'}>
                        {test.examVenue || 'ISS Main Campus, Charsadda'}
                      </span>
                    </div>
                  </div>

                  {/* Marks & Passing */}
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Marks</span>
                      <strong className="text-slate-900 text-sm font-mono">{test.totalMarks} Marks</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Passing Criteria</span>
                      <strong className="text-emerald-700 text-sm font-mono">{test.passingPercentage || 50}%</strong>
                    </div>
                  </div>
                </div>

                {/* Two Action Buttons: Apply & Start */}
                <div className="pt-6 mt-6 border-t border-slate-100 space-y-2.5">
                  <button
                    onClick={() => handleOpenApplyModal(test)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-950 hover:bg-blue-900 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    <span>Apply for Scholarship Test</span>
                  </button>

                  <button
                    onClick={() => handleOpenStartModal(test)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                  >
                    <span>Start Scholarship Test</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* 1. APPLY MODAL (Student Registration Form with Photo) */}
      {applyModalOpen && applyTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white px-6 py-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Apply for Scholarship Test</h3>
                  <p className="text-xs text-blue-200">{applyTest.title}</p>
                </div>
              </div>
              <button 
                onClick={() => setApplyModalOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              
              {applySuccess ? (
                /* Success Confirmation View */
                <div className="space-y-5 text-center py-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-xl font-extrabold text-slate-900">Application Submitted!</h3>
                    <p className="text-xs text-slate-600 max-w-md mx-auto">
                      Your scholarship test application has been registered successfully.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left text-xs space-y-2 max-w-md mx-auto">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Candidate Name</span>
                      <strong className="text-slate-900 font-bold">{applySuccess.studentName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">CNIC / B-Form</span>
                      <strong className="text-slate-900 font-mono font-bold">{applySuccess.cnic}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Next Steps</span>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Administration will review your application and assign your official <strong>Roll Number</strong>. Once assigned, you can view and download your printable slip from the <strong>Scholarship Roll Numbers</strong> section.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <Link
                      to="/scholarship-roll-numbers"
                      className="w-full sm:w-auto px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-colors"
                    >
                      Go to Scholarship Roll Numbers
                    </Link>

                    <button
                      onClick={() => setApplyModalOpen(false)}
                      className="w-full sm:w-auto px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Close Window
                    </button>
                  </div>
                </div>
              ) : (
                /* Registration Form */
                <form onSubmit={handleSubmitApplication} className="space-y-4 text-xs font-medium text-slate-700">
                  {applyError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  {/* Photo Upload Card */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center gap-4">
                    <div className="w-20 h-24 rounded-xl border border-slate-300 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-inner">
                      {applyPhotoBase64 ? (
                        <img src={applyPhotoBase64} alt="Candidate" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400 gap-1 p-2 text-center">
                          <Camera className="w-6 h-6" />
                          <span className="text-[9px]">Passport Photo</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
                        Passport Size Photo (Recommended)
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Upload a front-facing formal picture. It will be printed on your official roll number slip.
                      </p>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-700 font-bold text-[11px] cursor-pointer shadow-xs transition-colors">
                        <Upload className="w-3.5 h-3.5 text-amber-600" />
                        <span>Choose Photo</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                    </div>
                  </div>

                  {/* Name & Father Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={applyName}
                        onChange={e => setApplyName(e.target.value)}
                        placeholder="e.g. Muhammad Bilal"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Father's Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={applyFatherName}
                        onChange={e => setApplyFatherName(e.target.value)}
                        placeholder="e.g. Ahmad Khan"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>
                  </div>

                  {/* CNIC & Phone */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        CNIC / B-Form Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={15}
                        value={applyCnic}
                        onChange={e => setApplyCnic(formatCnic(e.target.value))}
                        placeholder="17101-1234567-1"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Mobile / WhatsApp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={applyPhone}
                        onChange={e => setApplyPhone(e.target.value)}
                        placeholder="0300-1234567"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Email & Gender */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Email Address (Optional)
                      </label>
                      <input
                        type="email"
                        value={applyEmail}
                        onChange={e => setApplyEmail(e.target.value)}
                        placeholder="student@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Gender
                      </label>
                      <select
                        value={applyGender}
                        onChange={e => setApplyGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-bold focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>
                  </div>

                  {/* Current Class & School */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Current Class / Degree
                      </label>
                      <input
                        type="text"
                        value={applyClass}
                        onChange={e => setApplyClass(e.target.value)}
                        placeholder="e.g. Matric / F.Sc Part 1"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                        Current School / College
                      </label>
                      <input
                        type="text"
                        value={applyInstitute}
                        onChange={e => setApplyInstitute(e.target.value)}
                        placeholder="e.g. Govt High School Charsadda"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-900 outline-none text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setApplyModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmittingApp}
                      className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-md"
                    >
                      {isSubmittingApp && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
                      <span>Submit Scholarship Application</span>
                    </button>
                  </div>
                </form>
              )}

            </div>
          </div>
        </div>
      )}

      {/* 2. START TEST GATEKEEPER MODAL (With Mandatory Roll Number verification) */}
      {startModalOpen && selectedTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
                  Entrance Gatekeeper &amp; Roll Number Check
                </span>
                <h3 className="text-base font-bold">{selectedTest.title}</h3>
              </div>
              <button 
                onClick={() => setStartModalOpen(false)}
                className="p-1.5 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStartExam} className="p-6 space-y-4 text-xs font-medium text-slate-700">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={e => setStudentName(e.target.value)}
                    placeholder="e.g. Muhammad Bilal"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-medium focus:ring-2 focus:ring-blue-900 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Father's Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={e => setFatherName(e.target.value)}
                    placeholder="e.g. Ahmad Khan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-medium focus:ring-2 focus:ring-blue-900 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  CNIC / B-Form Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={15}
                  value={cnic}
                  onChange={e => setCnic(formatCnic(e.target.value))}
                  placeholder="17101-1234567-1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-blue-900 outline-none"
                />
              </div>

              {/* MANDATORY ROLL NUMBER FIELD */}
              <div className="space-y-1 bg-amber-50/70 p-3.5 rounded-xl border border-amber-200">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Ticket className="w-3.5 h-3.5 text-amber-700" />
                    Assigned Roll Number <span className="text-red-600">*</span>
                  </span>
                  <Link 
                    to="/scholarship-roll-numbers" 
                    target="_blank"
                    className="text-[10px] text-blue-900 underline font-bold"
                  >
                    Find Roll No →
                  </Link>
                </label>
                <input
                  type="text"
                  required
                  value={rollNumber}
                  onChange={e => setRollNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. ISS-SCH-2026-001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-300 bg-white font-mono font-bold text-amber-950 uppercase tracking-wider focus:ring-2 focus:ring-amber-500 outline-none"
                />
                <p className="text-[10px] text-amber-800">
                  Must match the official roll number assigned to your CNIC by the administration.
                </p>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-blue-900" />
                  Institutional Access Key <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={accessKey}
                  onChange={e => setAccessKey(e.target.value.toUpperCase())}
                  placeholder="e.g. ISS-SCHOLAR-2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold uppercase tracking-wider focus:ring-2 focus:ring-blue-900 outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStartModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={checking}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-md"
                >
                  {checking && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Verify Credentials &amp; Launch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
