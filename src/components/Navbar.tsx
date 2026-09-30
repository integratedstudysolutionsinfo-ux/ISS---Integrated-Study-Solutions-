import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, LayoutDashboard, ShieldCheck, GraduationCap, LogIn } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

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
    if (userData?.role === 'admin') return <ShieldCheck className="w-4 h-4 text-amber-500" />;
    if (userData?.role === 'teacher') return <GraduationCap className="w-4 h-4 text-sky-500" />;
    return <LayoutDashboard className="w-4 h-4 text-blue-500" />;
  };

  const getPortalLabel = () => {
    if (userData?.role === 'admin') return 'Admin Portal';
    if (userData?.role === 'teacher') return 'Teacher Portal';
    return 'Student Portal';
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs font-['Poppins',sans-serif]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 min-h-20 md:min-h-24 flex items-center justify-between gap-3">
        
        {/* Logo Component */}
        <Logo imageClassName="max-w-[150px] sm:max-w-[180px] md:max-w-[220px]" />

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1.5 text-xs xl:text-sm font-semibold text-slate-700 whitespace-nowrap">
          <Link 
            to="/" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Home
          </Link>
          <Link 
            to="/about" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/about' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            About Us
          </Link>
          
          {/* Courses Dropdown */}
          <div className="relative" onMouseLeave={() => setCoursesOpen(false)}>
            <button 
              onMouseEnter={() => setCoursesOpen(true)}
              onClick={() => navigate('/courses')}
              className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${
                location.pathname.startsWith('/courses') ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
              }`}
            >
              <span>Courses</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>
            {coursesOpen && (
              <div className="absolute top-full left-0 w-72 bg-white rounded-xl shadow-xl border border-slate-100 py-2 mt-1 animate-in fade-in slide-in-from-top-2 duration-150 z-50">
                <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Course Categories</div>
                <Link to="/courses?category=Test+Preparation" className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-900 font-medium">
                  Test Preparation (Cadet, ISSB, MDCAT)
                </Link>
                <Link to="/courses?category=School+%26+College+Tuition" className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-900 font-medium">
                  School &amp; College Tuition
                </Link>
                <Link to="/courses?category=Languages+%26+Skills" className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-900 font-medium">
                  Languages (IELTS, TOEFL, PTE)
                </Link>
                <div className="border-t border-slate-100 my-1"></div>
                <Link to="/courses" className="block px-4 py-2 text-xs text-blue-600 hover:bg-blue-50 font-semibold">
                  View All Courses →
                </Link>
              </div>
            )}
          </div>

          <Link 
            to="/faculty" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/faculty' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Faculty
          </Link>
          <Link 
            to="/results" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/results' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Results
          </Link>
          <Link 
            to="/gallery" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/gallery' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Gallery
          </Link>
          <Link 
            to="/admissions" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/admissions' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Admissions
          </Link>
          <Link 
            to="/announcements" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/announcements' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Announcements
          </Link>
          <Link 
            to="/contact" 
            className={`px-2.5 xl:px-3 py-2 rounded-lg transition-colors ${
              location.pathname === '/contact' ? 'text-blue-900 bg-blue-50 font-bold' : 'hover:text-blue-900 hover:bg-slate-50'
            }`}
          >
            Contact
          </Link>
        </nav>

        {/* Action Controls & Mobile Navigation Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {currentUser ? (
            <button
              onClick={() => navigate(getUserPortalPath())}
              className="flex items-center gap-1.5 bg-blue-900 hover:bg-blue-800 text-white font-bold px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl shadow-xs transition-all text-xs sm:text-sm cursor-pointer whitespace-nowrap"
            >
              {getUserPortalIcon()}
              <span>{getPortalLabel()}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => navigate('/login')}
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl shadow-sm hover:shadow transition-all text-xs sm:text-sm cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>Login</span>
              </button>

              <Link 
                to="/apply" 
                className="hidden xl:inline-flex bg-blue-900 hover:bg-blue-800 text-white font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all text-xs sm:text-sm tracking-wide whitespace-nowrap"
              >
                Apply Now
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-6 py-6 space-y-3 shadow-xl font-['Poppins',sans-serif]">
          <Link onClick={() => setIsOpen(false)} to="/" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Home</Link>
          <Link onClick={() => setIsOpen(false)} to="/about" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">About Us</Link>
          <Link onClick={() => setIsOpen(false)} to="/courses" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Courses</Link>
          <Link onClick={() => setIsOpen(false)} to="/faculty" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Faculty</Link>
          <Link onClick={() => setIsOpen(false)} to="/results" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Results / Toppers</Link>
          <Link onClick={() => setIsOpen(false)} to="/gallery" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Gallery</Link>
          <Link onClick={() => setIsOpen(false)} to="/admissions" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Admissions &amp; Forms</Link>
          <Link onClick={() => setIsOpen(false)} to="/announcements" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Announcements</Link>
          <Link onClick={() => setIsOpen(false)} to="/contact" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Contact Us</Link>
          <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
            {currentUser ? (
              <button onClick={() => { setIsOpen(false); navigate(getUserPortalPath()); }} className="w-full text-center py-3 bg-blue-900 text-white font-bold rounded-xl flex items-center justify-center gap-2">
                {getUserPortalIcon()}
                <span>{getPortalLabel()}</span>
              </button>
            ) : (
              <>
                <button onClick={() => { setIsOpen(false); navigate('/login'); }} className="w-full flex items-center justify-center gap-2 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-xs">
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </button>
                <Link onClick={() => setIsOpen(false)} to="/apply" className="w-full text-center py-3 bg-blue-900 text-white font-bold rounded-xl">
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
