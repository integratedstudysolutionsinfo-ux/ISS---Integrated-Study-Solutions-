import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { AcademySettings } from '../types';
import { DEFAULT_ACADEMY_SETTINGS, normalizeAcademySettings } from '../services/db';
import ContactForm from '../components/ContactForm';
import ReviewSubmissionModal from '../components/ReviewSubmissionModal';
import { MapPin, Phone, Mail, Clock, MessageSquare, Sparkles, MessageSquarePlus } from 'lucide-react';

export default function Contact() {
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'main'), 
      (snap) => {
        if (snap.exists()) {
          setSettings(normalizeAcademySettings(snap.data() as AcademySettings));
        }
      },
      (err) => {
        console.warn("Contact settings listener notice:", err);
      }
    );

    return () => unsub();
  }, []);

  const whatsappUrl = settings.whatsapp 
    ? `https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`
    : `https://wa.me/923005020980`;

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Get In Touch</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Contact ISS Academy
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            We are here to answer all your queries regarding admissions, coaching programs, and campus visits.
          </p>
        </div>
      </section>

      {/* Main Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Left Col: Dynamic Contact Info */}
        <div className="lg:col-span-5 space-y-8">
          
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 space-y-6">
            <h3 className="text-2xl font-bold text-slate-900">Campus Information</h3>
            
            <ul className="space-y-6 text-sm text-slate-700">
              <li className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                  <MapPin className="w-6 h-6 text-blue-900" />
                </div>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-1">Campus Address</strong>
                  <span className="text-slate-600 leading-relaxed">{settings.address}</span>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                  <Phone className="w-6 h-6 text-blue-900" />
                </div>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-1">Phone &amp; Hotline</strong>
                  <span className="text-slate-600">{settings.phone}</span>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                  <Mail className="w-6 h-6 text-blue-900" />
                </div>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-1">Email Address</strong>
                  <span className="text-slate-600 break-all">{settings.email}</span>
                </div>
              </li>

              <li className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-900 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-blue-900" />
                </div>
                <div>
                  <strong className="block text-slate-900 font-semibold mb-1">Office Hours</strong>
                  <span className="text-slate-600">Monday to Saturday: 08:00 AM – 08:00 PM</span>
                </div>
              </li>
            </ul>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <a 
                href={whatsappUrl} 
                target="_blank" 
                rel="noreferrer"
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                <MessageSquare className="w-5 h-5" /> Chat via WhatsApp Instantly
              </a>

              <button
                onClick={() => setIsReviewModalOpen(true)}
                className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
              >
                <MessageSquarePlus className="w-5 h-5" /> Write a Student Review
              </button>
            </div>
          </div>

        </div>

        {/* Right Col: Contact Form */}
        <div className="lg:col-span-7">
          <ContactForm />
        </div>

      </section>

      <ReviewSubmissionModal 
        isOpen={isReviewModalOpen} 
        onClose={() => setIsReviewModalOpen(false)} 
      />

    </div>
  );
}
