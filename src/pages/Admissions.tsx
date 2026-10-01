import AdmissionForm from '../components/AdmissionForm';
import SectionHeading from '../components/SectionHeading';
import { CheckCircle2, FileText, Award, PhoneCall, ShieldCheck } from 'lucide-react';

export default function Admissions() {
  return (
    <div className="space-y-16 pb-20">
      
      {/* Header */}
      <section className="bg-blue-900 text-white py-16 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-800 text-amber-400 px-3 py-1 rounded-full mb-3 inline-block">
            Admissions 2026-2027
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
            Join ISS Academy
          </h1>
          <p className="text-base text-blue-200">
            Admissions open for Cadet College preparation, ISSB coaching, MDCAT, School & College tuition, and IELTS.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a 
              href="/apply" 
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm rounded-xl shadow-lg transition-colors"
            >
              <span>Submit Online Admission Application</span>
              <span>&rarr;</span>
            </a>
            <a 
              href="/prospectus" 
              className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-xl border border-white/20 transition-colors backdrop-blur-xs"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Download Prospectus</span>
            </a>
            <a 
              href="/scholarships" 
              className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 font-bold text-sm rounded-xl border border-sky-400/30 transition-colors backdrop-blur-xs"
            >
              <Award className="w-4 h-4 text-sky-400" />
              <span>Apply for Scholarship</span>
            </a>
          </div>
        </div>
      </section>

      {/* Process & Eligibility */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
        
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
            <h3 className="text-2xl font-bold text-slate-900 border-b border-slate-100 pb-4">
              Admission Process
            </h3>
            <ol className="space-y-4 text-sm text-slate-700">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">1</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Submit Online Enquiry Form</strong>
                  <span>Fill out the admission enquiry form on this page or visit campus for counseling.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">2</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Counseling & Assessment</strong>
                  <span>Our academic advisors review past academic records and recommend the optimal batch & shift.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center shrink-0">3</span>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-0.5">Fee Deposit & Registration</strong>
                  <span>Complete registration at the campus office or via bank transfer and receive your student kit.</span>
                </div>
              </li>
            </ol>
          </div>

          <div className="bg-blue-50 rounded-3xl border border-blue-100 p-8 space-y-4">
            <h4 className="text-xl font-bold text-blue-900">Eligibility & Requirements</h4>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> CNIC / B-Form copy of student</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> 2 recent passport-size photographs</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Previous grade card or marks sheet</li>
            </ul>
          </div>
        </div>

        {/* Right Col: Admission Form */}
        <div>
          <AdmissionForm />
        </div>

      </section>

      {/* Fee Structure Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <SectionHeading title="Fee Structure Overview" subtitle="Transparent & Affordable Excellence" />

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-900 text-white text-xs uppercase tracking-wider">
                  <th className="p-4 sm:p-6">Program / Course</th>
                  <th className="p-4 sm:p-6">Category</th>
                  <th className="p-4 sm:p-6">Duration</th>
                  <th className="p-4 sm:p-6">Investment (PKR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                <tr className="hover:bg-slate-50">
                  <td className="p-4 sm:p-6 font-semibold text-slate-900">Cadet College Admission Test Prep</td>
                  <td className="p-4 sm:p-6">Test Preparation</td>
                  <td className="p-4 sm:p-6">3 - 6 Months</td>
                  <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 35,000</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-4 sm:p-6 font-semibold text-slate-900">ISSB Officer Coaching</td>
                  <td className="p-4 sm:p-6">Test Preparation</td>
                  <td className="p-4 sm:p-6">4 Weeks Intensive</td>
                  <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 25,000</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-4 sm:p-6 font-semibold text-slate-900">MDCAT Medical Entry Test</td>
                  <td className="p-4 sm:p-6">Test Preparation</td>
                  <td className="p-4 sm:p-6">3 - 6 Months</td>
                  <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 45,000</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-4 sm:p-6 font-semibold text-slate-900">School Tuition (Play Group to 10th)</td>
                  <td className="p-4 sm:p-6">School & College Tuition</td>
                  <td className="p-4 sm:p-6">Monthly</td>
                  <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 6,000 / mo</td>
                </tr>
                <tr className="hover:bg-slate-50">
                  <td className="p-4 sm:p-6 font-semibold text-slate-900">IELTS / TOEFL Mastery</td>
                  <td className="p-4 sm:p-6">Languages & Skills</td>
                  <td className="p-4 sm:p-6">6 - 8 Weeks</td>
                  <td className="p-4 sm:p-6 font-bold text-blue-900">PKR 22,000</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

    </div>
  );
}
