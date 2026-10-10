import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export type FormFieldType = 'text' | 'number' | 'date' | 'select' | 'textarea' | 'file' | 'yes_no';

export interface FormFieldConfig {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[]; // For select options or custom yes_no labels
  defaultValue?: any;
  isCustom?: boolean;
}

export interface DocumentRequirement {
  id: string;
  title: string;
  description: string;
  required: boolean;
}

export interface FormConfig {
  id: 'admission' | 'scholarship';
  fields: FormFieldConfig[];
  documentRequirements: DocumentRequirement[];
  updatedAt?: any;
}

export const DEFAULT_ADMISSION_FIELDS: FormFieldConfig[] = [
  { id: 'name', label: "Applicant's Full Name (in Block Letters)", type: 'text', required: true, placeholder: 'e.g. MUHAMMAD HAMZA' },
  { id: 'fatherName', label: "Father's Name (in Block Letters)", type: 'text', required: true, placeholder: 'e.g. NIAZ MUHAMMAD' },
  { id: 'motherName', label: "Mother's Name (Official School Record)", type: 'text', required: false, placeholder: 'e.g. PERVEEN BEGUM' },
  { id: 'cnic', label: 'CNIC / B-Form Number (13 Digits)', type: 'text', required: true, placeholder: '17301-1234567-1' },
  { id: 'dob', label: 'Date of Birth (DD/MM/YYYY)', type: 'date', required: true },
  { id: 'gender', label: 'Gender', type: 'select', required: true, options: ['Male', 'Female', 'Other'] },
  { id: 'phone', label: 'Mobile / WhatsApp Number', type: 'text', required: true, placeholder: '0300-1234567' },
  { id: 'email', label: 'Email Address', type: 'text', required: true, placeholder: 'student@example.com' },
  { id: 'religion', label: 'Religion', type: 'text', required: false, placeholder: 'Islam' },
  { id: 'nationality', label: 'Nationality', type: 'text', required: true, placeholder: 'Pakistani' },
  { id: 'domicile', label: 'Domicile / Province', type: 'select', required: true, options: ['Khyber Pakhtunkhwa', 'Punjab', 'Sindh', 'Balochistan', 'Islamabad (ICT)', 'Gilgit-Baltistan', 'AJK'] },
  { id: 'previousSchool', label: 'Previous School / College Details', type: 'text', required: true, placeholder: 'Last institution name & class passed' },
  { id: 'program', label: 'Select Coaching Program', type: 'select', required: true },
  { id: 'shiftPreference', label: 'Shift Preference', type: 'select', required: true, options: ['Morning', 'Evening', 'Weekend'] },
  { id: 'guardianName', label: "Guardian's Name & Occupation", type: 'text', required: true, placeholder: "Guardian's full name and profession" },
  { id: 'emergencyContact', label: 'Emergency Contact Person & Phone', type: 'text', required: true, placeholder: 'Name, relationship & 24/7 phone' },
  { id: 'feeInfo', label: 'Bank Challan / Fee Deposit Receipt Details', type: 'text', required: false, placeholder: 'Challan / receipt number, bank & date' },
  { id: 'message', label: 'Additional Remarks / Statement of Purpose', type: 'textarea', required: false, placeholder: 'Any special information or aspirations...' }
];

export const DEFAULT_ADMISSION_DOCS: DocumentRequirement[] = [
  { id: 'photo', title: 'Passport Size Photograph', description: 'Recent passport size photo with sky blue or white background (Optional)', required: false },
  { id: 'candidateCnicDoc', title: 'Candidate CNIC / B-Form Scan', description: 'Clear scan or photo of Student CNIC or Form-B (Optional)', required: false },
  { id: 'parentCnicDoc', title: "Father / Guardian CNIC Scan", description: 'Clear scan of Father or Guardian CNIC card (Optional)', required: false },
  { id: 'lastExamDmcDoc', title: 'Attested Matric / F.Sc DMC / Transcript', description: 'Attested previous grade card, DMC, or degree certificate (Optional)', required: false },
  { id: 'slcDoc', title: 'School Leaving / Character Certificate', description: 'School leaving or character certificate from previous institution (Optional)', required: false },
  { id: 'feeChallanDoc', title: 'Bank Challan Fee Deposit Receipt Scan', description: 'Bank challan receipt or online payment confirmation scan (Optional)', required: false }
];

