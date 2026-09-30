export type CourseCategory = 'Test Preparation' | 'School & College Tuition' | 'Languages & Skills' | string;

export interface ProgramCategory {
  id: string;
  name: string;
  description: string;
  order: number;
  createdAt?: any;
}

export interface CoachingProgram {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  duration: string;
  totalFee: number;
  syllabus: string;
  facultyIds: string[];
  facultyNames?: string[];
  isActive: boolean;
  isFeatured?: boolean;
  features?: string[];
  imageUrl?: string;
  createdAt?: any;
}

export interface ProgramBatch {
  id: string;
  programId: string;
  programTitle?: string;
  name: string;
  schedule: string;
  capacity: number;
  enrolledStudentIds: string[];
  isActive: boolean;
  createdAt?: any;
}

export interface Course {
  id: string;
  name?: string;
  title?: string;
  slug: string;
  category: CourseCategory;
  duration: string;
  mode?: string;
  fee: string | number;
  description: string;
  syllabus?: string[] | string;
  timings?: string;
  instructor?: string;
  featured?: boolean;
  image?: string;
}

export interface FacultyMember {
  id: string;
  name: string;
  subject: string;
  qualification: string;
  experience: string;
  photoUrl: string;
  bio: string;
}

export interface TopperResult {
  id: string;
  year: string;
  exam: string;
  studentName: string;
  marks: string;
  rank: string;
  photoUrl: string;
  successStory: string;
}

export interface GalleryItem {
  id: string;
  url?: string;
  imageUrl?: string;
  caption?: string;
  title?: string;
  category: string;
  date?: string;
}

export interface Announcement {
  id: string;
  title: string;
  slug?: string;
  coverUrl?: string;
  content: string;
  date?: string;
  publishedAt?: string;
  category?: string;
}

export interface AdmissionEnquiry {
  id?: string;
  name: string;
  email: string;
  phone: string;
  course: string;
  message: string;
  photoBase64?: string;
  createdAt?: string;
}

export interface ContactEnquiry {
  id?: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt?: string;
}

export interface AcademySettings {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  logoUrl: string;
  bankName?: string;
  accountTitle?: string;
  accountNumber?: string;
  iban?: string;
  jazzCashNumber?: string;
  supportEmail?: string;
  facebook?: string;
  instagram?: string;
  whatsapp?: string;
  youtube?: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    whatsapp?: string;
    youtube?: string;
  };
}

export interface StudentReview {
  id?: string;
  name: string;
  program: string;
  review: string;
  isApproved?: boolean;
  createdAt?: any;
}

export type { StudentProfile } from './services/studentService';

