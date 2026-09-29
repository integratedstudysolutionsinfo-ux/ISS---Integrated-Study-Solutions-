import SectionHeading from '../components/SectionHeading';
import { GraduationCap, ShieldCheck, Target, Award, CheckCircle2 } from 'lucide-react';

export default function AboutUs() {
  return (
    <div className="space-y-20 pb-20">
      
      {/* Header */}
      <section className="bg-blue-900 text-white py-16 text-center">
        <div className="max-w-4xl mx-auto px-4">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-800 text-amber-400 px-3 py-1 rounded-full mb-3 inline-block">
            About ISS Academy
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">
            Integrated Study Solutions
          </h1>
          <p className="text-lg text-blue-200 italic">
            Tagline: Fides, Veritas, Ingenium (Faith, Truth, Intellect)
          </p>
        </div>
      </section>

      {/* History & Mission */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <span className="text-xs font-bold uppercase text-amber-600 bg-amber-50 px-3 py-1 rounded-full">
            Our Foundation & History
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Building Leaders, Scholars, and Officers Since 2011
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Founded by a collective of veteran educators, retired armed forces psychologists, and university professors in Rawalpindi/Islamabad, <strong className="text-slate-900">Integrated Study Solutions (ISS)</strong> was established with a singular vision: to bridge the gap between ordinary tutoring and elite competitive exam success.
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Whether preparing young minds for Cadet College entry tests (Hasan Abdal, Petaro, Razmak), clearing the stringent ISSB officer assessment, mastering MDCAT, or achieving Band 8+ in IELTS, our methodology revolves around moral grounding (Fides), uncompromised academic truth (Veritas), and rigorous mental sharpness (Ingenium).
          </p>
          
          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-2xl font-bold text-blue-900 mb-1">3,500+</div>
              <div className="text-xs text-slate-500">Students Coached</div>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <div className="text-2xl font-bold text-blue-900 mb-1">100+</div>
              <div className="text-xs text-slate-500">Cadet College Selections</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
            <img 
              src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800" 
              alt="ISS Campus Lecture Hall" 
              className="w-full h-[450px] object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute -bottom-6 -left-6 bg-amber-500 text-slate-900 p-6 rounded-2xl shadow-xl max-w-xs hidden sm:block">
            <div className="font-extrabold text-lg mb-1">Fides, Veritas, Ingenium</div>
            <p className="text-xs font-medium">The permanent motto guiding our mentors and students daily.</p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-blue-50 py-20 border-y border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-2 gap-12">
          
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center">
              <Target className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Our Mission</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To provide transformative educational preparation that equips students with exceptional academic knowledge, ethical resilience, psychological fortitude, and competitive readiness to excel in national and international examinations.
            </p>
            <ul className="space-y-2 pt-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Individual student progress monitoring</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Veteran-led interview & leadership grooming</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Computer-based testing simulation</li>
            </ul>
          </div>

          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900">Our Vision</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              To be recognized across Pakistan and globally as the benchmark institution for elite test preparation and holistic academic tuition, celebrated for uncompromising integrity and record-breaking selections.
            </p>
            <ul className="space-y-2 pt-2 text-sm text-slate-700">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-500" /> Expanding hybrid learning platforms</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-500" /> Comprehensive scholarship programs for talented youth</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-500" /> Complete transparency and parent engagement</li>
            </ul>
          </div>

        </div>
      </section>

      {/* Facilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <SectionHeading title="Campus Facilities & Environment" subtitle="Designed for Focused Learning" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h4 className="text-lg font-bold text-slate-900">Smart Lecture Halls</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Air-conditioned lecture rooms equipped with multimedia projectors, smart boards, and comfortable seating optimized for interactive learning.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h4 className="text-lg font-bold text-slate-900">ISSB Obstacle Course</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Dedicated outdoor training arena replicating actual GTO task obstacles, command tasks, and physical agility testing grounds.
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h4 className="text-lg font-bold text-slate-900">Computer Testing Lab</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Modern computer workstations for MDCAT, IELTS, and computer-based intelligence test simulations under strict exam conditions.
            </p>
          </div>
        </div>
      </section>

    </div>
  );
}
