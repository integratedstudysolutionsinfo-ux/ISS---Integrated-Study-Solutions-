import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { DEFAULT_ACADEMY_SETTINGS, AcademySettings, seedAcademyAboutSettings } from '../services/adminService';
import { Target, ShieldCheck, History, Sparkles, Loader2, Award, Users, Building } from 'lucide-react';

const COLOR_MAP: { [key: string]: string } = {
  blue: 'bg-blue-600',
  amber: 'bg-amber-500',
  green: 'bg-emerald-600',
  red: 'bg-red-500',
  purple: 'bg-purple-600'
};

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
            ...data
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
  const hasMission = Boolean(settings.aboutMission?.trim());
  const hasVision = Boolean(settings.aboutVision?.trim());

  // History & Establishment values (with fallback to seeded defaults)
  const historyBadge = settings.history?.badge || DEFAULT_ACADEMY_SETTINGS.history?.badge || 'OUR HISTORY & ESTABLISHMENT';
  const historyHeading = settings.history?.heading || DEFAULT_ACADEMY_SETTINGS.history?.heading || 'Excellence Grounded in Dedication & Proven Pedagogy';
  const historyParagraph = settings.history?.paragraph || settings.aboutHistory || DEFAULT_ACADEMY_SETTINGS.history?.paragraph || '';
  const stat1Value = settings.history?.statCard1?.value || DEFAULT_ACADEMY_SETTINGS.history?.statCard1?.value || '3,500+';
  const stat1Label = settings.history?.statCard1?.label || DEFAULT_ACADEMY_SETTINGS.history?.statCard1?.label || 'Students Mentored';
  const stat2Value = settings.history?.statCard2?.value || DEFAULT_ACADEMY_SETTINGS.history?.statCard2?.value || 'Top 1%';
  const stat2Label = settings.history?.statCard2?.label || DEFAULT_ACADEMY_SETTINGS.history?.statCard2?.label || 'Selection Rate';
  const campusImageUrl = settings.history?.campusImageUrl || '';
  const campusCaptionTitle = settings.history?.campusCaptionTitle || DEFAULT_ACADEMY_SETTINGS.history?.campusCaptionTitle || '';
  const campusCaptionText = settings.history?.campusCaptionText || DEFAULT_ACADEMY_SETTINGS.history?.campusCaptionText || '';

  // Infrastructure values (with fallback to seeded defaults)
  const infraBadge = settings.infrastructure?.badge || DEFAULT_ACADEMY_SETTINGS.infrastructure?.badge || 'CAMPUS INFRASTRUCTURE';
  const infraHeading = settings.infrastructure?.heading || DEFAULT_ACADEMY_SETTINGS.infrastructure?.heading || 'Modern Facilities Built for Purpose';
  const infraItems = settings.infrastructure?.items || DEFAULT_ACADEMY_SETTINGS.infrastructure?.items || [];

  return (
    <div className="space-y-16 sm:space-y-20 pb-20 font-['Poppins',sans-serif]">
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-800/80 text-amber-400 border border-blue-700/60 px-3.5 py-1 rounded-full inline-block">
            About ISS Academy
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-extrabold tracking-tight text-white">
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
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-blue-900 bg-blue-50 px-3 py-1 rounded-full w-fit border border-blue-200">
            <History className="w-3.5 h-3.5 text-blue-900" />
            <span>{historyBadge}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold text-slate-900 tracking-tight leading-snug">
            {historyHeading}
          </h2>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
            {historyParagraph}
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-blue-900">{stat1Value}</div>
                <div className="text-xs text-slate-500 font-medium">{stat1Label}</div>
              </div>
            </div>

            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold shrink-0">
                <Award className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-bold text-slate-900">{stat2Value}</div>
                <div className="text-xs text-slate-500 font-medium">{stat2Label}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-slate-100 flex items-center justify-center min-h-[320px]">
            {campusImageUrl ? (
              <img 
                src={campusImageUrl} 
                alt="ISS Academy Campus" 
                className="w-full h-[400px] object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 p-8 space-y-3">
                <Building className="w-16 h-16 text-slate-300" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Campus Image Coming Soon</span>
              </div>
            )}
          </div>
          {(campusCaptionTitle || campusCaptionText) && (
            <div className="absolute -bottom-5 -right-5 bg-amber-500 text-slate-950 p-5 rounded-2xl shadow-lg max-w-xs hidden sm:block border-2 border-white">
              {campusCaptionTitle && <div className="font-extrabold text-sm mb-1 leading-snug">{campusCaptionTitle}</div>}
              {campusCaptionText && <p className="text-[11px] font-semibold text-slate-900 leading-snug">{campusCaptionText}</p>}
            </div>
          )}
        </div>
      </section>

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
            {infraBadge}
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
            {infraHeading}
          </h2>
        </div>

        {infraItems.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 border border-dashed border-slate-200 rounded-3xl text-sm font-semibold text-slate-500 max-w-md mx-auto">
            Facility details will be published soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {infraItems.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
                <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${COLOR_MAP[item.color] || 'bg-slate-400'}`}></span>
                  <span>{item.title}</span>
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
