import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { TopperResult } from '../types';
import TopperCard from '../components/TopperCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Award, Sparkles } from 'lucide-react';

export default function Results() {
  const [results, setResults] = useState<TopperResult[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedYear = searchParams.get('year') || 'All';
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubToppers = () => {};
    const unsubResults = onSnapshot(
      collection(db, 'results'), 
      (snap) => {
        const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as any));
        const toppers = all.filter((r: any) => r.isTopper || r.rank || r.exam || r.successStory);
        if (toppers.length > 0) {
          setResults(toppers.map(t => ({
            id: t.id,
            studentName: t.studentName || 'Student',
            exam: t.exam || t.course || 'Academy Examination',
            year: String(t.year || '2026'),
            marks: t.marks || (t.obtainedMarks ? `${t.obtainedMarks} Marks` : 'Distinction'),
            rank: t.rank || 'Position Holder',
            photoUrl: t.photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=600',
            successStory: t.successStory || t.quote || t.testimonial || ''
          })));
          setLoading(false);
        } else {
          unsubToppers = onSnapshot(
            collection(db, 'toppers'), 
            (tSnap) => {
              setResults(tSnap.docs.map(d => ({ id: d.id, ...d.data() } as TopperResult)));
              setLoading(false);
            },
            (err) => {
              console.warn("Toppers listener notice:", err);
              setLoading(false);
            }
          );
        }
      },
      (err) => {
        console.warn("Results listener notice:", err);
        setLoading(false);
      }
    );

    return () => {
      unsubResults();
      unsubToppers();
    };
  }, []);

  // Compute unique years dynamically from database records
  const dynamicYears = Array.from(new Set(results.map(r => String(r.year || '2026')))).sort().reverse();
  const years = ['All', ...dynamicYears];

  const filteredResults = results.filter(r => {
    return selectedYear === 'All' || String(r.year) === selectedYear;
  });

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hall of Fame</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Results &amp; Distinction Holders
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            Celebrating our students who secured top positions in Cadet Colleges, MDCAT, Public Service Commission, and International Testing.
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        {results.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            <span className="text-sm font-semibold text-slate-700">Filter by Year:</span>
            {years.map(year => (
              <button
                key={year}
                onClick={() => {
                  if (year === 'All') {
                    searchParams.delete('year');
                  } else {
                    searchParams.set('year', year);
                  }
                  setSearchParams(searchParams);
                }}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  (selectedYear === year || (year === 'All' && !searchParams.get('year')))
                    ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {year}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Fetching academy results and toppers..." />
        ) : filteredResults.length === 0 ? (
          <EmptyState
            icon={Award}
            title={selectedYear === 'All' ? 'No Toppers Published' : `No Results For ${selectedYear}`}
            description="Our academic administration publishes distinction positions after official board and entrance declarations."
            actionText="Explore Programs"
            actionHref="/courses"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {filteredResults.map(topper => (
              <TopperCard key={topper.id} topper={topper} />
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
