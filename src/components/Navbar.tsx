import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();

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

  return (
    <header className="w-full bg-blue-950">
      <div className="w-full flex justify-between items-center px-4 md:px-6 py-4">
        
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

        {/* Center/Right Section (Nav Links) */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium">
          <Link to="/" className="text-white/90 hover:text-sky-400 transition-colors">Home</Link>
          <Link to="/about" className="text-white/90 hover:text-sky-400 transition-colors">About Us</Link>
          <Link to="/courses" className="text-white/90 hover:text-sky-400 transition-colors">Courses</Link>
          <Link to="/faculty" className="text-white/90 hover:text-sky-400 transition-colors">Faculty</Link>
          <Link to="/results" className="text-white/90 hover:text-sky-400 transition-colors">Results / Toppers</Link>
          <Link to="/gallery" className="text-white/90 hover:text-sky-400 transition-colors">Gallery</Link>
          <Link to="/admissions" className="text-white/90 hover:text-sky-400 transition-colors">Admissions</Link>
          <Link to="/contact" className="text-white/90 hover:text-sky-400 transition-colors">Contact</Link>
        </nav>

        {/* Far Right Section (Login Button & Mobile Hamburger) */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {currentUser ? (
            <button
              onClick={() => navigate(getUserPortalPath())}
              className="bg-sky-500 hover:bg-sky-400 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors"
            >
              {getPortalLabel()}
            </button>
          ) : (
            <Link 
              to="/login" 
              className="bg-sky-500 hover:bg-sky-400 text-white px-5 py-2 rounded-lg text-sm font-bold transition-colors"
            >
              Login
            </Link>
          )}

          {/* Mobile Menu Hamburger */}
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="lg:hidden text-white p-1 hover:text-sky-400 transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {isOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

      </div>

      {/* Flat Mobile Menu (when opened) */}
      {isOpen && (
        <div className="lg:hidden bg-blue-950 px-6 py-4 space-y-3 border-t border-blue-900/40 text-white text-base font-medium">
          <Link onClick={() => setIsOpen(false)} to="/" className="block py-1 text-white/90 hover:text-sky-400">Home</Link>
          <Link onClick={() => setIsOpen(false)} to="/about" className="block py-1 text-white/90 hover:text-sky-400">About Us</Link>
          <Link onClick={() => setIsOpen(false)} to="/courses" className="block py-1 text-white/90 hover:text-sky-400">Courses</Link>
          <Link onClick={() => setIsOpen(false)} to="/faculty" className="block py-1 text-white/90 hover:text-sky-400">Faculty</Link>
          <Link onClick={() => setIsOpen(false)} to="/results" className="block py-1 text-white/90 hover:text-sky-400">Results / Toppers</Link>
          <Link onClick={() => setIsOpen(false)} to="/gallery" className="block py-1 text-white/90 hover:text-sky-400">Gallery</Link>
          <Link onClick={() => setIsOpen(false)} to="/admissions" className="block py-1 text-white/90 hover:text-sky-400">Admissions</Link>
          <Link onClick={() => setIsOpen(false)} to="/contact" className="block py-1 text-white/90 hover:text-sky-400">Contact</Link>
        </div>
      )}
    </header>
  );
}
