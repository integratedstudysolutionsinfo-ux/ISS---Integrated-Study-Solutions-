import React, { useEffect, useState } from 'react';
import { searchPublicScholarshipResults, fetchAvailableResultMonths, formatCnic } from '../../services/scholarshipTestService';
import { ScholarshipSubmission } from '../../services/scholarshipTestService';
import { 
  Award, 
  Search, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  Loader2, 
  AlertCircle,
  Sparkles,
  Clock,
  Check
} from 'lucide-react';

export default function ScholarshipResultsPage() {
  const [cnicQuery, setCnicQuery] = useState('');
  const [monthYears, setMonthYears] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState('ALL');
  
  const [results, setResults] = useState<ScholarshipSubmission[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadMonths() {
      const months = await fetchAvailableResultMonths();
      setMonthYears(months);
    }
    loadMonths();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cnicQuery.trim() || cnicQuery.replace(/\D/g, '').length < 5) {
      alert('Please enter a valid CNIC or B-Form number to search.');
      return;
    }

    try {
      setLoading(true);
      setSearched(true);
      const data = await searchPublicScholarshipResults(cnicQuery, selectedMonth);
      setResults(data);
    } catch (err) {
      console.error(err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 md:px-8 font-['Poppins',sans-serif]">
      <div className="max-w-4xl mx-auto space-y-10">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-3xl p-8 md:p-12 shadow-xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider mx-auto">
            <Award className="w-4 h-4" /> Official Scorecard Portal
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">Public Scholarship Results</h1>
          <p className="text-slate-300 text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Verify official merit examination scores and scholarship award decisions issued by Integrated Study Solutions (ISS). Enter your CNIC number below.
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">CNIC / B-Form Number</label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={cnicQuery}
                  onChange={e => setCnicQuery(formatCnic(e.target.value))}
                  placeholder="e.g. 17101-1234567-1"
                  maxLength={15}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-300 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-900 bg-slate-50/50"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">Filter by Month & Year</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={selectedMonth}
                  onChange={e => setSelectedMonth(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none focus:border-blue-900 bg-slate-50/50 appearance-none"
                >
                  <option value="ALL">All Published Months</option>
                  {monthYears.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 rounded-2xl text-xs font-extrabold shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching Verified Records...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Search Scholarship Result</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

        {/* Results Section */}
        {searched && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Verified Result Records</h3>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
              </div>
            ) : results.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-3">
                <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h4 className="text-base font-bold text-slate-900">No Published Results Found</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  No verified published results matched CNIC <strong className="font-mono text-slate-800">{cnicQuery}</strong> for the selected period. Results are published by administration after verification.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {results.map(res => {
                  const decision = res.scholarshipDecision || 'PENDING';

                  return (
                    <div key={res.id} className="bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden p-6 md:p-8 space-y-6">
                      
                      {/* Top Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-blue-50 text-blue-900 border border-blue-100">
                            {res.subject || 'Scholarship Entrance Test'}
                          </span>
                          <h2 className="text-xl font-extrabold text-slate-900 mt-2">{res.testTitle}</h2>
                        </div>
                        
                        <div>
                          {res.isPassed ? (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500 text-white text-xs font-extrabold uppercase shadow-sm">
                              <CheckCircle2 className="w-4 h-4" /> EXAM PASSED ({res.passingPercentage}%)
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-700 text-white text-xs font-extrabold uppercase shadow-sm">
                              <XCircle className="w-4 h-4" /> EXAM FAILED ({res.passingPercentage}%)
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Candidate Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Candidate Name</span>
                          <strong className="text-slate-900 text-sm">{res.studentName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Father's Name</span>
                          <strong className="text-slate-900 text-sm">{res.fatherName}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">CNIC / B-Form</span>
                          <strong className="text-slate-900 text-sm font-mono">{res.cnic}</strong>
                        </div>
                      </div>

                      {/* Score Summary */}
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Test Score Obtained</span>
                          <div className="text-2xl font-black font-mono text-slate-900">
                            {res.score} <span className="text-base text-slate-400">/ {res.totalMarks}</span>
                            <span className="text-xs font-bold text-slate-600 ml-2">({res.percentage}%)</span>
                          </div>
                        </div>
                      </div>

                      {/* Prominent Official Scholarship Award Decision Box */}
                      {decision === 'SELECTED' ? (
                        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 p-6 rounded-2xl shadow-md space-y-2 border border-amber-300">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold uppercase tracking-wider bg-slate-950 text-amber-400 px-3 py-1 rounded-full flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5" /> SCHOLARSHIP AWARDED
                            </span>
                            <strong className="text-2xl font-black font-mono">{res.awardPercentage || 0}% WAIVER</strong>
                          </div>
                          <h3 className="text-lg font-black text-slate-950 pt-1">
                            Congratulations! Selected for {res.awardPercentage || 0}% Tuition Scholarship
                          </h3>
                          <p className="text-xs font-medium text-slate-900/90 leading-relaxed">
                            {res.awardNotes || 'You have been selected for institutional fee concession based on your entrance test performance.'}
                          </p>
                          <div className="pt-2 text-[11px] font-bold text-slate-900 border-t border-slate-950/20">
                            Please contact the ISS Admissions Office with your CNIC within 7 days to complete your enrollment.
                          </div>
                        </div>
                      ) : decision === 'REJECTED' ? (
                        <div className="bg-slate-100 p-5 rounded-2xl border border-slate-200 text-slate-700 space-y-1">
                          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                            <XCircle className="w-4 h-4 text-slate-500" /> SCHOLARSHIP STATUS: NOT AWARDED
                          </div>
                          <p className="text-xs text-slate-600 pt-1">
                            {res.awardNotes || 'Regrettably, scholarship concession was not granted for this evaluation cycle.'}
                          </p>
                        </div>
                      ) : (
                        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-amber-900 space-y-1">
                          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800 uppercase tracking-wider">
                            <Clock className="w-4 h-4 text-amber-600" /> SCHOLARSHIP DECISION: PENDING EVALUATION
                          </div>
                          <p className="text-xs text-amber-800/80 pt-1">
                            Your entrance test marks have been recorded. The Scholarship Selection Committee is evaluating final award percentages.
                          </p>
                        </div>
                      )}

                      <div className="text-right text-[11px] text-slate-400 font-medium">
                        Verified & Certified by Directorate of Examinations, ISS Charsadda.
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