export const DEFAULT_SCHOLARSHIP_FIELDS: FormFieldConfig[] = [
  { id: 'applicantName', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. Ayesha Khan' },
  { id: 'fatherName', label: "Father's Name", type: 'text', required: true, placeholder: 'e.g. Tariq Khan' },
  { id: 'cnic', label: 'CNIC / B-Form Number', type: 'text', required: true, placeholder: '17301-1234567-1' },
  { id: 'dob', label: 'Date of Birth', type: 'date', required: true },
  { id: 'phone', label: 'Phone Number', type: 'text', required: true, placeholder: '0300-1234567' },
  { id: 'email', label: 'Email Address', type: 'text', required: true, placeholder: 'student@example.com' },
  { id: 'address', label: 'Permanent Address', type: 'text', required: true, placeholder: 'Complete postal address' },
  { id: 'currentSchool', label: 'Current School / College', type: 'text', required: true, placeholder: 'Previous/current institute name' },
  { id: 'lastExam', label: 'Last Exam Passed', type: 'select', required: true, options: ['Matric / O-Levels', 'F.Sc / A-Levels Part 1', 'F.Sc Pre-Medical', 'F.Sc Pre-Engineering', 'Other'] },
  { id: 'obtainedMarks', label: 'Obtained Marks', type: 'number', required: true, placeholder: 'e.g. 980' },
  { id: 'totalMarks', label: 'Total Marks', type: 'number', required: true, placeholder: '1100' },
  { id: 'programAppliedFor', label: 'Program Applied For', type: 'select', required: true, options: ['Cadet College Wing', 'MDCAT Intensive', 'NUMS Special', 'F.Sc Board Exam Prep'] },
  { id: 'scholarshipType', label: 'Scholarship Category', type: 'select', required: true, options: ['Merit', 'Need-Based', 'Sports', 'Special Talent'] },
  { id: 'householdIncome', label: 'Household Monthly Income Bracket', type: 'select', required: true, options: ['Under PKR 50,000 / month', 'PKR 50,000 - 100,000 / month', 'PKR 100,000 - 200,000 / month', 'Above PKR 200,000 / month'] },
  { id: 'reason', label: 'Statement of Purpose / Justification', type: 'textarea', required: true, placeholder: 'Why do you deserve this scholarship award?' }
];

export const DEFAULT_SCHOLARSHIP_DOCS: DocumentRequirement[] = [
  { id: 'photo', title: 'Passport Size Photograph', description: 'Recent photograph for Roll Number Slip', required: true },
  { id: 'candidateCnicDoc', title: 'Candidate CNIC / B-Form Copy', description: 'Student CNIC or Form-B (both front & back)', required: true },
  { id: 'parentCnicDoc', title: "Parent / Guardian CNIC Scan", description: 'Father or Mother CNIC front & back', required: true },
  { id: 'lastExamDmcDoc', title: 'Last Academic Result / DMC', description: 'Previous transcript or report card', required: true },
  { id: 'incomeProofDoc', title: 'Household Income Proof / Salary Slip', description: 'Optional salary slip or affidavit of income', required: false }
];

/**
 * Subscribe in real-time to a form configuration in Firestore
 */
export function subscribeFormConfig(
  formType: 'admission' | 'scholarship',
  callback: (config: FormConfig) => void
): () => void {
  const docRef = doc(db, 'form_configs', formType);
  return onSnapshot(
    docRef,
    (snap) => {
      const defaultFields = formType === 'admission' ? DEFAULT_ADMISSION_FIELDS : DEFAULT_SCHOLARSHIP_FIELDS;
      const defaultDocs = formType === 'admission' ? DEFAULT_ADMISSION_DOCS : DEFAULT_SCHOLARSHIP_DOCS;

      if (snap.exists()) {
        const data = snap.data();
        const rawDocs = Array.isArray(data.documentRequirements) && data.documentRequirements.length > 0 
          ? data.documentRequirements 
          : defaultDocs;
        const normalizedDocs = formType === 'admission'
          ? rawDocs.map((d: any) => ({ ...d, required: false }))
          : rawDocs;

        callback({
          id: formType,
          fields: Array.isArray(data.fields) && data.fields.length > 0 ? data.fields : defaultFields,
          documentRequirements: normalizedDocs,
          updatedAt: data.updatedAt
        });
      } else {
        const normalizedDocs = formType === 'admission'
          ? defaultDocs.map(d => ({ ...d, required: false }))
          : defaultDocs;
        callback({
          id: formType,
          fields: defaultFields,
          documentRequirements: normalizedDocs
        });
      }
    },
    (err) => {
      console.warn(`Error subscribing to form_configs/${formType}:`, err);
      const defaultFields = formType === 'admission' ? DEFAULT_ADMISSION_FIELDS : DEFAULT_SCHOLARSHIP_FIELDS;
      const defaultDocs = formType === 'admission' ? DEFAULT_ADMISSION_DOCS : DEFAULT_SCHOLARSHIP_DOCS;
      const normalizedDocs = formType === 'admission'
        ? defaultDocs.map(d => ({ ...d, required: false }))
        : defaultDocs;
      callback({
        id: formType,
        fields: defaultFields,
        documentRequirements: normalizedDocs
      });
    }
  );
}

/**
 * Fetch one-time form configuration
 */
export async function getFormConfig(formType: 'admission' | 'scholarship'): Promise<FormConfig> {
  const defaultFields = formType === 'admission' ? DEFAULT_ADMISSION_FIELDS : DEFAULT_SCHOLARSHIP_FIELDS;
  const defaultDocs = formType === 'admission' ? DEFAULT_ADMISSION_DOCS : DEFAULT_SCHOLARSHIP_DOCS;

  try {
    const snap = await getDoc(doc(db, 'form_configs', formType));
    if (snap.exists()) {
      const data = snap.data();
      const rawDocs = Array.isArray(data.documentRequirements) && data.documentRequirements.length > 0 
        ? data.documentRequirements 
        : defaultDocs;
      const normalizedDocs = formType === 'admission'
        ? rawDocs.map((d: any) => ({ ...d, required: false }))
        : rawDocs;

      return {
        id: formType,
        fields: Array.isArray(data.fields) && data.fields.length > 0 ? data.fields : defaultFields,
        documentRequirements: normalizedDocs,
        updatedAt: data.updatedAt
      };
    }
  } catch (err) {
    console.error(`Error loading form_configs/${formType}:`, err);
  }

  const normalizedDocs = formType === 'admission'
    ? defaultDocs.map(d => ({ ...d, required: false }))
    : defaultDocs;

  return {
    id: formType,
    fields: defaultFields,
    documentRequirements: normalizedDocs
  };
}

/**
 * Save form configuration to Firestore
 */
export async function saveFormConfig(
  formType: 'admission' | 'scholarship',
  fields: FormFieldConfig[],
  documentRequirements: DocumentRequirement[]
): Promise<void> {
  const docRef = doc(db, 'form_configs', formType);
  await setDoc(docRef, {
    fields,
    documentRequirements,
    updatedAt: serverTimestamp()
  });
}
