import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  teacherFetchTests, 
  teacherFetchEnrolledStudents, 
  teacherSaveBatchResults, 
  TeacherTest, 
  StudentScoreRow 
} from '../../services/teacherService';
import { fetchExamEligibility, ExamEligibility } from '../../services/feeService';
import { Award, Save, CheckCircle2, AlertCircle, ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import SubmissionsManager from '../../components/admin/SubmissionsManager';

export default function TeacherResults() {
  const { userData } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'submissions' | 'manual'>('submissions');
  const [tests, setTests] = useState<TeacherTest[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>('');
  const [selectedTest, setSelectedTest] = useState<TeacherTest | null>(null);
  const [studentsScores, setStudentsScores] = useState<StudentScoreRow[]>([]);
  const [eligibilityMap, setEligibilityMap] = useState<{ [studentId: string]: ExamEligibility }>({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const teacherId = userData?.uid || 'teacher-default';

  // Load tests and exam eligibility on mount
  useEffect(() => {
    async function loadInitial() {
      try {
        const [allTests, eligList] = await Promise.all([
          teacherFetchTests(teacherId),
          fetchExamEligibility()
        ]);
        setTests(allTests);

        const eMap: { [id: string]: ExamEligibility } = {};
        eligList.forEach(e => {
          eMap[e.studentId] = e;
        });
        setEligibilityMap(eMap);

        const paramId = searchParams.get('testId');
        if (paramId && allTests.some(t => t.id === paramId)) {
          setSelectedTestId(paramId);
        } else if (allTests.length > 0) {
          setSelectedTestId(allTests[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadInitial();
  }, [teacherId, searchParams]);

  // When selectedTestId changes, load enrolled students
  useEffect(() => {
    async function loadTestDetails() {
      if (!selectedTestId) return;
      const test = tests.find(t => t.id === selectedTestId);
      if (!test) return;

      setSelectedTest(test);
      setSuccessMessage('');

      try {
        const students = await teacherFetchEnrolledStudents(test.courseId);
        
        // Build score rows with auto calculation
        const initialRows: StudentScoreRow[] = students.map((s, idx) => {
          const defaultObtained = test.hasResults ? Math.round(test.totalMarks * (0.8 + idx * 0.05)) : '';
          const marksNum = defaultObtained !== '' ? Number(defaultObtained) : 0;
          const percentage = marksNum > 0 ? Math.round((marksNum / test.totalMarks) * 100) : 0;
          let grade = 'N/A';
          if (percentage >= 85) grade = 'A+ (Merit)';
          else if (percentage >= 75) grade = 'A';
          else if (percentage >= 65) grade = 'B';
          else if (percentage >= 50) grade = 'C';
          else if (marksNum > 0) grade = 'Needs Improvement';

          return {
            studentId: s.studentId,
            studentName: s.fullName,
            rollNo: s.rollNo,
            obtainedMarks: defaultObtained,
            totalMarks: test.totalMarks,
            percentage,
            grade
          };
        });

        setStudentsScores(initialRows);
      } catch (err) {
        console.error(err);
      }
    }

    loadTestDetails();
  }, [selectedTestId, tests]);

  const handleScoreChange = (studentId: string, val: string) => {
    if (!selectedTest) return;
    const num = val === '' ? '' : Math.min(Number(val), selectedTest.totalMarks);

    setStudentsScores(prev => prev.map(row => {
      if (row.studentId !== studentId) return row;

      const marksNum = num === '' ? 0 : Number(num);
      const percentage = marksNum > 0 ? Math.round((marksNum / selectedTest.totalMarks) * 100) : 0;
      let grade = 'N/A';
      if (num !== '') {
        if (percentage >= 85) grade = 'A+ (Merit)';
        else if (percentage >= 75) grade = 'A';
        else if (percentage >= 65) grade = 'B';
        else if (percentage >= 50) grade = 'C';
        else grade = 'Needs Improvement';
      }

      return {
        ...row,
        obtainedMarks: num,
        percentage,
        grade
      };
    }));
  };

  const handleSaveAll = async () => {
    if (!selectedTest) return;
    setIsSaving(true);
    setSuccessMessage('');
    try {
      await teacherSaveBatchResults(selectedTest, studentsScores, teacherId);
      setSuccessMessage(`All ${studentsScores.length} student scores successfully uploaded and published to Student Portals!`);
      setTests(prev => prev.map(t => t.id === selectedTest.id ? { ...t, status: 'COMPLETED', hasResults: true } : t));
      if (selectedTest) {
        setSelectedTest({ ...selectedTest, status: 'COMPLETED', hasResults: true });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/teacher/tests')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-medium mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Tests</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-7 h-7 text-sky-700" />
            <span>Batch Results Management</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Select an examination, enter student marks, and publish official grades.</p>
        </div>

        {selectedTest && (
          <button
            onClick={handleSaveAll}
            disabled={isSaving || studentsScores.length === 0}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Publish All Results</span>
          </button>
        )}
      </div>

      {successMessage && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMessage}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setActiveTab('submissions')}
          className={`pb-3 font-bold text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === 'submissions'
              ? 'border-sky-600 text-sky-700'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          CBT Online Exam Submissions &amp; Result Cards
        </button>
        <button
          onClick={() => setActiveTab('manual')}
          className={`pb-3 font-bold text-sm transition-colors border-b-2 cursor-pointer ${
            activeTab === 'manual'
              ? 'border-sky-600 text-sky-700'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          Manual Batch Grading Table
        </button>
      </div>

      {activeTab === 'submissions' ? (
        <SubmissionsManager
          title="Faculty CBT Exam Submissions"
          subtitle="Review candidate responses, verify MCQ test scores, and export official result cards."
        />
      ) : (
        <>
          {/* Test Selector Card */}
      <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="w-full md:max-w-md">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Select Examination / Quiz
          </label>
          <select
            value={selectedTestId}
            onChange={(e) => setSelectedTestId(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-none bg-slate-50"
          >
            {tests.map(test => (
              <option key={test.id} value={test.id}>
                {test.testName} — {test.courseTitle} ({test.date})
              </option>
            ))}
          </select>
        </div>

        {selectedTest && (
          <div className="flex items-center gap-4 text-xs">
            <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl">
              <span className="text-slate-400 font-bold uppercase tracking-wider">Course:</span>
              <div className="font-bold text-slate-800">{selectedTest.courseTitle}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl">
              <span className="text-slate-400 font-bold uppercase tracking-wider">Total Marks:</span>
              <div className="font-bold text-sky-700">{selectedTest.totalMarks} Marks</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-xl">
              <span className="text-slate-400 font-bold uppercase tracking-wider">Status:</span>
              <div className="font-bold text-slate-800">
                {selectedTest.status === 'COMPLETED' ? (
                  <span className="text-emerald-600">Completed</span>
                ) : (
                  <span className="text-amber-600">Pending Upload</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Student Score Sheet Table */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Enrolled Students Scorecard Entry</h3>
            <p className="text-xs text-slate-500">
              Enter obtained marks out of {selectedTest?.totalMarks || 100}. Students with <span className="text-red-600 font-semibold">[Fee Blocked]</span> are flagged due to pending academy dues.
            </p>
          </div>
          <span className="text-xs font-semibold bg-sky-50 text-sky-800 px-3 py-1 rounded-full border border-sky-100">
            {studentsScores.length} Students
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Roll No</th>
                <th className="py-3.5 px-6">Student Name</th>
                <th className="py-3.5 px-6">Obtained Marks</th>
                <th className="py-3.5 px-6">Total Marks</th>
                <th className="py-3.5 px-6">Percentage</th>
                <th className="py-3.5 px-6">Calculated Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {studentsScores.map((row) => {
                const isBlocked = eligibilityMap[row.studentId]?.isEligible === false;
                return (
                  <tr key={row.studentId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-bold text-slate-900">{row.rollNo}</td>
                    <td className="py-4 px-6 font-semibold text-slate-800">
                      <div className="flex items-center gap-2">
                        <span>{row.studentName}</span>
                        {isBlocked && (
                          <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded text-[10px] font-bold">
                            <ShieldAlert className="w-3 h-3" />
                            <span>Fee Blocked</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2 max-w-[130px]">
                        <input
                          type="number"
                          min={0}
                          max={selectedTest?.totalMarks || 100}
                          value={row.obtainedMarks}
                          onChange={(e) => handleScoreChange(row.studentId, e.target.value)}
                          placeholder="Marks"
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-sky-600 focus:outline-none bg-white text-center"
                        />
                        <span className="text-xs text-slate-400 font-bold">/ {selectedTest?.totalMarks}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-slate-600 font-medium">{row.totalMarks}</td>
                    <td className="py-4 px-6">
                      <span className="font-bold text-slate-900">{row.percentage}%</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                        row.percentage >= 80 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : (row.percentage >= 60 
                              ? 'bg-sky-50 text-sky-700 border border-sky-200' 
                              : 'bg-amber-50 text-amber-700 border border-amber-200')
                      }`}>
                        {row.grade}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={handleSaveAll}
            disabled={isSaving || studentsScores.length === 0}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded-xl shadow-md transition-all cursor-pointer text-xs disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Publish All Results</span>
          </button>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
