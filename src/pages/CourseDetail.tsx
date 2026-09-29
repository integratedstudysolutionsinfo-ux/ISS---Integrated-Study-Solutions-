import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProgramBySlug, getBatchesByProgram } from '../services/programService';
import { getCourseBySlug, getFaculty } from '../services/db';
import { CoachingProgram, ProgramBatch, FacultyMember, Course } from '../types';
import { 
  Clock, BookOpen, UserCheck, CheckCircle2, 
  ArrowLeft, Calendar, ShieldCheck, Phone, Users, Sparkles, Loader2 
} from 'lucide-react';

export default function CourseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [program, setProgram] = useState<CoachingProgram | null>(null);
  const [legacyCourse, setLegacyCourse] = useState<Course | null>(null);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [facultyMembers, setFacultyMembers] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!slug) return;
      setLoading(true);

      try {
        const [prog, allFaculty] = await Promise.all([
          getProgramBySlug(slug),
          getFaculty()
        ]);

        if (prog) {
          setProgram(prog);
          // Load batches for this program
          const batchList = await getBatchesByProgram(prog.id);
          setBatches(batchList.filter(b => b.isActive));

          // Filter matching faculty
          if (prog.facultyIds && prog.facultyIds.length > 0) {
            const matched = allFaculty.filter(f => prog.facultyIds.includes(f.id));
            setFacultyMembers(matched.length > 0 ? matched : allFaculty.slice(0, 2));
          } else {
            setFacultyMembers(allFaculty.slice(0, 2));
          }
        } else {
          // Fallback check legacy course
          const legacy = await getCourseBySlug(slug);
          setLegacyCourse(legacy);
        }
      } catch (err) {
        console.error("Error loading program details:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-slate-500 gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
        <p className="text-sm font-semibold">Loading program curriculum &amp; batch details...</p>
      </div>
    );
  }

  const title = program?.title || legacyCourse?.title || legacyCourse?.name || 'Academic Program';
  const category = program?.categoryName || legacyCourse?.category || 'Coaching';
  const description = program?.description || legacyCourse?.description || '';
  const duration = program?.duration || legacyCourse?.duration || 'Course Duration on Request';
  const fee = program ? `PKR ${program.totalFee.toLocaleString()}` : (legacyCourse?.fee || 'Investment on Request');
  
  let syllabusLines: string[] = [];
  if (program?.syllabus) {
    syllabusLines = typeof program.syllabus === 'string'
      ? program.syllabus.split('\n').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(program.syllabus) ? (program.syllabus as string[]) : []);
  } else if (legacyCourse?.syllabus) {
    syllabusLines = typeof legacyCourse.syllabus === 'string'
      ? legacyCourse.syllabus.split('\n').map(s => s.trim()).filter(Boolean)
      : (Array.isArray(legacyCourse.syllabus) ? (legacyCourse.syllabus as string[]) : []);
  }

  if (!program && !legacyCourse) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-32 text-center space-y-4 font-['Poppins',sans-serif]">
        <h2 className="text-3xl font-bold text-slate-900">Program Not Found</h2>
        <p className="text-slate-600">The coaching program you are looking for does not exist or has been archived.</p>
        <Link to="/courses" className="inline-block px-6 py-3 bg-blue-900 text-white font-semibold rounded-xl">
          Back to All Courses
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:20px_20px] opacity-15 pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-8 relative z-10">
          <Link to="/courses" className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 mb-6 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to All Programs
          </Link>

          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider bg-blue-800 text-amber-400 px-3 py-1 rounded-full inline-block">
              {category}
            </span>
            {batches.length > 0 && (
              <span className="text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-3 py-1 rounded-full">
                {batches.length} Active {batches.length === 1 ? 'Batch' : 'Batches'} Open
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 max-w-4xl font-serif">
            {title}
          </h1>
          <p className="text-base sm:text-lg text-blue-100 max-w-3xl leading-relaxed">
            {description}
          </p>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Left Column: Syllabus, Batches & Faculty */}
        <div className="lg:col-span-8 space-y-10">
          
          {/* Active Batches Section */}
          {batches.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">Upcoming Batch Schedules</h3>
                  <p className="text-xs text-slate-500 mt-1">Select an optimal morning or evening slot for your coaching.</p>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Admissions Open
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {batches.map(batch => (
                  <div key={batch.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 hover:border-blue-300 transition-all">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-slate-900">{batch.name}</h4>
                      <span className="text-[10px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded">
                        Cap: {batch.capacity}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{batch.schedule}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span>{batch.enrolledStudentIds?.length || 0} Students currently enrolled</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Syllabus Section */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-6">
            <h3 className="text-2xl font-bold text-slate-900 border-b border-slate-100 pb-4">
              Comprehensive Syllabus &amp; Modules
            </h3>
            <ul className="space-y-4">
              {syllabusLines.map((item, index) => (
                <li key={index} className="flex items-start gap-3 text-slate-700 text-sm sm:text-base leading-relaxed">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Faculty & Mentorship Section */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10 space-y-6">
            <h3 className="text-2xl font-bold text-slate-900 border-b border-slate-100 pb-4">
              Assigned Instructors &amp; Mentors
            </h3>

            {facultyMembers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {facultyMembers.map(fac => (
                  <div key={fac.id} className="flex items-start gap-4 p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                    <img
                      src={fac.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300"}
                      alt={fac.name}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <h4 className="text-base font-bold text-slate-900">{fac.name}</h4>
                      <p className="text-xs font-semibold text-blue-900">{fac.subject}</p>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{fac.qualification}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Instruction is delivered by our distinguished faculty team comprising veteran examiners and subject specialists.
              </p>
            )}
          </div>

        </div>

        {/* Right Column: Quick Info & Apply Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 sticky top-28 space-y-6">
            
            <div className="text-center pb-6 border-b border-slate-100">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-1">Total Course Fee</span>
              <div className="text-3xl font-extrabold text-blue-900">{fee}</div>
              <span className="text-[11px] text-slate-500 mt-1 block">Full program tuition &amp; mock test access</span>
            </div>

            <div className="space-y-4 text-sm text-slate-700">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <Clock className="w-4 h-4 text-amber-500" /> Duration
                </span>
                <span className="font-semibold text-slate-900">{duration}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <BookOpen className="w-4 h-4 text-blue-600" /> Mode
                </span>
                <span className="font-semibold text-slate-900">On-Campus / Hybrid</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500">
                  <Calendar className="w-4 h-4 text-emerald-600" /> Admissions
                </span>
                <span className="font-semibold text-emerald-700 text-right">Currently Open</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Link 
                to="/admissions"
                className="block w-full py-4 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-center shadow-md transition-all text-base cursor-pointer"
              >
                Apply For Admission
              </Link>
              <Link 
                to="/contact"
                className="block w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-center transition-all text-sm cursor-pointer"
              >
                Request Counseling
              </Link>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-xs text-blue-900 flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-blue-700 shrink-0" />
              <span>Official ISS curriculum with complete test series and study material provided.</span>
            </div>

          </div>
        </div>

      </section>

    </div>
  );
}
