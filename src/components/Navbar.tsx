import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Phone, LogOut, LayoutDashboard, ShieldCheck, GraduationCap, LogIn } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userData, signOut } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const getUserPortalPath = () => {
    if (userData?.role === 'admin') return '/admin';
    if (userData?.role === 'teacher') return '/teacher';
    return '/student';
  };

  const getUserPortalIcon = () => {
    if (userData?.role === 'admin') return <ShieldCheck className="w-4 h-4 text-amber-600" />;
    if (userData?.role === 'teacher') return <GraduationCap className="w-4 h-4 text-sky-600" />;
    return <LayoutDashboard className="w-4 h-4 text-blue-600" />;
  };

  const getPortalLabel = () => {
    if (userData?.role === 'admin') return 'Admin Portal';
    if (userData?.role === 'teacher') return 'Teacher Portal';
    return 'Student Portal';
  };

  return (
    <>
      {/* Top Bar Info Strip */}
      <div className="bg-[#1E3A8A] text-white text-xs py-2 px-4 sm:px-8 font-['Poppins',sans-serif]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              +92 (51) 843-2910 / +92 300 5491203
            </span>
            <span className="hidden md:inline text-blue-200">·</span>
            <span className="hidden md:inline text-blue-100 italic">Tagline: Fides, Veritas, Ingenium</span>
          </div>
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => navigate(getUserPortalPath())} 
                  className="flex items-center gap-1.5 hover:text-amber-300 transition-colors font-semibold text-amber-400 cursor-pointer"
                >
                  <span>{getPortalLabel()}</span>
                </button>
                <button 
                  onClick={handleLogout}
                  className="text-blue-200 hover:text-red-300 transition-colors text-xs cursor-pointer"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button 
                onClick={() => navigate('/login')} 
                className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-3 py-1 rounded-md text-xs transition-colors cursor-pointer shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs font-['Poppins',sans-serif]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 sm:h-24 flex items-center justify-between">
          
          {/* Logo Component */}
          <Logo />

          {/* Desktop Nav Links */}
          <nav className="hidden xl:flex items-center gap-1 text-sm font-medium text-slate-700">
            <Link to="/" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Home
            </Link>
            <Link to="/about" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/about' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              About Us
            </Link>
            
            {/* Courses Dropdown */}
            <div className="relative" onMouseLeave={() => setCoursesOpen(false)}>
              <button 
                onMouseEnter={() => setCoursesOpen(true)}
                onClick={() => navigate('/courses')}
                className={`px-3 py-2 rounded-lg transition-colors flex items-center gap-1 cursor-pointer ${location.pathname.startsWith('/courses') ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}
              >
                Courses <ChevronDown className="w-4 h-4 text-slate-500" />
              </button>
              {coursesOpen && (
                <div className="absolute top-full left-0 w-72 bg-white rounded-xl shadow-xl border border-slate-100 py-2 mt-1 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Course Categories</div>
                  <Link to="/courses?category=Test+Preparation" className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-900 font-medium">
                    Test Preparation (Cadet, ISSB, MDCAT)
                  </Link>
                  <Link to="/courses?category=School+%26+College+Tuition" className="block px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-900 font-medium">
                    School & College Tuition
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

            <Link to="/faculty" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/faculty' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Faculty
            </Link>
            <Link to="/results" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/results' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Results
            </Link>
            <Link to="/gallery" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/gallery' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Gallery
            </Link>
            <Link to="/admissions" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/admissions' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Admissions
            </Link>
            <Link to="/announcements" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/announcements' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Announcements
            </Link>
            <Link to="/contact" className={`px-3 py-2 rounded-lg transition-colors ${location.pathname === '/contact' ? 'text-blue-900 bg-blue-50 font-semibold' : 'hover:text-blue-900 hover:bg-slate-50'}`}>
              Contact
            </Link>
          </nav>

          {/* CTA Buttons & User State */}
          <div className="hidden lg:flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate(getUserPortalPath())}
                  className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-900 font-semibold px-4 py-2.5 rounded-xl border border-blue-200 transition-all text-sm cursor-pointer shadow-xs"
                >
                  {getUserPortalIcon()}
                  <span>{getPortalLabel()}</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 font-semibold px-3 py-2.5 rounded-xl transition-all text-sm cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center gap-2 text-blue-900 hover:text-blue-700 font-semibold px-4 py-2.5 rounded-xl border border-blue-200 hover:bg-blue-50 transition-all text-sm cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-blue-600" />
                  <span>Login</span>
                </button>
                <Link 
                  to="/apply" 
                  className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold px-5 py-2.5 rounded-xl shadow-sm hover:shadow transition-all text-sm tracking-wide"
                >
                  Apply Now
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="xl:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

        </div>

        {/* Mobile Navigation Drawer */}
        {isOpen && (
          <div className="xl:hidden bg-white border-b border-slate-200 px-6 py-6 space-y-3 shadow-xl font-['Poppins',sans-serif]">
            <Link onClick={() => setIsOpen(false)} to="/" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Home</Link>
            <Link onClick={() => setIsOpen(false)} to="/about" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">About Us</Link>
            <Link onClick={() => setIsOpen(false)} to="/courses" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Courses</Link>
            <Link onClick={() => setIsOpen(false)} to="/faculty" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Faculty</Link>
            <Link onClick={() => setIsOpen(false)} to="/results" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Results / Toppers</Link>
            <Link onClick={() => setIsOpen(false)} to="/gallery" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Gallery</Link>
            <Link onClick={() => setIsOpen(false)} to="/admissions" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Admissions & Forms</Link>
            <Link onClick={() => setIsOpen(false)} to="/announcements" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Announcements</Link>
            <Link onClick={() => setIsOpen(false)} to="/contact" className="block py-2 text-base font-semibold text-slate-800 hover:text-blue-900">Contact Us</Link>
            <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
              {currentUser ? (
                <>
                  <button onClick={() => { setIsOpen(false); navigate(getUserPortalPath()); }} className="w-full text-center py-3 bg-blue-900 text-white font-bold rounded-xl">
                    {getPortalLabel()}
                  </button>
                  <button onClick={() => { setIsOpen(false); handleLogout(); }} className="w-full text-center py-3 bg-slate-100 text-red-600 font-bold rounded-xl">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => { setIsOpen(false); navigate('/login'); }} className="w-full flex items-center justify-center gap-2 py-3 bg-blue-50 text-blue-900 font-bold rounded-xl border border-blue-200">
                    <LogIn className="w-4 h-4 text-blue-600" />
                    <span>Login</span>
                  </button>
                  <Link onClick={() => setIsOpen(false)} to="/admissions" className="w-full text-center py-3 bg-amber-500 font-bold rounded-xl text-slate-900">
                    Apply For Admission
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
