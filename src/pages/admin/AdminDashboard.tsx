import React, { useEffect, useState, useMemo } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  Users, BookOpen, UserCheck, HelpCircle, UserPlus, ArrowRight, 
  ShieldCheck, ShieldAlert, TrendingUp, DollarSign, Loader2, Calendar, Layers, Image as ImageIcon,
  Mail, Send, Sparkles, CheckCircle2, AlertCircle, X, Award, Ticket, CreditCard,
  Lock, Check, Briefcase, FileText, Bell, Megaphone, FolderTree, Settings as SettingsIcon,
  Star, HeartHandshake, ExternalLink, Activity, MessageSquare
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface OperationalModule {
  title: string;
  description: string;
  to: string;
  icon: any;
  color: string;
  badge: string;
  permKey: string;
}

const ALL_SYSTEM_MODULES: OperationalModule[] = [
  {
    title: 'Student Roster & Portals',
    description: 'Student profiles, registration data, roll numbers, and academic status records.',
    to: '/admin/students',
    icon: Users,
    color: 'bg-blue-50 text-blue-900 group-hover:bg-blue-900 group-hover:text-white',
    badge: 'Students',
    permKey: 'manageStudents'
  },
  {
    title: 'Manage Faculty Mentors',
    description: 'Faculty profiles, subject allocations, teaching credentials, and bios.',
    to: '/admin/faculty',
    icon: UserCheck,
    color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    badge: 'Faculty',
    permKey: 'manageFaculty'
  },
  {
    title: 'Admission Applications',
    description: 'Triage student admission requests, pending forms, and registration status.',
    to: '/admin/admissions',
    icon: UserPlus,
    color: 'bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
    badge: 'Admissions',
    permKey: 'manageAdmissions'
  },
  {
    title: 'Parent Consultations',
    description: 'Schedule, review, and coordinate parent-faculty academic consultation appointments.',
    to: '/admin/parent-meetings',
    icon: Users,
    color: 'bg-sky-50 text-sky-700 group-hover:bg-sky-700 group-hover:text-white',
    badge: 'Parent Hall',
    permKey: 'manageParentMeetings'
  },
  {
    title: 'Inquiries & Support Tickets',
    description: 'Manage prospective student inquiries, contact tickets, and response logs.',
    to: '/admin/inquiries',
    icon: HelpCircle,
    color: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
    badge: 'Support',
    permKey: 'manageInquiries'
  },
  {
    title: 'Communication & Dockets',
    description: 'Two-way institutional petitions, forwarding, endorsements, remarks, and approval workflows.',
    to: '/admin/dockets',
    icon: MessageSquare,
    color: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-700 group-hover:text-white',
    badge: 'Dockets',
    permKey: 'manageDockets'
  },
  {
    title: 'Programs & Batch Curriculums',
    description: 'Configure coaching programs, subject categories, and enrolled student batches.',
    to: '/admin/programs',
    icon: BookOpen,
    color: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-slate-950',
    badge: 'Curriculum',
    permKey: 'managePrograms'
  },
  {
    title: 'Course Offerings Catalog',
    description: 'Publish course modules, session timelines, syllabus outlines, and pricing.',
    to: '/admin/courses',
    icon: BookOpen,
    color: 'bg-blue-50 text-blue-900 group-hover:bg-blue-900 group-hover:text-white',
    badge: 'Catalog',
    permKey: 'manageCourses'
  },
  {
    title: 'Fee Ledger & Challans',
    description: 'Audit tuition vouchers, invoice reconciliation, and payment status verification.',
    to: '/admin/fees',
    icon: CreditCard,
    color: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white',
    badge: 'Accounts',
    permKey: 'manageFees'
  },
  {
    title: 'CBT Tests & Examination Slips',
    description: 'Author MCQ question banks, schedule test dates, and inspect scored exams.',
    to: '/admin/tests',
    icon: ShieldCheck,
    color: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-700 group-hover:text-white',
    badge: 'Examinations',
    permKey: 'manageTests'
  },
  {
    title: 'Scholarship Schemes & Wings',
    description: 'Administer talent scholarship schemes, candidate criteria, and merit discounts.',
    to: '/admin/scholarships',
    icon: HeartHandshake,
    color: 'bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    badge: 'Scholarships',
    permKey: 'manageScholarships'
  },
  {
    title: 'Scholarship Exam Results',
    description: 'Upload diagnostic scholarship merit list scores, rank position, and certificates.',
    to: '/admin/scholarship-results',
    icon: Award,
    color: 'bg-purple-50 text-purple-700 group-hover:bg-purple-700 group-hover:text-white',
    badge: 'Merit List',
    permKey: 'manageScholarshipResults'
  },
  {
    title: 'Official Certificates Registry',
    description: 'Issue and verify official completion and merit certificates with QR security.',
    to: '/admin/certificates',
    icon: Award,
    color: 'bg-violet-50 text-violet-700 group-hover:bg-violet-700 group-hover:text-white',
    badge: 'Credentials',
    permKey: 'manageCertificates'
  },
  {
    title: 'Student Identity Cards Desk',
    description: 'Issue official student smart ID cards with barcode and verification status.',
    to: '/admin/id-cards',
    icon: CreditCard,
    color: 'bg-sky-50 text-sky-700 group-hover:bg-sky-700 group-hover:text-white',
    badge: 'ID Cards',
    permKey: 'manageIdCards'
  },
  {
    title: 'Announcements & Alerts',
    description: 'Broadcast urgent campus news, examination dates, and academic circulars.',
    to: '/admin/announcements',
    icon: Bell,
    color: 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white',
    badge: 'Notices',
    permKey: 'manageAnnouncements'
  },
  {
    title: 'Monthly Gazette Newsletter',
    description: 'Generate and dispatch the monthly official A4 PDF publication via email.',
    to: '/admin/newsletter',
    icon: Mail,
    color: 'bg-blue-50 text-blue-900 group-hover:bg-blue-900 group-hover:text-white',
    badge: 'Gazette',
    permKey: 'manageNewsletter'
  },
  {
    title: 'Campus Life Photo Gallery',
    description: 'Upload and curate high-resolution event, campus life, and classroom media.',
    to: '/admin/gallery',
    icon: ImageIcon,
    color: 'bg-teal-50 text-teal-700 group-hover:bg-teal-700 group-hover:text-white',
    badge: 'Media',
    permKey: 'manageGallery'
  },
  {
    title: 'Blog & Educational Articles',
    description: 'Publish educational articles, entrance exam study guides, and blog content.',
    to: '/admin/blog',
    icon: BookOpen,
    color: 'bg-emerald-50 text-emerald-800 group-hover:bg-emerald-800 group-hover:text-white',
    badge: 'Articles',
    permKey: 'manageBlog'
  },
  {
    title: 'Hall of Fame (Toppers)',
    description: 'Celebrate board exam toppers, high scorers, and national merit recipients.',
    to: '/admin/toppers',
    icon: Award,
    color: 'bg-amber-50 text-amber-700 group-hover:bg-amber-600 group-hover:text-white',
    badge: 'Toppers',
    permKey: 'manageToppers'
  },
  {
    title: 'Attendance Management System',
    description: 'Record daily batch student attendance logs, leaves, and percentage thresholds.',
    to: '/admin/attendance',
    icon: UserCheck,
    color: 'bg-blue-50 text-blue-800 group-hover:bg-blue-800 group-hover:text-white',
    badge: 'Attendance',
    permKey: 'manageAttendance'
  },
  {
    title: 'Partner Institutions',
    description: 'Manage institutional tie-ups, school partnerships, and affiliate programs.',
    to: '/admin/partners',
    icon: Briefcase,
    color: 'bg-slate-100 text-slate-800 group-hover:bg-slate-800 group-hover:text-white',
    badge: 'Network',
    permKey: 'managePartners'
  },
  {
    title: 'Academy Settings & System Config',
    description: 'Update academy contact details, branding, admissions status, and master config.',
    to: '/admin/settings',
    icon: SettingsIcon,
    color: 'bg-slate-100 text-slate-900 group-hover:bg-slate-900 group-hover:text-white',
    badge: 'Settings',
    permKey: 'manageSettings'
  }
];

