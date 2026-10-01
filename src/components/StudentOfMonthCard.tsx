import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Sparkles, Quote, ArrowRight, Star } from 'lucide-react';
import { StudentOfMonth } from '../types';
import { getFeaturedStudentOfMonth, seedInitialStudentOfMonth } from '../services/studentOfMonthService';

export default function StudentOfMonthCard() {
  const [student, setStudent] = useState<StudentOfMonth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const featured = await getFeaturedStudentOfMonth();
        setStudent(featured);
      } catch (err) {
        console.warn('Student of the Month fetch notice:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <section className="py-12 bg-slate-900 text-white relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4">
          <div className="h-64 bg-slate-800/60 rounded-3xl animate-pulse" />
        </div>
      </section>
    );
  }

  if (!student) {
    return null;
  }

  return (
    <section className="py-16 bg-[#0a0e1a] text-white relative overflow-hidden">
      {/* Decorative Golden / Circuit Glow Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold tracking-wider uppercase mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Honoring Excellence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight">
              Student of the Month
            </h2>
          </div>

          <Link
            to="/student-of-the-month"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-400 hover:text-amber-300 transition-colors group cursor-pointer self-start sm:self-auto"
          >
            <span>View Hall of Past Honorees</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Featured Card */}
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-slate-950/90 border border-amber-500/30 p-6 sm:p-10 shadow-2xl backdrop-blur-md overflow-hidden">
          {/* Subtle top gold accent bar */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-500" />

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            
            {/* Student Photo with Ornate Gold Frame */}
            <div className="md:col-span-4 flex flex-col items-center text-center">
              <div className="relative group">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full p-1.5 bg-gradient-to-tr from-amber-500 via-amber-300 to-sky-400 shadow-xl shadow-amber-500/20">
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-800 border-2 border-slate-950">
                    {student.studentPhotoBase64 ? (
                      <img
                        src={student.studentPhotoBase64}
                        alt={student.studentName}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-800 text-amber-400 font-serif text-4xl font-bold">
                        {student.studentName.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Floating Gold Award Badge */}
                <div className="absolute -bottom-2 right-2 sm:right-3 bg-amber-500 text-slate-950 p-2.5 rounded-full shadow-lg border-2 border-slate-900">
                  <Award className="w-5 h-5" />
                </div>
              </div>

              {/* Month Ribbon */}
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold tracking-wide">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                <span>{student.month}</span>
              </div>
            </div>

            {/* Student Details & Recognition */}
            <div className="md:col-span-8 space-y-4">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-sky-400 tracking-wider uppercase mb-1">
                  Roll: {student.rollNo} • {student.program}
                </div>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                  {student.studentName}
                </h3>
                <p className="text-slate-400 text-xs sm:text-sm font-medium mt-0.5">
                  Batch: {student.batch}
                </p>
              </div>

              {/* Achievement Box */}
              <div className="p-4 rounded-2xl bg-slate-800/70 border border-slate-700/60 text-slate-200 text-sm sm:text-base leading-relaxed">
                <p className="font-medium text-amber-200/90">
                  "{student.achievement}"
                </p>
              </div>

              {/* Quote if present */}
              {student.quote && (
                <div className="flex items-start gap-2.5 text-slate-300 text-xs sm:text-sm italic pl-2 border-l-2 border-amber-500/50">
                  <Quote className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 opacity-80" />
                  <p>"{student.quote}"</p>
                </div>
              )}

              <div className="pt-2 flex items-center gap-3">
                <Link
                  to="/student-of-the-month"
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-amber-500/20 inline-flex items-center gap-2"
                >
                  <Award className="w-4 h-4" />
                  <span>Explore All Winners</span>
                </Link>
                <Link
                  to="/scholarships"
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs sm:text-sm rounded-xl transition-colors border border-slate-700 inline-flex items-center gap-2"
                >
                  <span>Apply for Scholarship</span>
                </Link>
              </div>

            </div>

          </div>
        </div>

      </div>
    </section>
  );
}
