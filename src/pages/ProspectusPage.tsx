import React, { useEffect, useState } from 'react';
import { 
  Download, 
  FileText, 
  BookOpen, 
  Sparkles, 
  CheckCircle2, 
  Calendar, 
  ArrowRight, 
  ExternalLink 
} from 'lucide-react';
import { ProspectusVersion } from '../types';
import { getProspectuses, seedInitialProspectus } from '../services/prospectusService';

export default function ProspectusPage() {
  const [prospectuses, setProspectuses] = useState<ProspectusVersion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const list = await getProspectuses();
        setProspectuses(list);
      } catch (err) {
        console.warn('Prospectuses fetch notice:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const currentProspectus = prospectuses.find(p => p.isCurrent) || prospectuses[0];
  const archives = prospectuses.filter(p => p.id !== currentProspectus?.id);

  const downloadFile = (pdfUrl: string, title: string) => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Poppins',sans-serif]">
      
      {/* Hero Header */}
      <section className="relative py-20 bg-gradient-to-b from-[#0a0e1a] via-[#0f172a] to-[#0a0e1a] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold uppercase tracking-wider mb-4">
            <BookOpen className="w-4 h-4 text-sky-400" />
            <span>Academic Guidelines & Admissions</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif font-bold text-white tracking-tight mb-4">
            Download Our Prospectus
          </h1>

          <p className="max-w-2xl mx-auto text-slate-300 text-sm sm:text-base leading-relaxed">
            Explore comprehensive course syllabi, fee structures, physical training routines, faculty biographies, and our proven methodology for Cadet College & Public Service Commission success.
          </p>
        </div>
      </section>

      {/* Featured Current Prospectus */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 -mt-8 relative z-20">
        {loading ? (
          <div className="bg-white rounded-3xl p-8 shadow-xl border border-slate-200 h-80 animate-pulse" />
        ) : currentProspectus ? (
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-200/90 relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-sky-600 text-white font-bold text-xs uppercase tracking-wider px-4 py-1.5 rounded-bl-2xl shadow-sm flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Current Official Edition</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center mt-2">
              
              {/* Cover Preview */}
              <div className="md:col-span-5 flex justify-center">
                <div className="relative group w-full max-w-[280px] aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900">
                  {currentProspectus.coverImageBase64 ? (
                    <img
                      src={currentProspectus.coverImageBase64}
                      alt={currentProspectus.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-sky-950 text-white p-6 text-center">
                      <BookOpen className="w-16 h-16 text-amber-400 mb-3" />
                      <div className="font-serif font-bold text-lg">{currentProspectus.title}</div>
                      <div className="text-xs text-sky-400 mt-2">Academic Year {currentProspectus.year}</div>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4">
                    <span className="text-white text-xs font-bold bg-sky-500/80 backdrop-blur-xs px-2.5 py-1 rounded-lg">
                      Session {currentProspectus.year}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description & Action */}
              <div className="md:col-span-7 space-y-5">
                <div>
                  <span className="text-xs font-bold text-sky-600 tracking-wider uppercase">
                    Official Publication • Session {currentProspectus.year}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 mt-1">
                    {currentProspectus.title}
                  </h2>
                </div>

                <p className="text-slate-600 text-sm leading-relaxed">
                  {currentProspectus.description}
                </p>

                <div className="space-y-2 text-xs text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Cadet College, Public Service Commission, MDCAT, & Matric/FSc Course Maps</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Hostel accommodation guidelines, discipline code, and daily schedule</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Scholarship eligibility thresholds and fee concession charts</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-4">
                  <button
                    type="button"
                    onClick={() => downloadFile(currentProspectus.pdfUrl, currentProspectus.title)}
                    className="w-full sm:w-auto px-7 py-3.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-sky-600/20 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF Prospectus</span>
                  </button>

                  <a
                    href="/apply"
                    className="w-full sm:w-auto px-7 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-md inline-flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Online Admission</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>

            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">Prospectus will be uploaded shortly for the new session.</p>
          </div>
        )}
      </section>

      {/* Archives Section */}
      {archives.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-6">
          <div className="border-b border-slate-200 pb-3">
            <h3 className="text-xl font-serif font-bold text-slate-900">
              Previous Prospectus Editions & Archives
            </h3>
            <p className="text-xs text-slate-500">
              Access previous years' historical curriculum blueprints and entrance trends.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {archives.map(item => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-slate-300 transition-all flex items-center justify-between gap-4 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 truncate">{item.title}</h4>
                    <span className="text-xs text-slate-500">Session {item.year}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => downloadFile(item.pdfUrl, item.title)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
