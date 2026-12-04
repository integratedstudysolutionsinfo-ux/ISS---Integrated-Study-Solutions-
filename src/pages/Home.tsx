import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, doc, query, limit, getCountFromServer } from 'firebase/firestore';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Course, FacultyMember, TopperResult, Announcement, AcademySettings, CoachingProgram } from '../types';
import CourseCard from '../components/CourseCard';
import FacultyCard from '../components/FacultyCard';
import TopperCard from '../components/TopperCard';
import SectionHeading from '../components/SectionHeading';
import TestimonialsCarousel from '../components/TestimonialsCarousel';
import FaqSection from '../components/FaqSection';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import StudentOfMonthCard from '../components/StudentOfMonthCard';
import { DEFAULT_ACADEMY_SETTINGS, normalizeAcademySettings } from '../services/db';
import { 
  GraduationCap, Award, Users, BookOpen, CheckCircle, 
  ArrowRight, Sparkles, Phone, MapPin, ShieldCheck, Zap, Download
} from 'lucide-react';
import UniversalTrustVerifier from '../components/public/UniversalTrustVerifier';

const HIGHLIGHT_PROGRAMS = [
  "Cadet College Entry Test Prep",
  "Public Service Commission Guidance",
  "MDCAT & NUMS Medical Coaching",
  "IELTS / PTE Language Mastery",
  "Class 9-12 Board Exam Distinction"
];

const MANTRAS = [
  { word: "Fides", sentence: "Fides est fundamentum omnium virtutum", isLatin: true },
  { word: "Veritas", sentence: "Veritas vos liberabit", isLatin: true },
  { word: "Ingenium", sentence: "Ingenium sine labore nihil est", isLatin: true },
  { word: "Faith & Integrity", sentence: "Integrity is the foundation of all achievement", isLatin: false },
  { word: "Truth", sentence: "Truth illuminates the path to wisdom", isLatin: false },
  { word: "Genius", sentence: "Genius is born from relentless curiosity", isLatin: false },
];

