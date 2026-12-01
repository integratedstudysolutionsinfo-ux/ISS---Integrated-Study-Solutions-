/**
 * Canonical application catalogue and data contracts.
 *
 * Five independent application types are available after account creation.
 * Do not assign an application type to the user's profile: one account may
 * submit more than one application, and every application owns its own type.
 */

export type ApplicationKind =
  | 'cadet_college'
  | 'regular_coaching'
  | 'competitive_exam'
  | 'english_language'
  | 'scholarship';

export type ApplicationCollection = 'admission_applications' | 'scholarship_registrations';

export interface ApplicationFormDefinition {
  kind: ApplicationKind;
  title: string;
  shortTitle: string;
  description: string;
  focus: string;
  collection: ApplicationCollection;
  icon: 'shield' | 'book' | 'stethoscope' | 'languages' | 'award';
  accent: 'navy' | 'blue' | 'teal' | 'violet' | 'amber';
}

export const APPLICATION_FORMS: readonly ApplicationFormDefinition[] = [
  {
    kind: 'cadet_college',
    title: 'Cadet College Admission Test',
    shortTitle: 'Cadet College',
    description: 'Apply for Class 6, 7, 8, 9 or 1st Year entry.',
    focus: 'Age and medical eligibility, academic record, family details and guardian consent.',
    collection: 'admission_applications',
    icon: 'shield',
    accent: 'navy',
  },
  {
    kind: 'regular_coaching',
    title: 'Regular Coaching (Grades 1–12)',
    shortTitle: 'Regular Coaching',
    description: 'Apply for school and college subject coaching.',
    focus: 'Current class, board, group, subject selection, batch preference and parent consent.',
    collection: 'admission_applications',
    icon: 'book',
    accent: 'blue',
  },
  {
    kind: 'competitive_exam',
    title: 'Competitive Exams Preparation',
    shortTitle: 'Competitive Exams',
    description: 'MDCAT, AFNS, KMUCAT or another entry examination.',
    focus: 'Pre-medical qualifications, domicile, target examination and attempt history.',
    collection: 'admission_applications',
    icon: 'stethoscope',
    accent: 'teal',
  },
  {
    kind: 'english_language',
    title: 'English Language & Exams',
    shortTitle: 'English Language',
    description: 'IELTS Academic, IELTS General, PTE or another English examination.',
    focus: 'Identity, current English proficiency, test purpose and preferred schedule.',
    collection: 'admission_applications',
    icon: 'languages',
    accent: 'violet',
  },
  {
    kind: 'scholarship',
    title: 'Scholarship Application',
    shortTitle: 'Scholarship',
    description: 'Apply for merit-based, need-based or sports-quota support.',
    focus: 'Academic merit, household finances, dependants, assets and supporting evidence.',
    collection: 'scholarship_registrations',
    icon: 'award',
    accent: 'amber',
  },
] as const;

export interface ApplicationAcademicYearRecord {
  institutionName: string;
  examinationPassed: string;
  obtainedMarks: string;
  totalMarks: string;
  percentageOrGrade: string;
  yearOfPassing: string;
}

export interface ApplicationDocumentReference {
  url: string;
  fileName?: string;
  uploadedAt?: string;
}

/** Cadet College form fields. Document values are secure Cloudinary references. */
export interface CadetCollegeApplicationData {
  desiredEntryLevel: 'Class 6' | 'Class 7' | 'Class 8' | 'Class 9' | '1st Year' | '';
  fullName: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  domicileProvince: string;
  domicileDistrict: string;
  cnicBFormNumber: string;
  lastSchoolName: string;
  lastClassPassed: string;
  obtainedMarks: string;
  totalMarks: string;
  percentage: string;
  fatherName: string;
  motherName: string;
  fatherCnic: string;
  fatherOccupation: string;
  mobileNumber: string;
  whatsappNumber: string;
  landlineNumber: string;
  emergencyContactNumber: string;
  emergencyContactPersonName: string;
  residentialAddress: string;
  permanentAddress: string;
  guardianName: string;
  guardianRelationship: string;
  guardianOccupation: string;
  guardianContact: string;
  guardianWhatsapp: string;
  guardianDetailsApplicable: boolean;
  medicalConditions: string;
  allergies: string;
  physicalDisabilities: string;
  previousDisciplinaryAction: string;
  previousAttempt: 'yes' | 'no' | '';
  previousAttemptDetails: string;
  hobbies: string;
  socialMediaAccounts: string;
  undertakingAccepted: boolean;
  documents: Record<string, ApplicationDocumentReference>;
}

