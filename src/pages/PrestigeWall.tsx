import React, { useEffect, useState } from 'react';
import { fetchPrestigeWallEntries, PrestigeWallEntry } from '../services/networkService';
import { Award, Compass, Globe, Sparkles, BookOpen, Shield, GraduationCap, ChevronRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrestigeWall() {
  const [entries, setEntries] = useState<PrestigeWallEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWall() {
      try {
        const data = await fetchPrestigeWallEntries();
        setEntries(data);
      } catch (err) {
        console.error("Error loading prestige wall:", err);
      } finally {
        setLoading(false);
      }
    }
    loadWall();
  }, []);

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900 font-['Poppins',sans-serif]">
      
      {/* 2.1 Hero Section: A Homage to Excellence */}
      <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-32 bg-gradient-to-b from-[#f7f4ee] via-[#faf8f5] to-white border-b border-amber-200/40">
        
        {/* Subtle Decorative Golden Radiance */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-amber-400/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
          
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-50 border border-amber-300/80 text-amber-800 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-[11px] font-bold uppercase tracking-[0.25em]">A Homage to Excellence</span>
          </div>

          {/* Title flanked by subtle golden accent lines */}
          <div className="flex items-center justify-center gap-4 sm:gap-6">
            <span className="hidden sm:block w-16 md:w-24 h-[1px] bg-gradient-to-r from-transparent via-amber-400 to-amber-500" />
            <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
              The Institutions That Inspire Us
            </h1>
            <span className="hidden sm:block w-16 md:w-24 h-[1px] bg-gradient-to-l from-transparent via-amber-400 to-amber-500" />
          </div>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-slate-600 font-serif italic max-w-2xl mx-auto leading-relaxed">
            "We stand on the shoulders of those who came before us. Their standards set the bar we strive for every single day."
          </p>

          <div className="pt-2 flex items-center justify-center gap-6 text-xs text-slate-500 font-medium tracking-wide">
            <span className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-600" /> Rigorous Standards
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-amber-600" /> Global Pedagogy
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span className="flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-amber-600" /> Scholarly Truth
            </span>
          </div>

        </div>
      </section>

      {/* 2.3 The Inspiration Marquee (Slow, dignified horizontal scroll) */}
      <section className="bg-white py-6 border-b border-amber-200/30 overflow-hidden relative">
        <div className="max-w-7xl mx-auto px-4 mb-3 text-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-serif">
            Honored Historic Seats of Global Pedagogy
          </span>
        </div>

        {/* Marquee Container with pause-on-hover */}
        <div className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="flex w-max items-center gap-12 sm:gap-16 py-2 animate-[marquee_45s_linear_infinite] hover:[animation-play-state:paused]">
            {[...entries, ...entries].map((inst, idx) => (
              <div key={`${inst.institutionName}-${idx}`} className="flex flex-col items-center group cursor-pointer flex-shrink-0">
                <div className="h-10 md:h-12 w-28 md:w-32 flex items-center justify-center">
                  {inst.institutionLogoBase64 ? (
                    <img 
                      src={inst.institutionLogoBase64} 
                      alt={inst.institutionName} 
                      className="max-h-10 md:max-h-12 max-w-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-300 opacity-70 group-hover:opacity-100" 
                    />
                  ) : (
                    <span className="font-serif text-xs font-bold text-slate-500">{inst.institutionName}</span>
                  )}
                </div>
                <div className="w-8 h-[2px] bg-transparent group-hover:bg-amber-400 transition-colors mt-1.5" />
                <span className="text-[10px] text-slate-400 group-hover:text-slate-700 font-serif transition-colors mt-1 whitespace-nowrap">
                  {inst.institutionName}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2.2 The Homage Wall (Main Museum-Quality Grid) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
        
        <div className="text-center space-y-2 mb-16">
          <h2 className="font-serif text-2xl sm:text-4xl font-bold text-slate-900">
            The Roll of Honored Institutions
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-serif max-w-md mx-auto">
            Each crest represents generations of scholastic virtue, moral fortitude, and scientific breakthroughs.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-80 bg-white rounded-2xl border-2 border-amber-200/30 animate-pulse p-8 flex flex-col items-center justify-center space-y-4">
                <div className="w-20 h-20 bg-slate-100 rounded-full" />
                <div className="w-3/4 h-5 bg-slate-100 rounded-md" />
                <div className="w-1/2 h-3 bg-slate-100 rounded-md" />
                <div className="w-full h-12 bg-slate-100 rounded-md" />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-amber-200/40 p-12 max-w-xl mx-auto shadow-xs">
            <Compass className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h3 className="font-serif text-xl font-bold text-slate-800">The Wall of Homage is being prepared.</h3>
            <p className="text-xs text-slate-500 mt-2 font-serif">Entries honoring our inspirational institutions will appear here momentarily.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {entries.map(item => (
              <div 
                key={item.id || item.institutionName}
                className="group relative bg-[#fdfcfb] rounded-2xl border-2 border-amber-400/40 p-8 shadow-xs transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_0_40px_rgba(245,158,11,0.28)] hover:border-amber-400 flex flex-col items-center text-center justify-between min-h-[380px]"
              >
                
                {/* Top: University Crest / Logo */}
                <div className="space-y-4 w-full flex flex-col items-center">
                  <div className="w-24 h-24 rounded-xl bg-white p-3 border border-amber-100 shadow-2xs flex items-center justify-center">
                    {item.institutionLogoBase64 ? (
                      <img 
                        src={item.institutionLogoBase64} 
                        alt={item.institutionName} 
                        className="max-h-full max-w-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-500 transform group-hover:scale-105" 
                      />
                    ) : (
                      <GraduationCap className="w-10 h-10 text-amber-600" />
                    )}
                  </div>

                  {/* University Name & Country */}
                  <div>
                    <h3 className="font-serif text-xl font-bold text-slate-900 group-hover:text-amber-900 transition-colors">
                      {item.institutionName}
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest block mt-0.5">
                      {item.country}
                    </span>
                  </div>
                </div>

                {/* Center: Reverent Line */}
                <div className="my-6 px-2">
                  <p className="font-serif italic text-sm text-slate-700 leading-relaxed">
                    "{item.inspiredLine}"
                  </p>
                </div>

                {/* Bottom: "Inspired by" Ribbon */}
                <div>
                  <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-300 text-amber-800 px-3.5 py-1 rounded-full text-xs font-semibold shadow-2xs">
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    <span>Inspired by Excellence</span>
                  </span>
                </div>

              </div>
            ))}
          </div>
        )}

      </section>

      {/* 2.4 The Vow Section: The Emotional Heart of the Page */}
      <section className="bg-gradient-to-b from-white via-[#fcfaf6] to-[#f6f2ea] py-24 md:py-32 border-t border-amber-200/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          
          <div className="w-12 h-12 rounded-full bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center mx-auto shadow-xs">
            <Award className="w-6 h-6 text-amber-700" />
          </div>

          <div className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] text-amber-700">
              Our Institutional Vow
            </h2>
            <div className="font-serif italic text-2xl sm:text-4xl text-slate-900 leading-snug space-y-2">
              <p>We do not claim to be them.</p>
              <p className="text-amber-800 font-semibold">We claim to learn from them.</p>
              <p>Their legacy is our responsibility.</p>
            </div>
          </div>

          <div className="w-24 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto" />

          <p className="text-xs sm:text-sm text-slate-600 font-serif max-w-xl mx-auto leading-relaxed">
            Integrated Study Solutions is dedicated to instilling this sacred reverence for mastery, truth, and relentless self-improvement in every cadet and scholar who enters our hall.
          </p>

          <div className="pt-4">
            <Link 
              to="/admissions" 
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-colors"
            >
              <span>Begin Your Scholastic Journey</span>
              <ChevronRight className="w-4 h-4 text-amber-400" />
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
}
