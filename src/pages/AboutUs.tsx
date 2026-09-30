import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_ACADEMY_SETTINGS, AcademySettings, seedAcademyAboutSettings } from '../services/adminService';
import { Target, ShieldCheck, History, Sparkles, Loader2, Award, Users, BookOpen } from 'lucide-react';

export default function AboutUs() {
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Proactively ensure default about fields are in Firestore if not already seeded
    seedAcademyAboutSettings();

    // Listen in real-time to changes in settings/academy
    const unsub = onSnapshot(
      doc(db, 'settings', 'academy'),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setSettings(prev => ({
            ...prev,
            ...data,
            // Fall back to default settings if field is undefined in Firestore
            aboutIntro: data.aboutIntro !== undefined ? data.aboutIntro : DEFAULT_ACADEMY_SETTINGS.aboutIntro,
            aboutHistory: data.aboutHistory !== undefined ? data.aboutHistory : DEFAULT_ACADEMY_SETTINGS.aboutHistory,
            aboutMission: data.aboutMission !== undefined ? data.aboutMission : DEFAULT_ACADEMY_SETTINGS.aboutMission,
            aboutVision: data.aboutVision !== undefined ? data.aboutVision : DEFAULT_ACADEMY_SETTINGS.aboutVision,
          }));
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error listening to settings/academy:', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-10 h-10 text-amber-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading Academy Information...</p>
      </div>
    );
  }

  const hasIntro = Boolean(settings.aboutIntro?.trim());
  const hasHistory = Boolean(settings.aboutHistory?.trim());
  const hasMission = Boolean(settings.aboutMission?.trim());
  const hasVision = Boolean(settings.aboutVision?.trim());

  return (
    <div className="space-y-16 sm:space-y-20 pb-20 font-['Poppins',sans-serif]">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-800/80 text-amber-400 border border-blue-700/60 px-3.5 py-1 rounded-full inline-block">
            About ISS Academy
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-extrabold tracking-tight">
            {settings.name || 'Integrated Study Solutions'}
          </h1>
          {settings.tagline && (
            <p className="text-base sm:text-lg text-blue-200 italic font-medium">
              {settings.tagline}
            </p>
          )}
        </div>
      </section>

      {/* Dynamic Intro Section */}
      {hasIntro && (
        <section className="max-w-6xl mx-auto px-4 sm:px-8">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-7 h-7 text-amber-600" />
              </div>
              <div className="space-y-2 flex-1">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md">
                  Academy Overview
                </span>
                <p className="text-base sm:text-lg text-slate-800 leading-relaxed font-medium">
                  {settings.aboutIntro}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dynamic History & Establishment Section */}
      {hasHistory && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-blue-900 bg-blue-50 px-3 py-1 rounded-full w-fit border border-blue-200">
              <History className="w-3.5 h-3.5 text-blue-900" />
              <span>Our History &amp; Establishment</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-serif font-extrabold text-slate-900 tracking-tight leading-snug">
              Excellence Grounded in Dedication &amp; Proven Pedagogy
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
              {settings.aboutHistory}
            </p>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-blue-900">3,500+</div>
                  <div className="text-xs text-slate-500 font-medium">Students Mentored</div>
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold shrink-0">
                  <Award className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-bold text-slate-900">Top 1%</div>
                  <div className="text-xs text-slate-500 font-medium">Selection Rate</div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl overflow-hidden shadow-xl border-4 border-white">
              <img 
                src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800" 
                alt="ISS Academy Campus" 
                className="w-full h-[400px] object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            {settings.tagline && (
              <div className="absolute -bottom-5 -left-5 bg-amber-500 text-slate-950 p-5 rounded-2xl shadow-lg max-w-xs hidden sm:block border-2 border-white">
                <div className="font-extrabold text-sm mb-1">{settings.tagline}</div>
                <p className="text-[11px] font-semibold text-slate-900 leading-snug">
                  Guiding principles of academic rigor and character building.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Dynamic Mission & Vision Section */}
      {(hasMission || hasVision) && (
        <section className="bg-slate-50 py-16 sm:py-20 border-y border-slate-200">
          <div className={`max-w-7xl mx-auto px-4 sm:px-8 grid gap-8 ${
            hasMission && hasVision ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-4xl'
          }`}>
            {/* Mission Card */}
            {hasMission && (
              <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center shadow-md">
                    <Target className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded-md">
                      Core Purpose
                    </span>
                    <h3 className="text-2xl font-serif font-bold text-slate-900 mt-2">
                      Our Mission
                    </h3>
                  </div>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                    {settings.aboutMission}
                  </p>
                </div>
              </div>
            )}

            {/* Vision Card */}
            {hasVision && (
              <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-md">
                      Aspirations
                    </span>
                    <h3 className="text-2xl font-serif font-bold text-slate-900 mt-2">
                      Our Vision
                    </h3>
                  </div>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                    {settings.aboutVision}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Facilities Highlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-900 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Campus Infrastructure
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
            Modern Facilities Built for Purpose
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-900"></span>
              <span>Computer-Based Testing Lab</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Equipped with computerized testing terminals for MDCAT, Cadet College, and intelligence mock tests simulating official examination conditions.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
              <span>Air-Conditioned Lecture Theatres</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Smart interactive lecture rooms with audiovisual aids, comfortable ergonomic seating, and distraction-free academic focus.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
              <span>Personalized Doubt Counters</span>
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dedicated mentor consultation desks where students resolve complex problem-solving questions one-on-one with faculty.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
