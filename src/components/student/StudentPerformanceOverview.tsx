import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ReferenceLine, 
  Cell 
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  Award, 
  Target, 
  CheckCircle2, 
  BarChart3, 
  LineChart as LineChartIcon, 
  Calendar, 
  Filter, 
  Layers, 
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';
import { CbtSubmission } from '../../services/testService';

interface StudentPerformanceOverviewProps {
  submissions: CbtSubmission[];
  variant?: 'compact' | 'full';
  loading?: boolean;
  studentName?: string;
}

// Sample diagnostic submissions for students who haven't taken CBT tests yet
const SAMPLE_PREVIEW_SUBMISSIONS: CbtSubmission[] = [
  {
    id: 'sample-sub-1',
    testId: 'test-diagnostic-01',
    testTitle: 'Diagnostic Assessment 01',
    studentId: 'sample-student',
    studentName: 'Sample Candidate',
    rollNo: 'ISS-SAMPLE',
    batchId: 'Cadet Regular',
    subject: 'Mathematics',
    score: 36,
    totalMarks: 50,
    percentage: 72,
    correctAnswers: 18,
    incorrectAnswers: 5,
    skippedAnswers: 2,
    answers: [],
    submittedAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'sample-sub-2',
    testId: 'test-diagnostic-02',
    testTitle: 'General Intelligence Mock 01',
    studentId: 'sample-student',
    studentName: 'Sample Candidate',
    rollNo: 'ISS-SAMPLE',
    batchId: 'Cadet Regular',
    subject: 'Intelligence',
    score: 42,
    totalMarks: 50,
    percentage: 84,
    correctAnswers: 21,
    incorrectAnswers: 3,
    skippedAnswers: 1,
    answers: [],
    submittedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'sample-sub-3',
    testId: 'test-diagnostic-03',
    testTitle: 'English Grammar & Comprehension',
    studentId: 'sample-student',
    studentName: 'Sample Candidate',
    rollNo: 'ISS-SAMPLE',
    batchId: 'Cadet Regular',
    subject: 'English',
    score: 31,
    totalMarks: 50,
    percentage: 62,
    correctAnswers: 15,
    incorrectAnswers: 7,
    skippedAnswers: 3,
    answers: [],
    submittedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'sample-sub-4',
    testId: 'test-diagnostic-04',
    testTitle: 'General Science & Everyday Physics',
    studentId: 'sample-student',
    studentName: 'Sample Candidate',
    rollNo: 'ISS-SAMPLE',
    batchId: 'Cadet Regular',
    subject: 'General Science',
    score: 44,
    totalMarks: 50,
    percentage: 88,
    correctAnswers: 22,
    incorrectAnswers: 2,
    skippedAnswers: 1,
    answers: [],
    submittedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  },
  {
    id: 'sample-sub-5',
    testId: 'test-diagnostic-05',
    testTitle: 'Grand Mock Entrance Exam 02',
    studentId: 'sample-student',
    studentName: 'Sample Candidate',
    rollNo: 'ISS-SAMPLE',
    batchId: 'Cadet Regular',
    subject: 'Mathematics',
    score: 46,
    totalMarks: 50,
    percentage: 92,
    correctAnswers: 23,
    incorrectAnswers: 2,
    skippedAnswers: 0,
    answers: [],
    submittedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  }
];

const SUBJECT_COLORS: Record<string, string> = {
  'Mathematics': '#1E3A8A', // Navy
  'Intelligence': '#0D9488', // Teal
  'English': '#6366F1', // Indigo
  'General Science': '#D97706', // Amber
  'Science': '#D97706',
  'Urdu': '#E11D48', // Rose
  'Pakistan Studies': '#059669', // Emerald
  'Islamiat': '#0284C7', // Sky
  'General Knowledge': '#7C3AED' // Violet
};

const DEFAULT_COLOR = '#3B82F6';