export default function AdminDashboard() {
  const { userData } = useAuth();
  const navigate = useNavigate();

  const isSuperAdmin = 
    userData?.isSuperAdmin || 
    userData?.canManageAdmins || 
    userData?.email === 'integratedstudysolutionsinfo@gmail.com' || 
    userData?.email === 'niaz.muhammad758@gmail.com';

  const permissions = userData?.permissions || {};

  const hasPerm = (permKey: string) => {
    if (isSuperAdmin) return true;
    return !!permissions[permKey];
  };

  // State for Real-Time Metric Counters
  const [counts, setCounts] = useState<{
    students: number;
    programs: number;
    batches: number;
    faculty: number;
    admissions: number;
    inquiries: number;
    subscribers: number;
    tests: number;
    invoices: number;
    certificates: number;
    idCards: number;
    announcements: number;
    dockets: number;
  }>({
    students: 0,
    programs: 0,
    batches: 0,
    faculty: 0,
    admissions: 0,
    inquiries: 0,
    subscribers: 0,
    tests: 0,
    invoices: 0,
    certificates: 0,
    idCards: 0,
    announcements: 0,
    dockets: 0
  });

  const [loading, setLoading] = useState(true);

  // Newsletter Dispatch State
  const [isNewsletterModalOpen, setIsNewsletterModalOpen] = useState(false);
  const [sendingNewsletter, setSendingNewsletter] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [newsletterTitle, setNewsletterTitle] = useState('INTEGRATED STUDY SOLUTIONS (ISS) — Monthly Gazette');
  const [updatesText, setUpdatesText] = useState('• MDCAT and Cadet College examination prep modules updated\n• High-Scorers recognition ceremony scheduled\n• 4-Volume study kits handed over to enrolled batches');
  const [eventsText, setEventsText] = useState('• Sunday Grand Mock Exam (09:00 AM - 12:30 PM)\n• Doubt Clearing Masterclass (Wednesday 04:00 PM)\n• Parent Academic Review Session (Last Saturday)');

  useEffect(() => {
    const unsubs: (() => void)[] = [];

    // 1. Students (if permitted or super admin)
    if (hasPerm('manageStudents')) {
      unsubs.push(
        onSnapshot(collection(db, 'students'), (snap) => {
          setCounts(prev => ({ ...prev, students: snap.size }));
          setLoading(false);
        }, () => setLoading(false))
      );
    } else {
      setLoading(false);
    }

    // 2. Programs & Batches
    if (hasPerm('managePrograms')) {
      unsubs.push(
        onSnapshot(collection(db, 'programs'), (snap) => {
          setCounts(prev => ({ ...prev, programs: snap.size }));
        })
      );
      unsubs.push(
        onSnapshot(collection(db, 'batches'), (snap) => {
          setCounts(prev => ({ ...prev, batches: snap.size }));
        })
      );
    }

    // 3. Faculty
    if (hasPerm('manageFaculty')) {
      unsubs.push(
        onSnapshot(collection(db, 'faculty'), (snap) => {
          setCounts(prev => ({ ...prev, faculty: snap.size }));
        })
      );
    }

    // 4. Admissions
    if (hasPerm('manageAdmissions')) {
      unsubs.push(
        onSnapshot(collection(db, 'admission_applications'), (snap) => {
          const pending = snap.docs.filter(d => {
            const s = String(d.data().status || '').toLowerCase();
            return s === 'pending' || s === 'verification_pending' || s === 'provision' || s === 'office_visit_scheduled';
          }).length;
          setCounts(prev => ({ ...prev, admissions: pending }));
        })
      );
    }

    // 5. Inquiries
    if (hasPerm('manageInquiries')) {
      unsubs.push(
        onSnapshot(collection(db, 'inquiries'), (snap) => {
          const pending = snap.docs.filter(d => String(d.data().status || 'pending').toLowerCase() === 'pending').length;
          setCounts(prev => ({ ...prev, inquiries: pending }));
        })
      );
    }

    // 6. Subscribers (Newsletter)
    if (hasPerm('manageNewsletter')) {
      unsubs.push(
        onSnapshot(collection(db, 'subscribers'), (snap) => {
          setCounts(prev => ({ ...prev, subscribers: snap.size }));
        })
      );
    }

    // 7. Tests
    if (hasPerm('manageTests')) {
      unsubs.push(
        onSnapshot(collection(db, 'tests'), (snap) => {
          setCounts(prev => ({ ...prev, tests: snap.size }));
        })
      );
    }

    // 8. Invoices / Fees
    if (hasPerm('manageFees')) {
      unsubs.push(
        onSnapshot(collection(db, 'invoices'), (snap) => {
          setCounts(prev => ({ ...prev, invoices: snap.size }));
        })
      );
    }

    // 9. Certificates
    if (hasPerm('manageCertificates')) {
      unsubs.push(
        onSnapshot(collection(db, 'certificates'), (snap) => {
          setCounts(prev => ({ ...prev, certificates: snap.size }));
        })
      );
    }

    // 10. ID Cards
    if (hasPerm('manageIdCards')) {
      unsubs.push(
        onSnapshot(collection(db, 'id_cards'), (snap) => {
          setCounts(prev => ({ ...prev, idCards: snap.size }));
        })
      );
    }

    // 11. Announcements
    if (hasPerm('manageAnnouncements')) {
      unsubs.push(
        onSnapshot(collection(db, 'announcements'), (snap) => {
          setCounts(prev => ({ ...prev, announcements: snap.size }));
        })
      );
    }

    // 12. Communication Dockets
    if (hasPerm('manageDockets')) {
      unsubs.push(
        onSnapshot(collection(db, 'communication_dockets'), (snap) => {
          const userDept = (userData?.department || '').toLowerCase().trim();
          let count = 0;
          snap.docs.forEach(docSnap => {
            const data = docSnap.data();
            const status = data.status;
            const targetDept = (data.departmentTarget || '').toLowerCase().trim();
            const isOpen = ['submitted', 'under_triage', 'forwarded', 'needs_revision'].includes(status);
            if (isOpen) {
              if (isSuperAdmin || !userDept || targetDept.includes(userDept) || userDept.includes('general')) {
                count++;
              }
            }
          });
          setCounts(prev => ({ ...prev, dockets: count }));
        })
      );
    }

    return () => {
      unsubs.forEach(unsub => unsub());
    };
  }, [userData]);

  const handleSendNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingNewsletter(true);
    setDispatchStatus(null);

    try {
      const updates = updatesText.split('\n').map(l => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
      const events = eventsText.split('\n').map(l => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);

      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customTitle: newsletterTitle,
          updates,
          events,
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setDispatchStatus({
          type: 'success',
          message: data.message || 'Newsletter successfully generated and dispatched with PDF attachment!'
        });
      } else {
        setDispatchStatus({
          type: 'error',
          message: data.message || 'Failed to dispatch newsletter.'
        });
      }
    } catch (err: any) {
      setDispatchStatus({
        type: 'error',
        message: err.message || 'Network error occurred while connecting to newsletter server.'
      });
    } finally {
      setSendingNewsletter(false);
    }
  };

  // Filter accessible modules strictly based on permission
  const accessibleModules = useMemo(() => {
    return ALL_SYSTEM_MODULES.filter(m => hasPerm(m.permKey));
  }, [permissions, isSuperAdmin]);

  // Construct metric cards dynamically — ONLY for assigned features
  const accessibleMetrics = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      value: number | string;
      badge: string;
      icon: any;
      route: string;
      color: string;
      borderHover: string;
    }> = [];

    if (hasPerm('manageStudents')) {
      list.push({
        id: 'students',
        title: 'Enrolled Students',
        value: counts.students,
        badge: 'Roster',
        icon: Users,
        route: '/admin/students',
        color: 'bg-blue-50 text-blue-900 group-hover:bg-blue-900 group-hover:text-white',
        borderHover: 'hover:border-blue-400'
      });
    }

    if (hasPerm('managePrograms')) {
      list.push({
        id: 'programs',
        title: 'Programs & Batches',
        value: counts.programs,
        badge: `${counts.batches} Batches`,
        icon: BookOpen,
        route: '/admin/programs',
        color: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-slate-950',
        borderHover: 'hover:border-amber-400'
      });
    }

    if (hasPerm('manageFaculty')) {
      list.push({
        id: 'faculty',
        title: 'Faculty Mentors',
        value: counts.faculty,
        badge: 'Faculty',
        icon: UserCheck,
        route: '/admin/faculty',
        color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
        borderHover: 'hover:border-emerald-400'
      });
    }

    if (hasPerm('manageAdmissions')) {
      list.push({
        id: 'admissions',
        title: 'Pending Admissions',
        value: counts.admissions,
        badge: 'Applications',
        icon: UserPlus,
        route: '/admin/admissions',
        color: 'bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
        borderHover: 'hover:border-purple-400'
      });
    }

    if (hasPerm('manageInquiries')) {
      list.push({
        id: 'inquiries',
        title: 'Inquiries Inbox',
        value: counts.inquiries,
        badge: 'Tickets',
        icon: HelpCircle,
        route: '/admin/inquiries',
        color: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
        borderHover: 'hover:border-rose-400'
      });
    }

    if (hasPerm('manageTests')) {
      list.push({
        id: 'tests',
        title: 'Active CBT Tests',
        value: counts.tests,
        badge: 'Examinations',
        icon: ShieldCheck,
        route: '/admin/tests',
        color: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-700 group-hover:text-white',
        borderHover: 'hover:border-indigo-400'
      });
    }

    if (hasPerm('manageFees')) {
      list.push({
        id: 'fees',
        title: 'Fee Invoices',
        value: counts.invoices,
        badge: 'Accounts',
        icon: CreditCard,
        route: '/admin/fees',
        color: 'bg-emerald-50 text-emerald-700 group-hover:bg-emerald-700 group-hover:text-white',
        borderHover: 'hover:border-emerald-400'
      });
    }

    if (hasPerm('manageCertificates')) {
      list.push({
        id: 'certificates',
        title: 'Certificates Issued',
        value: counts.certificates,
        badge: 'Credentials',
        icon: Award,
        route: '/admin/certificates',
        color: 'bg-violet-50 text-violet-700 group-hover:bg-violet-700 group-hover:text-white',
        borderHover: 'hover:border-violet-400'
      });
    }

    if (hasPerm('manageIdCards')) {
      list.push({
        id: 'idCards',
        title: 'Issued ID Cards',
        value: counts.idCards,
        badge: 'Profiles',
        icon: CreditCard,
        route: '/admin/id-cards',
        color: 'bg-sky-50 text-sky-700 group-hover:bg-sky-700 group-hover:text-white',
        borderHover: 'hover:border-sky-400'
      });
    }

    if (hasPerm('manageAnnouncements')) {
      list.push({
        id: 'announcements',
        title: 'Announcements',
        value: counts.announcements,
        badge: 'Bulletins',
        icon: Bell,
        route: '/admin/announcements',
        color: 'bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white',
        borderHover: 'hover:border-orange-400'
      });
    }

    if (hasPerm('manageNewsletter')) {
      list.push({
        id: 'newsletter',
        title: 'Gazette Subscribers',
        value: counts.subscribers,
        badge: 'Gmail',
        icon: Mail,
        route: '/admin/newsletter',
        color: 'bg-blue-900 text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950',
        borderHover: 'hover:border-blue-400'
      });
    }

    if (hasPerm('manageDockets')) {
      list.push({
        id: 'dockets',
        title: 'Pending Dockets',
        value: counts.dockets,
        badge: 'Petitions',
        icon: MessageSquare,
        route: '/admin/dockets',
        color: 'bg-indigo-50 text-indigo-700 group-hover:bg-indigo-700 group-hover:text-white',
        borderHover: 'hover:border-indigo-400'
      });
    }

    return list;
  }, [counts, permissions, isSuperAdmin]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-slate-400 gap-3 font-['Poppins',sans-serif]">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
        <p className="text-sm font-medium">Authenticating permissions and loading metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-['Poppins',sans-serif]">
      
      {/* 1. TOP BANNER — CLEARLY DIFFERENTIATED BY AUTHORITY LEVEL */}
      {isSuperAdmin ? (
        // Primary Super Admin Executive Banner
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg border border-blue-800/40">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none"></div>
          <div className="relative z-10 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-xs">
                👑 Super Admin Authority • Level 1
              </span>
              <span className="bg-blue-800/60 text-blue-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-blue-700/60">
                Full Academy Governance
              </span>
            </div>
            <h1 className="text-3xl font-extrabold font-serif tracking-tight">
              Integrated Study Solutions — Executive Command
            </h1>
            <p className="text-blue-200 text-xs sm:text-sm mt-2 leading-relaxed">
              Institution-wide administrative authority. Complete visibility over student records, academic programs, faculty appointments, financial ledgers, and sub-admin accounts.
            </p>
          </div>
        </div>
      ) : (
        // Sub-Admin Departmental Authority Banner
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-blue-950 rounded-3xl p-7 text-white relative overflow-hidden shadow-md border border-slate-700/60">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(#60a5fa_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
          <div className="relative z-10 max-w-3xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-xs border border-blue-400/40">
                🛡️ Sub-Admin Authority • Level 2
              </span>
              <span className="bg-amber-400/20 text-amber-300 text-[10px] font-extrabold px-3 py-1 rounded-full border border-amber-400/30">
                {userData?.department || 'Departmental Operations'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-serif tracking-tight pt-1">
              {userData?.department || 'Operations'} Department Workspace
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Welcome, <strong>{userData?.displayName || 'Sub-Admin'}</strong>. This console displays <strong>only</strong> the operational modules assigned to your departmental jurisdiction by Primary Administration.
            </p>

            {/* Sub-Admin Scope Overview Bar */}
            <div className="pt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300 border-t border-slate-700/80 mt-4">
              <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-semibold">{accessibleModules.length} Modules Assigned</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold">Role-Based Access Control Active</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. REAL-TIME METRICS ROW — ONLY SHOWS METRICS THE USER HAS AUTHORITY FOR */}
      {accessibleMetrics.length > 0 ? (
        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
              {isSuperAdmin ? 'Institutional Performance Indicators' : `${userData?.department || 'Departmental'} Live Metrics`}
            </h3>
            <span className="text-[11px] font-bold text-slate-400">
              Showing {accessibleMetrics.length} Authorized {accessibleMetrics.length === 1 ? 'Metric' : 'Metrics'}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {accessibleMetrics.map((item) => {
              const Icon = item.icon;
              return (
                <div 
                  key={item.id}
                  onClick={() => navigate(item.route)}
                  className={`bg-white rounded-2xl p-5 shadow-xs border border-slate-200 cursor-pointer ${item.borderHover} transition-all group`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center transition-colors shadow-2xs`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
                    {item.title}
                  </p>
                  <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {item.value}
                  </h3>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-amber-900 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <strong>No active metrics assigned to this departmental profile.</strong> Feature counters will appear here as the Primary Super Admin provisions access to specific departments.
          </div>
        </div>
      )}

      {/* 3. NEWSLETTER DISPATCH ENGINE — STRICTLY CONDITIONAL ON PERMISSION */}
      {hasPerm('manageNewsletter') && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Automated Gazette Engine</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 font-serif">
              Monthly Newsletter Dispatcher ({counts.subscribers} Active Subscribers)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              Generate and dispatch the official A4 PDF publication to all registered students and subscribers via Gmail using Nodemailer &amp; PDFKit.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsNewsletterModalOpen(true)}
              className="px-6 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4 text-amber-400" />
              <span>Generate &amp; Dispatch Newsletter</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. AUTHORIZED OPERATIONAL MODULES (QUICK LAUNCH GRID) */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-1">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-800">
              {isSuperAdmin ? 'Institutional Management Modules' : `Authorized Departmental Modules (${accessibleModules.length})`}
            </h3>
            <p className="text-xs text-slate-500">
              {isSuperAdmin 
                ? 'Primary Super Admin controls across all operational domains.' 
                : 'Direct launchpad strictly for features allocated to your Sub-Admin authority profile.'}
            </p>
          </div>
          {!isSuperAdmin && (
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg self-start sm:self-auto">
              Locked features omitted by RBAC
            </span>
          )}
        </div>

        {accessibleModules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {accessibleModules.map((module) => {
              const Icon = module.icon;
              return (
                <div
                  key={module.to}
                  onClick={() => navigate(module.to)}
                  className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-3 rounded-2xl ${module.color} transition-colors shadow-2xs`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                        {module.badge}
                      </span>
                    </div>
                    <h4 className="font-serif font-bold text-slate-900 text-base group-hover:text-blue-950 transition-colors">
                      {module.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                      {module.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-900 group-hover:text-blue-950">
                    <span>Open Module</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-800">No Functional Modules Assigned</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Your Sub-Admin account has been created but does not currently have specific feature rights assigned. Please contact the Primary Super Admin (<strong className="text-slate-800">integratedstudysolutionsinfo@gmail.com</strong>) to enable features for your account.
            </p>
          </div>
        )}
      </div>

      {/* 5. AUTHORITY AUDIT & POLICY CARD (ONLY FOR SUB-ADMINS) */}
      {!isSuperAdmin && (
        <div className="bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-900" />
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Departmental Authority &amp; Access Control Audit
            </h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
              <span className="text-slate-400 text-[10px] font-bold block uppercase mb-1">Administrative Tier</span>
              <strong className="text-slate-900 font-extrabold text-sm block">Tier 2: Operational Sub-Admin</strong>
              <p className="text-[11px] text-slate-500 mt-1">Delegated authority restricted to assigned functional modules.</p>
            </div>

            <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
              <span className="text-slate-400 text-[10px] font-bold block uppercase mb-1">Department Unit</span>
              <strong className="text-blue-950 font-extrabold text-sm block">{userData?.department || 'General Operations'}</strong>
              <p className="text-[11px] text-slate-500 mt-1">Actions taken within this session are logged under your account credentials.</p>
            </div>

            <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
              <span className="text-slate-400 text-[10px] font-bold block uppercase mb-1">Administrative Governor</span>
              <strong className="text-slate-900 font-extrabold text-sm block">Primary Super Administration</strong>
              <p className="text-[11px] text-slate-500 mt-1">Account modifications &amp; permissions are managed via Central Administration.</p>
            </div>
          </div>
        </div>
      )}

      {/* DISPATCH NEWSLETTER MODAL (ONLY ACCESSIBLE IF USER HAS NEWSLETTER PERMISSION) */}
      {hasPerm('manageNewsletter') && isNewsletterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto font-['Poppins',sans-serif]">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 space-y-6 my-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 font-serif flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-900" />
                  Dispatch Monthly PDF Newsletter
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sender: <strong className="text-blue-950">integratedstudysolutionsinfo@gmail.com</strong> ({counts.subscribers} Recipients)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewsletterModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendNewsletter} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Newsletter Title
                </label>
                <input
                  type="text"
                  value={newsletterTitle}
                  onChange={(e) => setNewsletterTitle(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Latest Academy Updates (One bullet per line)
                </label>
                <textarea
                  rows={3}
                  value={updatesText}
                  onChange={(e) => setUpdatesText(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Upcoming Events &amp; Grand Tests (One bullet per line)
                </label>
                <textarea
                  rows={3}
                  value={eventsText}
                  onChange={(e) => setEventsText(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-900"
                />
              </div>

              {dispatchStatus && (
                <div className={`p-4 rounded-2xl text-xs font-semibold flex items-start gap-2.5 ${
                  dispatchStatus.type === 'success' 
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' 
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}>
                  {dispatchStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">{dispatchStatus.message}</div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewsletterModalOpen(false)}
                  className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={sendingNewsletter}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {sendingNewsletter ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Generating PDF &amp; Emailing...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-amber-400" />
                      <span>Dispatch to All Subscribers</span>
                    </>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
