export type CourseCategory = 'Test Preparation' | 'School & College Tuition' | 'Languages & Skills' | string;

export type PaymentFrequency = 'monthly' | 'quarterly' | 'annually' | 'total-course';

export interface ProgramCategory {
  id: string;
  name: string;
  description: string;
  order: number;
  createdAt?: any;
}

export interface FeeItem {
  id?: string;
  title: string;
  amount: number;
  periodicity?: 'monthly' | 'quarterly' | 'annually' | 'one-time' | 'per-test' | 'total-course';
  isOptional?: boolean;
  description?: string;
}

export interface SubjectCurriculum {
  id?: string;
  name: string;
  code?: string;
  totalHours?: string;
  topics: string[];
  learningOutcomes?: string[];
  feeAmount?: number;
  feePeriodicity?: 'monthly' | 'quarterly' | 'annually' | 'one-time';
}

export interface CourseBook {
  id?: string;
  title: string;
  authorOrPublisher: string;
  type?: 'Core Textbook' | 'Board Book' | 'Past Papers Solution' | 'Academy Notes' | 'Reference Manual';
  edition?: string;
  isProvidedByAcademy?: boolean;
  subjectName?: string;
  downloadVisibility?: 'visitors' | 'students' | 'everyone';
  fileAsset?: {
    provider: 'cloudinary'; cloudName: string; publicId: string; resourceType: 'raw'; format: string; version: number;
    bytes: number; originalName: string; ownerUid: string; category: 'course_material'; deliveryType: 'public';
  };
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
  paymentFrequency?: PaymentFrequency;
  syllabus: string;
  
  // Comprehensive Fee & Course Details
  feeStructure?: FeeItem[];
  feeNotes?: string;
  subjects?: SubjectCurriculum[];
  books?: CourseBook[];
  eligibilityCriteria?: string[];
  learningOutcomes?: string[];
  pedagogyMethodology?: string[];
  certificateAwarded?: string;
  classScheduleDetails?: string;

  facultyIds: string[];
  facultyNames?: string[];
  isActive: boolean;
  isFeatured?: boolean;
  features?: string[];
  imageUrl?: string;
  createdAt?: any;
  updatedAt?: any;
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
  paymentFrequency?: PaymentFrequency;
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

export interface ProvisionRequestedDoc {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  status: 'pending' | 'uploaded';
  fileUrl?: string;
  fileName?: string;
  uploadedAt?: string;
  remarks?: string;
}

export interface ProvisionRecord {
  id: string;
  createdAt: string;
  remarks: string;
  adminName?: string;
  adminEmail?: string;
  requestedDocs: ProvisionRequestedDoc[];
  resolved?: boolean;
  resolvedAt?: string;
}

export interface OfficeVisitDetails {
  scheduledDate: string;
  scheduledTime?: string;
  venue?: string;
  instructions?: string;
  contactPerson?: string;
  contactPhone?: string;
  updatedAt?: string;
}

export interface AcademicRecordItem {
  id?: string;
  exam: string; // Matric / SSC, F.Sc / HSSC, Bachelor's, etc.
  boardUniversity: string;
  rollNumber: string;
  passingYear: string;
  totalMarks: number | string;
  obtainedMarks: number | string;
  gradeDivision: string;
}

export interface AdmissionApplication {
  id?: string;
  /** Existing records without a pathway are treated as Cadet College applications. */
  admissionPathway?: 'cadet_college' | 'regular_coaching';
  admissionType?: 'cadet_college' | 'regular_coaching';
  applicantUid?: string;
  fullName: string;
  name?: string;
  fatherName: string;
  motherName?: string;
  cnic: string;
  dob: string;
  phone: string;
  landline?: string;
  fatherUnavailable?: boolean;
  fatherContact?: string;
  fatherWhatsApp?: string;
  motherContact?: string;
  motherWhatsApp?: string;
  guardianWhatsApp?: string;
  lastCurrentSchool?: string;
  lastCurrentClass?: string;
  lastExamPercentage?: string;
  englishProficiency?: string;
  socialMediaAccounts?: string;
  hobbies?: string;
  allergies?: string;
  medicalCondition?: string;
  parentUndertakingAccepted?: boolean;
  parentUndertakingParentName?: string;
  parentUndertakingDate?: string;
  parentUndertakingAcceptedAt?: string;
  email: string;
  gender?: string;
  religion?: string;
  nationality?: string;
  domicile?: string;
  bloodGroup?: string;
  permanentAddress?: string;
  currentAddress?: string;
  sameAddress?: boolean;
  address?: string;