export default function StudentPerformanceOverview({
  submissions = [],
  variant = 'full',
  loading = false,
  studentName
}: StudentPerformanceOverviewProps) {
  // Metric toggle: 'percentage' | 'raw'
  const [metricMode, setMetricMode] = useState<'percentage' | 'raw'>('percentage');
  // Subject filter: 'ALL' or specific subject
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  // Time horizon filter: '30d' | '90d' | 'all'
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('all');
  // Allow toggling sample preview if real submissions are 0
  const [showSamplePreview, setShowSamplePreview] = useState<boolean>(false);

  const effectiveSubmissions = useMemo(() => {
    if (submissions && submissions.length > 0) {
      return submissions;
    }
    if (showSamplePreview) {
      return SAMPLE_PREVIEW_SUBMISSIONS;
    }
    return [];
  }, [submissions, showSamplePreview]);

  // Extract all unique subjects present in the submissions
  const availableSubjects = useMemo(() => {
    const list = effectiveSubmissions.map(s => s.subject || 'General').filter(Boolean);
    return Array.from(new Set(list));
  }, [effectiveSubmissions]);

  // Parse, sort chronologically, and apply filters
  const filteredData = useMemo(() => {
    if (effectiveSubmissions.length === 0) return [];

    const now = Date.now();
    let cutoffTime = 0;
    if (timeRange === '30d') {
      cutoffTime = now - 30 * 24 * 60 * 60 * 1000;
    } else if (timeRange === '90d') {
      cutoffTime = now - 90 * 24 * 60 * 60 * 1000;
    }

    // Sort chronologically (oldest -> newest) for timeline progression
    const sorted = [...effectiveSubmissions].sort((a, b) => {
      const tA = a.submittedAt?.toDate ? a.submittedAt.toDate().getTime() : (a.submittedAt ? new Date(a.submittedAt).getTime() : 0);
      const tB = b.submittedAt?.toDate ? b.submittedAt.toDate().getTime() : (b.submittedAt ? new Date(b.submittedAt).getTime() : 0);
      return tA - tB;
    });

    return sorted.filter(item => {
      const itemTime = item.submittedAt?.toDate 
        ? item.submittedAt.toDate().getTime() 
        : (item.submittedAt ? new Date(item.submittedAt).getTime() : 0);

      if (cutoffTime > 0 && itemTime < cutoffTime) {
        return false;
      }

      if (selectedSubject !== 'ALL' && item.subject?.toLowerCase() !== selectedSubject.toLowerCase()) {
        return false;
      }

      return true;
    });
  }, [effectiveSubmissions, selectedSubject, timeRange]);

  // Transform data points for timeline Area/Line Chart
  const trendChartData = useMemo(() => {
    return filteredData.map((item, index) => {
      const dateObj = item.submittedAt?.toDate 
        ? item.submittedAt.toDate() 
        : (item.submittedAt ? new Date(item.submittedAt) : new Date());
      
      const formattedDate = dateObj.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short'
      });

      return {
        id: item.id || `idx-${index}`,
        index: index + 1,
        title: item.testTitle || `Test ${index + 1}`,
        subject: item.subject || 'General',
        date: formattedDate,
        fullDate: dateObj.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        percentage: Number(item.percentage) || 0,
        score: Number(item.score) || 0,
        totalMarks: Number(item.totalMarks) || 50,
        displayValue: metricMode === 'percentage' ? (Number(item.percentage) || 0) : (Number(item.score) || 0),
        passBenchmark: metricMode === 'percentage' ? 50 : Math.round((Number(item.totalMarks) || 50) * 0.5),
        isPassed: (Number(item.percentage) || 0) >= 50
      };
    });
  }, [filteredData, metricMode]);

  // Aggregate competency by academic subject
  const subjectBreakdownData = useMemo(() => {
    const map = new Map<string, {
      subject: string;
      testsCount: number;
      totalPercentage: number;
      highestScore: number;
      totalObtained: number;
      totalPossible: number;
      passCount: number;
    }>();

    filteredData.forEach(sub => {
      const s = sub.subject || 'General';
      const existing = map.get(s) || {
        subject: s,
        testsCount: 0,
        totalPercentage: 0,
        highestScore: 0,
        totalObtained: 0,
        totalPossible: 0,
        passCount: 0
      };

      existing.testsCount += 1;
      existing.totalPercentage += Number(sub.percentage) || 0;
      existing.totalObtained += Number(sub.score) || 0;
      existing.totalPossible += Number(sub.totalMarks) || 0;
      if ((Number(sub.percentage) || 0) > existing.highestScore) {
        existing.highestScore = Number(sub.percentage) || 0;
      }
      if ((Number(sub.percentage) || 0) >= 50) {
        existing.passCount += 1;
      }

      map.set(s, existing);
    });

    return Array.from(map.values()).map(item => {
      const avgPct = item.testsCount > 0 ? Math.round(item.totalPercentage / item.testsCount) : 0;
      const avgRaw = item.testsCount > 0 ? Math.round((item.totalObtained / item.testsCount) * 10) / 10 : 0;

      return {
        subject: item.subject,
        testsCount: item.testsCount,
        avgPercentage: avgPct,
        avgRaw: avgRaw,
        highestPercentage: item.highestScore,
        passRate: item.testsCount > 0 ? Math.round((item.passCount / item.testsCount) * 100) : 0,
        displayValue: metricMode === 'percentage' ? avgPct : avgRaw,
        color: SUBJECT_COLORS[item.subject] || DEFAULT_COLOR
      };
    }).sort((a, b) => b.displayValue - a.displayValue);
  }, [filteredData, metricMode]);

  // Telemetry KPIs
  const telemetry = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        overallAverage: 0,
        highestScore: 0,
        trendMomentum: 0,
        passedCount: 0,
        passPercentage: 0,
        strongestSubject: '—',
        weakestSubject: '—',
        totalAttempts: 0
      };
    }

    const totalPerc = filteredData.reduce((acc, c) => acc + (Number(c.percentage) || 0), 0);
    const overallAvg = Math.round(totalPerc / filteredData.length);
    const highest = Math.max(...filteredData.map(c => Number(c.percentage) || 0));
    const passed = filteredData.filter(c => (Number(c.percentage) || 0) >= 50).length;
    const passPct = Math.round((passed / filteredData.length) * 100);

    // Momentum: compare second half vs first half
    let momentum = 0;
    if (filteredData.length >= 2) {
      const midpoint = Math.floor(filteredData.length / 2);
      const firstHalf = filteredData.slice(0, midpoint);
      const secondHalf = filteredData.slice(midpoint);
      const avg1 = firstHalf.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / firstHalf.length;
      const avg2 = secondHalf.reduce((a, b) => a + (Number(b.percentage) || 0), 0) / secondHalf.length;
      momentum = Math.round((avg2 - avg1) * 10) / 10;
    }

    const subjectsSorted = [...subjectBreakdownData].sort((a, b) => b.avgPercentage - a.avgPercentage);
    const strongest = subjectsSorted.length > 0 ? subjectsSorted[0].subject : '—';
    const weakest = subjectsSorted.length > 1 ? subjectsSorted[subjectsSorted.length - 1].subject : '—';

    return {
      overallAverage: overallAvg,
      highestScore: highest,
      trendMomentum: momentum,
      passedCount: passed,
      passPercentage: passPct,
      strongestSubject: strongest,
      weakestSubject: weakest,
      totalAttempts: filteredData.length
    };
  }, [filteredData, subjectBreakdownData]);

  // Loading state
  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-xs flex items-center justify-center min-h-[260px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Loading performance trajectory...</span>
        </div>
      </div>
    );
  }

  // Empty state when student has no test submissions and has not enabled demo preview
  if (effectiveSubmissions.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xs text-center space-y-4">
        <div className="w-14 h-14 bg-blue-50 text-blue-900 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
          <BarChart3 className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h3 className="text-lg font-serif font-bold text-slate-900">
            Performance Overview &amp; Score Progression
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            No completed computer-based entrance mock exams recorded yet. Once you take your first CBT assessment, your progress curves, moving average, and subject strengths will appear here in real-time.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/student/tests"
            className="inline-flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
          >
            <span>Take Scheduled Mock Test</span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </Link>
          <button
            onClick={() => setShowSamplePreview(true)}
            className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Preview Sample Analytics</span>
          </button>
        </div>
      </div>
    );
  }

  // Custom Tooltip for Chronological Trend Chart
  const CustomTrendTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-950 text-white p-3.5 rounded-xl shadow-xl border border-slate-800 text-xs min-w-[210px] space-y-2">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <span className="font-bold text-amber-400 truncate max-w-[140px]">{data.title}</span>
            <span className="text-[10px] font-mono text-slate-400 shrink-0">{data.date}</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-slate-300">
              <span>Subject:</span>
              <span className="font-semibold text-white">{data.subject}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Marks Obtained:</span>
              <span className="font-bold font-mono text-white">{data.score} / {data.totalMarks}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Percentage:</span>
              <span className={`font-bold font-mono ${data.percentage >= 50 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {data.percentage}%
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-800/80">
              <span className="text-[10px] text-slate-400">Result Status:</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${data.isPassed ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'}`}>
                {data.isPassed ? 'Passed' : 'Needs Review'}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip for Subject Bar Chart
  const CustomSubjectTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-950 text-white p-3.5 rounded-xl shadow-xl border border-slate-800 text-xs min-w-[190px] space-y-1.5">
          <div className="font-bold text-amber-400 border-b border-slate-800 pb-1.5">
            {data.subject}
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Average Score:</span>
            <span className="font-bold font-mono text-white">
              {metricMode === 'percentage' ? `${data.avgPercentage}%` : `${data.avgRaw} marks`}
            </span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Tests Evaluated:</span>
            <span className="font-bold font-mono text-white">{data.testsCount}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Pass Clearance Rate:</span>
            <span className="font-bold font-mono text-emerald-400">{data.passRate}%</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Peak Score:</span>
            <span className="font-bold font-mono text-amber-300">{data.highestPercentage}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Sample preview alert badge if active */}
      {showSamplePreview && submissions.length === 0 && (
        <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl px-4 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Sample Diagnostic Data Mode:</strong> Visualizing how your performance dashboard will appear with real mock test results.
            </span>
          </div>
          <button
            onClick={() => setShowSamplePreview(false)}
            className="text-blue-700 hover:text-blue-950 underline font-semibold cursor-pointer shrink-0 ml-2"
          >
            Dismiss Preview
          </button>
        </div>
      )}

      {/* Main Container Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xs space-y-6">
        {/* Header and Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-900 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
                <BarChart3 className="w-3.5 h-3.5" />
                Performance Telemetry
              </span>
              {variant === 'compact' && (
                <span className="text-[11px] text-slate-400 font-medium">Cadet Trajectory</span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 mt-1">
              {variant === 'compact' ? 'Academic Progress Momentum' : 'Performance Overview & Trajectory'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Chronological mock score progression, passing benchmarks (50%), and subject mastery comparisons.
            </p>
          </div>

          {/* Interactive Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Metric Mode Toggle (Percentage vs Raw Marks) */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
              <button
                onClick={() => setMetricMode('percentage')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  metricMode === 'percentage'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="View scores as percentage ratios"
              >
                % Ratio
              </button>
              <button
                onClick={() => setMetricMode('raw')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  metricMode === 'raw'
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="View scores as raw marks"
              >
                Raw Marks
              </button>
            </div>

            {/* Subject Filter (shown if multiple subjects or full variant) */}
            {availableSubjects.length > 1 && (
              <div className="relative">
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-medium rounded-xl px-3 py-1.5 pr-8 focus:ring-2 focus:ring-blue-900 focus:outline-none appearance-none cursor-pointer"
                >
                  <option value="ALL">All Subjects ({availableSubjects.length})</option>
                  {availableSubjects.map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {/* Time Horizon Filter */}
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value as any)}
                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs font-medium rounded-xl px-3 py-1.5 pr-8 focus:ring-2 focus:ring-blue-900 focus:outline-none appearance-none cursor-pointer"
              >
                <option value="all">All Time History</option>
                <option value="90d">Last 90 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {variant === 'compact' && (
              <Link
                to="/student/results"
                className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold px-3 py-1.5 rounded-xl text-xs transition-colors shrink-0 cursor-pointer"
                title="Explore complete analytical breakdown"
              >
                <span>Full Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Telemetry KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Average */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              {metricMode === 'percentage' ? 'Mean Average' : 'Avg Marks'}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-blue-900 font-mono tabular-nums">
                {metricMode === 'percentage' ? `${telemetry.overallAverage}%` : telemetry.overallAverage}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                across {telemetry.totalAttempts} test{telemetry.totalAttempts !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Peak Score */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Peak Score Achieved
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-extrabold text-amber-600 font-mono tabular-nums">
                {telemetry.highestScore}%
              </span>
              <span className="text-[11px] text-emerald-600 font-bold">
                Personal Best
              </span>
            </div>
          </div>

          {/* Momentum Trend */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Score Momentum
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              {telemetry.trendMomentum >= 0 ? (
                <>
                  <TrendingUp className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-2xl font-extrabold text-emerald-600 font-mono tabular-nums">
                    +{telemetry.trendMomentum}%
                  </span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-5 h-5 text-rose-600 shrink-0" />
                  <span className="text-2xl font-extrabold text-rose-600 font-mono tabular-nums">
                    {telemetry.trendMomentum}%
                  </span>
                </>
              )}
              <span className="text-[10px] text-slate-400 ml-1">trajectory</span>
            </div>
          </div>

          {/* Strongest Subject / Pass Clearance */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Top Subject
            </span>
            <div className="mt-1">
              <span className="text-lg font-bold text-slate-900 truncate block">
                {telemetry.strongestSubject}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                {telemetry.passPercentage}% Exam Pass Rate
              </span>
            </div>
          </div>
        </div>

        {/* Visual Charts Layout */}
        <div className={`grid grid-cols-1 ${variant === 'compact' ? 'lg:grid-cols-12' : 'lg:grid-cols-12'} gap-6`}>
          {/* Chronological Score Progression (Area / Line Chart) */}
          <div className={`${variant === 'compact' ? 'lg:col-span-7' : 'lg:col-span-7'} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <LineChartIcon className="w-4 h-4 text-blue-900" />
                <span>Chronological Score Trajectory</span>
              </h3>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-900 inline-block"></span>
                  Obtained {metricMode === 'percentage' ? '%' : 'Marks'}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-0.5 border-t border-dashed border-emerald-500 inline-block"></span>
                  Pass Line (50%)
                </span>
              </div>
            </div>

            <div className="h-64 sm:h-72 w-full pt-2">
              {trendChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendChartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                    />
                    <YAxis 
                      domain={[0, metricMode === 'percentage' ? 100 : 'auto']}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      unit={metricMode === 'percentage' ? '%' : ''}
                    />
                    <Tooltip content={<CustomTrendTooltip />} />
                    {/* 50% Benchmark reference line */}
                    <ReferenceLine 
                      y={metricMode === 'percentage' ? 50 : 25} 
                      stroke="#10B981" 
                      strokeDasharray="4 4" 
                      strokeWidth={1.5}
                    />
                    {/* 75% Mastery reference line */}
                    {metricMode === 'percentage' && (
                      <ReferenceLine 
                        y={75} 
                        stroke="#F59E0B" 
                        strokeDasharray="2 4" 
                        strokeWidth={1}
                      />
                    )}
                    <Area 
                      type="monotone" 
                      dataKey="displayValue" 
                      stroke="#1E3A8A" 
                      strokeWidth={2.5}
                      fillOpacity={1} 
                      fill="url(#scoreGradient)"
                      activeDot={{ r: 6, fill: '#1E3A8A', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  No data matching the selected filters.
                </div>
              )}
            </div>
          </div>

          {/* Subject Mastery & Competency Breakdown (Bar Chart) */}
          <div className={`${variant === 'compact' ? 'lg:col-span-5' : 'lg:col-span-5'} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-900" />
                <span>Subject Mastery Comparison</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">
                Average {metricMode === 'percentage' ? '%' : 'Marks'}
              </span>
            </div>

            <div className="h-64 sm:h-72 w-full pt-2">
              {subjectBreakdownData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={subjectBreakdownData}
                    layout="vertical"
                    margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                    <XAxis 
                      type="number"
                      domain={[0, metricMode === 'percentage' ? 100 : 'auto']}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                      unit={metricMode === 'percentage' ? '%' : ''}
                    />
                    <YAxis 
                      type="category"
                      dataKey="subject" 
                      tick={{ fill: '#1E293B', fontSize: 11, fontWeight: 600 }}
                      tickLine={false}
                      axisLine={false}
                      width={90}
                    />
                    <Tooltip content={<CustomSubjectTooltip />} />
                    <Bar 
                      dataKey="displayValue" 
                      radius={[0, 6, 6, 0]}
                      barSize={18}
                    >
                      {subjectBreakdownData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-100">
                  No subject records found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Analytical Insights & Recommendations strip */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-slate-700">
            <Info className="w-4 h-4 text-blue-900 shrink-0" />
            <span>
              <strong>Diagnostic Recommendation:</strong> Focus revision on {telemetry.weakestSubject !== '—' ? telemetry.weakestSubject : 'upcoming mock modules'}. Passing benchmark is set at 50% for Cadet College written test clearance.
            </span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 font-medium">
            <span className="text-[11px] text-slate-500">Benchmark Clearance:</span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              telemetry.overallAverage >= 50 
                ? 'bg-emerald-100 text-emerald-800' 
                : 'bg-rose-100 text-rose-800'
            }`}>
              <CheckCircle2 className="w-3 h-3" />
              {telemetry.overallAverage >= 50 ? 'Cleared Passing Standard' : 'Below Passing Target'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
