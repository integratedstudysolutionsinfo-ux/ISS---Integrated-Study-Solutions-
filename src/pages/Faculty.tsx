import { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import FacultyCard from '../components/FacultyCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Users, Sparkles } from 'lucide-react';

const DESIGNATION_PRIORITY: { [key: string]: number } = {
  'Principal': 1,
  'Dean': 2,
  'Senior Instructor': 3,
  'Lecturer': 4,
  'Teaching Assistant': 5,
  'Lab Instructor': 6,
  'Other': 7
};

export default function Faculty() {
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'faculty'),
      (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
        
        // Filter and Sort by Designation priority
        const filteredAndSorted = list
          .filter(fac => fac.displayOnWebsite === true && fac.status === 'Active')
          .sort((a, b) => {
            const pA = DESIGNATION_PRIORITY[a.designation] || 99;
            const pB = DESIGNATION_PRIORITY[b.designation] || 99;
            if (pA !== pB) return pA - pB;
            
            // Fallback to createdAt or name
            const tA = a.createdAt?.seconds || 0;
            const tB = b.createdAt?.seconds || 0;
            if (tA !== tB) return tA - tB;
            
            return (a.fullName || a.name || '').localeCompare(b.fullName || b.name || '');
          });

        setFaculty(filteredAndSorted);
        setLoading(false);
      },
      (err) => {
        console.error("Error listening to faculty:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Expert Leadership</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif text-white">
            Our Distinguished Faculty
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            Learn from veteran professors, military psychologists, and certified international examiners dedicated to student excellence.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        {loading ? (
          <LoadingSpinner message="Fetching faculty directory..." />
        ) : faculty.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Faculty Directory Updating"
            description="Our academic team is currently updating instructor profiles for the upcoming semester."
            actionText="Browse Courses"
            actionHref="/courses"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {faculty.map(fac => (
              <FacultyCard key={fac.id} faculty={fac} />
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
