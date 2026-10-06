import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  searchPublicScholarshipRollNumber, 
  formatCnic, 
  ScholarshipRegistration 
} from '../../services/scholarshipTestService';
import { downloadRollNumberSlipPdf } from '../../utils/scholarshipRollNoPdfGenerator';
import { 
  Ticket, 
  Search, 
  Download, 
  Calendar, 
  Clock, 
  MapPin, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  Sparkles, 
  User, 
  ShieldCheck, 
  FileText, 
  ArrowRight,
  Printer,
  Award
} from 'lucide-react';

export default function ScholarshipRollNumbersPage() {
  const navigate = useNavigate();
  const [cnicInput, setCnicInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<ScholarshipRegistration[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCnicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCnic(e.target.value);
    setCnicInput(formatted);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = cnicInput.replace(/\D/g, '');
    if (clean.length < 13) {
      setErrorMsg('Please enter a valid 13-digit CNIC / B-Form number (e.g. 17101-1234567-1).');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const data = await searchPublicScholarshipRollNumber(cnicInput);
      setResults(data);
      setSearched(true);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to search scholarship roll numbers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 md:px-8 font-['Poppins',sans-serif]">
      <div className="max-w-5xl mx-auto space-y-10">

        {/* Hero Header */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white rounded-3xl p-8 md:p-12 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Ticket className="w-4 h-4" /> Official Examination Portal
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              Scholarship Test Roll Number Slips
            </h1>
            <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
              Verify your registration, view assigned examination hall roll numbers, and download your official, print-ready Roll Number Slip for Integrated Study Solutions (ISS) scholarship tests.
            </p>
          </div>
        </div>

        {/* Search Bar Card */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-md">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="max-w-2xl mx-auto space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Enter Candidate CNIC / B-Form Number
              </label>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={cnicInput}
                    onChange={handleCnicChange}
                    maxLength={15}
                    placeholder="17101-1234567-1"
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-slate-200 text-slate-900 font-mono text-base font-bold tracking-wider focus:outline-none focus:border-blue-900 transition-colors shadow-inner"
                  />
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold rounded-2xl text-xs md:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer shrink-0 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Search Roll Number</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500">
                Standard Pakistani 13-digit format: <span className="font-mono font-semibold text-slate-700">XXXXX-XXXXXXX-X</span>. Hyphens will format automatically.
              </p>
            </div>
          </form>

          {errorMsg && (
            <div className="mt-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2 max-w-2xl mx-auto">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Results Section */}
        {loading ? (
          <div className="py-16 text-center space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-amber-500 mx-auto" />
            <p className="text-xs font-bold text-slate-500">Searching official scholarship registry...</p>
          </div>
        ) : searched && results.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 md:p-12 text-center border border-slate-200 shadow-sm space-y-4 max-w-2xl mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Ticket className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">No Published Roll Number Found</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                We could not find an active or published roll number slip for CNIC <strong className="font-mono text-slate-800">{cnicInput}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-600 text-left space-y-2">
              <p className="font-bold text-slate-800">Possible Reasons:</p>
              <ul className="list-disc list-inside space-y-1 text-[11px]">
                <li>If you just submitted your scholarship application, your roll number is currently being generated and will be published shortly by administration.</li>
                <li>Verify you entered the same CNIC / B-Form used during test registration.</li>
                <li>If you haven't applied yet, visit the Scholarship Tests section to apply.</li>
              </ul>
            </div>

            <div className="pt-2">
              <Link
                to="/scholarship-tests"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white font-bold rounded-xl text-xs transition-colors"
              >
                <span>View Scholarship Tests &amp; Apply</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          results.length > 0 && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Found {results.length} Published Roll Number Slip{results.length > 1 ? 's' : ''}</span>
                </h2>
              </div>

              {results.map(reg => (
                <div 
                  key={reg.id}
                  className="bg-white rounded-3xl border-2 border-slate-200 shadow-xl overflow-hidden print:border-none print:shadow-none"
                >
                  {/* Institutional Header Banner */}
                  <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border-b-4 border-amber-500">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
                        <Award className="w-7 h-7" />
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase text-amber-400 tracking-wider">
                          Official Examination Slip • Session 2026-2027
                        </span>
                        <h3 className="text-xl md:text-2xl font-bold font-serif text-white">
                          INTEGRATED STUDY SOLUTIONS (ISS)
                        </h3>
                        <p className="text-xs text-blue-200">
                          Charsadda Main Campus • Directorate of Scholarships
                        </p>
                      </div>
                    </div>

                    {/* Action Download / Print Buttons */}
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => downloadRollNumberSlipPdf(reg)}
                        className="px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs md:text-sm flex items-center gap-2 shadow-md transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download PDF Slip</span>
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center gap-2 transition-colors cursor-pointer hidden md:flex"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print</span>
                      </button>
                    </div>
                  </div>

                  {/* Candidate Roll Number Spotlight */}
                  <div className="bg-amber-50/80 px-6 md:px-8 py-4 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-amber-900 tracking-wider block">
                        Assigned Candidate Roll Number
                      </span>
                      <strong className="text-2xl md:text-3xl font-mono font-extrabold text-amber-900 tracking-tight">
                        {reg.rollNumber}
                      </strong>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-blue-900 text-white font-bold text-xs uppercase tracking-wider">
                        {reg.examMode === 'ONLINE_CBT' ? 'Computer-Based (CBT)' : reg.examMode === 'ON_CAMPUS' ? 'On-Campus Venue' : 'Hybrid CBT / Campus'}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs uppercase tracking-wider border border-emerald-300">
                        Verified
                      </span>
                    </div>
                  </div>

                  {/* Body Slip Details */}
                  <div className="p-6 md:p-8 space-y-8">
                    
                    {/* Top Section: Candidate Profile & Passport Photo */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start pb-6 border-b border-slate-100">
                      
                      {/* Photo Frame */}
                      <div className="md:col-span-1 flex flex-col items-center">
                        <div className="w-32 h-40 rounded-2xl border-2 border-slate-200 overflow-hidden bg-slate-100 shadow-sm flex items-center justify-center">
                          {reg.applicantPhotoUrl ? (
                            <img src={reg.applicantPhotoUrl} alt={reg.studentName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center text-slate-400 gap-1">
                              <User className="w-10 h-10" />
                              <span className="text-[9px] font-bold">Passport Photo</span>
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold mt-2 text-center">
                          Candidate Identification
                        </span>
                      </div>

                      {/* Biodata Table */}
                      <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Candidate's Full Name</span>
                          <strong className="text-sm font-bold text-slate-900 block">{reg.studentName}</strong>
                        </div>

                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Father's Name</span>
                          <strong className="text-sm font-bold text-slate-900 block">{reg.fatherName}</strong>
                        </div>

                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">CNIC / B-Form Number</span>
                          <strong className="text-sm font-mono font-bold text-slate-900 block">{reg.cnic}</strong>
                        </div>

                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Contact Phone / WhatsApp</span>
                          <strong className="text-sm font-mono font-bold text-slate-900 block">{reg.phone}</strong>
                        </div>

                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Current Class / Degree</span>
                          <span className="text-xs font-semibold text-slate-800 block">{reg.currentClassOrDegree || 'Metric / Intermediate'}</span>
                        </div>

                        <div className="space-y-1 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">School / College Institute</span>
                          <span className="text-xs font-semibold text-slate-800 block">{reg.currentInstitute || 'Not Provided'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle Section: Exam Logistics */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-900" />
                        <span>Examination Schedule &amp; Venue Details</span>
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                        <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-2xl space-y-1">
                          <span className="text-[10px] font-bold uppercase text-blue-900 block">Examination Title</span>
                          <strong className="text-slate-900 font-bold block">{reg.testTitle}</strong>
                          <span className="text-[11px] text-slate-500 block">{reg.subject || 'Comprehensive Scholarship Syllabus'}</span>
                        </div>

                        <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-2xl space-y-1">
                          <span className="text-[10px] font-bold uppercase text-blue-900 block">Scheduled Date &amp; Time</span>
                          <strong className="text-slate-900 font-bold block">{reg.testDate}</strong>
                          <span className="text-[11px] text-emerald-700 font-bold block flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Start: {reg.testTime || '10:00 AM PKT'}
                          </span>
                          <span className="text-[11px] text-rose-700 font-bold block">
                            Reporting: {reg.reportingTime || '09:15 AM PKT'} (Strict)
                          </span>
                        </div>

                        <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-2xl space-y-1">
                          <span className="text-[10px] font-bold uppercase text-blue-900 block">Designated Venue</span>
                          <strong className="text-slate-900 font-bold block flex items-start gap-1">
                            <MapPin className="w-3.5 h-3.5 text-blue-900 shrink-0 mt-0.5" />
                            <span>{reg.venue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda'}</span>
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Instructions Section */}
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-xs text-slate-700">
                      <h4 className="font-bold text-slate-900 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-amber-600" />
                        <span>Mandatory Test Day Instructions</span>
                      </h4>
                      <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                        <li>Bring this printed Roll Number Slip and your original CNIC or B-Form to the examination venue.</li>
                        <li>For Online Computer-Based Tests (CBT), you must enter this exact Roll Number (<strong className="font-mono text-amber-800">{reg.rollNumber}</strong>) when launching the exam.</li>
                        <li>Reporting time is strictly 45 minutes before test start. Gates will close 15 minutes prior to exam commencement.</li>
                        <li>Mobile phones, calculators, electronic smart watches, and unauthorized material are strictly prohibited.</li>
                        <li>All test results and scholarship concessions will be declared on the ISS portal based purely on merit.</li>
                      </ol>
                    </div>

                    {/* Bottom Launch Button for Online CBT */}
                    <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100">
                      <div className="text-xs text-slate-500">
                        Document Reference: <span className="font-mono font-semibold text-slate-700">ISS-SLIP-{reg.id.substring(0, 8).toUpperCase()}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => downloadRollNumberSlipPdf(reg)}
                          className="px-6 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download PDF Slip</span>
                        </button>

                        <Link
                          to="/scholarship-tests"
                          className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
                        >
                          <span>Go to Online CBT Tests</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )
        )}

      </div>
    </div>
  );
}