/** Regular school/college coaching form fields. */
export interface RegularCoachingApplicationData {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  cnicBFormNumber: string;
  currentAddress: string;
  studentMobile: string;
  parentMobile: string;
  schoolBoardName: string;
  currentClass: string;
  group: string;
  rollNumber: string;
  subjects: string[];
  preferredBatchTiming: 'Morning' | 'Evening' | '';
  guardianName: string;
  guardianCnic: string;
  guardianContact: string;
  guardianOccupation: string;
  monthlyFamilyIncome: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  previousCoaching: 'yes' | 'no' | '';
  previousCoachingInstitute: string;
  previousCoachingDuration: string;
  parentConsentAccepted: boolean;
  attendanceDisciplineAccepted: boolean;
  undertakingAccepted: boolean;
  documents: Record<string, ApplicationDocumentReference>;
}

/** Competitive entry-test preparation form fields. */
export interface CompetitiveExamApplicationData {
  targetExam: 'MDCAT' | 'AFNS' | 'KMUCAT' | 'Other' | '';
  otherExam: string;
  fullName: string;
  cnicBFormNumber: string;
  smartCardNumber: string;
  dateOfBirth: string;
  gender: string;
  domicileDistrict: string;
  domicileProvince: string;
  hsscResultStatus: 'passed' | 'awaiting_result' | '';
  hsscYearOfPassing: string;
  hsscObtainedMarks: string;
  hsscTotalMarks: string;
  hsscPercentage: string;
  matricObtainedMarks: string;
  matricTotalMarks: string;
  matricBoardName: string;
  guardianName: string;
  guardianCnic: string;
  guardianContact: string;
  previousAttempt: 'yes' | 'no' | '';
  previousScore: string;
  previousRollNumber: string;
  documents: Record<string, ApplicationDocumentReference>;
}

/** English language and international examination form fields. */
export interface EnglishLanguageApplicationData {
  targetTest: 'IELTS Academic' | 'IELTS General' | 'PTE' | 'Other' | '';
  otherTest: string;
  fullName: string;
  identityType: 'CNIC' | 'Passport' | '';
  identityNumber: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  englishProficiency: 'Beginner' | 'Intermediate' | 'Advanced' | '';
  previousTestScore: string;
  yearsOfEnglishStudy: string;
  testPurpose: 'Higher Education' | 'Immigration' | 'Employment' | 'Personal Development' | '';
  guardianName: string;
  guardianCnic: string;
  guardianContact: string;
  guardianConsentAccepted: boolean;
  preferredDays: 'Weekday' | 'Weekend' | '';
  preferredTime: 'Morning' | 'Evening' | '';
  documents: Record<string, ApplicationDocumentReference>;
}

/** Scholarship form fields. */
export interface ScholarshipApplicationData {
  fullName: string;
  fatherName: string;
  cnicBFormNumber: string;
  dateOfBirth: string;
  contactNumber: string;
  email: string;
  presentAddress: string;
  permanentAddress: string;
  scholarshipCategory: 'Merit-Based' | 'Need-Based' | 'Sports Quota' | '';
  academicHistory: ApplicationAcademicYearRecord[];
  guardianName: string;
  guardianCnic: string;
  guardianOccupation: string;
  guardianEmploymentStatus: string;
  guardianEmployerName: string;
  totalMonthlyHouseholdIncome: string;
  dependentFamilyMembers: string;
  householdEducationExpenses: Array<{
    name: string;
    relation: string;
    institution: string;
    monthlyTuitionFee: string;
  }>;
  estimatedHouseAndAssetsValue: string;
  statementOfPurpose: string;
  previousScholarship: 'yes' | 'no' | '';
  previousScholarshipDetails: string;
  applicantDeclarationAccepted: boolean;
  guardianDeclarationAccepted: boolean;
  documents: Record<string, ApplicationDocumentReference>;
}

export type ApplicationFormData =
  | CadetCollegeApplicationData
  | RegularCoachingApplicationData
  | CompetitiveExamApplicationData
  | EnglishLanguageApplicationData
  | ScholarshipApplicationData;

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  pending: 'Under review',
  verification_pending: 'Under review',
  provision: 'Documents requested',
  documents_verified: 'Documents verified',
  office_visit_scheduled: 'Office visit scheduled',
  approved: 'Approved',
  admitted: 'Enrolled',
  rejected: 'Not approved',
};
