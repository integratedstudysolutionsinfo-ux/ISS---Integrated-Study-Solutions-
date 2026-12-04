import { useState } from 'react';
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
  UserCheck,
  Ticket,
  MessageSquare
} from 'lucide-react';

export default function StudentLayout() {
  const { userData, currentUser, signOut, sendVerificationEmail, refreshEmailVerification } = useAuth();
  const [verificationMessage, setVerificationMessage] = useState('');
  const [verificationBusy, setVerificationBusy] = useState(false);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSendVerification = async () => {
    setVerificationBusy(true);
    setVerificationMessage('');
    try {
      await sendVerificationEmail();
      setVerificationMessage('Verification email sent. Open the message in your inbox and follow its verification link, then return here and tap I have verified.');
    } catch (error: any) {
      setVerificationMessage(error?.message || 'Could not send the verification email. Please try again.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerificationBusy(true);
    setVerificationMessage('');
    try {
      const verified = await refreshEmailVerification();
      setVerificationMessage(verified
        ? 'Email verified successfully. You can now open your exam again.'
        : 'Firebase still reports this email as unverified. Open the verification link from your inbox first.');
    } catch (error: any) {
      setVerificationMessage(error?.message || 'Could not refresh verification status. Please sign in again.');
    } finally {
      setVerificationBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/student', icon: LayoutDashboard, label: 'Dashboard', end: true },
    { to: '/student/attendance', icon: UserCheck, label: 'My Attendance' },
    { to: '/student/courses', icon: BookOpen, label: 'My Courses' },
    { to: '/student/tests', icon: FileText, label: 'My Tests' },
    { to: '/student/paper-exams', icon: FileText, label: 'Written Examinations' },
    { to: '/student/exam-slips', icon: Ticket, label: 'Exam Admit Cards' },
    { to: '/student/results', icon: Award, label: 'My Results' },
    { to: '/student/fees', icon: CreditCard, label: 'Fee Status' },
    { to: '/student/announcements', icon: Bell, label: 'Announcements' },
    { to: '/student/dockets', icon: MessageSquare, label: 'Petitions & Dockets' },
    { to: '/student/inquiries', icon: HelpCircle, label: 'Inquiries Inbox' },
  ];

  const displayName = userData?.displayName || 'Student Aspirant';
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
            taglineColor="text-blue-400"
          />

          <span className="hidden sm:inline-block bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider shrink-0 shadow-xs">
            Student Portal
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="sm:hidden bg-blue-100 text-blue-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            Student
          </span>
        </div>
      </header>

      {currentUser && !currentUser.emailVerified && (
        <section className="bg-amber-50 border-b border-amber-200 px-4 py-4 sm:px-8" aria-live="polite">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <p className="text-sm font-bold text-amber-950">Verify your student email to access examinations</p>
              <p className="text-xs text-amber-900 mt-1">Signed in as {currentUser.email || 'your account'}. Your admission status is unchanged. Email verification is a separate Firebase security check required by the exam service.</p>
              {verificationMessage && <p className="text-xs text-amber-950 mt-2">{verificationMessage}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleSendVerification} disabled={verificationBusy} className="rounded-lg bg-blue-950 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                Send verification email
              </button>
              <button type="button" onClick={handleRefreshVerification} disabled={verificationBusy} className="rounded-lg border border-amber-400 bg-white px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-50">
                I have verified
              </button>
            </div>
          </div>
        </section>
      )}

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
                        flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all
                        ${isActive 
                          ? 'bg-blue-900 text-amber-400 shadow-md font-bold' 
                          : 'text-slate-600 hover:bg-blue-50 hover:text-blue-900'}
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
                <div className="w-9 h-9 rounded-full bg-blue-900 text-amber-400 font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate leading-tight" title={displayName}>
                    {displayName}
                  </div>
                  <div className="text-[10px] text-blue-700 font-semibold tracking-wide mt-0.5">
                    Enrolled Student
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
