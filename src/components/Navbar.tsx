import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ChevronDown } from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const isAboutActive = ['/about', '/blog', '/student-of-the-month', '/gallery', '/announcements', '/partners'].some(p => currentPath.startsWith(p));
  const isCoursesActive = ['/courses', '/programs', '/results'].some(p => currentPath.startsWith(p));
  const isAdmissionsActive = ['/admissions', '/apply', '/scholarships', '/scholarship-tests', '/scholarship-results', '/prospectus'].some(p => currentPath.startsWith(p));

  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <header className="w-full bg-blue-950 sticky top-0 z-50 shadow-md font-['Poppins',sans-serif]">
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

        {/* Center/Right Section (Desktop Menu with Crisp Pure White Text) */}
        <nav className="hidden lg:flex items-center gap-3 xl:gap-4 text-xs xl:text-sm font-semibold">
          
          {/* 1. Home */}
          <Link 
            to="/" 
            className={`transition-colors py-1 ${
              currentPath === '/' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            Home
          </Link>

          {/* 2. About Us ▾ */}
          <div className="relative group py-1">
            <button 
              className={`flex items-center gap-1 transition-colors cursor-pointer ${
                isAboutActive 
                  ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                  : 'text-white group-hover:text-sky-400'
              }`}
            >
              <span>About Us</span>
              <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>

            {/* Dropdown Menu */}
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-56 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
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
                  Blog & Articles
                </Link>
                <Link 
                  to="/student-of-the-month" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-amber-700 transition-colors ${currentPath === '/student-of-the-month' ? 'text-amber-700 font-bold bg-amber-50/60' : ''}`}
                >
                  Student of the Month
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
                  to="/newsletter" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/newsletter' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Monthly Newsletter
                </Link>
                <Link 
                  to="/partners" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/partners' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Partner Institutions
                </Link>
                <Link 
                  to="/verify" 
                  className={`block px-4 py-2 hover:bg-amber-50 hover:text-amber-700 font-semibold border-t border-slate-100 transition-colors ${currentPath.startsWith('/verify') ? 'text-amber-700 font-bold bg-amber-50/60' : 'text-amber-600'}`}
                >
                  Verify Credentials
                </Link>
              </div>
            </div>
          </div>

          {/* 3. Courses ▾ */}
          <div className="relative group py-1">
            <button 
              className={`flex items-center gap-1 transition-colors cursor-pointer ${
                isCoursesActive 
                  ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                  : 'text-white group-hover:text-sky-400'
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
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            Faculty
          </Link>

          {/* 5. Prestige Wall */}
          <Link 
            to="/prestige-wall" 
            className={`transition-colors py-1 ${
              currentPath === '/prestige-wall' 
                ? 'text-amber-300 font-extrabold border-b-2 border-amber-300 pb-0.5' 
                : 'text-amber-300 hover:text-amber-200 font-bold'
            }`}
          >
            Prestige Wall
          </Link>

          {/* 6. Parent's Hall */}
          <Link 
            to="/parent-hall" 
            className={`transition-colors py-1 ${
              currentPath === '/parent-hall' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            Parent's Hall
          </Link>

          {/* 7. Admissions ▾ */}
          <div className="relative group py-1">
            <button 
              className={`flex items-center gap-1 transition-colors cursor-pointer ${
                isAdmissionsActive 
                  ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                  : 'text-white group-hover:text-sky-400'
              }`}
            >
              <span>Admissions</span>
              <ChevronDown className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180" />
            </button>

            {/* Dropdown Menu */}
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-56 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/admissions" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/admissions' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Admissions Overview
                </Link>
                <Link 
                  to="/apply" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/apply' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Apply Online
                </Link>
                <Link 
                  to="/scholarships" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/scholarships' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Scholarships & Aid
                </Link>
                <Link 
                  to="/scholarship-tests" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-amber-700 font-bold transition-colors ${currentPath === '/scholarship-tests' ? 'text-amber-700 font-extrabold bg-amber-50/60' : ''}`}
                >
                  Scholarship Tests (Guest)
                </Link>
                <Link 
                  to="/scholarship-results" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-amber-700 font-bold transition-colors ${currentPath === '/scholarship-results' ? 'text-amber-700 font-extrabold bg-amber-50/60' : ''}`}
                >
                  Scholarship Results
                </Link>
                <Link 
                  to="/prospectus" 
                  className={`block px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/prospectus' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  Download Prospectus
                </Link>
              </div>
            </div>
          </div>

          {/* 8. Newsletter */}
          <Link 
            to="/newsletter" 
            className={`transition-colors py-1 ${
              currentPath === '/newsletter' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            Newsletter
          </Link>

          {/* 9. Contact */}
          <Link 
            to="/contact" 
            className={`transition-colors py-1 ${
              currentPath === '/contact' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            Contact
          </Link>

        </nav>

        {/* Right Section: Auth Button & Mobile Trigger */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {currentUser ? (
            <button 
              onClick={() => navigate(getUserPortalPath())} 
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-lg text-xs xl:text-sm font-bold shadow-xs transition-colors cursor-pointer"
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

      {/* Mobile Drawer (Organized 2-Column Grid Layout with Crisp Legible Cards) */}
      {mobileOpen && (
        <div className="lg:hidden bg-blue-950 px-5 py-5 space-y-5 border-t border-blue-900/60 text-white animate-in fade-in slide-in-from-top-2 duration-150">
          
          {/* Section 1: Quick Navigation */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 block px-1">
              Quick Links
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                onClick={closeMobileMenu}
                to="/"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Home
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/faculty"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/faculty' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Faculty
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/prestige-wall"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/prestige-wall' 
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300' 
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                Prestige Wall
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/parent-hall"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/parent-hall' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Parent's Hall
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/newsletter"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/newsletter' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Newsletter
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/contact"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/contact' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Contact
              </Link>
            </div>
          </div>

          {/* Section 2: Admissions & Scholarships */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 block px-1">
              Admissions & Scholarships
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                onClick={closeMobileMenu}
                to="/admissions"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/admissions' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Admissions Overview
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/apply"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/apply' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Apply Online
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarships"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/scholarships' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Scholarships & Aid
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarship-tests"
                className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                  currentPath === '/scholarship-tests' 
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300' 
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                Scholarship Tests
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarship-results"
                className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-all ${
                  currentPath === '/scholarship-results' 
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300' 
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                Scholarship Results
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/prospectus"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/prospectus' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Prospectus
              </Link>
            </div>
          </div>

          {/* Section 3: Academic Programs */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 block px-1">
              Courses & Programs
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                onClick={closeMobileMenu}
                to="/programs"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/programs' || currentPath === '/courses' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                All Programs
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/results"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/results' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Results / Toppers
              </Link>
            </div>
          </div>

          {/* Section 4: About & Community */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 block px-1">
              About Us & Resources
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Link
                onClick={closeMobileMenu}
                to="/about"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/about' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Our Story
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/blog"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath.startsWith('/blog') 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Blog & Articles
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/student-of-the-month"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/student-of-the-month' 
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Student of Month
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/gallery"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/gallery' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Gallery
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/announcements"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/announcements' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Announcements
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/partners"
                className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                  currentPath === '/partners' 
                    ? 'bg-sky-500/25 border-sky-400 text-sky-300' 
                    : 'bg-blue-900/80 border-blue-800 text-white hover:bg-blue-900 hover:text-sky-300'
                }`}
              >
                Partners
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/verify"
                className={`px-3 py-2.5 rounded-xl border text-xs font-extrabold transition-all col-span-2 text-center ${
                  currentPath.startsWith('/verify') 
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300' 
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                Verify Credentials Registry
              </Link>
            </div>
          </div>

        </div>
      )}
    </header>
  );
}
