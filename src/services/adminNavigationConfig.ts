import { 
  Users, 
  UserCheck, 
  UserPlus, 
  MessageSquare,
  GraduationCap,
  Layers,
  BookOpen,
  CreditCard,
  FileText,
  Ticket,
  HeartHandshake,
  Award,
  Star,
  Bell,
  Calendar,
  Megaphone,
  Mail,
  Image as ImageIcon,
  Sparkles,
  Handshake,
  FolderTree,
  HelpCircle,
  Settings as SettingsIcon,
  ShieldCheck,
  Wrench,
  FlaskConical
} from 'lucide-react';

export interface NavLinkItem {
  to: string;
  icon: any;
  label: string;
  end?: boolean;
  permKey: string;
}

export interface AccordionCategory {
  id: string;
  title: string;
  icon: any;
  items: NavLinkItem[];
}

export const ADMIN_SIDEBAR_CATEGORIES: AccordionCategory[] = [
  {
    id: 'users',
    title: 'People & Users',
    icon: Users,
    items: [
      { to: '/admin/students', icon: Users, label: 'Manage Students', permKey: 'manageStudents' },
      { to: '/admin/faculty', icon: UserCheck, label: 'Manage Faculty', permKey: 'manageFaculty' },
      { to: '/admin/admissions', icon: UserPlus, label: 'Admission Applications', permKey: 'manageAdmissions' },
      { to: '/admin/parent-meetings', icon: MessageSquare, label: 'Parent Meetings', permKey: 'manageParentMeetings' },
      { to: '/admin/inquiries', icon: MessageSquare, label: 'Inquiries Inbox', permKey: 'manageInquiries' },
      { to: '/admin/dockets', icon: MessageSquare, label: 'Communication Dockets', permKey: 'manageDockets' },
    ]
  },
  {
    id: 'academics',
    title: 'Academics & Exams',
    icon: GraduationCap,
    items: [
      { to: '/admin/programs', icon: GraduationCap, label: 'Manage Programs', permKey: 'managePrograms' },
      { to: '/admin/program-categories', icon: Layers, label: 'Program Categories', permKey: 'managePrograms' },
      { to: '/admin/courses', icon: BookOpen, label: 'Manage Courses', permKey: 'manageCourses' },
      { to: '/admin/fees', icon: CreditCard, label: 'Fee Management', permKey: 'manageFees' },
      { to: '/admin/tests', icon: FileText, label: 'Tests & Results', permKey: 'manageTests' },
      { to: '/admin/paper-exams', icon: BookOpen, label: 'Written & Paper Exams', permKey: 'manageTests' },
      { to: '/admin/exam-admit-cards', icon: Ticket, label: 'Exam Admit Cards', permKey: 'manageTests' },
      { to: '/admin/scholarships', icon: HeartHandshake, label: 'Scholarships', permKey: 'manageScholarships' },
      { to: '/admin/scholarship-registrations', icon: Ticket, label: 'Scholarship Roll Nos', permKey: 'manageScholarships' },
      { to: '/admin/scholarship-results', icon: Award, label: 'Scholarship Results', permKey: 'manageScholarshipResults' },
      { to: '/admin/toppers', icon: Award, label: 'Manage Toppers', permKey: 'manageToppers' },
      { to: '/admin/student-of-the-month', icon: Star, label: 'Student of the Month', permKey: 'manageStudentOfMonth' },
      { to: '/admin/certificates', icon: Award, label: 'Certificates', permKey: 'manageCertificates' },
      { to: '/admin/id-cards', icon: CreditCard, label: 'ID Cards', permKey: 'manageIdCards' },
      { to: '/admin/forms', icon: FileText, label: 'Form Builder & Fields', permKey: 'manageAdmissions' },
      { to: '/research-workbench', icon: FlaskConical, label: 'Workbench', permKey: 'manageCourses' },
    ]
  },
  {
    id: 'content',
    title: 'Content & Media',
    icon: Sparkles,
    items: [
      { to: '/admin/announcements', icon: Bell, label: 'Announcements', permKey: 'manageAnnouncements' },
      { to: '/admin/calendar-events', icon: Calendar, label: 'Calendar Manager', permKey: 'manageAnnouncements' },
      { to: '/admin/events-passes', icon: Ticket, label: 'Events & Pass Manager', permKey: 'manageAnnouncements' },
      { to: '/admin/news-ticker', icon: Megaphone, label: 'News Ticker Manager', permKey: 'manageAnnouncements' },
      { to: '/admin/newsletter', icon: Mail, label: 'Monthly Newsletter', permKey: 'manageNewsletter' },
      { to: '/admin/gallery', icon: ImageIcon, label: 'Gallery', permKey: 'manageGallery' },
      { to: '/admin/blog', icon: BookOpen, label: 'Blog Posts', permKey: 'manageBlog' },
      { to: '/admin/blog/categories', icon: FolderTree, label: 'Blog Categories', permKey: 'manageBlog' },
      { to: '/admin/prestige-wall', icon: Sparkles, label: 'Prestige Wall', permKey: 'managePrestigeWall' },
      { to: '/admin/partners', icon: Handshake, label: 'Partner Institutions', permKey: 'managePartners' },
    ]
  },
  {
    id: 'system',
    title: 'System & Admin',
    icon: Wrench,
    items: [
      { to: '/admin/attendance', icon: UserCheck, label: 'Attendance System', permKey: 'manageAttendance' },
      { to: '/admin/prospectus', icon: BookOpen, label: 'Prospectus', permKey: 'manageProspectus' },
      { to: '/admin/faqs', icon: HelpCircle, label: 'Manage FAQs', permKey: 'manageFaqs' },
      { to: '/admin/settings', icon: SettingsIcon, label: 'Academy Settings', permKey: 'manageSettings' },
    ]
  }
];

export const ADMIN_DEPARTMENTS = [
  'General Operations',
  'Public Affairs & Media',
  'Student Affairs',
  'Admissions Department',
  'Accounts & Finance'
];

export const DYNAMIC_ALL_PERMISSIONS: Record<string, boolean> = (() => {
  const perms: Record<string, boolean> = {};
  ADMIN_SIDEBAR_CATEGORIES.forEach(cat => {
    cat.items.forEach(item => {
      perms[item.permKey] = true;
    });
  });
  return perms;
})();
