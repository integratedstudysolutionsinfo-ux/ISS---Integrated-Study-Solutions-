import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile, fetchStudentTests, TestItem } from '../../services/studentService';
import { fetchExamEligibility, ExamEligibility } from '../../services/feeService';
import { FileText, Calendar, CheckCircle2, Clock, Loader2, Award, ShieldAlert, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function StudentTests() {
  const { userData } = useAuth();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [eligibility, setEligibility] = useState<ExamEligibility | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      if (!userData) return;
      try {
        const p = await fetchStudentProfile(userData.uid);
        const sId = p?.studentId || userData.uid;
        
        const [elig, t] = await Promise.all([
          fetchExamEligibility(sId),
          fetchStudentTests(sId)
        ]);

        setTests(t);
        if (elig && elig.length > 0) {
          setEligibility(elig[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const isBlocked = eligibility && !eligibility.isEligible;

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">My Tests & Examinations</h1>
        <p className="text-sm text-slate-500 mt-1">Review upcoming exam schedules and view scores for completed tests.</p>
      </div>

      {/* Exam Block Banner */}
      {isBlocked && (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Examination Access Blocked
            </h3>
            <p className="text-sm text-red-800 leading-relaxed mt-1">
              You are currently restricted from starting online mock tests or accessing paper questions due to pending fee dues (Reason: <strong>{eligibility.blockReason}</strong>). Please navigate to the <button onClick={() => navigate('/student/fees')} className="underline font-bold hover:text-red-950 cursor-pointer">Fee Portal</button> to settle your balance.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-4 px-6">Test Name</th>
                <th className="py-4 px-6">Subject</th>
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6">Marks / Result</th>
                <th className="py-4 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tests.map((test) => (
                <tr key={test.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-4 px-6 font-bold text-slate-900 flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-blue-900 shrink-0" />
                    <span>{test.testName}</span>
                  </td>
                  <td className="py-4 px-6 text-slate-600 font-medium">{test.subject}</td>
                  <td className="py-4 px-6 text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{test.date}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    {test.status === 'Upcoming' ? (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5" /> Upcoming
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 font-semibold text-slate-800">
                    {test.status === 'Completed' ? (
                      isBlocked ? (
                        <span className="text-red-600 text-xs font-bold">[Scorecard Locked]</span>
                      ) : (
                        <span>{test.obtainedMarks} / {test.totalMarks} <span className="text-xs text-blue-600 font-bold ml-1">({test.grade})</span></span>
                      )
                    ) : (
                      <span className="text-slate-400">Total: {test.totalMarks}</span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    {test.status === 'Completed' ? (
                      isBlocked ? (
                        <button
                          disabled
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-400 rounded-lg text-xs font-semibold cursor-not-allowed"
                          title="Locked due to pending fees"
                        >
                          Result Blocked
                        </button>
                      ) : (
                        <button
                          onClick={() => navigate('/student/results')}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" /> View Result
                        </button>
                      )
                    ) : (
                      isBlocked ? (
                        <span className="text-xs font-semibold text-red-500 bg-red-50 px-2.5 py-1 rounded-md">
                          Fee Blocked
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium italic">Scheduled</span>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
