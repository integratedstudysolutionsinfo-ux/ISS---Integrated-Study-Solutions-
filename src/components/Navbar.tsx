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

  const getLinkClass = (path: string) => {
    const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return `px-1.5 py-1 text-xs xl:text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-sky-300 font-semibold' : 'text-white hover:text-sky-300'
    }`;
  };

  return (
    <header className="sticky top-0 relative z-50 bg-[#0B1736] shadow-md font-['Poppins',sans-serif]">
      {/* Desktop Curved Header Edge for Logo: Extends downward smoothly with rounded-br */}
      <div className="hidden md:flex absolute top-0 left-0 bg-[#0B1736] px-6 md:px-8 pt-3 pb-8 md:pb-10 rounded-br-[50px] md:rounded-br-[80px] shadow-lg items-center justify-center z-50">
        <Link to="/" className="block focus:outline-hidden" aria-label="Home">
          <img 
            src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
            alt="Integrated Study Solutions Logo" 
            className="h-12 md:h-16 lg:h-20 w-auto object-contain" 
          />
        </Link>
      </div>

      {/* Main Header Bar (h-16 md:h-20) */}
      <div className="flex items-center justify-between w-full h-16 md:h-20 px-4 md:px-8">
        
        {/* Mobile Flat Logo Container */}
        <div className="flex md:hidden items-center flex-shrink-0">
          <Link to="/" className="block py-1" aria-label="Home">
            <img 
              src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
              alt="Integrated Study Solutions Logo" 
              className="h-10 w-auto object-contain" 
            />
          </Link>
        </div>

        {/* Desktop Spacer: Ensures navigation links start comfortably after the curved logo container */}
        <div className="hidden md:block w-32 md:w-36 lg:w-44 xl:w-52 flex-shrink-0 pointer-events-none" />

        {/* Center Navigation Links: Vertically centered in the main header bar */}
        <nav className="hidden md:flex items-center justify-center gap-2 lg:gap-3 xl:gap-5 flex-1 min-w-0 px-2">
          <Link to="/" className={getLinkClass('/')}>
            Home
          </Link>
          <Link to="/about" className={getLinkClass('/about')}>
            About Us
          </Link>
          
          {/* Courses Dropdown */}
          <div className="relative" onMouseLeave={() => setCoursesOpen(false)}>
            <button 
              onMouseEnter={() => setCoursesOpen(true)}
              onClick={() => navigate('/courses')}
              className={`px-1.5 py-1 text-xs xl:text-sm font-medium transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                location.pathname.startsWith('/courses') ? 'text-sky-300 font-semibold' : 'text-white hover:text-sky-300'
              }`}
            >
              <span>Courses</span>
              <ChevronDown className="w-3.5 h-3.5 text-sky-300" />
            </button>
            {coursesOpen && (
              <div className="absolute top-full left-0 w-64 md:w-72 bg-[#0B1736] rounded-xl shadow-2xl border border-blue-900/80 py-2 mt-2 animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                <div className="px-4 py-2 text-xs font-semibold text-sky-300 uppercase tracking-wider">Course Categories</div>
                <Link to="/courses?category=cadet" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900/60 hover:text-sky-300 transition-colors">
                  Cadet College Entry Prep
                </Link>
                <Link to="/courses?category=issb" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900/60 hover:text-sky-300 transition-colors">
                  ISSB Military Selection
                </Link>
                <Link to="/courses?category=medical" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900/60 hover:text-sky-300 transition-colors">
                  MDCAT &amp; NUMS Medical
                </Link>
                <Link to="/courses?category=language" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs text-slate-200 hover:bg-blue-900/60 hover:text-sky-300 transition-colors">
                  IELTS / PTE Language Mastery
                </Link>
                <div className="border-t border-blue-900/60 my-1"></div>
                <Link to="/courses" onClick={() => setCoursesOpen(false)} className="block px-4 py-2 text-xs font-semibold text-sky-400 hover:text-sky-300">
                  View All Programs &rarr;
                </Link>
              </div>
            )}
          </div>

          <Link to="/faculty" className={getLinkClass('/faculty')}>
            Faculty
          </Link>
          <Link to="/results" className={getLinkClass('/results')}>
            Results / Toppers
          </Link>
          <Link to="/gallery" className={getLinkClass('/gallery')}>
            Gallery
          </Link>
          <Link to="/admissions" className={getLinkClass('/admissions')}>
            Admissions
          </Link>
          <Link to="/parent-hall" className={getLinkClass('/parent-hall')}>
            Parent's Hall
          </Link>
          <Link to="/announcements" className={getLinkClass('/announcements')}>
            Announcements
          </Link>
          <Link to="/contact" className={getLinkClass('/contact')}>
            Contact
          </Link>
        </nav>

        {/* Far Right: Login Button & Mobile Menu Toggle */}
        <div className="flex items-center gap-3 flex-shrink-0 z-20">
          {currentUser ? (
            <button
              onClick={() => navigate(getUserPortalPath())}
              className="bg-sky-500 hover:bg-sky-600 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 shadow-md flex-shrink-0"
            >
              {getUserPortalIcon()}
              <span>{getPortalLabel()}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="bg-sky-500 hover:bg-sky-600 text-white px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 shadow-md flex-shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>
          )}

          {/* Mobile Menu Button - ONLY visible on mobile screens (< md) */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isOpen ? <X className="w-6 h-6 text-white" /> : <Menu className="w-6 h-6 text-white" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation Drawer - ONLY visible on mobile screens (< md) */}
      {isOpen && (
        <div className="md:hidden bg-[#0B1736] border-b border-blue-900/80 px-6 py-6 space-y-3 shadow-2xl font-['Poppins',sans-serif] text-slate-200">
          <Link onClick={() => setIsOpen(false)} to="/" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Home</Link>
          <Link onClick={() => setIsOpen(false)} to="/about" className="block py-2 text-base font-semibold text-white hover:text-sky-300">About Us</Link>
          <Link onClick={() => setIsOpen(false)} to="/courses" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Courses</Link>
          <Link onClick={() => setIsOpen(false)} to="/faculty" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Faculty</Link>
          <Link onClick={() => setIsOpen(false)} to="/results" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Results / Toppers</Link>
          <Link onClick={() => setIsOpen(false)} to="/gallery" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Gallery</Link>
          <Link onClick={() => setIsOpen(false)} to="/admissions" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Admissions &amp; Forms</Link>
          <Link onClick={() => setIsOpen(false)} to="/parent-hall" className="block py-2 text-base font-semibold text-sky-300 hover:text-sky-200">Parent's Hall</Link>
          <Link onClick={() => setIsOpen(false)} to="/announcements" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Announcements</Link>
          <Link onClick={() => setIsOpen(false)} to="/contact" className="block py-2 text-base font-semibold text-white hover:text-sky-300">Contact Us</Link>
          <div className="pt-4 border-t border-blue-900/60 flex flex-col gap-2">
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
