import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  performGlobalSearch, 
  CategorizedSearchResults, 
  SearchResultItem 
} from '../services/globalSearchService';
import { 
  Search, 
  X, 
  BookOpen, 
  FileText, 
  Bell, 
  GraduationCap, 
  Loader2, 
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface NavbarSearchProps {
  isMobile?: boolean;
  onCloseMobile?: () => void;
}

export default function NavbarSearch({ isMobile = false, onCloseMobile }: NavbarSearchProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CategorizedSearchResults | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Click outside listener to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search effect
  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      setIsSearching(false);
      setIsOpen(false);
      setSelectedIndex(-1);
      return;
    }

    setIsSearching(true);
    setIsOpen(true);

    const timer = setTimeout(async () => {
      try {
        const res = await performGlobalSearch(query);
        setResults(res);
      } catch (err) {
        console.error('Navbar search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  // Flattened array of all results for keyboard arrow navigation
  const allFlattenedResults: SearchResultItem[] = results
    ? [...results.courses, ...results.blogs, ...results.announcements, ...results.admissions]
    : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || allFlattenedResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < allFlattenedResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : allFlattenedResults.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < allFlattenedResults.length) {
        handleSelectItem(allFlattenedResults[selectedIndex].url);
      } else if (allFlattenedResults.length > 0) {
        handleSelectItem(allFlattenedResults[0].url);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleSelectItem = (url: string) => {
    setIsOpen(false);
    setQuery('');
    navigate(url);
    if (onCloseMobile) onCloseMobile();
  };

  const getCategoryIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'course': return <BookOpen className="w-3.5 h-3.5 text-sky-500" />;
      case 'blog': return <FileText className="w-3.5 h-3.5 text-violet-500" />;
      case 'announcement': return <Bell className="w-3.5 h-3.5 text-rose-500" />;
      case 'admission': return <GraduationCap className="w-3.5 h-3.5 text-amber-500" />;
      default: return <Sparkles className="w-3.5 h-3.5 text-amber-500" />;
    }
  };

  return (
    <div ref={containerRef} className={`relative font-['Poppins',sans-serif] ${isMobile ? 'w-full' : 'w-32 lg:w-36 xl:w-44 focus-within:w-48 lg:focus-within:w-52 xl:focus-within:w-60 transition-all duration-300'}`}>
      
      {/* Search Input Box */}
      <div className="relative flex items-center">
        <Search className="w-3 h-3 text-blue-300 absolute left-2.5 pointer-events-none" />
        
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => { if (query.trim()) setIsOpen(true); }}
          onKeyDown={handleKeyDown}
          placeholder="Search..."
          className="w-full pl-7 pr-8 py-1 bg-blue-900/60 border border-blue-800/80 focus:border-amber-400 focus:bg-blue-950 text-white placeholder-blue-300/70 text-[11px] xl:text-xs rounded-xl outline-none transition-all shadow-inner"
        />

        {/* Status Indicator / Clear / Shortcut badge */}
        <div className="absolute right-2 flex items-center gap-1">
          {isSearching ? (
            <Loader2 className="w-3 h-3 text-amber-400 animate-spin" />
          ) : query ? (
            <button
              onClick={() => { setQuery(''); setIsOpen(false); }}
              className="text-blue-300 hover:text-white p-0.5 rounded-md cursor-pointer transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          ) : !isMobile && (
            <kbd className="hidden 2xl:inline-block px-1 py-0.5 text-[8px] font-mono font-bold text-blue-300/80 bg-blue-950/80 border border-blue-800 rounded">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      {/* Live Dropdown Results Popup (Positioned with fixed minimum width for readability) */}
      {isOpen && query.trim() !== '' && (
        <div className="absolute top-full right-0 lg:left-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 text-slate-900 z-50 w-72 sm:w-80 max-h-[75vh] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-150 p-2 divide-y divide-slate-100">
          
          {isSearching && !results && (
            <div className="p-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
              <span>Searching academy records...</span>
            </div>
          )}

          {results && results.totalResults === 0 && !isSearching && (
            <div className="p-6 text-center text-slate-500 space-y-1">
              <p className="text-xs font-bold text-slate-800">No matching records found</p>
              <p className="text-[11px] text-slate-400">Try searching for terms like "MDCAT", "Scholarship", "Cadet", or "Apply"</p>
            </div>
          )}

          {results && results.totalResults > 0 && (
            <>
              {/* 1. Courses Section */}
              {results.courses.length > 0 && (
                <div className="py-2 space-y-1">
                  <div className="px-3 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-sky-700 bg-sky-50/70 rounded-lg">
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-sky-600" /> Courses & Programs
                    </span>
                    <span>{results.courses.length}</span>
                  </div>
                  {results.courses.map((item) => {
                    const globalIdx = allFlattenedResults.findIndex(x => x.id === item.id);
                    const isSelected = selectedIndex === globalIdx;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item.url)}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected ? 'bg-sky-50 text-sky-950 font-medium' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</div>
                        </div>
                        <ArrowRight className={`w-3.5 h-3.5 text-slate-400 shrink-0 ${isSelected ? 'text-sky-600 translate-x-0.5' : ''}`} />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 2. Admissions & Aid Section */}
              {results.admissions.length > 0 && (
                <div className="py-2 space-y-1">
                  <div className="px-3 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-50/70 rounded-lg">
                    <span className="flex items-center gap-1">
                      <GraduationCap className="w-3 h-3 text-amber-600" /> Admissions & Scholarships
                    </span>
                    <span>{results.admissions.length}</span>
                  </div>
                  {results.admissions.map((item) => {
                    const globalIdx = allFlattenedResults.findIndex(x => x.id === item.id);
                    const isSelected = selectedIndex === globalIdx;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item.url)}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected ? 'bg-amber-50 text-amber-950 font-medium' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</div>
                        </div>
                        <ArrowRight className={`w-3.5 h-3.5 text-slate-400 shrink-0 ${isSelected ? 'text-amber-600 translate-x-0.5' : ''}`} />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 3. Blog Posts Section */}
              {results.blogs.length > 0 && (
                <div className="py-2 space-y-1">
                  <div className="px-3 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-violet-800 bg-violet-50/70 rounded-lg">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3 h-3 text-violet-600" /> Blog & Articles
                    </span>
                    <span>{results.blogs.length}</span>
                  </div>
                  {results.blogs.map((item) => {
                    const globalIdx = allFlattenedResults.findIndex(x => x.id === item.id);
                    const isSelected = selectedIndex === globalIdx;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item.url)}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected ? 'bg-violet-50 text-violet-950 font-medium' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</div>
                        </div>
                        <ArrowRight className={`w-3.5 h-3.5 text-slate-400 shrink-0 ${isSelected ? 'text-violet-600 translate-x-0.5' : ''}`} />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 4. Campus Announcements Section */}
              {results.announcements.length > 0 && (
                <div className="py-2 space-y-1">
                  <div className="px-3 py-1 flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-rose-800 bg-rose-50/70 rounded-lg">
                    <span className="flex items-center gap-1">
                      <Bell className="w-3 h-3 text-rose-600" /> Campus Announcements
                    </span>
                    <span>{results.announcements.length}</span>
                  </div>
                  {results.announcements.map((item) => {
                    const globalIdx = allFlattenedResults.findIndex(x => x.id === item.id);
                    const isSelected = selectedIndex === globalIdx;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectItem(item.url)}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`w-full text-left p-2.5 rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          isSelected ? 'bg-rose-50 text-rose-950 font-medium' : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold truncate text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</div>
                        </div>
                        <ArrowRight className={`w-3.5 h-3.5 text-slate-400 shrink-0 ${isSelected ? 'text-rose-600 translate-x-0.5' : ''}`} />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="pt-2 px-3 pb-1 flex items-center justify-between text-[10px] text-slate-400 font-medium border-t border-slate-100">
                <span>Press ↑↓ to navigate, ↵ to select</span>
                <span>{results.totalResults} results</span>
              </div>
            </>
          )}

        </div>
      )}

    </div>
  );
}
