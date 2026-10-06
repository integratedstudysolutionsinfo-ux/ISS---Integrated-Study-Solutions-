import React, { useEffect, useState } from 'react';
import { 
  fetchAcademicCalendar, 
  AcademicCalendarItem 
} from '../../services/calendarEventService';
import { 
  Calendar, 
  Sparkles, 
  Filter, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  BookOpen, 
  GraduationCap, 
  Trophy, 
  Search,
  ChevronLeft,
  ChevronRight,
  Layers,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AcademicCalendarPage() {
  const [items, setItems] = useState<AcademicCalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setMonthView] = useState<'LIST' | 'GRID'>('LIST');

  useEffect(() => {
    loadCalendar();
  }, []);

  const loadCalendar = async () => {
    try {
      setLoading(true);
      const data = await fetchAcademicCalendar();
      setItems(data);
    } catch (err) {
      console.error('Error loading academic calendar:', err);
    } finally {
      setLoading(false);
    }
  };

  const categories = ['ALL', 'Exam', 'Holiday', 'Sports', 'Admission', 'Academic', 'Special'];

  const filteredItems = items.filter(item => {
    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case 'Exam':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Holiday':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Sports':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Admission':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      default:
        return 'bg-purple-50 text-purple-800 border-purple-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-['Poppins',sans-serif] pb-20">
      
      {/* Hero Header */}
      <section className="bg-gradient-to-b from-blue-950 via-slate-900 to-blue-900 text-white py-14 px-4 sm:px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto space-y-4 relative z-10 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/30 text-amber-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
            <Calendar className="w-3.5 h-3.5" />
            <span>Official Academic Schedule • Session 2026-2027</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-serif font-black text-white tracking-tight">
            Institutional Academic Calendar
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Stay updated with examination schedules, terminal breaks, inter-house sports competitions, admission deadlines, and official academy holidays.
          </p>
        </div>
      </section>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 space-y-8">
        
        {/* Filter Bar Card */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xl space-y-4">
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Search Input */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search schedule or topic..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedCategory === cat 
                      ? 'bg-blue-950 text-white shadow-md' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? 'All Events' : cat}
                </button>
              ))}
            </div>

          </div>
        </div>

        {/* Schedule List */}
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 space-y-2 border border-slate-200">
            <div className="w-8 h-8 border-3 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto" />
            <p>Loading institutional academic schedule...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center space-y-3 border border-slate-200">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">No Calendar Events Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No scheduled events matched your search query or selected category.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map(item => {
              const isTomorrow = item.date === new Date(Date.now() + 86400000).toISOString().split('T')[0];
              const isToday = item.date === new Date().toISOString().split('T')[0];

              return (
                <div 
                  key={item.id}
                  className={`bg-white rounded-3xl p-6 border transition-all shadow-xs hover:shadow-md ${
                    item.isHighlighted 
                      ? 'border-amber-300 ring-2 ring-amber-400/20' 
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    
                    {/* Date Block & Details */}
                    <div className="flex items-start gap-4">
                      
                      {/* Date Badge */}
                      <div className="w-16 h-16 rounded-2xl bg-blue-950 text-white flex flex-col items-center justify-center shrink-0 shadow-sm border border-blue-900">
                        <span className="text-[10px] uppercase font-bold text-amber-400">
                          {new Date(item.date).toLocaleString('default', { month: 'short' })}
                        </span>
                        <span className="text-xl font-extrabold font-mono">
                          {new Date(item.date).getDate()}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(item.category)}`}>
                            {item.category}
                          </span>

                          {item.isHighlighted && (
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full border border-amber-300 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-amber-600" />
                              <span>Highlighted Day</span>
                            </span>
                          )}

                          {(isTomorrow || isToday) && (
                            <span className="text-[10px] font-bold bg-rose-600 text-white px-2.5 py-0.5 rounded-full animate-pulse flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{isToday ? 'Happening Today!' : '1-Day Alert: Tomorrow'}</span>
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 font-serif">
                          {item.title}
                        </h3>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.description || 'Institutional scheduled event.'}
                        </p>

                        {item.affectedPrograms && item.affectedPrograms.length > 0 && (
                          <div className="text-[11px] text-slate-400 pt-1">
                            Programs: <span className="text-slate-700 font-medium">{item.affectedPrograms.join(', ')}</span>
                          </div>
                        )}
                      </div>

                    </div>

                    {/* Date Span Tag */}
                    <div className="bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-200 text-right shrink-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Schedule Date
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {item.date} {item.endDate ? `to ${item.endDate}` : ''}
                      </span>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}
