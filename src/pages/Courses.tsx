import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { CoachingProgram, ProgramCategory } from '../types';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Search, Sparkles, BookOpen } from 'lucide-react';

export default function Courses() {
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get('category') || 'All';
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Subscribe to Programs collection
    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as CoachingProgram));
          setPrograms(list.filter(p => p.isActive !== false));
        } else {
          setPrograms([]);
        }
        setLoading(false);
      },
      (err) => {
        console.warn("Courses programs listener notice:", err);
        setLoading(false);
      }
    );

    // 2. Subscribe to Program Categories collection
    const unsubCategories = onSnapshot(
      collection(db, 'program_categories'), 
      (snap) => {
        if (!snap.empty) {
          const catList = snap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramCategory));
          catList.sort((a, b) => (a.order || 0) - (b.order || 0));
          setCategories(catList);
        } else {
          setCategories([]);
        }
      },
      (err) => {
        console.warn("Courses categories listener notice:", err);
      }
    );

    return () => {
      unsubPrograms();
      unsubCategories();
    };
  }, []);

  const categoryNames = ['All', ...categories.map(c => c.name)];

  const filteredPrograms = programs.filter(p => {
    const matchesCategory = selectedCategory === 'All' || 
      p.categoryName === selectedCategory || 
      p.categoryId === selectedCategory;
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (p.syllabus || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Coaching Programs &amp; Batches</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Academy Academic Programs
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            Targeted coaching curriculums for Cadet College entrance, Public Service Commission, Medical &amp; Engineering testing, and Academic Board coaching.
          </p>
        </div>
      </section>

      {/* Filters & Search */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row gap-6 items-center justify-between">
          
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {categoryNames.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  if (cat === 'All') {
                    searchParams.delete('category');
                  } else {
                    searchParams.set('category', cat);
                  }
                  setSearchParams(searchParams);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  (selectedCategory === cat || (cat === 'All' && !searchParams.get('category')))
                    ? 'bg-blue-900 text-white shadow-md'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-3.5 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search programs or syllabus..."
              className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-900 focus:bg-white transition-all"
            />
          </div>
        </div>
      </section>

      {/* Courses Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        {loading ? (
          <LoadingSpinner message="Fetching academy academic programs..." />
        ) : filteredPrograms.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No Programs Found"
            description={
              searchQuery || selectedCategory !== 'All'
                ? "No coaching programs match your current filter criteria. Try resetting search filters."
                : "No academic programs are currently published. Check back soon or contact academy admissions."
            }
            actionText={searchQuery || selectedCategory !== 'All' ? "Reset Filters" : "Apply for Admission"}
            onAction={
              searchQuery || selectedCategory !== 'All'
                ? () => {
                    setSearchQuery('');
                    searchParams.delete('category');
                    setSearchParams(searchParams);
                  }
                : undefined
            }
            actionHref={searchQuery || selectedCategory !== 'All' ? undefined : "/admissions"}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPrograms.map(prog => (
              <CourseCard key={prog.id} program={prog} />
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
