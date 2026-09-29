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
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X, 
  User,
  GraduationCap,
  Layers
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
    { to: '/admin/inquiries', icon: HelpCircle, label: 'Inquiries Inbox' },
    { to: '/admin/settings', icon: SettingsIcon, label: 'Academy Settings' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-['Poppins',sans-serif]">
      {/* Top Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 h-20 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="bg-white p-2 rounded-xl">
            <Logo />
          </div>
          <span className="hidden md:inline-block bg-amber-500 text-slate-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Admin Portal
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-900 font-bold flex items-center justify-center text-sm shadow-sm">
            {userData?.displayName ? userData.displayName.charAt(0).toUpperCase() : <User className="w-5 h-5" />}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-sm font-bold text-white leading-tight">{userData?.displayName || 'Administrator'}</div>
            <div className="text-xs text-amber-400">Principal / Admin</div>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-xl transition-colors ml-2 cursor-pointer"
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
                        flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-amber-500 text-slate-900 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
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

          <div className="p-4 mb-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
            <div className="text-xs font-bold text-slate-900">ISS Academy Management</div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Full control over admissions, student roster, faculty assignments, and financials.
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
