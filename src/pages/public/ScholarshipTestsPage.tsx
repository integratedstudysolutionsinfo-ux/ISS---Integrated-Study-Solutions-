import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  fetchPublicScholarshipTests, 
  checkCnicAlreadyAttempted, 
  verifyRollNumberForTest,
  formatCnic,
  ScholarshipRegistration
} from '../../services/scholarshipTestService';
import { CbtTest } from '../../services/testService';
import TestCountdownTimer from '../../components/common/TestCountdownTimer';
import ScholarshipApplicationModal from '../../components/scholarship/ScholarshipApplicationModal';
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
  GraduationCap,
  Sparkles,
  Lock,
  Zap,
  Timer
} from 'lucide-react';

export default function ScholarshipTestsPage() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);

  // Live Timer Unlock State
  const [unlockedTests, setUnlockedTests] = useState<Record<string, boolean>>({});
  const [recentlyUnlocked, setRecentlyUnlocked] = useState<Record<string, boolean>>({});

  // Apply Modal State
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyTest, setApplyTest] = useState<CbtTest | null>(null);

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

  const isTestUnlocked = (test: CbtTest): boolean => {
    if (!test.isScheduled || !test.scheduledStartDateTime) return true;
    if (unlockedTests[test.id]) return true;
    const startMs = new Date(test.scheduledStartDateTime).getTime();
    return !isNaN(startMs) && Date.now() >= startMs;
  };

  const handleTestZero = (testId: string) => {
    setUnlockedTests(prev => ({ ...prev, [testId]: true }));
    setRecentlyUnlocked(prev => ({ ...prev, [testId]: true }));
    setTimeout(() => {
      setRecentlyUnlocked(prev => ({ ...prev, [testId]: false }));
    }, 7000);
  };

  const handleOpenApplyModal = (test: CbtTest) => {
    setApplyTest(test);
    setApplyModalOpen(true);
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
            {tests.map(test => {
              const unlocked = isTestUnlocked(test);
              const isJustUnlocked = recentlyUnlocked[test.id];

              return (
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
                    <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-2.5 text-xs">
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

                      {/* Scheduled Live Countdown Timer */}
                      {test.isScheduled && test.scheduledStartDateTime && (
                        <div className="pt-2 border-t border-slate-200/60 space-y-1">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Timer className="w-3 h-3 text-amber-600" />
                              <span>Live Countdown</span>
                            </span>
                            {unlocked ? (
                              <span className="text-emerald-700 font-bold flex items-center gap-1 text-[10px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span> Unlocked
                              </span>
                            ) : (
                              <span className="text-amber-700 font-bold text-[10px]">Locked</span>
                            )}
                          </div>
                          <TestCountdownTimer
                            targetDateTime={test.scheduledStartDateTime}
                            endDateTime={test.scheduledEndDateTime}
                            onZero={() => handleTestZero(test.id)}
                            compact={true}
                            className="w-full justify-center"
                          />
                        </div>
                      )}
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

                    {/* Countdown Reached Flash Badge */}
                    {isJustUnlocked && (
                      <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 text-[11px] font-extrabold text-center flex items-center justify-center gap-1.5 animate-in fade-in zoom-in-95 duration-500">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                        <span>Countdown Zero Reached! Test Unlocked Live</span>
                      </div>
                    )}

                    {unlocked ? (
                      <button
                        onClick={() => handleOpenStartModal(test)}
                        className={`w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold rounded-xl text-xs transition-all cursor-pointer shadow-md ${
                          test.isScheduled && test.scheduledStartDateTime
                            ? 'animate-unlock-fade-scale'
                            : ''
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 text-slate-950" />
                        <span>Start Scholarship Test</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        disabled
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-100 border border-slate-200 text-slate-400 rounded-xl text-xs font-bold cursor-not-allowed transition-all opacity-85"
                        title="Test will automatically unlock with smooth animation as soon as the countdown timer reaches 0"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Locked Until Countdown Ends</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* 1. COMPREHENSIVE SCHOLARSHIP APPLICATION MODAL */}
      <ScholarshipApplicationModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        targetTest={applyTest}
      />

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
              {/* Scheduled Live Countdown Timer inside Gatekeeper Modal */}
              {selectedTest.isScheduled && selectedTest.scheduledStartDateTime && (
                <div className="space-y-2">
                  <TestCountdownTimer
                    targetDateTime={selectedTest.scheduledStartDateTime}
                    endDateTime={selectedTest.scheduledEndDateTime}
                    onZero={() => handleTestZero(selectedTest.id)}
                    showBadgeHeader={true}
                  />
                  {!isTestUnlocked(selectedTest) && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold flex items-center gap-2">
                      <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>This scheduled examination is locked. The launch button will automatically activate as soon as the countdown finishes.</span>
                    </div>
                  )}
                </div>
              )}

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
                  disabled={checking || !isTestUnlocked(selectedTest)}
                  className={`px-6 py-2.5 font-extrabold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                    isTestUnlocked(selectedTest)
                      ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 animate-unlock-fade-scale'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-300'
                  }`}
                >
                  {checking && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isTestUnlocked(selectedTest) ? 'Verify Credentials & Launch' : 'Locked Until Start Time'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. EXPANSIVE MULTI-STEP SCHOLARSHIP APPLICATION MODAL */}
      <ScholarshipApplicationModal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        targetTest={applyTest}
      />
    </div>
  );
}