  // Academic Information
  previousSchool?: string;
  lastSchool?: string;
  lastClassPassed?: string;
  lastExamPassed?: string;
  lastExam?: string;
  lastPassingYear?: string;
  passingYear?: string;
  yearOfPassing?: string;
  boardUniversity?: string;
  obtainedMarks?: number | string;
  marksObtained?: number | string;
  totalMarks?: number | string;
  academicRecords?: AcademicRecordItem[];

  // Program Selection
  campusDivision?: string;
  degreeLevel?: string;
  course: string;
  enrolledProgram?: string;
  programId?: string;
  shiftPreference?: 'Morning' | 'Evening' | 'Weekend';
  academicBatch?: string;
  batchId?: string;

  // Guardian & Emergency Information
  guardianName?: string;
  guardianCnic?: string;
  relationToStudent?: string;
  guardianOccupation?: string;
  guardianIncome?: string;
  guardianPhone?: string;
  emergencyContactName?: string;
  emergencyContactRelation?: string;
  emergencyContactPhone?: string;

  // Additional Required Fields
  declarationAgreed?: boolean;
  applicantSignature?: string;
  parentSignature?: string;
  feeChallanNo?: string;
  feeBankName?: string;
  feeDepositDate?: string;
  feeAmount?: number | string;
  medicalHistory?: string;
  siblingInfo?: string;

  // Uploaded Documents
  photoBase64?: string;
  candidateCnicDoc?: string;
  parentCnicDoc?: string;
  lastExamDmcDoc?: string;
  slcDoc?: string;
  feeChallanDoc?: string;
  nocEquivalenceDoc?: string;
  fatherCnicFrontDoc?: string;
  fatherCnicBackDoc?: string;
  motherCnicFrontDoc?: string;
  motherCnicBackDoc?: string;
  studentBFormDoc?: string;
  customFields?: Record<string, any>;
  dynamicDocuments?: Record<string, string>;

