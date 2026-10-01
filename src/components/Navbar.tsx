import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ChevronDown } from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const [mobileCoursesOpen, setMobileCoursesOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userData } = useAuth();

  const currentPath = location.pathname;

  const getUserPortalPath = () => {
    if (userData?.role === 'admin') return '/admin';
    if (userData?.role === 'teacher') return '/teacher';
    return '/student';
  };

  const getPortalLabel = () => {
    if (userData?.role === 'admin') return 'Admin Portal';
    if (userData?.role === 'teacher') return 'Teacher Portal';
    return 'Student Portal';
  };

  const isAboutActive = ['/about', '/blog', '/gallery', '/announcements', '/partners'].some(p => currentPath.startsWith(p));
  const isCoursesActive = ['/courses', '/programs', '/results'].some(p => currentPath.startsWith(p));

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setMobileAboutOpen(false);
    setMobileCoursesOpen(false);
  };

  return (
    <header className="w-full bg-blue-950 sticky top-0 z-50 shadow-md">
      <div className="w-full flex justify-between items-center px-4 md:px-6 py-3.5">
        
        {/* Left Section (Logo) */}
        <div className="flex items-center flex-shrink-0">
          <Link to="/" className="flex items-center">
            <img 
              src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
              alt="ISS Academy" 
              className="h-10 md:h-12 w-auto object-contain" 
            />
          </Link>
        </div>

        {/* Center/Right Section (Exactly 8 Visible Nav Items) */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 text-xs xl:text-sm font-medium">
          
          {/* 1. Home */}
          <Link 
            to="/" 
            className={`transition-colors py-1 ${
              currentPath === '/' 
                ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                : 'text-white/90 hover:text-sky-400'
            }`}
          >
            Home
          </Link>

          {/* 2. About Us ▾ */}
          <div className="relative group py-1">
            <button 
              className={`flex items-center gap-1 transition-colors cursor-pointer ${
                isAboutActive 
                  ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                  : 'text-white/90 group-hover:text-sky-400'
              }`}
            >
              <span>About Us</span>
              <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>

            {/* Dropdown Menu */}
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-52 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/about" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/about' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Our Story
                </Link>
                <Link 
                  to="/blog" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath.startsWith('/blog') ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Blog
                </Link>
                <Link 
                  to="/gallery" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/gallery' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Gallery
                </Link>
                <Link 
                  to="/announcements" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/announcements' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Announcements
                </Link>
                <Link 
                  to="/partners" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/partners' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Partner Institutions
                </Link>
              </div>
            </div>
          </div>

          {/* 3. Courses ▾ */}
          <div className="relative group py-1">
            <button 
              className={`flex items-center gap-1 transition-colors cursor-pointer ${
                isCoursesActive 
                  ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                  : 'text-white/90 group-hover:text-sky-400'
              }`}
            >
              <span>Courses</span>
              <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>

            {/* Dropdown Menu */}
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-48 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/programs" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/programs' || currentPath === '/courses' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  All Programs
                </Link>
                <Link 
                  to="/results" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/results' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Results / Toppers
                </Link>
              </div>
            </div>
          </div>

          {/* 4. Faculty */}
          <Link 
            to="/faculty" 
            className={`transition-colors py-1 ${
              currentPath === '/faculty' 
                ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                : 'text-white/90 hover:text-sky-400'
            }`}
          >
            Faculty
          </Link>

          {/* 5. Prestige Wall */}
          <Link 
            to="/prestige-wall" 
            className={`transition-colors py-1 flex items-center gap-1 font-semibold ${
              currentPath === '/prestige-wall' 
                ? 'text-amber-300 border-b-2 border-amber-300 pb-0.5' 
                : 'text-amber-200 hover:text-amber-300'
            }`}
          >
            <span>Prestige Wall</span>
          </Link>

          {/* 6. Parent's Hall */}
          <Link 
            to="/parent-hall" 
            className={`transition-colors py-1 ${
              currentPath === '/parent-hall' 
                ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                : 'text-white/90 hover:text-sky-400'
            }`}
          >
            Parent's Hall
          </Link>

          {/* 7. Admissions */}
          <Link 
            to="/admissions" 
            className={`transition-colors py-1 ${
              currentPath === '/admissions' || currentPath === '/apply' 
                ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                : 'text-white/90 hover:text-sky-400'
            }`}
          >
            Admissions
          </Link>

          {/* 8. Contact */}
          <Link 
            to="/contact" 
            className={`transition-colors py-1 ${
              currentPath === '/contact' 
                ? 'text-sky-400 border-b-2 border-sky-400 pb-0.5' 
                : 'text-white/90 hover:text-sky-400'
            }`}
          >
            Contact
          </Link>

        </nav>

        {/* Far Right Section (Login Button & Mobile Hamburger) */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {currentUser ? (
            <button
              onClick={() => navigate(getUserPortalPath())}
              className="bg-sky-500 hover:bg-sky-400 text-white px-4 py-2 rounded-lg text-xs xl:text-sm font-bold transition-colors cursor-pointer"
            >
              {getPortalLabel()}
            </button>
          ) : (
            <Link 
              to="/login" 
              className="bg-sky-500 hover:bg-sky-400 text-white px-4 py-2 rounded-lg text-xs xl:text-sm font-bold transition-colors"
            >
              Login
            </Link>
          )}

          {/* Mobile Menu Hamburger */}
          <button 
            onClick={() => setMobileOpen(!mobileOpen)} 
            className="lg:hidden text-white p-1 hover:text-sky-400 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

      </div>

      {/* Mobile Drawer (Accordion Structure) */}
      {mobileOpen && (
        <div className="lg:hidden bg-blue-950 px-6 py-4 space-y-3 border-t border-blue-900/40 text-white text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-150">
          
          {/* Mobile 1. Home */}
          <Link onClick={closeMobileMenu} to="/" className="block py-1 text-white/90 hover:text-sky-400">
            Home
          </Link>

          {/* Mobile 2. About Us Accordion */}
          <div>
            <button 
              onClick={() => setMobileAboutOpen(!mobileAboutOpen)}
              className="w-full flex items-center justify-between py-1 text-white/90 hover:text-sky-400 text-left cursor-pointer"
            >
              <span>About Us</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${mobileAboutOpen ? 'rotate-180 text-sky-400' : ''}`} />
            </button>
            {mobileAboutOpen && (
              <div className="pl-4 py-1 space-y-2 border-l-2 border-sky-400/40 mt-1 text-xs text-slate-300">
                <Link onClick={closeMobileMenu} to="/about" className="block py-1 hover:text-sky-400">Our Story</Link>
                <Link onClick={closeMobileMenu} to="/blog" className="block py-1 hover:text-sky-400 font-medium">Blog</Link>
                <Link onClick={closeMobileMenu} to="/gallery" className="block py-1 hover:text-sky-400">Gallery</Link>
                <Link onClick={closeMobileMenu} to="/announcements" className="block py-1 hover:text-sky-400">Announcements</Link>
                <Link onClick={closeMobileMenu} to="/partners" className="block py-1 hover:text-sky-400 text-sky-300 font-semibold">Partner Institutions</Link>
              </div>
            )}
          </div>

          {/* Mobile 3. Courses Accordion */}
          <div>
            <button 
              onClick={() => setMobileCoursesOpen(!mobileCoursesOpen)}
              className="w-full flex items-center justify-between py-1 text-white/90 hover:text-sky-400 text-left cursor-pointer"
            >
              <span>Courses</span>
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${mobileCoursesOpen ? 'rotate-180 text-sky-400' : ''}`} />
            </button>
            {mobileCoursesOpen && (
              <div className="pl-4 py-1 space-y-2 border-l-2 border-sky-400/40 mt-1 text-xs text-slate-300">
                <Link onClick={closeMobileMenu} to="/programs" className="block py-1 hover:text-sky-400">All Programs</Link>
                <Link onClick={closeMobileMenu} to="/results" className="block py-1 hover:text-sky-400">Results / Toppers</Link>
              </div>
            )}
          </div>

          {/* Mobile 4. Faculty */}
          <Link onClick={closeMobileMenu} to="/faculty" className="block py-1 text-white/90 hover:text-sky-400">
            Faculty
          </Link>

          {/* Mobile 5. Prestige Wall */}
          <Link onClick={closeMobileMenu} to="/prestige-wall" className="block py-1 text-amber-300 font-bold hover:text-amber-200">
            Prestige Wall
          </Link>

          {/* Mobile 6. Parent's Hall */}
          <Link onClick={closeMobileMenu} to="/parent-hall" className="block py-1 text-white/90 hover:text-sky-400">
            Parent's Hall
          </Link>

          {/* Mobile 7. Admissions */}
          <Link onClick={closeMobileMenu} to="/admissions" className="block py-1 text-white/90 hover:text-sky-400">
            Admissions
          </Link>

          {/* Mobile 8. Contact */}
          <Link onClick={closeMobileMenu} to="/contact" className="block py-1 text-white/90 hover:text-sky-400">
            Contact
          </Link>

        </div>
      )}
    </header>
  );
}
