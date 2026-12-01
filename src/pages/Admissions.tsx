import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SectionHeading from '../components/SectionHeading';
import { getCoachingPrograms } from '../services/programService';
import { CoachingProgram, getPaymentFrequencyMeta } from '../types';
import { CheckCircle2, FileText, Award, PhoneCall, ShieldCheck, ArrowRight, Clock, CreditCard, ChevronRight, UserPlus, Stethoscope, Languages } from 'lucide-react';

export default function Admissions() {
  const { currentUser } = useAuth();
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [loading, setLoading] = useState(true);

  const applicationPortalUrl = currentUser ? '/applicant' : '/signup?intent=admission&redirect=%2Fapplicant';
  const cadetCollegeUrl = applicationPortalUrl;
  const regularCoachingUrl = applicationPortalUrl;
  const scholarshipUrl = applicationPortalUrl;
  const competitiveExamUrl = applicationPortalUrl;
  const englishLanguageUrl = applicationPortalUrl;

  useEffect(() => {
    async function loadPrograms() {
      try {
        const progs = await getCoachingPrograms('all', 'active');
        setPrograms(progs);
      } catch (err) {
        console.error("Failed to load programs for admissions:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPrograms();
  }, []);

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-blue-900 text-white py-16 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-800 text-amber-400 px-3 py-1 rounded-full mb-3 inline-block">
            Admissions 2026-2027
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Join ISS Academy
          </h1>
          <p className="text-base text-blue-200">
            Admissions open for Cadet College preparation, Public Service Commission coaching, MDCAT, School &amp; College tuition, and IELTS.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link 
              to={cadetCollegeUrl} 
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm rounded-xl shadow-lg transition-colors cursor-pointer"
            >
              <span>{currentUser ? 'Submit Online Admission Application' : 'Apply For Admission (Sign Up)'}</span>
              <span>&rarr;</span>
            </Link>
            <Link 
              to="/prospectus" 
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl border border-white/20 transition-colors backdrop-blur-xs cursor-pointer"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Download Prospectus</span>
            </Link>
            <Link 
              to={scholarshipUrl} 
              className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-bold text-sm rounded-xl border border-sky-400/30 transition-colors backdrop-blur-xs cursor-pointer"
            >
              <Award className="w-4 h-4 text-sky-400" />
              <span>{currentUser ? 'Apply for Scholarship' : 'Scholarship Form (Sign Up)'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Process & Eligibility */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
            <h3 className="text-2xl font-bold text-slate-900 border-b border-slate-100 pb-4 font-serif">
              Admission Process
            </h3>
            <ol className="space-y-4 text-sm text-slate-700">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">1</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Create Your Applicant Account</strong>
                  <span>Register once to open your dashboard and access all five application forms.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">2</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Counseling &amp; Assessment</strong>
                  <span>Our academic advisors review past academic records and recommend the optimal batch &amp; shift.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">3</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Fee Deposit &amp; Registration</strong>
                  <span>Complete registration at the campus office or via bank transfer and receive your student kit.</span>
                </div>
              </li>
            </ol>
          </div>

          <div className="bg-blue-50 rounded-3xl border border-blue-100 p-8 space-y-4">
            <h4 className="text-xl font-bold text-blue-900 font-serif">Eligibility &amp; Requirements</h4>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> CNIC / B-Form copy of student</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> 2 recent passport-size photographs</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Previous grade card or marks sheet</li>
            </ul>
          </div>
        </div>

        {/* Five independent application types. Applicants create an account first, then select a form from the dashboard. */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5">
              <p className="text-xs font-bold uppercase tracking-widest text-blue-800">Five separate application types</p>
              <h2 className="mt-2 text-2xl font-extrabold font-serif text-slate-900">Official Online Applications</h2>
              <p className="mt-2 text-sm text-slate-600">Create your account first. Your dashboard will display all five forms so you can choose the application that matches your purpose.</p>
            </div>
            <div className="space-y-3">
              <Link to={cadetCollegeUrl} className="group flex items-center gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 transition hover:border-blue-400 hover:bg-blue-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-900 text-white"><ShieldCheck className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">1. Cadet College Admission Test</strong><span className="mt-1 block text-xs text-slate-600">Entry class, age and medical eligibility, academic record and guardian consent.</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-blue-900 transition group-hover:translate-x-1" />
              </Link>
              <Link to={regularCoachingUrl} className="group flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 transition hover:border-emerald-400 hover:bg-emerald-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white"><FileText className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">2. Regular Coaching (Grades 1–12)</strong><span className="mt-1 block text-xs text-slate-600">Current class, subject selection, batch timing and parent consent.</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-emerald-800 transition group-hover:translate-x-1" />
              </Link>
              <Link to={competitiveExamUrl} className="group flex items-center gap-4 rounded-2xl border border-teal-200 bg-teal-50/60 p-4 transition hover:border-teal-400 hover:bg-teal-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white"><Stethoscope className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">3. Competitive Exams (MDCAT, AFNS, KMUCAT)</strong><span className="mt-1 block text-xs text-slate-600">Pre-medical qualifications, domicile, target exam and attempt history.</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-teal-800 transition group-hover:translate-x-1" />
              </Link>
              <Link to={englishLanguageUrl} className="group flex items-center gap-4 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 transition hover:border-violet-400 hover:bg-violet-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-700 text-white"><Languages className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">4. English Language &amp; Exams</strong><span className="mt-1 block text-xs text-slate-600">IELTS Academic, IELTS General, PTE and other English tests.</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-violet-800 transition group-hover:translate-x-1" />
              </Link>
              <Link to={scholarshipUrl} className="group flex items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 transition hover:border-amber-400 hover:bg-amber-50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950"><Award className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><strong className="block text-sm font-extrabold text-slate-900">5. Scholarship Application</strong><span className="mt-1 block text-xs text-slate-600">Merit, need-based and sports-quota assessment with financial evidence.</span></span>
                <ArrowRight className="h-5 w-5 shrink-0 text-amber-800 transition group-hover:translate-x-1" />
              </Link>
            </div>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">After signing in, your dashboard displays all five forms. You may start the form you need, save a draft, return later and track its review status. Existing records remain available.</p>
          </div>
        </div>

      </section>

      {/* Fee Structure Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <SectionHeading title="Fee Structure &amp; Course Investment" subtitle="Transparent, Affordable &amp; Flexible Payment Schedules" />

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-900 text-white text-xs uppercase tracking-wider">
                  <th className="p-4 sm:p-6">Program / Course</th>
                  <th className="p-4 sm:p-6">Category</th>
                  <th className="p-4 sm:p-6">Duration</th>
                  <th className="p-4 sm:p-6">Payment Frequency</th>
                  <th className="p-4 sm:p-6">Investment (PKR)</th>
                  <th className="p-4 sm:p-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {programs.length > 0 ? (
                  programs.map(prog => {
                    const freqMeta = getPaymentFrequencyMeta(prog.paymentFrequency);
                    return (
                      <tr key={prog.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-4 sm:p-6 font-semibold text-slate-900">
                          <Link 
                            to={`/courses/${prog.slug}`} 
                            className="hover:text-blue-900 transition-colors block font-bold"
                          >
                            {prog.title}
                          </Link>
                          <span className="text-xs text-slate-400 font-normal">
                            Includes complete syllabus, test series &amp; study books
                          </span>
                        </td>
                        <td className="p-4 sm:p-6 text-xs text-slate-600">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-900 font-semibold border border-blue-100">
                            {prog.categoryName || 'Coaching'}
                          </span>
                        </td>
                        <td className="p-4 sm:p-6 text-xs text-slate-600 whitespace-nowrap">
                          {prog.duration}
                        </td>
                        <td className="p-4 sm:p-6 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
                            <CreditCard className="w-3 h-3" />
                            {freqMeta.badge}
                          </span>
                        </td>
                        <td className="p-4 sm:p-6 whitespace-nowrap">
                          <span className="font-extrabold text-blue-950 text-base">
                            PKR {prog.totalFee.toLocaleString()}
                          </span>
                          {freqMeta.key !== 'total-course' && (
                            <span className="text-xs font-bold text-slate-500 ml-1">
                              {freqMeta.suffix}
                            </span>
                          )}
                        </td>
                        <td className="p-4 sm:p-6 text-right whitespace-nowrap">
                          <Link
                            to={`/courses/${prog.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-blue-900 hover:text-amber-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all"
                          >
                            <span>Details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <>
                    <tr className="hover:bg-slate-50">
                      <td className="p-4 sm:p-6 font-semibold text-slate-900">
                        <Link to="/courses/cadet-college-entrance-coaching-class-8th-1st-year" className="hover:text-blue-900 font-bold block">
                          Cadet College Admission Test Prep
                        </Link>
                      </td>
                      <td className="p-4 sm:p-6 text-xs">Test Preparation</td>
                      <td className="p-4 sm:p-6 text-xs">6 Months Intensive</td>
                      <td className="p-4 sm:p-6">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Monthly Plan
                        </span>
                      </td>
                      <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 35,000 / month</td>
                      <td className="p-4 sm:p-6 text-right">
                        <Link to="/courses/cadet-college-entrance-coaching-class-8th-1st-year" className="text-xs font-bold text-blue-900">
                          Details &rarr;
                        </Link>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-4 sm:p-6 font-semibold text-slate-900">
                        <Link to="/courses/public-service-commission-masterclass" className="hover:text-blue-900 font-bold block">
                          Public Service Commission Coaching
                        </Link>
                      </td>
                      <td className="p-4 sm:p-6 text-xs">Test Preparation</td>
                      <td className="p-4 sm:p-6 text-xs">4 Weeks Intensive</td>
                      <td className="p-4 sm:p-6">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Full Course
                        </span>
                      </td>
                      <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 25,000 Full Course</td>
                      <td className="p-4 sm:p-6 text-right">
                        <Link to="/courses/public-service-commission-masterclass" className="text-xs font-bold text-blue-900">
                          Details &rarr;
                        </Link>
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50">
                      <td className="p-4 sm:p-6 font-semibold text-slate-900">
                        <Link to="/courses/mdcat-2026-comprehensive-preparation" className="hover:text-blue-900 font-bold block">
                          MDCAT Medical Entry Test
                        </Link>
                      </td>
                      <td className="p-4 sm:p-6 text-xs">Test Preparation</td>
                      <td className="p-4 sm:p-6 text-xs">6 Months Intensive</td>
                      <td className="p-4 sm:p-6">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Monthly Plan
                        </span>
                      </td>
                      <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 35,000 / month</td>
                      <td className="p-4 sm:p-6 text-right">
                        <Link to="/courses/mdcat-2026-comprehensive-preparation" className="text-xs font-bold text-blue-900">
                          Details &rarr;
                        </Link>
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

    </div>
  );
}
