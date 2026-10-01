import React, { useEffect, useState } from 'react';
import { Award, Sparkles, Star, Calendar, Quote, ChevronRight, User } from 'lucide-react';
import { StudentOfMonth } from '../types';
import { getStudentsOfMonth, seedInitialStudentOfMonth } from '../services/studentOfMonthService';

export default function StudentOfMonthPage() {
  const [students, setStudents] = useState<StudentOfMonth[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<string>('All');

  useEffect(() => {
    async function load() {
      try {
        const list = await getStudentsOfMonth();
        setStudents(list);
      } catch (err) {
        console.warn('Students of month fetch notice:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const years = ['All', ...Array.from(new Set(students.map(s => String(s.year || new Date().getFullYear()))))];

  const filteredStudents = selectedYear === 'All' 
    ? students 
    : students.filter(s => String(s.year) === selectedYear);

  const featuredStudent = students.find(s => s.isFeatured) || students[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Hero Section */}
      <section className="relative py-20 bg-gradient-to-b from-[#0a0e1a] via-[#0f172a] to-[#0a0e1a] text-white overflow-hidden">
        {/* Decorative Golden / Circuit Glow */}
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider mb-5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Hall of Distinctions</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight mb-4">
            Students of the Month
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-sm sm:text-base leading-relaxed">
            Celebrating the cadets, scholars, and future officers who exemplify extraordinary intellect, unwavering discipline, and the relentless pursuit of mastery.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">

        {/* Featured Student Spotlight (Hero Tribute) */}
        {featuredStudent && (
          <div className="bg-gradient-to-br from-white via-amber-50/20 to-white rounded-3xl p-6 sm:p-10 border-2 border-amber-400/40 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-black text-[11px] uppercase tracking-widest px-4 py-1.5 rounded-bl-2xl shadow-sm flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 fill-slate-950" />
              <span>Current Featured Winner</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center mt-2">
              <div className="md:col-span-4 flex flex-col items-center">
                <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full p-2 bg-gradient-to-tr from-amber-500 via-amber-300 to-sky-400 shadow-2xl">
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-100 border-2 border-white">
                    {featuredStudent.studentPhotoBase64 ? (
                      <img
                        src={featuredStudent.studentPhotoBase64}
                        alt={featuredStudent.studentName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-400 font-serif text-5xl">
                        {featuredStudent.studentName.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3.5 px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold rounded-full">
                  {featuredStudent.month}
                </div>
              </div>

              <div className="md:col-span-8 space-y-4 text-left">
                <div>
                  <span className="text-xs font-bold text-sky-700 uppercase tracking-widest">
                    Roll No: {featuredStudent.rollNo} • {featuredStudent.program}
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight mt-1">
                    {featuredStudent.studentName}
                  </h2>
                  <p className="text-slate-500 text-xs sm:text-sm font-medium">
                    Batch: {featuredStudent.batch}
                  </p>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-slate-800 text-sm sm:text-base leading-relaxed">
                  <p className="font-semibold text-slate-900 mb-1">Outstanding Achievement:</p>
                  <p>{featuredStudent.achievement}</p>
                </div>

                {featuredStudent.quote && (
                  <div className="flex items-start gap-3 text-slate-600 italic text-sm border-l-3 border-amber-500 pl-3">
                    <Quote className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p>"{featuredStudent.quote}"</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Filter Bar & Past Honorees Grid */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-serif font-bold text-slate-900">
                Past Honorees Gallery
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Archived recognitions of student merit and accomplishments
              </p>
            </div>

            {/* Year Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {years.map(yr => (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    selectedYear === yr
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {yr === 'All' ? 'All Years' : yr}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-64 bg-slate-200 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <Award className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">No honorees found for the selected period.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredStudents.map((st) => (
                <div
                  key={st.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-amber-400/60 hover:shadow-lg transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="w-14 h-14 rounded-full p-1 bg-amber-100 border border-amber-300 overflow-hidden shrink-0">
                        {st.studentPhotoBase64 ? (
                          <img
                            src={st.studentPhotoBase64}
                            alt={st.studentName}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-amber-700 font-bold font-serif">
                            {st.studentName.charAt(0)}
                          </div>
                        )}
                      </div>

                      <div className="text-right">
                        <span className="inline-block px-2.5 py-0.5 bg-amber-50 text-amber-800 text-[11px] font-bold rounded-full border border-amber-200">
                          {st.month}
                        </span>
                        {st.isFeatured && (
                          <span className="block text-[10px] text-amber-600 font-bold mt-1">
                            ★ Featured
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="font-serif font-bold text-lg text-slate-900 group-hover:text-amber-700 transition-colors">
                      {st.studentName}
                    </h3>
                    <p className="text-xs font-semibold text-sky-700 mt-0.5">
                      {st.program} • {st.rollNo}
                    </p>
                    <p className="text-xs text-slate-400 mb-3">
                      Batch: {st.batch}
                    </p>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      "{st.achievement}"
                    </p>
                  </div>

                  {st.quote && (
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-500 italic">
                      <Quote className="w-3 h-3 text-amber-500 shrink-0" />
                      <span className="truncate">"{st.quote}"</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
