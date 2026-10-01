import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { 
  LayoutDashboard, 
  Users, 
  UserPlus, 
  UserCheck, 
  BookOpen, 
  CreditCard, 
  FileText, 
  Award,
  Bell, 
  Image as ImageIcon, 
  HelpCircle, 
  MessageSquare,
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X, 
  GraduationCap,
  Layers,
  Sparkles,
  Handshake,
  FolderTree
} from 'lucide-react';

export default function AdminLayout() {
  const { userData, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/admin/attendance', icon: UserCheck, label: 'Attendance System' },
    { to: '/admin/students', icon: Users, label: 'Manage Students' },
    { to: '/admin/programs', icon: GraduationCap, label: 'Manage Programs' },
    { to: '/admin/program-categories', icon: Layers, label: 'Program Categories' },
    { to: '/admin/toppers', icon: Award, label: 'Manage Toppers' },
    { to: '/admin/admissions', icon: UserPlus, label: 'Admission Applications' },
    { to: '/admin/faculty', icon: UserCheck, label: 'Manage Faculty' },
    { to: '/admin/courses', icon: BookOpen, label: 'Manage Courses' },
    { to: '/admin/fees', icon: CreditCard, label: 'Fee Management' },
    { to: '/admin/tests', icon: FileText, label: 'Tests & Results' },
    { to: '/admin/announcements', icon: Bell, label: 'Announcements' },
    { to: '/admin/gallery', icon: ImageIcon, label: 'Gallery' },
    { to: '/admin/faqs', icon: HelpCircle, label: 'Manage FAQs' },
    { to: '/admin/inquiries', icon: MessageSquare, label: 'Inquiries Inbox' },
    { to: '/admin/parent-meetings', icon: MessageSquare, label: 'Parent Meetings' },
    { to: '/admin/settings', icon: SettingsIcon, label: 'Academy Settings' },
  ];

  const networkItems = [
    { to: '/admin/prestige-wall', icon: Sparkles, label: 'Prestige Wall' },
    { to: '/admin/partners', icon: Handshake, label: 'Partner Institutions' },
  ];

  const contentItems = [
    { to: '/admin/blog', icon: BookOpen, label: 'Blog Posts' },
    { to: '/admin/blog/categories', icon: FolderTree, label: 'Blog Categories' },
  ];

  const displayName = userData?.displayName || 'Niaz Muhammad (Director)';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Poppins',sans-serif]">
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
            taglineColor="text-amber-400"
          />

          <span className="hidden sm:inline-block bg-amber-500 text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider shrink-0 shadow-xs">
            Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="sm:hidden bg-amber-500 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Admin
          </span>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar for Desktop & Mobile Overlay */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out h-full lg:h-[calc(100vh-5rem)] overflow-y-auto
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          top-16 sm:top-20 lg:top-0
        `}>
          <div className="p-3 pt-5 space-y-4">
            <div className="px-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Academy Administration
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
                          ? 'bg-amber-500 text-slate-950 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
                      `}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Our Network Sidebar Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Our Network
              </p>
              <nav className="space-y-1">
                {networkItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-amber-500 text-slate-950 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
                      `}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            {/* Content Sidebar Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Content
              </p>
              <nav className="space-y-1">
                {contentItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-amber-500 text-slate-950 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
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
            <div className="pt-3 border-t border-slate-200/80 px-2 space-y-2.5 pb-6">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3 shadow-2xs">
                <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate leading-tight" title={displayName}>
                    {displayName}
                  </div>
                  <div className="text-[10px] text-amber-700 font-semibold tracking-wide mt-0.5">
                    Principal / Admin
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-red-50/80 hover:bg-red-100 text-red-700 hover:text-red-800 font-bold rounded-xl border border-red-200 transition-all text-xs cursor-pointer shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5 text-red-600" />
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