  // Status & Administration
  docketNumber?: string;
  message?: string;
  status: 'draft' | 'pending' | 'verification_pending' | 'provision' | 'documents_verified' | 'office_visit_scheduled' | 'admitted' | 'approved' | 'rejected';
  currentStep?: number;
  assignedRollNo?: string;
  rollNo?: string;
  studentId?: string;
  assignedBatch?: string;
  officeVisitDate?: string;
  officeVisitNotes?: string;
  officeVisitDetails?: OfficeVisitDetails;
  provisionRemarks?: string;
  provisionRequestedDocs?: ProvisionRequestedDoc[];
  provisionHistory?: ProvisionRecord[];
  rejectionReason?: string;
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: any;
  submittedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export type AdmissionEnquiry = AdmissionApplication;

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

export interface StudentOfMonth {
  id?: string;
  studentId: string;
  studentName: string;
  studentPhotoBase64?: string;
  rollNo: string;
  program: string;
  batch: string;
  month: string;
  year: number;
  achievement: string;
  quote?: string;
  isFeatured: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface ScholarshipApplication {
  id?: string;
  applicantName: string;
  fatherName: string;
  cnic: string;
  dob: string;
  phone: string;
  email: string;
  address: string;
  currentSchool: string;
  lastExam: string;
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  programAppliedFor: string;
  scholarshipType: 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent';
  reason: string;
  achievements?: string;
  householdIncome?: string;
  fatherOccupation?: string;
  fatherEmploymentStatus?: string;
  motherOccupation?: string;
  motherEmploymentStatus?: string;
  familySize?: number;
  earningMembers?: number;
  familyMembersDetails?: string;
  monthlyIncomeAmount?: number;
  monthlyExpenses?: number;
  dependentsCount?: number;
  siblingsInEducation?: number;
  housingStatus?: string;
  monthlyRent?: number;
  familyAssets?: string;
  outstandingDebts?: string;
  financialHardship?: string;
  existingFinancialSupport?: string;
  requestedScholarship?: string;
  scholarshipDuration?: string;
  candidateCnicDoc?: string;
  parentCnicDoc?: string;
  lastExamDmcDoc?: string;
  incomeProofDoc?: string;
  supportingDocumentsBase64?: string[];
  applicantPhotoBase64?: string;
  customFields?: Record<string, any>;
  dynamicDocuments?: Record<string, string>;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  reviewerNotes?: string;
  reviewedBy?: string;
  reviewedAt?: any;
  createdAt?: any;
}

export interface ProspectusVersion {
  id?: string;
  title: string;
  year: string;
  pdfUrl: string;
  coverImageBase64?: string;
  description: string;
  isCurrent: boolean;
  uploadedBy?: string;
  uploadedAt?: any;
}

export interface StudentIdCard {
  id?: string;
  studentId: string;
  studentName: string;
  fatherName?: string;
  rollNo: string;
  program: string;
  batch: string;
  session?: string;
  dob: string;
  bloodGroup: string;
  cnic: string;
  guardianName: string;
  guardianPhone: string;
  group?: string;
  address?: string;
  serialNo?: string;
  allergies?: string;
  cnicNumber?: string;
  guardianCnic?: string;
  bformNumber?: string;
  photoBase64?: string;
  qrCodeData: string;
  issuedAt?: any;
  issuedDate?: string;
  validUntil: string;
  isActive: boolean;
  isRevoked?: boolean;
  revokedReason?: string;
  revokedAt?: any;
}

export interface Certificate {
  id?: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  certificateType: string;
  title: string;
  description: string;
  program?: string;
  courseTitle?: string;
  session?: string;
  cnic?: string;
  studentCnic?: string;
  guardianCnic?: string;
  signedBy?: string;
  signatureBase64?: string;
  sealBase64?: string;
  registrationNo?: string;
  logoBase64?: string;
  issuedBy: string;
  issuedAt?: any;
  certificateNumber: string;
  qrCodeData: string;
  isRevoked?: boolean;
  revokedReason?: string;
}

export interface PaymentFrequencyMeta {
  key: PaymentFrequency;
  label: string;
  suffix: string;
  badge: string;
  periodText: string;
  billingDescription: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
}

export function getPaymentFrequencyMeta(freq?: PaymentFrequency | string): PaymentFrequencyMeta {
  switch (freq) {
    case 'monthly':
      return {
        key: 'monthly',
        label: 'Monthly',
        suffix: '/ month',
        badge: 'Monthly Plan',
        periodText: 'Per Month',
        billingDescription: 'Billed every month',
        pillBg: 'bg-emerald-50',
        pillText: 'text-emerald-700',
        pillBorder: 'border-emerald-200'
      };
    case 'quarterly':
      return {
        key: 'quarterly',
        label: 'Quarterly',
        suffix: '/ quarter (3 Mos)',
        badge: 'Quarterly Plan',
        periodText: 'Per Quarter (3 Months)',
        billingDescription: 'Billed every 3 months',
        pillBg: 'bg-purple-50',
        pillText: 'text-purple-700',
        pillBorder: 'border-purple-200'
      };
    case 'annually':
      return {
        key: 'annually',
        label: 'Annually',
        suffix: '/ year',
        badge: 'Annual Plan',
        periodText: 'Per Annum (Yearly)',
        billingDescription: 'Billed once per academic year',
        pillBg: 'bg-blue-50',
        pillText: 'text-blue-700',
        pillBorder: 'border-blue-200'
      };
    case 'total-course':
    default:
      return {
        key: 'total-course',
        label: 'Total Course Fee',
        suffix: 'Full Course',
        badge: 'Full Course',
        periodText: 'Total Course Investment',
        billingDescription: 'One-time investment for entire program',
        pillBg: 'bg-amber-50',
        pillText: 'text-amber-800',
        pillBorder: 'border-amber-200'
      };
  }
}

