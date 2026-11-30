import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  teacherFetchTests, 
  teacherSaveTest, 
  teacherDeleteTest, 
  teacherFetchAssignedCourses, 
  TeacherTest 
} from '../../services/teacherService';
import { fetchCbtQuestions, CbtTest } from '../../services/testService';
import { generateTestPdf } from '../../utils/testPdfGenerator';
import { Course } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import { FileText, Plus, Edit, Trash2, Upload, Loader2, CheckCircle2, Sparkles, Eye, Download } from 'lucide-react';
import BulkImportTestModal from '../../components/admin/BulkImportTestModal';

export default function TeacherTests() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const [tests, setTests] = useState<TeacherTest[]>([]);
  const [assignedCourses, setAssignedCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);

  // Form states
  const [testName, setTestName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState('');
  const [totalMarks, setTotalMarks] = useState(100);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('PUBLISHED');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState('');

  const teacherId = userData?.uid || 'teacher-default';
  const assignedIds = (userData as any)?.assignedCourseIds || ['c1', 'c2'];

  async function loadData() {
    try {
      const [allTests, courses] = await Promise.all([
        teacherFetchTests(teacherId),
        teacherFetchAssignedCourses(assignedIds)
      ]);
      setTests(allTests);
      setAssignedCourses(courses);
      if (courses.length > 0 && !courseId) {
        setCourseId(courses[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [userData]);

  const handleOpenCreate = () => {
    setEditingTestId(null);
    setTestName('');
    setDate('');
    setTotalMarks(100);
    setStatus('PUBLISHED');
    if (assignedCourses.length > 0) {
      setCourseId(assignedCourses[0].id);
    }
    setIsModalOpen(true);
  };

  const handleOpenEdit = (test: TeacherTest) => {
    if (test.hasResults || test.status === 'COMPLETED') {
      alert('This test already has recorded student results and cannot be edited.');
      return;
    }
    setEditingTestId(test.id);
    setTestName(test.testName);
    setCourseId(test.courseId);
    setDate(test.date);
    setTotalMarks(test.totalMarks);
    setStatus(test.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED');
    setIsModalOpen(true);
  };

  const handleDelete = async (test: TeacherTest) => {
    if (test.hasResults || test.status === 'COMPLETED') {
      alert('Cannot delete this test because results have already been published.');
      return;
    }
    if (confirm(`Are you sure you want to delete "${test.testName}"?`)) {
      await teacherDeleteTest(test.id);
      setNotification('Test removed successfully.');
      setTimeout(() => setNotification(''), 3000);
      await loadData();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const courseObj = assignedCourses.find(c => c.id === courseId);
      const testData: Partial<TeacherTest> = {
        testName,
        courseId,
        courseTitle: courseObj ? courseObj.title : 'Assigned Course',
        date,
        totalMarks: Number(totalMarks),
        status,
        createdByTeacherId: teacherId,
        hasResults: false
      };

      await teacherSaveTest(testData, editingTestId || undefined);
      setIsModalOpen(false);
      setNotification(`Test successfully ${editingTestId ? 'updated' : 'created and published'}!`);
      setTimeout(() => setNotification(''), 3000);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { 
      header: 'Test Name', 
      accessor: (row: TeacherTest) => (
        <div>
          <div className="font-bold text-slate-900">{row.testName}</div>
          <div className="text-xs text-sky-700 font-medium">{row.courseTitle}</div>
        </div>
      ) 
    },
    { header: 'Exam Date', accessor: 'date' as keyof TeacherTest },
    { header: 'Total Marks', accessor: (row: TeacherTest) => `${row.totalMarks} Marks` },
    { 
      header: 'Status', 
      accessor: (row: TeacherTest) => {
        if (row.status === 'COMPLETED') {
          return <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-xs font-semibold">Results Completed</span>;
        } else if (row.status === 'PUBLISHED') {
          return <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full text-xs font-semibold">Published</span>;
        }
        return <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-semibold">Draft</span>;
      } 
    },
    {
      header: 'Actions',
      accessor: (row: TeacherTest) => {
        const isLocked = row.hasResults || row.status === 'COMPLETED';
        return (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={async () => {
                try {
                  const questions = await fetchCbtQuestions(row.id, true);
                  const testObj: CbtTest = {
                    id: row.id,
                    title: row.testName,
                    subject: row.courseTitle,
                    batchId: row.courseId,
                    batchName: row.courseTitle,
                    programId: row.courseId,
                    testDate: row.date,
                    totalMarks: row.totalMarks,
                    durationMinutes: 60,
                    createdBy: teacherId,
                    status: row.status as any,
                    questionCount: questions.length
                  };
                  await generateTestPdf(testObj, questions);
                  setNotification(`Downloaded PDF for "${row.testName}"`);
                  setTimeout(() => setNotification(''), 3000);
                } catch (e) {
                  console.error(e);
                  setNotification('Failed to generate PDF.');
                  setTimeout(() => setNotification(''), 3000);
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              title="Download Exam Paper PDF"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={() => navigate(`/teacher/tests/preview/${row.id}`)}
              className="flex items-center gap-1 px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              title="Preview Test in Student View"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>

            <button
              onClick={() => navigate(`/teacher/results?testId=${row.id}`)}
              className="flex items-center gap-1 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold rounded-lg text-xs transition-colors cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isLocked ? 'View Results' : 'Upload Results'}</span>
            </button>

            {!isLocked ? (
              <>
                <button
                  onClick={() => handleOpenEdit(row)}
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                  title="Edit Test"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(row)}
                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer"
                  title="Delete Test"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <span className="text-[11px] text-slate-400 italic px-2">Locked</span>
            )}
          </div>
        );
      },
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-7 h-7 text-sky-700" />
            <span>Manage Tests & Examinations</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Schedule tests and manage quiz evaluations for your assigned student courses.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsBulkModalOpen(true)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-700 to-blue-800 hover:from-sky-600 hover:to-blue-700 text-white font-bold px-4 py-3 rounded-xl shadow-md transition-all cursor-pointer text-xs sm:text-sm"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Create Test with Bulk Import</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-3 rounded-xl border border-slate-700 shadow-sm transition-all cursor-pointer text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Basic Test</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{notification}</p>
        </div>
      )}

      <DataTable
        data={tests}
        columns={columns}
        searchKey="testName"
        searchPlaceholder="Search tests..."
        pageSize={6}
      />

      {/* Create / Edit Test Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Faculty Portal</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {editingTestId ? 'Edit Test' : 'Schedule New Test'}
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Test Title / Topic
                </label>
                <input
                  type="text"
                  required
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  placeholder="e.g., Mathematics & Analytical Diagnostics #2"
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assigned Course Batch
                </label>
                <select
                  required
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none bg-white"
                >
                  {assignedCourses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Exam Date
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    required
                    min={10}
                    max={500}
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none bg-white"
                >
                  <option value="PUBLISHED">Published (Visible to students)</option>
                  <option value="DRAFT">Draft (Teacher preview only)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : (editingTestId ? 'Update Test' : 'Save Test')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Test Modal */}
      {isBulkModalOpen && (
        <BulkImportTestModal
          isOpen={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          onSuccess={() => {
            loadData();
            setNotification('CBT Test with MCQ question bank created successfully!');
            setTimeout(() => setNotification(''), 3500);
          }}
          creatorUid={userData?.uid || 'teacher-default'}
        />
      )}
    </div>
  );
}
