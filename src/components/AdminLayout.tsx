import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';
import { 
  LayoutDashboard, 
  Settings as SettingsIcon, 
  LogOut, 
  Menu, 
  X, 
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  ShieldAlert
} from 'lucide-react';
import { ADMIN_SIDEBAR_CATEGORIES, NavLinkItem } from '../services/adminNavigationConfig';

export default function AdminLayout() {
  const { userData, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (userData?.forcePasswordChange && location.pathname !== '/admin/change-password') {
      navigate('/admin/change-password');
    }
  }, [userData, location.pathname, navigate]);

  // Accordion open states (all sections open by default)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    users: true,
    academics: true,
    content: true,
    system: true
  });

  const toggleSection = (id: string) => {
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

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

  // Append manage-admins item to system tab if user is super admin
  const categories = ADMIN_SIDEBAR_CATEGORIES.map(cat => {
    if (cat.id === 'system' && isSuperAdmin) {
      // Prevent duplicates
      const hasAdminsLink = cat.items.some(i => i.to === '/admin/manage-admins');
      if (!hasAdminsLink) {
        return {
          ...cat,
          items: [
            ...cat.items,
            { to: '/admin/manage-admins', icon: ShieldCheck, label: 'Manage Admin Accounts', permKey: 'canManageAdmins' }
          ]
        };
      }
    }
    return cat;
  });

  const displayName = userData?.displayName || (isSuperAdmin ? 'Niaz Muhammad (Director)' : 'Sub-Admin Officer');
  const initial = displayName.charAt(0).toUpperCase();

  const renderNavList = (items: NavLinkItem[]) => {
    const visibleItems = items.filter(item => hasPerm(item.permKey));
    if (visibleItems.length === 0) return null;

    return (
      <nav className="space-y-1 pl-2">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all
                ${isActive 
                  ? 'bg-amber-500 text-slate-950 shadow-xs font-bold' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
              `}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    );
  };

  // Determine if direct URL navigation points to an unallocated module
  const isUnauthorizedRoute = (() => {
    if (isSuperAdmin) return false;
    if (location.pathname === '/admin' || location.pathname === '/admin/') return false;
    if (location.pathname.startsWith('/admin/change-password')) return false;
    if (location.pathname.startsWith('/admin/manage-admins')) return true;

    const matchingItems = ADMIN_SIDEBAR_CATEGORIES.flatMap(c => c.items).filter(i => 
      location.pathname === i.to || location.pathname.startsWith(i.to + '/')
    );
    if (matchingItems.length > 0) {
      return !matchingItems.some(i => hasPerm(i.permKey));
    }
    return false;
  })();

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
          <span className={`text-xs sm:text-sm font-black px-3.5 py-1.5 rounded-full uppercase tracking-wider shrink-0 shadow-xs ${
            isSuperAdmin 
              ? 'bg-amber-500 text-slate-950' 
              : 'bg-blue-700 text-white border border-blue-500/50'
          }`}>
            {isSuperAdmin ? 'Super Admin Portal' : `${userData?.department || 'Sub-Admin'} Desk`}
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
          <div className="p-3 pt-5 space-y-3 pb-8">
            
            {/* 1. Dashboard Direct Link */}
            <div className="px-2">
              <NavLink
                to="/admin"
                end
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs font-bold transition-all
                  ${isActive && location.pathname === '/admin'
                    ? 'bg-blue-950 text-white shadow-md' 
                    : 'bg-slate-900 text-white hover:bg-slate-800'}
                `}
              >
                <LayoutDashboard className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">Admin Dashboard</span>
              </NavLink>
            </div>

            {/* 2. Universal Trust Verifier Quick Access */}
            <div className="px-2">
              <NavLink
                to="/admin/verify"
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `
                  flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all border border-blue-100
                  ${isActive 
                    ? 'bg-blue-50 text-blue-900 border-blue-300 shadow-xs' 
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'}
                `}
              >
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span className="truncate">Universal Trust Verifier</span>
              </NavLink>
            </div>

            {/* 3. Collapsible Accordion Hubs */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              {categories.map((cat) => {
                const isOpen = openSections[cat.id];
                const Icon = cat.icon;
                const visibleCount = cat.items.filter(i => hasPerm(i.permKey)).length;
                if (visibleCount === 0) return null;

                return (
                  <div key={cat.id} className="bg-slate-50/60 rounded-2xl border border-slate-200/80 overflow-hidden">
                    <button
                      onClick={() => toggleSection(cat.id)}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100/80 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-lg bg-blue-100 text-blue-900 flex items-center justify-center shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="tracking-wide uppercase text-[11px] font-extrabold text-slate-800">{cat.title}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="text-[10px] bg-slate-200/70 text-slate-600 px-1.5 py-0.5 rounded-full font-mono">{visibleCount}</span>
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="p-2 pt-0 pb-2 bg-white border-t border-slate-100">
                        {renderNavList(cat.items)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Profile placed directly below sidebar items */}
            <div className="pt-3 border-t border-slate-200/80 px-2">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-3 shadow-2xs">
                <div className={`w-9 h-9 rounded-full font-bold flex items-center justify-center text-sm shadow-xs shrink-0 ${
                  isSuperAdmin ? 'bg-amber-500 text-slate-950' : 'bg-blue-900 text-white'
                }`}>
                  {initial}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate leading-tight" title={displayName}>
                    {displayName}
                  </div>
                  <div className={`text-[10px] font-semibold tracking-wide mt-0.5 truncate ${
                    isSuperAdmin ? 'text-amber-700' : 'text-blue-700'
                  }`} title={isSuperAdmin ? 'Super Administration' : (userData?.department || 'General Operations')}>
                    {isSuperAdmin ? 'Super Administration' : `Sub-Admin • ${userData?.department || 'Operations'}`}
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
          {isUnauthorizedRoute ? (
            <div className="min-h-[55vh] flex flex-col items-center justify-center text-center p-8 bg-white rounded-3xl border border-red-200 shadow-sm max-w-xl mx-auto space-y-4 my-8">
              <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-200">
                  Authority Level 2: Restricted Module
                </span>
                <h2 className="text-xl font-bold font-serif text-slate-900 mt-2">
                  Access Restricted to Primary Administration
                </h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed pt-1">
                  Your Sub-Admin account (<strong>{userData?.email}</strong> — {userData?.department || 'General Operations'}) has not been provisioned with authority to access this feature.
                </p>
              </div>
              <div className="pt-2">
                <button
                  onClick={() => navigate('/admin')}
                  className="px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
                >
                  Return to Authorized Dashboard
                </button>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
