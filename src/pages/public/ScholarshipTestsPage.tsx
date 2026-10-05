import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchPublicScholarshipTests, checkCnicAlreadyAttempted, formatCnic } from '../../services/scholarshipTestService';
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
  X
} from 'lucide-react';

export default function ScholarshipTestsPage() {
  const navigate = useNavigate();
  const [tests, setTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State for Guest Access
  const [selectedTest, setSelectedTest] = useState<CbtTest | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [cnic, setCnic] = useState('');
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

  const handleOpenTestModal = (test: CbtTest) => {
    setSelectedTest(test);
    setStudentName('');
    setFatherName('');
    setCnic('');
    setAccessKey('');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTest) return;

    if (!studentName.trim() || !fatherName.trim() || !cnic.trim() || !accessKey.trim()) {
      setErrorMsg('Please fill in all required fields (Name, Father Name, CNIC, and Access Key).');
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

      // Check if already attempted
      const attemptCheck = await checkCnicAlreadyAttempted(selectedTest.id, cnic);
      if (attemptCheck.attempted) {
        setErrorMsg(`This CNIC (${formatCnic(cnic)}) has already completed this scholarship exam. Multiple attempts are not allowed.`);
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
        passingPercentage: selectedTest.passingPercentage || 50
      }));

      setIsModalOpen(false);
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
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Header Hero Banner */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-3xl p-8 md:p-12 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" /> Merit Scholarship Portal
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Official Scholarship Entrance Tests</h1>
            <p className="text-slate-300 text-sm md:text-base leading-relaxed">
              Take official scholarship examinations conducted by Integrated Study Solutions (ISS). Enter your candidate credentials and secure institutional access key to begin. No sign-in required.
            </p>
          </div>
        </div>

        {/* Tests Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-amber-500" />
            <p className="text-sm font-bold">Loading active scholarship tests...</p>
          </div>
        ) : tests.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Active Scholarship Tests Right Now</h3>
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

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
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

                <div className="pt-6 mt-6 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenTestModal(test)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer"
                  >
                    <span>Start Scholarship Test</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Guest Credentials Modal */}
      {isModalOpen && selectedTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">Candidate Verification</span>
                <h3 className="text-lg font-bold">{selectedTest.title}</h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStartExam} className="p-6 space-y-4">
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={e => setStudentName(e.target.value)}
                    placeholder="e.g. Muhammad Bilal"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Father's Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={e => setFatherName(e.target.value)}
                    placeholder="e.g. Ahmad Khan"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium focus:outline-none focus:border-blue-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">CNIC / B-Form Number</label>
                <div className="relative">
                  <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={cnic}
                    onChange={e => setCnic(formatCnic(e.target.value))}
                    placeholder="17101-1234567-1"
                    maxLength={15}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-900 tracking-wider"
                  />
                </div>
                <p className="text-[10px] text-slate-500">Strictly 1 attempt allowed per CNIC.</p>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Scholarship Access Key</label>
                <div className="relative">
                  <Key className="w-4 h-4 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={accessKey}
                    onChange={e => setAccessKey(e.target.value.toUpperCase())}
                    placeholder="Enter access key provided by ISS"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-amber-300 text-xs font-mono font-bold uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-amber-50/50"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={checking}
                  className="w-full py-3 bg-blue-950 hover:bg-blue-900 disabled:opacity-50 text-white rounded-2xl text-xs font-bold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {checking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>Proceed to Exam</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