export default function Home() {
  const { currentUser } = useAuth();
  const applyUrl = currentUser ? '/apply' : '/signup?intent=admission&redirect=/apply';
  const scholarshipUrl = currentUser ? '/scholarships' : '/signup?intent=scholarship&redirect=/scholarships';
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [results, setResults] = useState<TopperResult[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [settings, setSettings] = useState<AcademySettings>(DEFAULT_ACADEMY_SETTINGS);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [activeProgramIndex, setActiveProgramIndex] = useState(0);
  const [mantraIndex, setMantraIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  // Cycle program highlights for dynamic hero banner
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveProgramIndex((prev) => (prev + 1) % HIGHLIGHT_PROGRAMS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  // Cycle philosophical mantras infinitely every 3500ms
  useEffect(() => {
    const timer = setInterval(() => {
      setMantraIndex((prev) => (prev + 1) % MANTRAS.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Public homepage only needs a small preview; do not stream entire collections.
    let unsubLegacyCourses = () => {};
    let unsubLegacyToppers = () => {};

    // 1. Subscribe to a bounded program preview.
    const unsubPrograms = onSnapshot(
      query(collection(db, 'programs'), limit(30)), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => {
            const data = d.data() as CoachingProgram;
            return {
              id: d.id,
              title: data.title,
              slug: data.slug || d.id,
              category: data.categoryName || 'Coaching Program',
              description: data.description,
              duration: data.duration,
              fee: data.totalFee,
              paymentFrequency: data.paymentFrequency || 'total-course',
              instructor: (data.facultyNames && data.facultyNames.length > 0) ? data.facultyNames.join(', ') : 'Faculty Mentors',
              features: data.features || [],
              syllabus: data.syllabus || [],
              featured: data.isFeatured || false,
              image: data.imageUrl || 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=800'
            } as Course;
          });
          setCourses(list);
        } else {
          // Check legacy courses
          unsubLegacyCourses = onSnapshot(
            query(collection(db, 'courses'), limit(30)), 
            (cSnap) => {
              setCourses(cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course)));
            },
            (err) => {
              console.warn("Legacy courses listener notice:", err);
            }
          );
        }
        setLoading(false);
      },
      (err) => {
        console.warn("Programs listener notice:", err);
        setLoading(false);
      }
    );

    // 2. Only four faculty cards are displayed on this page.
    const unsubFaculty = onSnapshot(
      query(collection(db, 'faculty'), limit(4)), 
      (snap) => {
        setFaculty(snap.docs.map(d => ({ id: d.id, ...d.data() } as FacultyMember)));
      },
      (err) => {
        console.warn("Faculty listener notice:", err);
      }
    );

    // 3. Bound result preview; the homepage displays four cards.
    const unsubResults = onSnapshot(
      query(collection(db, 'results'), limit(25)), 
      (snap) => {
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
        const toppers = all.filter((r: any) => r.isTopper || r.rank || r.exam || r.successStory);
        if (toppers.length > 0) {
          setResults(toppers.map(t => ({
            id: t.id,
            studentName: t.studentName || 'Student',
            exam: t.exam || t.course || 'Academy Examination',
            year: t.year || '2026',
            marks: t.marks || (t.obtainedMarks ? `${t.obtainedMarks} Marks` : 'Distinction'),
            rank: t.rank || 'Position Holder',
            photoUrl: t.photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600',
            successStory: t.successStory || t.quote || t.testimonial || ''
          })));
        } else {
          unsubLegacyToppers = onSnapshot(
            query(collection(db, 'toppers'), limit(4)), 
            (tSnap) => {
              setResults(tSnap.docs.map(d => ({ id: d.id, ...d.data() } as TopperResult)));
            },
            (err) => {
              console.warn("Toppers listener notice:", err);
            }
          );
        }
      },
      (err) => {
        console.warn("Results listener notice:", err);
      }
    );

    // 4. The homepage shows only the latest announcement.
    const unsubAnnouncements = onSnapshot(
      query(collection(db, 'announcements'), limit(1)), 
      (snap) => {
        setAnnouncements(snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement)));
      },
      (err) => {
        console.warn("Announcements listener notice:", err);
      }
    );

    // 5. Subscribe to Settings
    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'main'), 
      (snap) => {
        if (snap.exists()) {
          setSettings(normalizeAcademySettings(snap.data() as AcademySettings));
        }
      },
      (err) => {
        console.warn("Settings listener notice:", err);
      }
    );

    // 6. Use a count aggregation for signed-in visitors; never download every student record.
    if (currentUser?.uid) {
      getCountFromServer(collection(db, 'students'))
        .then((snap) => setStudentCount(snap.data().count))
        .catch((err) => console.warn("Students count notice:", err));
    }

    return () => {
      unsubPrograms();
      unsubFaculty();
      unsubResults();
      unsubAnnouncements();
      unsubSettings();
      unsubLegacyCourses();
      unsubLegacyToppers();
    };
  }, [currentUser?.uid]);

  const featuredCourses = courses.filter(c => c.featured).slice(0, 4);
  const displayCourses = featuredCourses.length > 0 ? featuredCourses : courses.slice(0, 4);

  // Framer Motion Animation Variants
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1
      }
    }
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 25 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" }
    }
  };

  const floatCardVariants: Variants = {
    hidden: { opacity: 0, scale: 0.92, y: 30 },
    visible: { 
      opacity: 1, 
      scale: 1, 
      y: 0,
      transition: { duration: 0.8, ease: "easeOut", delay: 0.3 }
    }
  };

  return (
    <div className="space-y-20 pb-20 font-['Poppins',sans-serif]">
      
      {/* Animated Hero Section */}
      <section className="relative bg-blue-950 text-white overflow-hidden pt-8 sm:pt-10 md:pt-12 pb-24 sm:pb-32">

        {/* Ambient Glowing Background Orbs */}
        <motion.div 
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.2, 0.35, 0.2],
            x: [0, 30, 0],
            y: [0, -20, 0]
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-32 -left-32 w-96 h-96 bg-amber-500/20 rounded-full blur-3xl pointer-events-none z-0"
        />
        <motion.div 
          animate={{
            scale: [1, 1.25, 1],
            opacity: [0.25, 0.4, 0.25],
            x: [0, -40, 0],
            y: [0, 30, 0]
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 right-0 w-[30rem] h-[30rem] bg-blue-600/20 rounded-full blur-3xl pointer-events-none z-0"
        />

        {/* Radial Mesh Overlay */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none z-0"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Main Content Column */}
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-7 space-y-6"
          >
            {/* Main Title & Motto */}
            <motion.div variants={itemVariants} className="space-y-3">
              <h1 className="text-4xl sm:text-6xl md:text-7xl font-['Bebas_Neue'] tracking-wider text-white leading-none drop-shadow-md">
                INTEGRATED STUDY SOLUTIONS
              </h1>
              
              <div className="flex items-center justify-center gap-4 sm:gap-6 text-center mt-3">
                <div 
                  className="h-2 w-16 sm:w-20 md:w-28 bg-amber-400 shrink-0" 
                  style={{ clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }}
                ></div>
                <span className="text-amber-400 font-andalusia font-['Andalusia_Script',_'Andalusia',_'Great_Vibes',_font-serif,_italic] tracking-widest text-2xl sm:text-3xl md:text-4xl lg:text-5xl drop-shadow-lg font-medium leading-normal">
                  Fides, Veritas, Ingenium
                </span>
                <div 
                  className="h-2 w-16 sm:w-20 md:w-28 bg-amber-400 shrink-0" 
                  style={{ clipPath: 'polygon(100% 0, 0 50%, 100% 100%)' }}
                ></div>
              </div>
            </motion.div>

            {/* Custom Keyframes style block for smooth horizontal fade-slide transition */}
            <style>{`
              @keyframes fadeSlideIn {
                0% {
                  opacity: 0;
                  transform: translateX(-4px);
                }
                100% {
                  opacity: 1;
                  transform: translateX(0);
                }
              }
              .animate-fade-slide-in {
                animation: fadeSlideIn 600ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
                will-change: transform, opacity;
              }
            `}</style>

            {/* Animated Philosophical Mantra Pill (Core Values Cycle) - Single-line Horizontal Centered Pill */}
            <div className="flex justify-center w-full">
              <motion.div 
                variants={itemVariants} 
                className="inline-flex flex-wrap md:flex-nowrap items-center justify-center px-5 py-3 rounded-2xl md:rounded-full bg-blue-900/40 border border-blue-700/50 backdrop-blur-sm max-w-full text-center shadow-lg"
              >
                <div key={mantraIndex} className="animate-fade-slide-in flex flex-wrap md:flex-nowrap items-center justify-center gap-2 md:gap-3 text-center min-w-0">
                  <span className="text-base md:text-lg font-serif italic text-amber-400 font-semibold tracking-wide shrink-0">
                    {MANTRAS[mantraIndex].word}
                  </span>

                  <span className="text-slate-500 hidden md:inline text-base shrink-0">—</span>

                  <span className="text-sm md:text-base text-slate-200 italic tracking-wide text-center">
                    {MANTRAS[mantraIndex].sentence}
                  </span>
                </div>
              </motion.div>
            </div>

            {/* Description */}
            <motion.p variants={itemVariants} className="text-base sm:text-lg text-blue-100 max-w-2xl leading-relaxed">
              Peshawar and Charsadda’s premier coaching academy for Cadet College Entry Tests, Public Service Commission Guidance, MDCAT, School & College Tuition, and International Language Tests (IELTS, TOEFL, PTE).
            </motion.p>

            {/* Call to Action Buttons */}
            <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-4 pt-2">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link 
                  to="/apply" 
                  className="bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-bold px-8 py-4 rounded-2xl shadow-xl hover:shadow-2xl transition-all flex items-center gap-2.5 text-base cursor-pointer group"
                >
                  Apply Online Now 
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link 
                  to="/courses" 
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-4 rounded-2xl transition-all text-base backdrop-blur-md flex items-center gap-2 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  Explore Programs
                </Link>
              </motion.div>

              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link 
                  to="/prospectus" 
                  className="bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-200 font-semibold px-6 py-4 rounded-2xl transition-all text-base backdrop-blur-md flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-sky-400" />
                  Download Prospectus
                </Link>
              </motion.div>
            </motion.div>

            {/* Quick Trust Checkmarks */}
            <motion.div variants={itemVariants} className="grid grid-cols-3 gap-4 pt-6 border-t border-blue-800/60 text-xs sm:text-sm text-blue-200">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>100% Success Focus</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Distinguished Faculty</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Rigorous Mock Tests</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Side Card Column */}
          <motion.div 
            variants={floatCardVariants}
            initial="hidden"
            animate="visible"
            className="lg:col-span-5"
          >
            <div className="bg-blue-950/80 border border-blue-400/20 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl relative group hover:border-amber-500/40 transition-colors">
              
              <div className="space-y-4">
                {/* Header row with Reserve Seat & Admissions Open pill badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Reserve Your Seat</span>
                  </div>

                  <div className="bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold text-xs px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-950 animate-pulse"></span>
                    <span>Admissions Open 2026</span>
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-white">Quick Admission Enquiry</h3>
                
                <p className="text-xs text-slate-300 leading-relaxed">
                  Join Cadet College, Public Service Commission, MDCAT, and Language prep batches. Submit your application online in under 2 minutes.
                </p>

                <div className="space-y-3 pt-2">
                  <Link 
                    to={applyUrl}
                    className="block w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-center shadow-md hover:shadow-lg transition-all text-sm cursor-pointer"
                  >
                    {currentUser ? 'Online Admission Form' : 'Online Admission Form (Sign Up)'}
                  </Link>
                  
                  <Link 
                    to="/contact"
                    className="block w-full py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl text-center transition-all border border-white/15 text-sm cursor-pointer"
                  >
                    Contact Campus Advisors
                  </Link>
                </div>

                <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-blue-200">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    {settings.phone}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    Peshawar / Charsadda
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

        </div>

        {/* Smooth Curved Bottom Arc Divider */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-10 pointer-events-none">
          <svg 
            className="relative block w-full h-12 sm:h-16 md:h-20 lg:h-24 text-white" 
            viewBox="0 0 1200 120" 
            preserveAspectRatio="none"
          >
            <path 
              d="M0,0 Q600,120 1200,0 L1200,120 L0,120 Z" 
              fill="currentColor"
            />
          </svg>
        </div>
      </section>

      {/* Dynamic Animated Stats Strip */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="max-w-7xl mx-auto px-4 sm:px-8 -mt-10 relative z-20"
      >
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 p-8">
          <div className="text-center p-4">
            <div className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-1">
              {studentCount > 0 ? `${studentCount}+` : '500+'}
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 uppercase">Enrolled Students</div>
          </div>
          <div className="text-center p-4">
            <div className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-1">
              {courses.length > 0 ? courses.length : '10+'}
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 uppercase">Academic Programs</div>
          </div>
          <div className="text-center p-4">
            <div className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-1">
              {faculty.length > 0 ? `${faculty.length}` : '15+'}
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 uppercase">Expert Mentors</div>
          </div>
          <div className="text-center p-4">
            <div className="text-3xl sm:text-4xl font-extrabold text-blue-900 mb-1">
              {results.length > 0 ? `${results.length}+` : '100%'}
            </div>
            <div className="text-xs sm:text-sm font-medium text-slate-500 uppercase">Hall of Fame Positions</div>
          </div>
        </div>
      </motion.section>

      {/* Student of the Month Featured Honor Card */}
      <StudentOfMonthCard />

      {/* Featured Coaching Programs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <SectionHeading 
          title="Featured Coaching Programs" 
          subtitle="Excellence in Test Prep & Tuition" 
        />
        
        {loading ? (
          <LoadingSpinner message="Loading live coaching programs..." />
        ) : displayCourses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No Programs Available Yet"
            description="Our academic administration is currently updating the course catalog for the upcoming semester."
            actionText="View All Programs"
            actionHref="/courses"
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {displayCourses.map(course => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>

            <div className="text-center mt-12">
              <Link 
                to="/courses" 
                className="inline-flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-semibold px-8 py-3.5 rounded-xl shadow-md transition-all cursor-pointer"
              >
                Browse All {courses.length} Programs <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* Why Choose Us */}
      <section className="bg-blue-50 py-20 border-y border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <SectionHeading 
            title="Why Choose ISS Academy?" 
            subtitle="The Pillars of Fides, Veritas, Ingenium" 
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center font-bold text-2xl shadow-md">
                01
              </div>
              <h3 className="text-xl font-bold text-slate-900">Fides (Faith & Integrity)</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                We instill absolute moral integrity, discipline, and ethical responsibility in every student, preparing them for officer ranks and honorable careers.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center font-bold text-2xl shadow-md">
                02
              </div>
              <h3 className="text-xl font-bold text-slate-900">Veritas (Uncompromised Truth)</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Transparent evaluation, honest counseling, and rigorous conceptual clarity rather than rote memorization. What we teach is verified by experts.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-900 text-amber-400 flex items-center justify-center font-bold text-2xl shadow-md">
                03
              </div>
              <h3 className="text-xl font-bold text-slate-900">Ingenium (Genius & Intellect)</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nurturing sharp problem-solving abilities, intelligence testing mastery, and critical thinking required to top competitive exams across Pakistan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Toppers / Results Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-12">
          <div>
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-blue-800 bg-blue-50 px-3 py-1 rounded-full mb-3">
              Hall of Fame
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Recent Toppers & Selections
            </h2>
          </div>
          <Link to="/results" className="mt-4 sm:mt-0 text-sm font-semibold text-blue-900 hover:text-blue-700 flex items-center gap-1 cursor-pointer">
            View All Results & Year Filters <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={Award}
            title="Distinction Records Loading"
            description="Our latest test series toppers and selections are being published by academy administrators."
            actionText="View Hall of Fame"
            actionHref="/results"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {results.slice(0, 4).map(topper => (
              <TopperCard key={topper.id} topper={topper} />
            ))}
          </div>
        )}
      </section>

      {/* Dynamic Faculty Preview */}
      <section className="bg-slate-100 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <SectionHeading 
            title="Our Distinguished Faculty" 
            subtitle="Learn From Veteran Mentors & Professors" 
          />

          {faculty.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Faculty Profiles Updating"
              description="Instructor profiles and military instructors are currently being cataloged."
              actionText="View Faculty Directory"
              actionHref="/faculty"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {faculty.slice(0, 4).map(fac => (
                <FacultyCard key={fac.id} faculty={fac} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Universal Trust & Credential Verification Hub */}
      <section className="bg-slate-50 py-20 border-t border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-8">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>ISS Global Integrity Network</span>
            </div>
            <h2 className="text-3xl font-serif font-black text-slate-900">
              Universal Document Verification Hub
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
              Verify official ISS Certificates, Student ID Cards, Examination Admit Cards, and Academic Results instantly. Scan the secure QR or input the serial ID below.
            </p>
          </div>

          <UniversalTrustVerifier />
        </div>
      </section>

      {/* Student Testimonials Carousel */}
      <TestimonialsCarousel />

      {/* Accordion FAQ Section */}
      <FaqSection />

      {/* Dynamic Announcements Banner */}
      {announcements.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="bg-gradient-to-r from-blue-900 to-blue-800 rounded-3xl p-8 sm:p-12 text-white shadow-xl flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <span className="text-xs font-bold bg-amber-500 text-slate-900 px-3 py-1 rounded uppercase">Latest Announcement</span>
              <h3 className="text-2xl sm:text-3xl font-bold">{announcements[0].title}</h3>
              <p className="text-sm text-blue-100 line-clamp-2">{announcements[0].content}</p>
            </div>
            <Link 
              to={`/announcements`}
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-8 py-4 rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
            >
              Read Announcements
            </Link>
          </div>
        </section>
      )}

    </div>
  );
}
