import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { 
  LayoutDashboard, 
  FileText, 
  Award, 
  Bell, 
  HelpCircle, 
  LogOut, 
  Menu, 
  X, 
  User, 
  BookOpen
} from 'lucide-react';

export default function TeacherLayout() {
  const { userData, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/teacher', icon: LayoutDashboard, label: 'Teacher Dashboard', end: true },
    { to: '/teacher/tests', icon: FileText, label: 'Manage Tests' },
    { to: '/teacher/results', icon: Award, label: 'Results Management' },
    { to: '/teacher/announcements', icon: Bell, label: 'Course Announcements' },
    { to: '/teacher/inquiries', icon: HelpCircle, label: 'Student Inquiries' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-['Poppins',sans-serif]">
      {/* Top Header */}
      <header className="bg-slate-800 text-white border-b border-slate-700 h-20 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="bg-white p-2 rounded-xl">
            <Logo />
          </div>
          <span className="hidden md:inline-block bg-sky-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Faculty Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
            {userData?.displayName ? userData.displayName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-bold text-white leading-tight">{userData?.displayName || 'Faculty Member'}</div>
            <div className="text-xs text-sky-300 font-medium">Instructor / Faculty</div>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-xl transition-colors ml-2 cursor-pointer"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Blue/Grey Sidebar */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30 w-68 bg-slate-800 text-slate-300 border-r border-slate-700 pt-6 px-4 flex flex-col justify-between transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          top-20 lg:top-0
        `}>
          <div className="space-y-6">
            <div className="px-3">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Faculty Workspace
              </p>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30 font-bold' 
                          : 'text-slate-300 hover:bg-slate-700/80 hover:text-white'}
                      `}
                    >
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="p-4 mb-6 bg-slate-700/60 rounded-2xl space-y-2 border border-slate-600/60">
            <div className="flex items-center gap-2 text-xs text-sky-300 font-bold uppercase tracking-wider">
              <BookOpen className="w-4 h-4 text-sky-400" />
              <span>Assigned Scope</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              You are authorized to manage tests, publish scorecards, and post circulars for your assigned course batches.
            </p>
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {sidebarOpen && (
          <div 
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-xs"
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
