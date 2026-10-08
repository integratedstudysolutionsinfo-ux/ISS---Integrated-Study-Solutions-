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
  { id: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g. Muhammad Hamza' },
  { id: 'fatherName', label: "Father's Name", type: 'text', required: true, placeholder: 'e.g. Niaz Muhammad' },
  { id: 'cnic', label: 'CNIC / B-Form Number', type: 'text', required: true, placeholder: '17301-1234567-1' },
  { id: 'dob', label: 'Date of Birth', type: 'date', required: true },
  { id: 'phone', label: 'Phone / WhatsApp Number', type: 'text', required: true, placeholder: '0300-1234567' },
  { id: 'email', label: 'Email Address', type: 'text', required: true, placeholder: 'student@example.com' },
  { id: 'program', label: 'Select Coaching Program', type: 'select', required: true },
  { id: 'shiftPreference', label: 'Shift Preference', type: 'select', required: true, options: ['Morning', 'Evening', 'Weekend'] },
  { id: 'message', label: 'Additional Notes / Statement of Purpose', type: 'textarea', required: false, placeholder: 'Any special information...' }
];

export const DEFAULT_ADMISSION_DOCS: DocumentRequirement[] = [
  { id: 'photo', title: 'Passport Size Photograph', description: 'Recent passport size photo with blue or white background', required: true },
  { id: 'candidateCnicDoc', title: 'Candidate CNIC / B-Form Scan', description: 'Clear scan or photo of Student CNIC or Form-B', required: true },
  { id: 'parentCnicDoc', title: "Father / Guardian CNIC Scan", description: 'Clear scan of Father or Guardian CNIC card', required: true },
  { id: 'lastExamDmcDoc', title: 'Last Exam DMC / Transcript', description: 'Previous grade card, DMC, or degree certificate', required: true }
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
        callback({
          id: formType,
          fields: Array.isArray(data.fields) && data.fields.length > 0 ? data.fields : defaultFields,
          documentRequirements: Array.isArray(data.documentRequirements) && data.documentRequirements.length > 0 
            ? data.documentRequirements 
            : defaultDocs,
          updatedAt: data.updatedAt
        });
      } else {
        callback({
          id: formType,
          fields: defaultFields,
          documentRequirements: defaultDocs
        });
      }
    },
    (err) => {
      console.warn(`Error subscribing to form_configs/${formType}:`, err);
      const defaultFields = formType === 'admission' ? DEFAULT_ADMISSION_FIELDS : DEFAULT_SCHOLARSHIP_FIELDS;
      const defaultDocs = formType === 'admission' ? DEFAULT_ADMISSION_DOCS : DEFAULT_SCHOLARSHIP_DOCS;
      callback({
        id: formType,
        fields: defaultFields,
        documentRequirements: defaultDocs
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
      return {
        id: formType,
        fields: Array.isArray(data.fields) && data.fields.length > 0 ? data.fields : defaultFields,
        documentRequirements: Array.isArray(data.documentRequirements) && data.documentRequirements.length > 0 
          ? data.documentRequirements 
          : defaultDocs,
        updatedAt: data.updatedAt
      };
    }
  } catch (err) {
    console.error(`Error loading form_configs/${formType}:`, err);
  }

  return {
    id: formType,
    fields: defaultFields,
    documentRequirements: defaultDocs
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
