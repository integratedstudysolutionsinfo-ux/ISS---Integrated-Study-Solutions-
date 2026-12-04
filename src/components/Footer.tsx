import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { AcademySettings } from '../types';
import { DEFAULT_ACADEMY_SETTINGS, normalizeAcademySettings } from '../services/db';
import { Phone, Mail, MapPin, Facebook, Instagram, MessageSquare, ArrowRight } from 'lucide-react';

export default function Footer() {
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      getDoc(doc(db, 'settings', 'academy')),
      getDoc(doc(db, 'settings', 'main'))
    ]).then(([academyResult, mainResult]) => {
      if (cancelled) return;

      let academySettings: Partial<AcademySettings> = {};
      let mainSettings: Partial<AcademySettings> = {};

      if (academyResult.status === 'fulfilled' && academyResult.value.exists()) {
        academySettings = academyResult.value.data() as AcademySettings;
      } else if (academyResult.status === 'rejected') {
        console.warn('Footer academy settings fetch notice:', academyResult.reason);
      }

      if (mainResult.status === 'fulfilled' && mainResult.value.exists()) {
        mainSettings = mainResult.value.data() as AcademySettings;
      } else if (mainResult.status === 'rejected') {
        console.warn('Footer main settings fetch notice:', mainResult.reason);
      }

      setSettings(normalizeAcademySettings({ ...mainSettings, ...academySettings }));
    });

    return () => { cancelled = true; };
  }, []);

  const whatsappUrl = settings.whatsapp 
    ? `https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`
    : `https://wa.me/923005020980`;

  return (
    <footer className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800 font-['Poppins',sans-serif]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
        
        {/* Col 1: Brand & Tagline */}
        <div className="space-y-4">
          <div className="flex flex-col items-start">
            <Link to="/" className="inline-block">
              <img 
                src="/isslogo.jpg" 
                alt="Integrated Study Solutions Logo" 
                className="w-full max-w-[180px] md:max-w-[220px] h-auto object-contain mb-4 rounded-md" 
              />
            </Link>
            <h3 className="text-xl md:text-2xl font-serif font-bold text-white tracking-wide mb-1">
              Integrated Study Solutions
            </h3>
            <p className="text-xs md:text-sm font-medium text-amber-400 italic tracking-[0.2em] uppercase">
              Fides, Veritas, Ingenium
            </p>
          </div>

          <p className="text-sm text-slate-400 leading-relaxed">
            Integrated Study Solutions provides elite preparation for Cadet Colleges, Public Service Commission, MDCAT, academic tuition, and international languages with uncompromised academic rigor and moral integrity.
          </p>
          <div className="flex items-center gap-3 pt-2">
            {settings.facebook && (
              <a href={settings.facebook} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer">
                <Facebook className="w-4 h-4" />
              </a>
            )}
            {settings.instagram && (
              <a href={settings.instagram} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 hover:bg-pink-600 hover:text-white transition-colors cursor-pointer">
                <Instagram className="w-4 h-4" />
              </a>
            )}
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer">
              <MessageSquare className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Col 2: Quick Links */}
        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-3">
            Quick Links
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/about" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> About Us</Link></li>
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> All Programs</Link></li>
            <li><Link to="/academic-calendar" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> Academic Calendar</Link></li>
            <li><Link to="/events" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> Upcoming Events &amp; Passes</Link></li>
            <li><Link to="/faculty" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> Faculty Directory</Link></li>
            <li><Link to="/results" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> Hall of Fame</Link></li>
            <li><Link to="/gallery" className="hover:text-amber-400 transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-500" /> Campus Gallery</Link></li>
            <li><Link to="/verify" className="hover:text-amber-400 text-amber-300 font-semibold transition-colors flex items-center gap-1.5"><ArrowRight className="w-3.5 h-3.5 text-amber-400" /> Verify Certificate / ID</Link></li>
          </ul>
        </div>

        {/* Col 3: Popular Programs */}
        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-3">
            Featured Disciplines
          </h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors">Cadet College Entry Prep</Link></li>
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors">Public Service Commission Coaching</Link></li>
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors">MDCAT Medical Prep</Link></li>
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors">IELTS &amp; TOEFL Mastery</Link></li>
            <li><Link to="/courses" className="hover:text-amber-400 transition-colors">School &amp; College Tuition</Link></li>
          </ul>
        </div>

        {/* Col 4: Dynamic Contact Information */}
        <div>
          <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4 border-l-2 border-amber-500 pl-3">
            Campus Contact
          </h4>
          <ul className="space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-amber-400 shrink-0" />
              <span>{settings.phone}</span>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="break-all">{settings.email}</span>
            </li>
          </ul>
        </div>

      </div>

      {/* Newsletter Subscription Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-12 border-t border-slate-800/80 pt-10">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center lg:text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Stay Ahead in Academics</span>
            <h3 className="text-xl sm:text-2xl font-bold text-white">Subscribe to Our Monthly Newsletter</h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl">
              Receive our official monthly PDF digest with high-yield exam insights, scholarship announcements, and syllabus updates.
            </p>
          </div>
          <div className="w-full lg:max-w-md">
            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const input = form.elements.namedItem('footerEmail') as HTMLInputElement;
                const emailVal = (input?.value || '').trim().toLowerCase();
                if (!emailVal || !emailVal.includes('@')) return;
                const btn = form.querySelector('button');
                if (btn) btn.disabled = true;
                try {
                  try {
                    const { setDoc, doc } = await import('firebase/firestore');
                    await setDoc(doc(db, 'subscribers', emailVal), {
                      email: emailVal,
                      status: 'active',
                      subscribedAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString()
                    }, { merge: true });
                  } catch (e) {}

                  await fetch('/api/newsletter/subscribe', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailVal })
                  }).catch(() => {});

                  alert('Thank you for subscribing to Integrated Study Solutions Monthly Newsletter!');
                  form.reset();
                } catch (err) {
                  alert('Thank you for subscribing to our monthly updates!');
                  form.reset();
                } finally {
                  if (btn) btn.disabled = false;
                }
              }}
              className="flex flex-col sm:flex-row items-stretch gap-2"
            >
              <input
                type="email"
                name="footerEmail"
                placeholder="Enter your email"
                required
                className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-400"
              />
              <button
                type="submit"
                className="px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0 shadow-sm"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 border-t border-amber-500/20 flex flex-col sm:flex-row items-center justify-between text-[11px] sm:text-xs text-slate-500 gap-3 text-center sm:text-left">
        <div>
          © {new Date().getFullYear()} ISS - Integrated Study Solutions. All rights reserved.
        </div>
        <div className="leading-normal">
          Designed and built with <span className="text-rose-500">❤️</span> by <span className="text-amber-400 font-semibold whitespace-nowrap">Dr Muhammad Yaseen Shahid</span>
        </div>
      </div>
    </footer>
  );
}
