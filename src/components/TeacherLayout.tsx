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
  UserCheck,
  MessageSquare,
  FlaskConical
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
    { to: '/teacher/attendance', icon: UserCheck, label: 'Student Attendance' },
    { to: '/teacher/tests', icon: FileText, label: 'Manage Tests' },
    { to: '/teacher/results', icon: Award, label: 'Results Management' },
    { to: '/teacher/announcements', icon: Bell, label: 'Course Announcements' },
    { to: '/teacher/dockets', icon: MessageSquare, label: 'Faculty Memos & Dockets' },
    { to: '/research-workbench', icon: FlaskConical, label: 'Workbench' },
    { to: '/teacher/inquiries', icon: HelpCircle, label: 'Student Inquiries' },
  ];

  const displayName = userData?.displayName || 'Faculty Member';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-['Poppins',sans-serif]">
      {/* Top Header */}
      <header className="bg-[#0a0e1a] text-white border-b border-slate-800 h-16 sm:h-20 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-3 sm:gap-4 overflow-hidden">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          
          <Logo 
            imageClassName="max-w-[140px] sm:max-w-[190px]" 
            textColor="text-white"
            taglineColor="text-sky-400"
          />

          <span className="hidden sm:inline-block bg-sky-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shrink-0 shadow-xs">
            Faculty Portal
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="sm:hidden bg-sky-500 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Faculty
          </span>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Blue/Grey Sidebar */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30 w-72 bg-slate-800 text-slate-300 border-r border-slate-700 transition-transform duration-300 ease-in-out h-full lg:h-[calc(100vh-5rem)] overflow-y-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          top-16 sm:top-20 lg:top-0
        `}>
          <div className="p-3 pt-5 space-y-4">
            <div className="px-2">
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
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30 font-bold' 
                          : 'text-slate-300 hover:bg-slate-700/80 hover:text-white'}
                      `}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Profile & Logout placed directly below sidebar items */}
            <div className="pt-3 border-t border-slate-700/80 px-2 space-y-2.5 pb-6">
              <div className="p-3 bg-slate-700/60 border border-slate-600/70 rounded-2xl flex items-center gap-3 shadow-2xs">
                <div className="w-9 h-9 rounded-full bg-sky-600 text-white font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-white truncate leading-tight" title={displayName}>
                    {displayName}
                  </div>
                  <div className="text-[10px] text-sky-300 font-semibold tracking-wide mt-0.5">
                    Instructor / Faculty
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-slate-700/90 hover:bg-red-600/30 text-slate-200 hover:text-red-200 font-bold rounded-xl border border-slate-600 hover:border-red-500/50 transition-all text-xs cursor-pointer shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5 text-red-400" />
                <span>Sign Out</span>
              </button>
            </div>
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
