import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Menu, X, LogIn, ChevronDown, LayoutDashboard, 
  ShieldCheck, GraduationCap
} from 'lucide-react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userData } = useAuth();

  const getUserPortalPath = () => {
    if (userData?.role === 'admin') return '/admin';
    if (userData?.role === 'teacher') return '/teacher';
    return '/student';
  };

  const getUserPortalIcon = () => {
    if (userData?.role === 'admin') return <ShieldCheck className="w-4 h-4 text-white" />;
    if (userData?.role === 'teacher') return <GraduationCap className="w-4 h-4 text-white" />;
    return <LayoutDashboard className="w-4 h-4 text-white" />;
  };

  const getPortalLabel = () => {
    if (userData?.role === 'admin') return 'Admin Portal';
    if (userData?.role === 'teacher') return 'Teacher Portal';
    return 'Student Portal';
  };

  return (
    <header className="sticky top-0 relative z-50 bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 border-b border-blue-900/60 shadow-md font-['Poppins',sans-serif] overflow-visible">
      
      {/* Desktop Curved Navy Extension Behind Logo - Extends below header in matching navy blue */}
      <div className="hidden md:flex absolute top-0 left-0 bg-blue-950 rounded-br-[40px] md:rounded-br-[60px] shadow-2xl z-50 px-4 pt-2.5 pb-5 md:px-6 md:pt-3 md:pb-6 border-b border-r border-blue-900/80 items-center justify-center transition-all duration-300">
        <Link to="/" className="block focus:outline-hidden" aria-label="Home">
          <img 
            src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
            alt="Integrated Study Solutions Logo" 
            className="h-14 md:h-16 lg:h-20 w-auto object-contain" 
          />
        </Link>
      </div>

      <div className="flex justify-between items-center w-full px-4 md:px-6 py-2.5 min-h-[58px] md:min-h-[66px]">
        
        {/* Mobile Logo (Standard inline layout without curved extension) */}
        <div className="flex md:hidden items-center flex-shrink-0">
          <Link to="/" className="flex items-center py-1">
            <img 
              src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
              alt="Integrated Study Solutions Logo" 
              className="h-10 w-auto object-contain" 
            />
          </Link>
        </div>

        {/* Desktop Spacer to reserve space for the curved logo badge */}
        <div className="hidden md:block w-28 md:w-32 lg:w-40 xl:w-44 flex-shrink-0 pointer-events-none" />

        {/* Center Section (Navigation Links - cleanly fitted and uncrowded) */}
        <nav className="hidden md:flex items-center justify-center gap-2 lg:gap-3 xl:gap-4 flex-1 min-w-0 px-2 text-xs xl:text-sm font-medium">
          <Link 
            to="/" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Home
          </Link>
          <Link 
            to="/about" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/about' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            About Us
          </Link>
          
          {/* Courses Dropdown */}
          <div className="relative" onMouseLeave={() => setCoursesOpen(false)}>
            <button 
              onMouseEnter={() => setCoursesOpen(true)}
              onClick={() => navigate('/courses')}
              className={`px-1 py-1 transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                location.pathname.startsWith('/courses') ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
              }`}
            >
              <span>Courses</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {coursesOpen && (
              <div className="absolute top-full left-0 w-64 md:w-72 bg-blue-950/95 backdrop-blur-md rounded-xl shadow-2xl border border-blue-800/60 py-2 mt-2 animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                <div className="px-4 py-2 text-xs font-semibold text-blue-200 uppercase tracking-wider">Course Categories</div>
                <Link to="/courses?category=cadet" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900 hover:text-amber-400 transition-colors">
                  Cadet College Entry Prep
                </Link>
                <Link to="/courses?category=issb" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900 hover:text-amber-400 transition-colors">
                  ISSB Military Selection
                </Link>
                <Link to="/courses?category=medical" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900 hover:text-amber-400 transition-colors">
                  MDCAT &amp; NUMS Medical
                </Link>
                <Link to="/courses?category=language" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900 hover:text-amber-400 transition-colors">
                  IELTS / PTE Language Mastery
                </Link>
                <div className="border-t border-blue-800/60 my-1"></div>
                <Link to="/courses" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs font-semibold text-amber-400 hover:text-amber-300">
                  View All Programs &rarr;
                </Link>
              </div>
            )}
          </div>

          <Link 
            to="/faculty" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/faculty' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Faculty
          </Link>
          <Link 
            to="/results" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/results' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Results / Toppers
          </Link>
          <Link 
            to="/gallery" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/gallery' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Gallery
          </Link>
          <Link 
            to="/admissions" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/admissions' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Admissions
          </Link>
          <Link 
            to="/parent-hall" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/parent-hall' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Parent's Hall
          </Link>
          <Link 
            to="/announcements" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/announcements' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Announcements
          </Link>
          <Link 
            to="/contact" 
            className={`px-1 py-1 transition-colors whitespace-nowrap ${
              location.pathname === '/contact' ? 'text-amber-400 font-semibold' : 'text-slate-200 hover:text-amber-400'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Right Section (Login Button + Mobile Toggle - flex-shrink-0 to prevent cutoff) */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 z-20">
          {currentUser ? (
            <button
              onClick={() => navigate(getUserPortalPath())}
              className="bg-sky-500 hover:bg-sky-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 shadow-xs flex-shrink-0"
            >
              {getUserPortalIcon()}
              <span>{getPortalLabel()}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="bg-sky-500 hover:bg-sky-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 shadow-xs flex-shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Login</span>
            </button>
          )}

          {/* Mobile Menu Button - ONLY visible on mobile screens (< md) */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation Drawer - ONLY visible on mobile screens (< md) */}
      {isOpen && (
        <div className="md:hidden bg-blue-950 border-b border-blue-900/80 px-6 py-6 space-y-3 shadow-2xl font-['Poppins',sans-serif] text-slate-200">
          <Link onClick={() => setIsOpen(false)} to="/" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Home</Link>
          <Link onClick={() => setIsOpen(false)} to="/about" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">About Us</Link>
          <Link onClick={() => setIsOpen(false)} to="/courses" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Courses</Link>
          <Link onClick={() => setIsOpen(false)} to="/faculty" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Faculty</Link>
          <Link onClick={() => setIsOpen(false)} to="/results" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Results / Toppers</Link>
          <Link onClick={() => setIsOpen(false)} to="/gallery" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Gallery</Link>
          <Link onClick={() => setIsOpen(false)} to="/admissions" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Admissions &amp; Forms</Link>
          <Link onClick={() => setIsOpen(false)} to="/parent-hall" className="block py-2 text-base font-semibold text-amber-400 hover:text-amber-300">Parent's Hall</Link>
          <Link onClick={() => setIsOpen(false)} to="/announcements" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Announcements</Link>
          <Link onClick={() => setIsOpen(false)} to="/contact" className="block py-2 text-base font-semibold text-slate-200 hover:text-amber-400">Contact Us</Link>
          <div className="pt-4 border-t border-blue-900 flex flex-col gap-2">
            {currentUser ? (
              <button onClick={() => { setIsOpen(false); navigate(getUserPortalPath()); }} className="w-full text-center py-3 bg-sky-500 text-white font-bold rounded-xl flex items-center justify-center gap-2">
                {getUserPortalIcon()}
                <span>{getPortalLabel()}</span>
              </button>
            ) : (
              <>
                <button onClick={() => { setIsOpen(false); navigate('/login'); }} className="w-full flex items-center justify-center gap-2 py-3 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-xl shadow-xs">
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
                <Link onClick={() => setIsOpen(false)} to="/apply" className="w-full text-center py-3 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl">
                  Apply For Admission
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
