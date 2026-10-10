import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  ChevronDown, 
  Home, 
  Info, 
  BookOpen, 
  UserCheck, 
  Crown, 
  HeartHandshake, 
  GraduationCap, 
  Mail, 
  PhoneCall, 
  Compass, 
  FileText, 
  Star, 
  Image as ImageIcon, 
  Bell, 
  Building2, 
  ShieldCheck, 
  Trophy, 
  Send, 
  Award, 
  Sparkles, 
  Search, 
  Download,
  User,
  LogIn,
  Ticket,
  Calendar,
  FlaskConical
} from 'lucide-react';
import NavbarSearch from './NavbarSearch';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, userData } = useAuth();

  const currentPath = location.pathname;

  const applyUrl = currentUser ? '/apply' : '/signup?intent=admission&redirect=/apply';
  const scholarshipUrl = currentUser ? '/scholarships' : '/signup?intent=scholarship&redirect=/scholarships';

  const getUserPortalPath = () => {
    if (userData?.role === 'admin') return '/admin';
    if (userData?.role === 'teacher') return '/teacher';
    if (userData?.role === 'applicant') return '/applicant';
    return '/student';
  };

  const getPortalLabel = () => {
    if (userData?.role === 'admin') return 'Admin Portal';
    if (userData?.role === 'teacher') return 'Teacher Portal';
    if (userData?.role === 'applicant') return 'Candidate Portal';
    return 'Student Portal';
  };

  const isAboutActive = ['/about', '/blog', '/student-of-the-month', '/gallery', '/announcements', '/partners'].some(p => currentPath.startsWith(p));
  const isCoursesActive = ['/courses', '/programs', '/results'].some(p => currentPath.startsWith(p));
  const isAdmissionsActive = ['/admissions', '/apply', '/scholarships', '/scholarship-tests', '/scholarship-roll-numbers', '/scholarship-results', '/prospectus'].some(p => currentPath.startsWith(p));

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

        {/* Center/Right Section (Desktop Menu with Crisp White Text) */}
        <nav className="hidden lg:flex items-center gap-2 xl:gap-3.5 text-xs xl:text-sm font-semibold whitespace-nowrap">
          
          {/* 1. Home */}
          <Link 
            to="/" 
            className={`transition-colors py-1 ${
              currentPath === '/' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            <span>Home</span>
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
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-60 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/about" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/about' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Compass className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Our Story</span>
                </Link>
                <Link 
                  to="/blog" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath.startsWith('/blog') ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <FileText className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Blog & Articles</span>
                </Link>
                <Link 
                  to="/student-of-the-month" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-amber-700 transition-colors ${currentPath === '/student-of-the-month' ? 'text-amber-700 font-bold bg-amber-50/60' : ''}`}
                >
                  <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Student of the Month</span>
                </Link>
                <Link 
                  to="/gallery" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/gallery' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Gallery</span>
                </Link>
                <Link 
                  to="/announcements" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/announcements' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Bell className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>Announcements</span>
                </Link>
                <Link 
                  to="/newsletter" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/newsletter' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Mail className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Monthly Newsletter</span>
                </Link>
                <Link 
                  to="/partners" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/partners' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Building2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Partner Institutions</span>
                </Link>
                <Link 
                  to="/verify" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-amber-50 hover:text-amber-700 font-semibold border-t border-slate-100 transition-colors ${currentPath.startsWith('/verify') ? 'text-amber-700 font-bold bg-amber-50/60' : 'text-amber-600'}`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Verify Credentials</span>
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
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-52 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/programs" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/programs' || currentPath === '/courses' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>All Programs</span>
                </Link>
                <Link 
                  to="/results" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/results' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Results / Toppers</span>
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
            <span>Faculty</span>
          </Link>

          {/* Workbench */}
          <Link 
            to="/research-workbench" 
            className={`transition-colors py-1 flex items-center gap-1 ${
              currentPath === '/research-workbench' 
                ? 'text-sky-400 font-bold border-b-2 border-sky-400 pb-0.5' 
                : 'text-white hover:text-sky-400'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Workbench</span>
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
            <span>Prestige Wall</span>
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
            <span>Parent's Hall</span>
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
            <div className="absolute top-full left-0 pt-2 hidden group-hover:block w-60 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="bg-white rounded-xl shadow-xl border border-slate-100 py-2 text-slate-800 text-xs xl:text-sm overflow-hidden">
                <Link 
                  to="/signup" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-amber-50 hover:text-amber-800 font-bold transition-colors ${currentPath === '/signup' ? 'text-amber-800 font-bold bg-amber-50/60' : ''}`}
                >
                  <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Candidate Sign Up</span>
                </Link>
                <Link 
                  to="/admissions" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/admissions' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <FileText className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Admissions Overview</span>
                </Link>
                <Link 
                  to={applyUrl} 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/apply' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Send className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Apply Online</span>
                </Link>
                <Link 
                  to={scholarshipUrl} 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/scholarships' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Scholarship Form</span>
                </Link>
                <Link 
                  to="/scholarship-tests" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-amber-700 font-bold transition-colors ${currentPath === '/scholarship-tests' ? 'text-amber-700 font-extrabold bg-amber-50/60' : ''}`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Scholarship Tests</span>
                </Link>
                <Link 
                  to="/scholarship-roll-numbers" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-amber-700 font-bold transition-colors ${currentPath === '/scholarship-roll-numbers' ? 'text-amber-700 font-extrabold bg-amber-50/60' : ''}`}
                >
                  <Ticket className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Scholarship Roll Numbers</span>
                </Link>
                <Link 
                  to="/scholarship-results" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-amber-700 font-bold transition-colors ${currentPath === '/scholarship-results' ? 'text-amber-700 font-extrabold bg-amber-50/60' : ''}`}
                >
                  <Search className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Scholarship Results</span>
                </Link>
                <Link 
                  to="/exam-slips" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-blue-900 font-bold transition-colors ${currentPath === '/exam-slips' || currentPath === '/exam-roll-numbers' ? 'text-blue-900 font-extrabold bg-blue-50/70' : ''}`}
                >
                  <Ticket className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                  <span>Exam Admit Cards</span>
                </Link>
                <Link 
                  to="/academic-calendar" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-amber-600 font-bold transition-colors ${currentPath === '/academic-calendar' ? 'text-amber-600 font-extrabold bg-amber-50/60' : ''}`}
                >
                  <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Academic Calendar</span>
                </Link>
                <Link 
                  to="/events" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-emerald-700 font-bold transition-colors ${currentPath === '/events' ? 'text-emerald-700 font-extrabold bg-emerald-50/60' : ''}`}
                >
                  <Ticket className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Upcoming Events &amp; Passes</span>
                </Link>
                <Link 
                  to="/prospectus" 
                  className={`flex items-center gap-2 px-4 py-2 hover:bg-sky-50 hover:text-sky-600 transition-colors ${currentPath === '/prospectus' ? 'text-sky-600 font-bold bg-sky-50/60' : ''}`}
                >
                  <Download className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span>Download Prospectus</span>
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
            <span>Newsletter</span>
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
            <span>Contact</span>
          </Link>

        </nav>

        {/* Right Section: Real-time Search, Auth Button & Mobile Trigger */}
        <div className="flex items-center gap-3 flex-shrink-0">
          
          {/* Desktop Search Bar */}
          <div className="hidden lg:block">
            <NavbarSearch />
          </div>

          {currentUser ? (
            <button 
              onClick={() => navigate(getUserPortalPath())} 
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-1.5 rounded-lg text-xs xl:text-sm font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span>{getPortalLabel()}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link 
                to="/signup" 
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-1.5 rounded-lg text-xs xl:text-sm font-bold transition-colors shadow-xs"
              >
                Sign Up
              </Link>
              <Link 
                to="/login" 
                className="bg-sky-500 hover:bg-sky-400 text-white px-3.5 py-1.5 rounded-lg text-xs xl:text-sm font-bold transition-colors flex items-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Login</span>
              </Link>
            </div>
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

      {/* Mobile Drawer (Clean Professional Multi-Column Layout with Relatable Icons for EVERY Item) */}
      {mobileOpen && (
        <div className="lg:hidden bg-blue-950 px-6 py-6 border-t border-blue-900/80 text-white space-y-6 animate-in fade-in slide-in-from-top-2 duration-150 shadow-2xl">
          
          {/* Mobile Real-time Search */}
          <div className="pb-2 border-b border-blue-900/80">
            <NavbarSearch isMobile onCloseMobile={closeMobileMenu} />
          </div>

          {/* Columns Section */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
            
            {/* Column 1: Quick Links */}
            <div className="space-y-2">
              <span className="text-amber-400 font-extrabold text-xs uppercase tracking-wider mb-2.5 block border-b border-amber-500/30 pb-1">
                Quick Links
              </span>
              <Link
                onClick={closeMobileMenu}
                to="/"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Home</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/faculty"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/faculty' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Faculty</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/research-workbench"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/research-workbench' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Workbench</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/prestige-wall"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/prestige-wall' ? 'text-amber-300 font-extrabold' : 'text-amber-300 hover:text-amber-200 font-bold'
                }`}
              >
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Prestige Wall</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/parent-hall"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/parent-hall' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <HeartHandshake className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Parent's Hall</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/newsletter"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/newsletter' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Monthly Newsletter</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/contact"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/contact' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Contact Us</span>
              </Link>
            </div>

            {/* Column 2: Admissions & Aid */}
            <div className="space-y-2">
              <span className="text-amber-400 font-extrabold text-xs uppercase tracking-wider mb-2.5 block border-b border-amber-500/30 pb-1">
                Admissions & Aid
              </span>
              <Link
                onClick={closeMobileMenu}
                to="/admissions"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/admissions' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Admissions Overview</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to={applyUrl}
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/apply' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Send className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Apply Online</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to={scholarshipUrl}
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/scholarships' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Scholarship Form</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarship-tests"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/scholarship-tests' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Scholarship Tests</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarship-roll-numbers"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/scholarship-roll-numbers' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Scholarship Roll Numbers</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/scholarship-results"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/scholarship-results' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Scholarship Results</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/exam-slips"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/exam-slips' || currentPath === '/exam-roll-numbers' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Exam Admit Cards</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/prospectus"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/prospectus' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Download Prospectus</span>
              </Link>
            </div>

            {/* Column 3: Programs & About */}
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <span className="text-amber-400 font-extrabold text-xs uppercase tracking-wider mb-2.5 block border-b border-amber-500/30 pb-1">
                Programs & About
              </span>
              <Link
                onClick={closeMobileMenu}
                to="/programs"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/programs' || currentPath === '/courses' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>All Programs</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/results"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/results' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Results / Toppers</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/about"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/about' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Our Story</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/blog"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath.startsWith('/blog') ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Blog & Articles</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/student-of-the-month"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/student-of-the-month' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Student of Month</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/gallery"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath === '/gallery' ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Gallery</span>
              </Link>
              <Link
                onClick={closeMobileMenu}
                to="/verify"
                className={`text-xs py-1 transition-colors flex items-center gap-2 ${
                  currentPath.startsWith('/verify') ? 'text-amber-300 font-extrabold' : 'text-white hover:text-amber-300 font-semibold'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Verify Credentials Registry</span>
              </Link>
            </div>

          </div>

          {/* Bottom Footer Section in Mobile Drawer */}
          <div className="pt-4 border-t border-blue-900/80 flex items-center justify-between gap-3">
            {currentUser ? (
              <button 
                onClick={() => {
                  closeMobileMenu();
                  navigate(getUserPortalPath());
                }} 
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl text-xs font-extrabold shadow-md transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>{getPortalLabel()}</span>
              </button>
            ) : (
              <Link 
                onClick={closeMobileMenu}
                to="/login" 
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-2 rounded-xl text-xs font-extrabold shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Login Portal</span>
              </Link>
            )}

            <Link 
              onClick={closeMobileMenu}
              to="/contact" 
              className="border border-white/40 hover:border-amber-400 text-white hover:text-amber-300 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span>Contact Us</span>
            </Link>
          </div>

        </div>
      )}
    </header>
  );
}
