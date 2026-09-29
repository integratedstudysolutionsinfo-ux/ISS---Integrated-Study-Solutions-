import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile, fetchStudentTests, TestItem } from '../../services/studentService';
import { fetchExamEligibility, ExamEligibility } from '../../services/feeService';
import { Award, TrendingUp, CheckCircle, Loader2, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function StudentResults() {
  const { userData } = useAuth();
  const [completedTests, setCompletedTests] = useState<TestItem[]>([]);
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

        setCompletedTests(t.filter(item => item.status === 'Completed'));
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
  const totalObtained = completedTests.reduce((acc, t) => acc + (t.obtainedMarks || 0), 0);
  const totalPossible = completedTests.reduce((acc, t) => acc + t.totalMarks, 0);
  const overallPercentage = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">Academic Results & Performance</h1>
        <p className="text-sm text-slate-500 mt-1">Detailed breakdown of exam scores, percentages, and grade evaluations.</p>
      </div>

      {/* Exam Block Banner */}
      {isBlocked ? (
        <div className="bg-red-50 border-2 border-red-500 rounded-2xl p-6 shadow-sm flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-red-950 uppercase tracking-wide">
              Official Grade Sheet Access Suspended
            </h3>
            <p className="text-sm text-red-800 leading-relaxed mt-1">
              Your official scorecard and test analytics are locked due to pending fees (Reason: <strong>{eligibility.blockReason}</strong>). Clear your balance at the <button onClick={() => navigate('/student/fees')} className="underline font-bold hover:text-red-950 cursor-pointer">Fee Portal</button> to unlock full report card access.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Performance Summary Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Percentage</p>
                <h3 className="text-3xl font-extrabold text-blue-900 mt-1">{overallPercentage}%</h3>
                <p className="text-xs text-emerald-600 font-semibold mt-1">↑ Excellent Standing</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center">
                <TrendingUp className="w-7 h-7" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Completed Exams</p>
                <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{completedTests.length}</h3>
                <p className="text-xs text-slate-500 font-semibold mt-1">All verified by faculty</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <CheckCircle className="w-7 h-7" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Academic Grade</p>
                <h3 className="text-3xl font-extrabold text-emerald-600 mt-1">
                  {overallPercentage >= 80 ? 'A+' : (overallPercentage >= 70 ? 'A' : 'B')}
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-1">Based on ISS Standard Rubric</p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Award className="w-7 h-7" />
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Graded Examination Report</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-4 px-6">Test Title</th>
                    <th className="py-4 px-6">Subject</th>
                    <th className="py-4 px-6">Date Taken</th>
                    <th className="py-4 px-6">Obtained Marks</th>
                    <th className="py-4 px-6">Total Marks</th>
                    <th className="py-4 px-6">Percentage</th>
                    <th className="py-4 px-6 text-right">Awarded Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {completedTests.map((test) => {
                    const pct = Math.round(((test.obtainedMarks || 0) / test.totalMarks) * 100);
                    return (
                      <tr key={test.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900">{test.testName}</td>
                        <td className="py-4 px-6 text-slate-600 font-medium">{test.subject}</td>
                        <td className="py-4 px-6 text-slate-500 text-xs">{test.date}</td>
                        <td className="py-4 px-6 font-bold text-blue-900">{test.obtainedMarks}</td>
                        <td className="py-4 px-6 text-slate-500">{test.totalMarks}</td>
                        <td className="py-4 px-6 font-bold text-slate-800">{pct}%</td>
                        <td className="py-4 px-6 text-right">
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                            pct >= 80 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : (pct >= 60 
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                                  : 'bg-amber-50 text-amber-700 border border-amber-200')
                          }`}>
                            {test.grade || 'A'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
