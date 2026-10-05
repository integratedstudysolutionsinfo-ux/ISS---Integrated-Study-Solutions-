import React from 'react';
import { Mail, Sparkles, FileText, CheckCircle2, ShieldCheck, Download, Calendar, Users, Award, BookOpen, ArrowRight } from 'lucide-react';
import NewsletterSignup from '../../components/NewsletterSignup';
import { Link } from 'react-router-dom';

export default function NewsletterPage() {
  const currentMonthYear = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const editionHighlights = [
    {
      title: 'Curriculum & Testing Architecture',
      desc: 'Deep conceptual breakdowns of PMDC MDCAT, Cadet College entry, and Public Service Commission syllabus updates.',
      icon: BookOpen,
      color: 'bg-blue-50 text-blue-900 border-blue-200'
    },
    {
      title: 'Grand Mock Test Schedules',
      desc: 'Exclusive timetables, diagnostic assessment dates, and classroom shift notifications across all active coaching batches.',
      icon: Calendar,
      color: 'bg-amber-50 text-amber-900 border-amber-200'
    },
    {
      title: 'High-Scorers & Cadets Spotlight',
      desc: 'Interviews, revision routines, and motivational journeys of ISS scholars who secured top merit ranks.',
      icon: Award,
      color: 'bg-emerald-50 text-emerald-900 border-emerald-200'
    },
    {
      title: 'Faculty Problem-Solving Notes',
      desc: 'High-yield shortcuts, formula sheets, and past-paper elimination techniques curated by senior examiners.',
      icon: FileText,
      color: 'bg-purple-50 text-purple-900 border-purple-200'
    }
  ];

  return (
    <div className="space-y-16 pb-24 font-['Poppins',sans-serif]">
      
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 relative overflow-hidden text-center">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:20px_20px] opacity-15 pointer-events-none"></div>
        
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-800/90 border border-blue-700 text-amber-400 text-xs font-bold uppercase tracking-wider shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Official Institutional Gazette</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold font-serif tracking-tight text-white leading-tight">
            Integrated Study Solutions Monthly Newsletter
          </h1>

          <p className="text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Stay informed with our official monthly PDF gazette. Delivered automatically to your inbox each month with curriculum alerts, grand mock schedules, and high-scorer tips.
          </p>
        </div>
      </section>

      {/* Subscription Card Section */}
      <section className="max-w-4xl mx-auto px-4 -mt-12 relative z-20">
        <NewsletterSignup className="shadow-2xl" />
      </section>

      {/* What's Inside Every Edition */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Curated Academic Coverage
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-slate-900">
            What Every Monthly Edition Delivers
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Each issue is compiled by our academic council and sent directly to registered students, parents, and aspirants.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {editionHighlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div 
                key={idx} 
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${item.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 text-[11px] font-semibold text-blue-900 flex items-center gap-1">
                  <span>Included in PDF Edition</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sample Edition Highlights Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="bg-[#0f1c3f] text-white rounded-3xl p-8 sm:p-12 border-b-4 border-amber-500 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-3 text-center lg:text-left max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Current Session • {currentMonthYear}
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold font-serif text-white">
              INTEGRATED STUDY SOLUTIONS (ISS) — Official Gazette
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Featuring MDCAT exam benchmarking, Class 7 &amp; 8 Cadet Wing preparation timelines, and announcements for upcoming merit scholarship assessments.
            </p>
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2 text-xs text-slate-200">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Free Subscription</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> PDF Attachment Included</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> No Spam Guarantee</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row items-center gap-3">
            <Link
              to="/courses"
              className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <span>Explore Coaching Programs</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
