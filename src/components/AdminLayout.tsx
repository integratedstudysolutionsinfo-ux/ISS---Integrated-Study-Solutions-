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
  FolderTree,
  Star,
  HeartHandshake,
  Mail,
  ShieldCheck,
  Ticket,
  Megaphone,
  Calendar
} from 'lucide-react';

export default function AdminLayout() {
  const { userData, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const isSuperAdmin = userData?.isSuperAdmin || userData?.canManageAdmins || userData?.email === 'integratedstudysolutionsinfo@gmail.com' || userData?.email === 'niaz.muhammad758@gmail.com';
  const perms = userData?.permissions;

  const hasPerm = (permKey?: string) => {
    if (isSuperAdmin) return true;
    if (!permKey) return true;
    if (!perms) return true;
    return (perms as any)[permKey] !== false;
  };

  const navItems = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true, permKey: 'manageDashboard' },
    { to: '/admin/attendance', icon: UserCheck, label: 'Attendance System', permKey: 'manageAttendance' },
    { to: '/admin/students', icon: Users, label: 'Manage Students', permKey: 'manageStudents' },
    { to: '/admin/programs', icon: GraduationCap, label: 'Manage Programs', permKey: 'managePrograms' },
    { to: '/admin/program-categories', icon: Layers, label: 'Program Categories', permKey: 'managePrograms' },
    { to: '/admin/toppers', icon: Award, label: 'Manage Toppers', permKey: 'manageToppers' },
    { to: '/admin/admissions', icon: UserPlus, label: 'Admission Applications', permKey: 'manageAdmissions' },
    { to: '/admin/faculty', icon: UserCheck, label: 'Manage Faculty', permKey: 'manageFaculty' },
    { to: '/admin/courses', icon: BookOpen, label: 'Manage Courses', permKey: 'manageCourses' },
    { to: '/admin/fees', icon: CreditCard, label: 'Fee Management', permKey: 'manageFees' },
    { to: '/admin/tests', icon: FileText, label: 'Tests & Results', permKey: 'manageTests' },
    { to: '/admin/exam-admit-cards', icon: Ticket, label: 'Exam Admit Cards', permKey: 'manageTests' },
    { to: '/admin/scholarship-registrations', icon: Ticket, label: 'Scholarship Roll Numbers', permKey: 'manageScholarships' },
    { to: '/admin/scholarship-results', icon: Award, label: 'Scholarship Results', permKey: 'manageScholarshipResults' },
    { to: '/admin/announcements', icon: Bell, label: 'Announcements', permKey: 'manageAnnouncements' },
    { to: '/admin/calendar-events', icon: Calendar, label: 'Calendar Manager', permKey: 'manageAnnouncements' },
    { to: '/admin/events-passes', icon: Ticket, label: 'Events & Pass Manager', permKey: 'manageAnnouncements' },
    { to: '/admin/news-ticker', icon: Megaphone, label: 'News Ticker Manager', permKey: 'manageAnnouncements' },
    { to: '/admin/newsletter', icon: Mail, label: 'Monthly Newsletter', permKey: 'manageNewsletter' },
    { to: '/admin/gallery', icon: ImageIcon, label: 'Gallery', permKey: 'manageGallery' },
    { to: '/admin/inquiries', icon: MessageSquare, label: 'Inquiries Inbox', permKey: 'manageInquiries' },
    { to: '/admin/parent-meetings', icon: MessageSquare, label: 'Parent Meetings', permKey: 'manageParentMeetings' },
    { to: '/admin/settings', icon: SettingsIcon, label: 'Academy Settings', permKey: 'manageSettings' },
    { to: '/admin/verify', icon: ShieldCheck, label: 'Universal Trust Verifier' },
  ];

  const recognitionItems = [
    { to: '/admin/student-of-the-month', icon: Star, label: 'Student of the Month', permKey: 'manageStudentOfMonth' },
    { to: '/admin/certificates', icon: Award, label: 'Certificates', permKey: 'manageCertificates' },
    { to: '/admin/id-cards', icon: CreditCard, label: 'ID Cards', permKey: 'manageIdCards' },
  ];

  const administrationItems = [
    { to: '/admin/scholarships', icon: HeartHandshake, label: 'Scholarships', permKey: 'manageScholarships' },
    { to: '/admin/prospectus', icon: BookOpen, label: 'Prospectus', permKey: 'manageProspectus' },
    { to: '/admin/faqs', icon: HelpCircle, label: 'Manage FAQs', permKey: 'manageFaqs' },
  ];

  const networkItems = [
    { to: '/admin/prestige-wall', icon: Sparkles, label: 'Prestige Wall', permKey: 'managePrestigeWall' },
    { to: '/admin/partners', icon: Handshake, label: 'Partner Institutions', permKey: 'managePartners' },
  ];

  const contentItems = [
    { to: '/admin/blog', icon: BookOpen, label: 'Blog Posts', permKey: 'manageBlog' },
    { to: '/admin/blog/categories', icon: FolderTree, label: 'Blog Categories', permKey: 'manageBlog' },
  ];

  const superAdminItems = [
    { to: '/admin/manage-admins', icon: ShieldCheck, label: 'Manage Admin Accounts' },
  ];

  const displayName = userData?.displayName || 'Niaz Muhammad (Director)';
  const initial = displayName.charAt(0).toUpperCase();

  const renderNavList = (items: Array<{ to: string; icon: any; label: string; end?: boolean; permKey?: string }>) => {
    const visibleItems = items.filter(item => hasPerm(item.permKey));
    if (visibleItems.length === 0) return null;

    return (
      <nav className="space-y-1">
        {visibleItems.map((item) => {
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
    );
  };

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
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="bg-amber-500 text-slate-950 text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider shrink-0 shadow-xs">
            Admin Portal
          </span>
          <button
            onClick={handleLogout}
            title="Logout"
            className="ml-3 p-2 rounded-lg bg-white/10 hover:bg-red-500/20 text-white hover:text-red-400 transition-colors border border-white/20 w-9 h-9 flex items-center justify-center cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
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
            
            {/* Student Recognition Sidebar Group */}
            <div className="px-2">
              <p className="text-[11px] font-bold text-amber-800 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-600" />
                <span>Student Recognition</span>
              </p>
              {renderNavList(recognitionItems)}
            </div>

            {/* Administration Sidebar Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-sky-800 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5 text-sky-600" />
                <span>Administration</span>
              </p>
              {renderNavList(administrationItems)}
            </div>

            {/* Academy Operations Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Academy Operations
              </p>
              {renderNavList(navItems)}
            </div>

            {/* Our Network Sidebar Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Our Network
              </p>
              {renderNavList(networkItems)}
            </div>

            {/* Content Sidebar Group */}
            <div className="px-2 pt-3 border-t border-slate-200/80">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                Content
              </p>
              {renderNavList(contentItems)}
            </div>

            {/* Super Admin Governance Group */}
            {isSuperAdmin && (
              <div className="px-2 pt-3 border-t border-amber-200/80 bg-amber-50/40 rounded-2xl p-2 my-1">
                <p className="text-[11px] font-extrabold text-amber-900 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Super Admin Governance</span>
                </p>
                {renderNavList(superAdminItems)}
              </div>
            )}

            {/* Profile placed directly below sidebar items */}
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
