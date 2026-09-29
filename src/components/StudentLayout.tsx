import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { 
  LayoutDashboard, 
  BookOpen, 
  FileText, 
  Award, 
  CreditCard, 
  Bell, 
  HelpCircle, 
  LogOut, 
  Menu, 
  X, 
  User
} from 'lucide-react';

export default function StudentLayout() {
  const { userData, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/student', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/student/courses', icon: BookOpen, label: 'My Courses' },
    { to: '/student/tests', icon: FileText, label: 'My Tests' },
    { to: '/student/results', icon: Award, label: 'My Results' },
    { to: '/student/fees', icon: CreditCard, label: 'Fee Status' },
    { to: '/student/announcements', icon: Bell, label: 'Announcements' },
    { to: '/student/inquiries', icon: HelpCircle, label: 'Inquiries Inbox' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Poppins',sans-serif]">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 h-20 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-xs">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <Logo />
          <span className="hidden md:inline-block bg-blue-100 text-blue-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Student Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-900 text-amber-400 font-bold flex items-center justify-center text-sm shadow-sm">
            {userData?.displayName ? userData.displayName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-bold text-slate-900 leading-tight">{userData?.displayName || 'Student'}</div>
            <div className="text-xs text-slate-500">{userData?.email || 'student@iss.edu.pk'}</div>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors ml-2 cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Sidebar for Desktop & Mobile Overlay */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 pt-6 px-4 flex flex-col justify-between transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          top-20 lg:top-0
        `}>
          <div className="space-y-6">
            <div className="px-3">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Main Navigation
              </p>
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-blue-900 text-amber-400 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-blue-50 hover:text-blue-900'}
                      `}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="p-4 mb-6 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
            <div className="text-xs font-bold text-slate-900">Need Academic Support?</div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Submit academic inquiries or test reviews directly via your Inquiries Inbox.
            </p>
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {sidebarOpen && (
          <div 
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
