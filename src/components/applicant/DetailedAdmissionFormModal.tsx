import React, { useState, useEffect, useRef } from 'react';
import { 
  X, CheckCircle2, AlertCircle, Loader2, Upload, Camera, 
  User, GraduationCap, Building2, ShieldCheck, FileText, 
  CreditCard, Heart, Users, Check, RefreshCw, Eye, Trash2, 
  Plus, ArrowRight, ArrowLeft, Calendar, Phone, Mail, Award, Info
} from 'lucide-react';
import { Course, AcademicRecordItem } from '../../types';
import { 
  registerApplicantAndSubmitAdmission, 
  saveAdmissionDraft,
  formatCnic, 
  cleanCnicDigits 
} from '../../services/applicantService';
import imageCompression from 'browser-image-compression';
import { uploadFileToCloudinary, serializeCloudinaryAsset } from '../../services/cloudinaryUploadService';
import { validateImageFileSize } from '../../utils/imageValidation';
import { sanitizeFirestorePayload, validateDocumentUrls } from '../../utils/firestoreSanitizer';
import DocumentViewerModal from '../common/DocumentViewerModal';
import { UploadProgressIndicator } from '../common/UploadProgressIndicator';
import { AdmissionApplication } from '../../types';
import AdmissionAdditionalDetailsSection, { AdmissionAdditionalDetails } from './AdmissionAdditionalDetailsSection';

interface DetailedAdmissionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: Course | null;
  courses: Course[];
  user: any;
  userData: any;
  onSuccess: (applicationId: string) => void;
  initialDraft?: AdmissionApplication | null;
}

export default function DetailedAdmissionFormModal({
  isOpen,
  onClose,
  program,
  courses,
  user,
  userData,
  onSuccess,
  initialDraft
}: DetailedAdmissionFormModalProps) {
  // Active wizard step (1 to 6)
  const [activeStep, setActiveStep] = useState<number>(1);

  // Section 1: 🧑‍🎓 Personal Information
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dob, setDob] = useState('');
  const [cnic, setCnic] = useState('');
  const [phone, setPhone] = useState('');
  const [landline, setLandline] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [religion, setReligion] = useState('Islam');
  const [nationality, setNationality] = useState('Pakistani');
  const [domicile, setDomicile] = useState('Khyber Pakhtunkhwa');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [sameAddress, setSameAddress] = useState(true);

  // Section 2: 🏫 Academic Information
  const [previousSchool, setPreviousSchool] = useState('');
  const [lastClassPassed, setLastClassPassed] = useState('Matric / SSC');
  const [lastPassingYear, setLastPassingYear] = useState('2024');
  const [academicRecords, setAcademicRecords] = useState<AcademicRecordItem[]>([
    {
      exam: 'Matric / SSC',
      boardUniversity: 'BISE Peshawar',
      rollNumber: '',
      passingYear: '2024',
      totalMarks: 1100,
      obtainedMarks: '',
      gradeDivision: 'A-1'
    },
    {
      exam: 'F.Sc / HSSC (Part-I/II)',
      boardUniversity: 'BISE Peshawar',
      rollNumber: '',
      passingYear: '2025',
      totalMarks: 1100,
      obtainedMarks: '',
      gradeDivision: 'Grade A'
    }
  ]);

  // Section 3: 🎯 Program Selection
  const [campusDivision, setCampusDivision] = useState('Main Campus — Academic Coaching Wing');
  const [degreeLevel, setDegreeLevel] = useState('F.Sc Pre-Medical Coaching');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [shiftPreference, setShiftPreference] = useState<'Morning' | 'Evening' | 'Weekend'>('Morning');

  // Section 4: 👨‍👩‍👧 Guardian & Emergency Information
  const [guardianName, setGuardianName] = useState('');
  const [guardianCnic, setGuardianCnic] = useState('');
  const [relationToStudent, setRelationToStudent] = useState('Father');
  const [guardianOccupation, setGuardianOccupation] = useState('');
  const [guardianIncome, setGuardianIncome] = useState('PKR 50,000 - 100,000');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactRelation, setEmergencyContactRelation] = useState('Father');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Section 5: 📝 Additional Required Fields
  const [feeChallanNo, setFeeChallanNo] = useState('');
  const [feeBankName, setFeeBankName] = useState('Habib Bank Limited (HBL)');
  const [feeDepositDate, setFeeDepositDate] = useState(new Date().toISOString().split('T')[0]);
  const [feeAmount, setFeeAmount] = useState('5000');
  const [medicalHistory, setMedicalHistory] = useState('None / Medically Fit');
  const [siblingInfo, setSiblingInfo] = useState('');
  const [applicantMessage, setApplicantMessage] = useState('');
  const [declarationAgreed, setDeclarationAgreed] = useState(false);
  const [applicantSignature, setApplicantSignature] = useState('');
  const [parentSignature, setParentSignature] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState<AdmissionAdditionalDetails>({});

  // Section 6: 📎 Required Documents
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [candidateCnicDoc, setCandidateCnicDoc] = useState<string>('');
  const [parentCnicDoc, setParentCnicDoc] = useState<string>('');
  const [lastExamDmcDoc, setLastExamDmcDoc] = useState<string>('');
  const [slcDoc, setSlcDoc] = useState<string>('');
  const [feeChallanDoc, setFeeChallanDoc] = useState<string>('');
  const [nocEquivalenceDoc, setNocEquivalenceDoc] = useState<string>('');
  const [fatherCnicFrontDoc, setFatherCnicFrontDoc] = useState<string>('');
  const [fatherCnicBackDoc, setFatherCnicBackDoc] = useState<string>('');
  const [motherCnicFrontDoc, setMotherCnicFrontDoc] = useState<string>('');
  const [motherCnicBackDoc, setMotherCnicBackDoc] = useState<string>('');
  const [studentBFormDoc, setStudentBFormDoc] = useState<string>('');

  // Document states, upload progress & compression
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadingSlots, setUploadingSlots] = useState<Record<string, boolean>>({});
  const [compressingSlot, setCompressingSlot] = useState<string | null>(null);
  const [previewModalDoc, setPreviewModalDoc] = useState<{ title: string; url: string } | null>(null);

  // Form submission state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(initialDraft?.id || null);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);

  // AbortController and mount tracking: only abort on unmount, never on each keystroke
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);
  const isSavingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    abortControllerRef.current = new AbortController();

    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Pre-fill user data or initial draft when modal opens
  useEffect(() => {
    if (initialDraft) {
      setDraftId(initialDraft.id || null);
      if (initialDraft.currentStep) setActiveStep(initialDraft.currentStep);
      if (initialDraft.fullName || initialDraft.name) setFullName(initialDraft.fullName || initialDraft.name || '');
      if (initialDraft.fatherName) setFatherName(initialDraft.fatherName);
      if (initialDraft.motherName) setMotherName(initialDraft.motherName);
      if (initialDraft.dob) setDob(initialDraft.dob);
      if (initialDraft.cnic) setCnic(initialDraft.cnic);
      if (initialDraft.phone) setPhone(initialDraft.phone);
      if (initialDraft.landline) setLandline(initialDraft.landline);
      if (initialDraft.email) setEmail(initialDraft.email);
      if (initialDraft.gender) setGender(initialDraft.gender as any);
      if (initialDraft.religion) setReligion(initialDraft.religion);
      if (initialDraft.nationality) setNationality(initialDraft.nationality);
      if (initialDraft.domicile) setDomicile(initialDraft.domicile);
      if (initialDraft.permanentAddress) setPermanentAddress(initialDraft.permanentAddress);
      if (initialDraft.currentAddress) setCurrentAddress(initialDraft.currentAddress);
      if (initialDraft.previousSchool) setPreviousSchool(initialDraft.previousSchool);
      if (initialDraft.lastClassPassed) setLastClassPassed(initialDraft.lastClassPassed);
      if (initialDraft.lastPassingYear) setLastPassingYear(initialDraft.lastPassingYear);
      if (initialDraft.academicRecords) setAcademicRecords(initialDraft.academicRecords);
      if (initialDraft.campusDivision) setCampusDivision(initialDraft.campusDivision);
      if (initialDraft.degreeLevel) setDegreeLevel(initialDraft.degreeLevel);
      if (initialDraft.programId) setSelectedProgramId(initialDraft.programId);
      if (initialDraft.course) {
        const matchedCourse = courses.find(c => c.title === initialDraft.course || c.id === initialDraft.programId);
        if (matchedCourse) setSelectedProgramId(matchedCourse.id);
      }
      if (initialDraft.shiftPreference) setShiftPreference(initialDraft.shiftPreference);
      if (initialDraft.guardianName) setGuardianName(initialDraft.guardianName);
      if (initialDraft.guardianCnic) setGuardianCnic(initialDraft.guardianCnic);
      if (initialDraft.relationToStudent) setRelationToStudent(initialDraft.relationToStudent);
      if (initialDraft.guardianOccupation) setGuardianOccupation(initialDraft.guardianOccupation);
      if (initialDraft.guardianIncome) setGuardianIncome(initialDraft.guardianIncome);
      if (initialDraft.guardianPhone) setGuardianPhone(initialDraft.guardianPhone);
      if (initialDraft.emergencyContactName) setEmergencyContactName(initialDraft.emergencyContactName);
      if (initialDraft.emergencyContactRelation) setEmergencyContactRelation(initialDraft.emergencyContactRelation);
      if (initialDraft.emergencyContactPhone) setEmergencyContactPhone(initialDraft.emergencyContactPhone);
      if (initialDraft.feeChallanNo) setFeeChallanNo(initialDraft.feeChallanNo);
      if (initialDraft.feeBankName) setFeeBankName(initialDraft.feeBankName);
      if (initialDraft.feeDepositDate) setFeeDepositDate(initialDraft.feeDepositDate);
      if (initialDraft.feeAmount) setFeeAmount(String(initialDraft.feeAmount));
      if (initialDraft.medicalHistory) setMedicalHistory(initialDraft.medicalHistory);
      if (initialDraft.siblingInfo) setSiblingInfo(initialDraft.siblingInfo);
      if (initialDraft.message) setApplicantMessage(initialDraft.message);
      if (initialDraft.declarationAgreed !== undefined) setDeclarationAgreed(initialDraft.declarationAgreed);
      if (initialDraft.applicantSignature) setApplicantSignature(initialDraft.applicantSignature);
      if (initialDraft.parentSignature) setParentSignature(initialDraft.parentSignature);
      setAdditionalDetails({ ...initialDraft });
      if (initialDraft.photoBase64) setPhotoBase64(initialDraft.photoBase64);
      if (initialDraft.candidateCnicDoc) setCandidateCnicDoc(initialDraft.candidateCnicDoc);
      if (initialDraft.parentCnicDoc) setParentCnicDoc(initialDraft.parentCnicDoc);
      if (initialDraft.lastExamDmcDoc) setLastExamDmcDoc(initialDraft.lastExamDmcDoc);
      if (initialDraft.slcDoc) setSlcDoc(initialDraft.slcDoc);
      if (initialDraft.feeChallanDoc) setFeeChallanDoc(initialDraft.feeChallanDoc);
      if (initialDraft.nocEquivalenceDoc) setNocEquivalenceDoc(initialDraft.nocEquivalenceDoc);
      if (initialDraft.fatherCnicFrontDoc) setFatherCnicFrontDoc(initialDraft.fatherCnicFrontDoc);
      if (initialDraft.fatherCnicBackDoc) setFatherCnicBackDoc(initialDraft.fatherCnicBackDoc);
      if (initialDraft.motherCnicFrontDoc) setMotherCnicFrontDoc(initialDraft.motherCnicFrontDoc);
      if (initialDraft.motherCnicBackDoc) setMotherCnicBackDoc(initialDraft.motherCnicBackDoc);
      if (initialDraft.studentBFormDoc) setStudentBFormDoc(initialDraft.studentBFormDoc);
    } else if (userData || user) {
      const pName = userData?.displayName || userData?.fullName || user?.displayName || '';
      const fName = userData?.fatherName || '';
      setFullName(prev => prev || pName);
      setFatherName(prev => prev || fName);
      setCnic(prev => prev || userData?.cnic || '');
      setDob(prev => prev || userData?.dob || '');
      setPhone(prev => prev || userData?.phone || '');
      setEmail(prev => prev || user?.email || userData?.email || '');
      setApplicantSignature(prev => prev || pName);
      setParentSignature(prev => prev || fName);
      if (userData?.photoBase64 && !photoBase64) {
        setPhotoBase64(userData.photoBase64);
      }
    }
  }, [userData, user, initialDraft]);

  // Robust auto-save draft effect: avoids aborting in-flight fetches on keystrokes and strips undefined values
  useEffect(() => {
    if (!isOpen) return;

    const handler = setTimeout(async () => {
      if (!isMountedRef.current || isSavingRef.current) return;
      isSavingRef.current = true;
      setIsSavingDraft(true);

      try {
        const currentCourse = courses.find(c => c.id === selectedProgramId) || program;

        // Ensure document references are strictly HTTPS URLs or empty strings, never raw File/Blob objects
        const docPayload = {
          photoBase64: typeof photoBase64 === 'string' && (photoBase64.startsWith('http') || photoBase64.startsWith('{')) ? photoBase64 : '',
          candidateCnicDoc: typeof candidateCnicDoc === 'string' && (candidateCnicDoc.startsWith('http') || candidateCnicDoc.startsWith('{')) ? candidateCnicDoc : '',
          parentCnicDoc: typeof parentCnicDoc === 'string' && (parentCnicDoc.startsWith('http') || parentCnicDoc.startsWith('{')) ? parentCnicDoc : '',
          lastExamDmcDoc: typeof lastExamDmcDoc === 'string' && (lastExamDmcDoc.startsWith('http') || lastExamDmcDoc.startsWith('{')) ? lastExamDmcDoc : '',
          slcDoc: typeof slcDoc === 'string' && (slcDoc.startsWith('http') || slcDoc.startsWith('{')) ? slcDoc : '',
          feeChallanDoc: typeof feeChallanDoc === 'string' && (feeChallanDoc.startsWith('http') || feeChallanDoc.startsWith('{')) ? feeChallanDoc : '',
          nocEquivalenceDoc: typeof nocEquivalenceDoc === 'string' && (nocEquivalenceDoc.startsWith('http') || nocEquivalenceDoc.startsWith('{')) ? nocEquivalenceDoc : '',
          fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc
        };

        // Guard against raw File or Blob objects
        validateDocumentUrls(docPayload, 'Draft Document');

        const rawDraftPayload = {
          name: fullName || '',
          fatherName: fatherName || '',
          motherName: motherName || '',
          cnic: cnic || '',
          dob: dob || '',
          phone: phone || '',
          landline: landline || '',
          email: email || user?.email || '',
          gender: gender || 'Male',
          religion: religion || 'Islam',
          nationality: nationality || 'Pakistani',
          domicile: domicile || '',
          permanentAddress: permanentAddress || '',
          currentAddress: currentAddress || '',
          previousSchool: previousSchool || '',
          lastClassPassed: lastClassPassed || '',
          lastPassingYear: lastPassingYear || '',
          academicRecords: academicRecords || [],
          campusDivision: campusDivision || '',
          degreeLevel: degreeLevel || '',
          course: currentCourse?.title || program?.title || '',
          programId: selectedProgramId || '',
          shiftPreference: shiftPreference || 'Morning',
          guardianName: guardianName || '',
          guardianCnic: guardianCnic || '',
          relationToStudent: relationToStudent || 'Father',
          guardianOccupation: guardianOccupation || '',
          guardianIncome: guardianIncome || '',
          guardianPhone: guardianPhone || '',
          emergencyContactName: emergencyContactName || '',
          emergencyContactRelation: emergencyContactRelation || '',
          emergencyContactPhone: emergencyContactPhone || '',
          feeChallanNo: feeChallanNo || '',
          feeBankName: feeBankName || '',
          feeDepositDate: feeDepositDate || '',
          feeAmount: feeAmount || '',
          medicalHistory: medicalHistory || '',
          siblingInfo: siblingInfo || '',
          message: applicantMessage || '',
          declarationAgreed: Boolean(declarationAgreed),
          applicantSignature: applicantSignature || '',
          parentSignature: parentSignature || '',
          ...additionalDetails,
          ...docPayload
        };

        // Recursively remove any undefined keys before writing to Firestore
        const sanitizedDraft = sanitizeFirestorePayload(rawDraftPayload);

        const newId = await saveAdmissionDraft(sanitizedDraft, activeStep, draftId || undefined, user?.uid);
        if (isMountedRef.current) {
          if (newId && !draftId) {
            setDraftId(newId);
          }
          setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }
      } catch (e: any) {
        if (e?.name !== 'AbortError') {
          console.warn("Auto-save draft warning:", e);
        }
      } finally {
        isSavingRef.current = false;
        if (isMountedRef.current) {
          setIsSavingDraft(false);
        }
      }
    }, 1500);

    return () => clearTimeout(handler);
  }, [
    isOpen, activeStep, fullName, fatherName, motherName, dob, cnic, phone, landline, email, additionalDetails,
    gender, religion, nationality, domicile, permanentAddress, currentAddress, previousSchool,
    lastClassPassed, lastPassingYear, academicRecords, campusDivision, degreeLevel, selectedProgramId,
    shiftPreference, guardianName, guardianCnic, relationToStudent, guardianOccupation, guardianIncome,
    guardianPhone, emergencyContactName, emergencyContactRelation, emergencyContactPhone, feeChallanNo,
    feeBankName, feeDepositDate, feeAmount, medicalHistory, siblingInfo, applicantMessage, declarationAgreed,
    applicantSignature, parentSignature, photoBase64, candidateCnicDoc, parentCnicDoc, lastExamDmcDoc,
    slcDoc, feeChallanDoc, nocEquivalenceDoc, fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc
  ]);

  // Set default selected program
  useEffect(() => {
    if (!initialDraft) {
      if (program?.id) {
        setSelectedProgramId(program.id);
      } else if (courses.length > 0 && !selectedProgramId) {
        setSelectedProgramId(courses[0].id);
      }
    }
  }, [program, courses, initialDraft]);

  if (!isOpen) return null;

  const currentProgram = courses.find(c => c.id === selectedProgramId) || program;

  // Direct-to-Cloud Upload with real-time percentage & automatic client compression
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    slotKey: string,
    slotTitle: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormError(null);
    if (slotKey === 'photo' && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Please upload a JPG, PNG or WEBP passport-size photograph.');
      e.target.value = '';
      return;
    }
    if (slotKey === 'photo' && file.size > 5 * 1024 * 1024) {
      setFormError('Passport photograph must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError(`"${slotTitle}" exceeds 10MB limit. Please choose a smaller file.`);
      return;
    }

    setUploadingSlots(prev => ({ ...prev, [slotKey]: true }));
    setUploadProgress(prev => ({ ...prev, [slotKey]: 10 }));
    setCompressingSlot(slotTitle);

    try {
      if (!user?.uid) {
        throw new Error('Please sign in before uploading admission documents.');
      }
      const result = await uploadFileToCloudinary(
        file,
        'admission',
        user.uid,
        (percent) => {
          setUploadProgress(prev => ({ ...prev, [slotKey]: percent }));
          if (percent > 20) setCompressingSlot(null);
        },
        10
      );
      // Store only private Cloudinary metadata, never a public delivery URL.
      setter(serializeCloudinaryAsset(result));
    } catch (err: any) {
      console.error(`Error uploading ${slotTitle}:`, err);
      setFormError(err.message || `Failed to upload ${slotTitle}. Please check your internet connection.`);
    } finally {
      setCompressingSlot(null);
      setUploadingSlots(prev => ({ ...prev, [slotKey]: false }));
    }
  };

  // Add exam record row
  const addAcademicRecordRow = () => {
    setAcademicRecords(prev => [
      ...prev,
      {
        exam: 'Additional Qualification',
        boardUniversity: 'BISE Peshawar',
        rollNumber: '',
        passingYear: '2023',
        totalMarks: 1100,
        obtainedMarks: '',
        gradeDivision: 'First Div'
      }
    ]);
  };

  // Remove exam record row
  const removeAcademicRecordRow = (index: number) => {
    if (academicRecords.length <= 1) return;
    setAcademicRecords(prev => prev.filter((_, i) => i !== index));
  };

  // Update exam record row
  const updateAcademicRecordRow = (index: number, field: keyof AcademicRecordItem, value: any) => {
    setAcademicRecords(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Step Validation
  const validateStep = (step: number): boolean => {
    setFormError(null);
    if (step === 1) {
      if (!fullName.trim()) { setFormError("Applicant's Full Name is mandatory."); return false; }
      if (!additionalDetails.fatherUnavailable && !fatherName.trim()) { setFormError("Father's Name is required unless father is marked unavailable."); return false; }
      if (!motherName.trim()) { setFormError("Mother's Name is mandatory."); return false; }
      if (!dob) { setFormError("Date of Birth is mandatory."); return false; }
      const digits = cleanCnicDigits(cnic);
      if (digits.length !== 13) {
        setFormError("Valid 13-digit CNIC or B-Form Number is mandatory (e.g. 17301-1234567-1).");
        return false;
      }
      if (!phone.trim()) { setFormError("Contact mobile number is mandatory."); return false; }
      if (!email.trim() || !email.includes('@')) { setFormError("Valid email address is mandatory."); return false; }
      return true;
    }

    if (step === 2) {
      if (!previousSchool.trim()) {
        setFormError("Previous School / College institution name is mandatory.");
        return false;
      }
      if (additionalDetails.lastExamPercentage && (Number(additionalDetails.lastExamPercentage) < 0 || Number(additionalDetails.lastExamPercentage) > 100)) {
        setFormError('Last exam percentage must be between 0 and 100.'); return false;
      }
      return true;
    }

    if (step === 3) {
      if (!selectedProgramId && !program) {
        setFormError("Please select a coaching program / course.");
        return false;
      }
      return true;
    }

    if (step === 4) {
      const effectiveGuardianName = (additionalDetails.guardianName || guardianName).trim();
      const effectiveGuardianPhone = (additionalDetails.guardianPhone || guardianPhone).trim();
      const effectiveEmergencyName = (additionalDetails.emergencyContactName || emergencyContactName).trim();
      const effectiveEmergencyPhone = (additionalDetails.emergencyContactPhone || emergencyContactPhone).trim();
      if ((additionalDetails.fatherUnavailable || !fatherName.trim()) && !effectiveGuardianName) { setFormError("Guardian's Name is mandatory when father is unavailable."); return false; }
      if (!effectiveGuardianName && !fatherName.trim()) { setFormError("Please provide a parent or guardian name."); return false; }
      if ((additionalDetails.fatherUnavailable || !fatherName.trim()) && !(effectiveGuardianPhone || additionalDetails.guardianWhatsApp?.trim())) { setFormError('A guardian contact number or WhatsApp number is required when father is unavailable.'); return false; }
      if (!effectiveEmergencyName || !effectiveEmergencyPhone) {
        setFormError("Emergency contact person name and telephone number are mandatory.");
        return false;
      }
      return true;
    }

    if (step === 5) {
      if (!declarationAgreed) {
        setFormError("You must read and agree to the declaration statement.");
        return false;
      }
      if (!applicantSignature.trim()) {
        setFormError("Applicant digital signature is mandatory.");
        return false;
      }
      return true;
    }

    if (step === 6) {
      if (!additionalDetails.parentUndertakingAccepted || !additionalDetails.parentUndertakingParentName?.trim()) { setFormError('The parent / guardian must read and accept the undertaking and enter their full name.'); return false; }
      const requiredIdentityDocs = [fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc];
      const identityUploading = ['fatherCnicFrontDoc','fatherCnicBackDoc','motherCnicFrontDoc','motherCnicBackDoc','studentBFormDoc'].some(key => uploadingSlots[key]);
      if (requiredIdentityDocs.some(value => !value) || identityUploading) {
        setFormError('Please upload all five mandatory identity documents: Father CNIC front and back, Mother CNIC front and back, and Student B-Form / CRC.');
        return false;
      }
      if (!photoBase64 || uploadingSlots['photo']) {
        setFormError('A passport-size photograph with a plain white background is required before submitting. Female applicants may wear niqab in their photograph.');
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNextStep = () => {
    if (validateStep(activeStep)) {
      setActiveStep(prev => Math.min(prev + 1, 6));
    }
  };

  const handlePrevStep = () => {
    setFormError(null);
    setActiveStep(prev => Math.max(prev - 1, 1));
  };

  // Final Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    for (let s = 1; s <= 6; s++) {
      if (!validateStep(s)) {
        setActiveStep(s);
        return;
      }
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const progTitle = currentProgram?.title || currentProgram?.name || 'Academic Coaching';
      const cleanAddress = sameAddress ? permanentAddress : currentAddress;

      const payload = {
        name: fullName.trim(),
        fatherName: additionalDetails.fatherUnavailable ? '' : fatherName.trim(),
        motherName: motherName.trim(),
        cnic: formatCnic(cnic),
        dob,
        phone: phone.trim(),
        landline: landline.trim(),
        email: email.trim(),
        gender,
        religion,
        nationality,
        domicile,
        permanentAddress: permanentAddress.trim(),
        currentAddress: cleanAddress.trim(),

        // Academic Information
        previousSchool: previousSchool.trim(),
        lastClassPassed: lastClassPassed.trim(),
        lastPassingYear: lastPassingYear.trim(),
        academicRecords,

        // Program Selection
        campusDivision,
        degreeLevel,
        course: progTitle,
        programId: currentProgram?.id || selectedProgramId,
        shiftPreference,

        // Guardian & Emergency
        guardianName: guardianName.trim(),
        guardianCnic: guardianCnic ? formatCnic(guardianCnic) : '',
        relationToStudent,
        guardianOccupation: guardianOccupation.trim(),
        guardianIncome,
        guardianPhone: guardianPhone.trim(),
        emergencyContactName: emergencyContactName.trim(),
        emergencyContactRelation,
        emergencyContactPhone: emergencyContactPhone.trim(),

        // Additional Required Fields
        feeChallanNo: feeChallanNo.trim(),
        feeBankName,
        feeDepositDate,
        feeAmount,
        medicalHistory: medicalHistory.trim(),
        siblingInfo: siblingInfo.trim(),
        declarationAgreed,
        applicantSignature: applicantSignature.trim(),
        parentSignature: parentSignature.trim(),
        ...additionalDetails,
        message: applicantMessage.trim(),

        // Required Documents (HTTPS Cloud Storage URLs)
        photoBase64,
        candidateCnicDoc,
        parentCnicDoc,
        lastExamDmcDoc,
        slcDoc,
        feeChallanDoc,
        nocEquivalenceDoc,
        fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc,
        dynamicDocuments: { fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc }
      };

      // Guard clause: validate that documents only contain valid HTTPS URLs and never raw File/Blob objects
      validateDocumentUrls({
        photo: photoBase64,
        candidateCnic: candidateCnicDoc,
        parentCnic: parentCnicDoc,
        lastExamDmc: lastExamDmcDoc,
        slc: slcDoc,
        feeChallan: feeChallanDoc,
        nocEquivalence: nocEquivalenceDoc,
        fatherCnicFront: fatherCnicFrontDoc, fatherCnicBack: fatherCnicBackDoc,
        motherCnicFront: motherCnicFrontDoc, motherCnicBack: motherCnicBackDoc, studentBForm: studentBFormDoc
      }, 'Submission Document');

      // Sanitize payload to recursively remove any undefined fields before writing
      const sanitizedPayload = sanitizeFirestorePayload(payload);

      const result = await registerApplicantAndSubmitAdmission({
        ...sanitizedPayload,
        draftId: draftId || undefined
      }, user?.uid);

      setDraftId(null);
      onSuccess(result.applicationId);
      onClose();
    } catch (err: any) {
      console.error("Admission submission error:", err);
      setFormError(err.message || "Failed to submit admission application.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepsMeta = [
    { num: 1, title: 'Personal Info', icon: User },
    { num: 2, title: 'Academic History', icon: GraduationCap },
    { num: 3, title: 'Program Selection', icon: Building2 },
    { num: 4, title: 'Guardian & Emergency', icon: ShieldCheck },
    { num: 5, title: 'Additional & Signatures', icon: FileText },
    { num: 6, title: 'Required Documents', icon: Upload },
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto font-['Poppins',sans-serif]">
        <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-8 shadow-2xl border border-slate-100 max-h-[94vh] overflow-y-auto flex flex-col justify-between animate-in fade-in zoom-in-95 duration-200">
          
          {/* Top Header */}
          <div>
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] sm:text-xs font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-0.5 rounded-full border border-blue-200">
                    Official Admission Form
                  </span>
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                    Academic Year 2025–26
                  </span>
                  <span className="text-[10px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                    {isSavingDraft ? <Loader2 className="w-3 h-3 animate-spin text-emerald-600" /> : <Check className="w-3 h-3 text-emerald-600" />}
                    {isSavingDraft ? "Saving..." : lastSavedTime ? `Draft saved (${lastSavedTime})` : "Draft auto-saved"}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                  Detailed Student Admission Dossier
                </h2>
                <p className="text-xs text-slate-500">
                  Please complete all sections accurately as per your Matriculation certificate and NADRA records.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Wizard Navigation Tabs */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-6">
              {stepsMeta.map((s) => {
                const Icon = s.icon;
                const isActive = activeStep === s.num;
                const isPassed = activeStep > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      if (isPassed || validateStep(activeStep)) {
                        setActiveStep(s.num);
                      }
                    }}
                    className={`p-2.5 rounded-2xl text-left border transition flex flex-col items-center sm:items-start gap-1 cursor-pointer ${
                      isActive
                        ? 'bg-blue-950 text-white border-blue-950 shadow-sm'
                        : isPassed
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:bg-emerald-100/60'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 w-full">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        isActive ? 'bg-amber-400 text-slate-950' : isPassed ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {isPassed ? <Check className="w-3 h-3 stroke-[3]" /> : s.num}
                      </div>
                      <Icon className="w-3.5 h-3.5 hidden sm:inline shrink-0" />
                    </div>
                    <span className="text-[11px] font-bold truncate block w-full text-center sm:text-left">
                      {s.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Error Banner */}
            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-2xl flex items-center gap-2 text-xs font-semibold animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}
          </div>

          {/* Form Step Body */}
          <div className="py-2">

            {/* SECTION 1: PERSONAL INFORMATION */}
            {activeStep === 1 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-blue-50/60 p-3.5 rounded-2xl border border-blue-200/80 flex items-center gap-2.5">
                  <User className="w-5 h-5 text-blue-900 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                      Section 1: Applicant Personal Particulars
                    </h4>
                    <p className="text-[11px] text-blue-800">
                      Enter names in BLOCK LETTERS matching official Matriculation DMC and CNIC / B-Form records.
                    </p>
                  </div>
                </div>


                  <div className="sm:col-span-2 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
                    <div><h4 className="text-xs font-black text-slate-900">Mandatory Identity Documents <span className="text-rose-600">*</span></h4><p className="text-[11px] text-slate-600 mt-1">Upload each side as a separate clear image or PDF. All five documents are required to submit your admission application.</p></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[["fatherCnicFrontDoc","Father CNIC — Front Side","Father CNIC front"],["fatherCnicBackDoc","Father CNIC — Back Side","Father CNIC back"],["motherCnicFrontDoc","Mother CNIC — Front Side","Mother CNIC front"],["motherCnicBackDoc","Mother CNIC — Back Side","Mother CNIC back"],["studentBFormDoc","Student B-Form / CRC","Student B-Form / CRC"]].map(([key, title, label]) => (
                        <DocumentUploadCard key={key} title={title} description="Required • Clear image or PDF • Maximum 10 MB" docValue={({fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc} as Record<string,string>)[key]} isUploading={uploadingSlots[key]} uploadProgress={uploadProgress[key]} onFileSelected={(e) => handleFileUpload(e, ({fatherCnicFrontDoc:setFatherCnicFrontDoc, fatherCnicBackDoc:setFatherCnicBackDoc, motherCnicFrontDoc:setMotherCnicFrontDoc, motherCnicBackDoc:setMotherCnicBackDoc, studentBFormDoc:setStudentBFormDoc} as Record<string,(v:string)=>void>)[key], key, label)} onRemove={() => ({fatherCnicFrontDoc:setFatherCnicFrontDoc, fatherCnicBackDoc:setFatherCnicBackDoc, motherCnicFrontDoc:setMotherCnicFrontDoc, motherCnicBackDoc:setMotherCnicBackDoc, studentBFormDoc:setStudentBFormDoc} as Record<string,(v:string)=>void>)[key]('')} onPreview={() => setPreviewModalDoc({title, url: ({fatherCnicFrontDoc, fatherCnicBackDoc, motherCnicFrontDoc, motherCnicBackDoc, studentBFormDoc} as Record<string,string>)[key]})} isRequired />
                      ))}
                    </div>
                  </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Applicant's Full Name (in Block Letters) *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="e.g. MUHAMMAD HAMZA"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold uppercase focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* Father's Name */}
                  <div className="sm:col-span-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 mb-2"><input type="checkbox" checked={!!additionalDetails.fatherUnavailable} onChange={e=>setAdditionalDetails(prev=>({...prev,fatherUnavailable:e.target.checked}))} /> Father is not available / has passed away</label>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Father's Name (in Block Letters) *
                    </label>
                    <input
                      type="text"
                      value={fatherName}
                      onChange={e => setFatherName(e.target.value)}
                      placeholder="e.g. NIAZ MUHAMMAD"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold uppercase focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required={!additionalDetails.fatherUnavailable}
                    />
                  </div>

                  {/* Mother's Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Mother's Name (Official School Record)
                    </label>
                    <input
                      type="text"
                      value={motherName}
                      onChange={e => setMotherName(e.target.value)}
                      placeholder="e.g. PERVEEN BEGUM"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold uppercase focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                    />
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Date of Birth (DD/MM/YYYY) *
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={e => setDob(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* CNIC or B-Form */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      CNIC or B-Form Number (13 Digits) *
                    </label>
                    <input
                      type="text"
                      value={cnic}
                      onChange={e => setCnic(formatCnic(e.target.value))}
                      placeholder="17301-1234567-1"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Gender *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Male', 'Female', 'Other'] as const).map(g => (
                        <button
                          type="button"
                          key={g}
                          onClick={() => setGender(g)}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            gender === g
                              ? 'bg-blue-950 text-white border-blue-950 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Phone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Mobile Number (WhatsApp Active) *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* Landline */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Landline Telephone (Optional)
                    </label>
                    <input
                      type="tel"
                      value={landline}
                      onChange={e => setLandline(e.target.value)}
                      placeholder="091-1234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* Religion & Nationality */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Religion *
                      </label>
                      <input
                        type="text"
                        value={religion}
                        onChange={e => setReligion(e.target.value)}
                        placeholder="Islam"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Nationality *
                      </label>
                      <input
                        type="text"
                        value={nationality}
                        onChange={e => setNationality(e.target.value)}
                        placeholder="Pakistani"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50"
                      />
                    </div>
                  </div>

                  {/* Domicile / Province */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Domicile / Province *
                    </label>
                    <select
                      value={domicile}
                      onChange={e => setDomicile(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50"
                    >
                      <option value="Khyber Pakhtunkhwa">Khyber Pakhtunkhwa (KP)</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Sindh">Sindh</option>
                      <option value="Balochistan">Balochistan</option>
                      <option value="Islamabad (ICT)">Islamabad (ICT)</option>
                      <option value="Gilgit-Baltistan">Gilgit-Baltistan</option>
                      <option value="Azad Jammu & Kashmir">Azad Jammu & Kashmir</option>
                      <option value="Overseas / Other">Overseas / Other</option>
                    </select>
                  </div>

                  {/* Permanent Address */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Permanent Postal Address *
                    </label>
                    <textarea
                      rows={2}
                      value={permanentAddress}
                      onChange={e => setPermanentAddress(e.target.value)}
                      placeholder="Village / Mohallah, Tehsil, District, Postal Code..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                      required
                    />
                  </div>

                  {/* Same Address Checkbox */}
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="sameAddrCheck"
                      checked={sameAddress}
                      onChange={e => setSameAddress(e.target.checked)}
                      className="w-4 h-4 text-blue-900 rounded-sm cursor-pointer"
                    />
                    <label htmlFor="sameAddrCheck" className="text-xs font-medium text-slate-700 cursor-pointer">
                      Current Present Address is the same as Permanent Address
                    </label>
                  </div>

                  {!sameAddress && (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Current Present / Mailing Address *
                      </label>
                      <textarea
                        rows={2}
                        value={currentAddress}
                        onChange={e => setCurrentAddress(e.target.value)}
                        placeholder="House / Hostel, Street, City..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-blue-900 outline-hidden bg-slate-50 focus:bg-white"
                        required
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SECTION 2: ACADEMIC INFORMATION */}
            {activeStep === 2 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200/80 flex items-center gap-2.5">
                  <GraduationCap className="w-5 h-5 text-emerald-800 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                      Section 2: Academic Background & Examination History
                    </h4>
                    <p className="text-[11px] text-emerald-800">
                      Detail your last institution attended and complete academic performance records.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Previous School / College Name *
                    </label>
                    <input
                      type="text"
                      value={previousSchool}
                      onChange={e => setPreviousSchool(e.target.value)}
                      placeholder="e.g. Islamia College Peshawar / Govt Model High School"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Last Class Passed *
                    </label>
                    <input
                      type="text"
                      value={lastClassPassed}
                      onChange={e => setLastClassPassed(e.target.value)}
                      placeholder="e.g. 10th / Matric (Science)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                      required
                    />
                  </div>
                </div>

                {/* Academic Record Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-500" />
                      Academic Record Examination Table
                    </span>
                    <button
                      type="button"
                      onClick={addAcademicRecordRow}
                      className="px-3 py-1.5 bg-blue-50 text-blue-900 hover:bg-blue-100 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer border border-blue-200"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Examination Row</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-700 uppercase tracking-wider text-[10px] font-bold">
                        <tr>
                          <th className="p-3">Examination</th>
                          <th className="p-3">Board / University</th>
                          <th className="p-3">Roll No</th>
                          <th className="p-3">Passing Year</th>
                          <th className="p-3">Total</th>
                          <th className="p-3">Obtained</th>
                          <th className="p-3">Grade / Div</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {academicRecords.map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="p-2 min-w-[130px]">
                              <input
                                type="text"
                                value={row.exam}
                                onChange={e => updateAcademicRecordRow(idx, 'exam', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[140px]">
                              <input
                                type="text"
                                value={row.boardUniversity}
                                onChange={e => updateAcademicRecordRow(idx, 'boardUniversity', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[90px]">
                              <input
                                type="text"
                                value={row.rollNumber}
                                placeholder="Roll No"
                                onChange={e => updateAcademicRecordRow(idx, 'rollNumber', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[80px]">
                              <input
                                type="text"
                                value={row.passingYear}
                                onChange={e => updateAcademicRecordRow(idx, 'passingYear', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[80px]">
                              <input
                                type="number"
                                value={row.totalMarks}
                                onChange={e => updateAcademicRecordRow(idx, 'totalMarks', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[80px]">
                              <input
                                type="number"
                                value={row.obtainedMarks}
                                placeholder="Obt"
                                onChange={e => updateAcademicRecordRow(idx, 'obtainedMarks', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 min-w-[90px]">
                              <input
                                type="text"
                                value={row.gradeDivision}
                                onChange={e => updateAcademicRecordRow(idx, 'gradeDivision', e.target.value)}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                              />
                            </td>
                            <td className="p-2 text-right">
                              {academicRecords.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeAcademicRecordRow(idx)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Delete exam row"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 3: PROGRAM SELECTION */}
            {activeStep === 3 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-sky-50/60 p-3.5 rounded-2xl border border-sky-200/80 flex items-center gap-2.5">
                  <Building2 className="w-5 h-5 text-sky-900 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-sky-950 uppercase tracking-wider">
                      Section 3: Program & Study Preference Selection
                    </h4>
                    <p className="text-[11px] text-sky-800">
                      Select your desired campus faculty wing, academic tier, program discipline, and class shift.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Campus / Faculty Division */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Campus / Division *
                    </label>
                    <select
                      value={campusDivision}
                      onChange={e => setCampusDivision(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                    >
                      <option value="Main Campus — Academic Coaching Wing">Main Campus — Academic Coaching Wing</option>
                      <option value="City Campus — Entry Test Academy">City Campus — Entry Test Academy</option>
                      <option value="Cadet College Special Wing">Cadet College Special Wing</option>
                      <option value="Evening Professional Studies Wing">Evening Professional Studies Wing</option>
                    </select>
                  </div>

                  {/* Degree / Academic Level */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Academic Degree / Tier Level *
                    </label>
                    <select
                      value={degreeLevel}
                      onChange={e => setDegreeLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                    >
                      <option value="Matric / SSC Science Coaching">Matric / SSC Science Coaching</option>
                      <option value="F.Sc Pre-Medical Coaching">F.Sc Pre-Medical Coaching</option>
                      <option value="F.Sc Pre-Engineering Coaching">F.Sc Pre-Engineering Coaching</option>
                      <option value="ICS / Computer Science Coaching">ICS / Computer Science Coaching</option>
                      <option value="MDCAT Intensive Coaching">MDCAT Intensive Coaching</option>
                      <option value="ECAT / NUMS Entry Test Prep">ECAT / NUMS Entry Test Prep</option>
                      <option value="BS / Undergraduate Prep">BS / Undergraduate Prep</option>
                    </select>
                  </div>

                  {/* Subject / Coaching Program */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Enrolled Coaching Program / Subject Course *
                    </label>
                    {courses.length > 0 ? (
                      <select
                        value={selectedProgramId}
                        onChange={e => setSelectedProgramId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                      >
                        {courses.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.title || c.name} — {c.category || 'Coaching'} (PKR {c.fee || 'Regular'})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={currentProgram?.title || 'Academic Coaching Program'}
                        readOnly
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-slate-100 text-slate-800"
                      />
                    )}
                  </div>

                  {/* Shift Preference */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Shift Preference *
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {(['Morning', 'Evening', 'Weekend'] as const).map(shift => (
                        <button
                          type="button"
                          key={shift}
                          onClick={() => setShiftPreference(shift)}
                          className={`py-2.5 px-3 rounded-2xl border text-xs font-bold transition cursor-pointer flex flex-col items-center gap-1 ${
                            shiftPreference === shift
                              ? 'bg-blue-950 text-white border-blue-950 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>{shift} Shift</span>
                          <span className={`text-[10px] ${shiftPreference === shift ? 'text-amber-300' : 'text-slate-400'}`}>
                            {shift === 'Morning' ? '08:00 AM – 01:30 PM' : shift === 'Evening' ? '02:00 PM – 07:00 PM' : 'Sat & Sun Classes'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: GUARDIAN & EMERGENCY */}
            {activeStep === 4 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-amber-50/60 p-3.5 rounded-2xl border border-amber-200/80 flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-amber-900 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                      Section 4: Guardian Particulars & Emergency Contact
                    </h4>
                    <p className="text-[11px] text-amber-800">
                      Essential information for student safeguarding, parent communication, and emergencies.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Guardian Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Guardian's Full Name *
                    </label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={e => setGuardianName(e.target.value)}
                      placeholder="e.g. Niaz Muhammad"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                      required
                    />
                  </div>

                  {/* Guardian CNIC */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Guardian CNIC Number
                    </label>
                    <input
                      type="text"
                      value={guardianCnic}
                      onChange={e => setGuardianCnic(formatCnic(e.target.value))}
                      placeholder="17301-1234567-1"
                      maxLength={15}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                    />
                  </div>

                  {/* Relationship */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Relationship to Student *
                    </label>
                    <select
                      value={relationToStudent}
                      onChange={e => setRelationToStudent(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                    >
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Brother">Brother</option>
                      <option value="Uncle">Uncle</option>
                      <option value="Legal Guardian">Legal Guardian</option>
                    </select>
                  </div>

                  {/* Guardian Phone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Guardian Contact Phone (WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      value={guardianPhone}
                      onChange={e => setGuardianPhone(e.target.value)}
                      placeholder="0300-1234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                      required
                    />
                  </div>

                  {/* Occupation */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Guardian Occupation / Profession
                    </label>
                    <input
                      type="text"
                      value={guardianOccupation}
                      onChange={e => setGuardianOccupation(e.target.value)}
                      placeholder="e.g. Government Officer / Business / Teacher"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-900 outline-hidden"
                    />
                  </div>

                  {/* Income Bracket */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Monthly Household Income Bracket
                    </label>
                    <select
                      value={guardianIncome}
                      onChange={e => setGuardianIncome(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                    >
                      <option value="Under PKR 50,000 / month">Under PKR 50,000 / month</option>
                      <option value="PKR 50,000 - 100,000">PKR 50,000 - 100,000</option>
                      <option value="PKR 100,000 - 200,000">PKR 100,000 - 200,000</option>
                      <option value="Above PKR 200,000 / month">Above PKR 200,000 / month</option>
                    </select>
                  </div>

                  {/* Emergency Contact Header */}
                  <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-rose-900 uppercase tracking-wider block mb-2">
                      24/7 Designated Emergency Contact
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Contact Person *</label>
                        <input
                          type="text"
                          value={emergencyContactName}
                          onChange={e => setEmergencyContactName(e.target.value)}
                          placeholder="Contact person name"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Relationship *</label>
                        <input
                          type="text"
                          value={emergencyContactRelation}
                          onChange={e => setEmergencyContactRelation(e.target.value)}
                          placeholder="e.g. Uncle / Elder Brother"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">Emergency Telephone *</label>
                        <input
                          type="tel"
                          value={emergencyContactPhone}
                          onChange={e => setEmergencyContactPhone(e.target.value)}
                          placeholder="0300-1234567"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-slate-50"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 5: ADDITIONAL & SIGNATURES */}
            {activeStep === 5 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-purple-50/60 p-3.5 rounded-2xl border border-purple-200/80 flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-purple-900 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                      Section 5: Fee Deposit Details, Medical Record & Solemn Declaration
                    </h4>
                    <p className="text-[11px] text-purple-800">
                      Bank challan record, special health notes, sibling enrollment details, and signed declarations.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  {/* Fee Challan No */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Bank Challan / Receipt Number
                    </label>
                    <input
                      type="text"
                      value={feeChallanNo}
                      onChange={e => setFeeChallanNo(e.target.value)}
                      placeholder="e.g. CH-2025-9941"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold bg-white"
                    />
                  </div>

                  {/* Bank Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Bank / Payment Gateway
                    </label>
                    <select
                      value={feeBankName}
                      onChange={e => setFeeBankName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    >
                      <option value="Habib Bank Limited (HBL)">Habib Bank Limited (HBL)</option>
                      <option value="National Bank of Pakistan (NBP)">National Bank of Pakistan (NBP)</option>
                      <option value="Allied Bank (ABL)">Allied Bank (ABL)</option>
                      <option value="Meezan Bank">Meezan Bank</option>
                      <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
                      <option value="Academy Accounts Office Desk">Academy Accounts Office Desk</option>
                    </select>
                  </div>

                  {/* Challan Date & Amount */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Deposit Date</label>
                      <input
                        type="date"
                        value={feeDepositDate}
                        onChange={e => setFeeDepositDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Amount (PKR)</label>
                      <input
                        type="number"
                        value={feeAmount}
                        onChange={e => setFeeAmount(e.target.value)}
                        placeholder="5000"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>

                  {/* Medical History */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Medical History / Allergies / Special Needs
                    </label>
                    <input
                      type="text"
                      value={medicalHistory}
                      onChange={e => setMedicalHistory(e.target.value)}
                      placeholder="e.g. None / Asthma / Dust allergy..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>

                  {/* Sibling Information */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Sibling Information (If any siblings currently enrolled at the institution)
                    </label>
                    <input
                      type="text"
                      value={siblingInfo}
                      onChange={e => setSiblingInfo(e.target.value)}
                      placeholder="e.g. Sibling Name: Usman Khan, Roll No: 2024-FSC-102, Class: 1st Year (or None)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>

                  {/* Special statement */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Statement of Purpose / Special Aspirations (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={applicantMessage}
                      onChange={e => setApplicantMessage(e.target.value)}
                      placeholder="Any specific goals, target medical/engineering colleges, or remarks..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>
                </div>

                {/* Declaration Box */}
                <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-300/80 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="declarationBox"
                      checked={declarationAgreed}
                      onChange={e => setDeclarationAgreed(e.target.checked)}
                      className="w-5 h-5 text-blue-900 rounded-sm mt-0.5 cursor-pointer shrink-0"
                      required
                    />
                    <label htmlFor="declarationBox" className="text-xs text-amber-950 font-medium leading-relaxed cursor-pointer">
                      <strong>Solemn Declaration:</strong> I hereby solemnly declare that all particulars entered in this application form and attached certificates are authentic and true to the best of my knowledge. I agree to abide by all the rules and discipline policies of the Institution. In case of any misrepresentation, my admission shall stand cancelled immediately.
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-amber-200">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Applicant Digital Signature *</label>
                      <input
                        type="text"
                        value={applicantSignature}
                        onChange={e => setApplicantSignature(e.target.value)}
                        placeholder="Type full legal name as signature"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase bg-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Father / Guardian Signature *</label>
                      <input
                        type="text"
                        value={parentSignature}
                        onChange={e => setParentSignature(e.target.value)}
                        placeholder="Type guardian full name as signature"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold uppercase bg-white"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Final-step family and parent undertaking details */}
            {activeStep === 6 && (
              <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4">
                <AdmissionAdditionalDetailsSection
                  value={additionalDetails}
                  onChange={setAdditionalDetails}
                  fatherName={fatherName}
                  motherName={motherName}
                  guardianName={guardianName}
                  permanentAddress={permanentAddress}
                  currentAddress={currentAddress}
                  onAddressChange={(field, value) => field === 'permanentAddress' ? setPermanentAddress(value) : setCurrentAddress(value)}
                />
              </div>
            )}

            {/* SECTION 6: DOCUMENT ATTACHMENTS (OPTIONAL) */}
            {activeStep === 6 && (
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Upload className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                        Section 6: Required Photograph & Supporting Documents
                      </h4>
                      <p className="text-[11px] text-slate-300">
                        A passport-size photograph on a plain white background is mandatory. Female applicants may wear niqab. Other supporting documents may be provided later if permitted by the admissions office.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-800 text-amber-300 px-3 py-1 rounded-full font-bold">
                    Photograph Required
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">

                  {/* Doc 1: Passport Photo */}
                  <DocumentUploadCard
                    title="1. Passport-Size Photograph (Required)"
                    description="Recent, clear passport-size photo on a plain white background. Female applicants may wear niqab. JPG/PNG/WEBP, maximum 5 MB."
                    docValue={photoBase64}
                    isCompressing={compressingSlot === 'Passport Photo'}
                    isUploading={uploadingSlots['photo']}
                    uploadProgress={uploadProgress['photo']}
                    onFileSelected={(e) => handleFileUpload(e, setPhotoBase64, 'photo', 'Passport Photo')}
                    onRemove={() => setPhotoBase64('')}
                    onPreview={() => setPreviewModalDoc({ title: 'Candidate Passport Photograph', url: photoBase64 })}
                    isRequired={true}
                    isPhoto
                  />

                  {/* Doc 2: Candidate CNIC / B-Form */}
                  <DocumentUploadCard
                    title="2. Candidate CNIC / B-Form Scan (Optional)"
                    description="Clear scan/photo of NADRA Smart Card or B-Form"
                    docValue={candidateCnicDoc}
                    isCompressing={compressingSlot === 'Candidate CNIC'}
                    isUploading={uploadingSlots['candidateCnic']}
                    uploadProgress={uploadProgress['candidateCnic']}
                    onFileSelected={(e) => handleFileUpload(e, setCandidateCnicDoc, 'candidateCnic', 'Candidate CNIC')}
                    onRemove={() => setCandidateCnicDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'Candidate CNIC / B-Form Document', url: candidateCnicDoc })}
                    isRequired={false}
                  />

                  {/* Doc 3: Parent / Guardian CNIC */}
                  <DocumentUploadCard
                    title="3. Father / Guardian CNIC Scan (Optional)"
                    description="Clear copy of Father or Guardian CNIC card"
                    docValue={parentCnicDoc}
                    isCompressing={compressingSlot === 'Parent CNIC'}
                    isUploading={uploadingSlots['parentCnic']}
                    uploadProgress={uploadProgress['parentCnic']}
                    onFileSelected={(e) => handleFileUpload(e, setParentCnicDoc, 'parentCnic', 'Parent CNIC')}
                    onRemove={() => setParentCnicDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'Father / Guardian CNIC', url: parentCnicDoc })}
                    isRequired={false}
                  />

                  {/* Doc 4: Last Exam DMC */}
                  <DocumentUploadCard
                    title="4. Attested Matric / F.Sc DMC / Transcript (Optional)"
                    description="Attested marksheet, result card, or degree certificate"
                    docValue={lastExamDmcDoc}
                    isCompressing={compressingSlot === 'Last Exam DMC'}
                    isUploading={uploadingSlots['lastExamDmc']}
                    uploadProgress={uploadProgress['lastExamDmc']}
                    onFileSelected={(e) => handleFileUpload(e, setLastExamDmcDoc, 'lastExamDmc', 'Last Exam DMC')}
                    onRemove={() => setLastExamDmcDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'Last Exam DMC / Marksheet', url: lastExamDmcDoc })}
                    isRequired={false}
                  />

                  {/* Doc 5: School Leaving Certificate */}
                  <DocumentUploadCard
                    title="5. School Leaving / Character Certificate"
                    description="Character certificate from previous school/college"
                    docValue={slcDoc}
                    isCompressing={compressingSlot === 'SLC'}
                    isUploading={uploadingSlots['slc']}
                    uploadProgress={uploadProgress['slc']}
                    onFileSelected={(e) => handleFileUpload(e, setSlcDoc, 'slc', 'SLC')}
                    onRemove={() => setSlcDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'School Leaving Certificate', url: slcDoc })}
                    isRequired={false}
                  />

                  {/* Doc 6: Fee Challan Deposit Receipt */}
                  <DocumentUploadCard
                    title="6. Bank Challan Deposit Receipt Scan"
                    description="Stamped deposit slip or online transfer receipt"
                    docValue={feeChallanDoc}
                    isCompressing={compressingSlot === 'Fee Challan'}
                    isUploading={uploadingSlots['feeChallan']}
                    uploadProgress={uploadProgress['feeChallan']}
                    onFileSelected={(e) => handleFileUpload(e, setFeeChallanDoc, 'feeChallan', 'Fee Challan')}
                    onRemove={() => setFeeChallanDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'Fee Challan Deposit Receipt', url: feeChallanDoc })}
                    isRequired={false}
                  />

                  {/* Doc 7: NOC or Equivalence */}
                  <DocumentUploadCard
                    title="7. NOC / Equivalence Certificate (Optional)"
                    description="IBCC Equivalence (for O/A Levels) or Employer NOC"
                    docValue={nocEquivalenceDoc}
                    isCompressing={compressingSlot === 'NOC Equivalence'}
                    isUploading={uploadingSlots['nocEquivalence']}
                    uploadProgress={uploadProgress['nocEquivalence']}
                    onFileSelected={(e) => handleFileUpload(e, setNocEquivalenceDoc, 'nocEquivalence', 'NOC Equivalence')}
                    onRemove={() => setNocEquivalenceDoc('')}
                    onPreview={() => setPreviewModalDoc({ title: 'NOC / Equivalence Certificate', url: nocEquivalenceDoc })}
                    isRequired={false}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Actions Bar */}
          <div className="pt-5 border-t border-slate-100 flex items-center justify-between mt-4">
            <div>
              {activeStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2.5 rounded-xl text-slate-500 hover:bg-slate-100 font-bold text-xs transition cursor-pointer"
              >
                Cancel
              </button>

              {activeStep < 6 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
                >
                  <span>Proceed to {stepsMeta[activeStep]?.title || 'Next Step'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Submit Official Admission Form</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Inspector Modal */}
      {previewModalDoc && (
        <DocumentViewerModal
          isOpen={true}
          onClose={() => setPreviewModalDoc(null)}
          documentTitle={previewModalDoc.title}
          documentUrl={previewModalDoc.url}
        />
      )}
    </>
  );
}

interface DocumentUploadCardProps {
  title: string;
  description: string;
  docValue?: string;
  isCompressing?: boolean;
  isUploading?: boolean;
  uploadProgress?: number;
  onFileSelected: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  onPreview: () => void;
  isRequired?: boolean;
  isPhoto?: boolean;
}

function DocumentUploadCard({
  title,
  description,
  docValue,
  isCompressing,
  isUploading,
  uploadProgress,
  onFileSelected,
  onRemove,
  onPreview,
  isRequired,
  isPhoto
}: DocumentUploadCardProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className={`p-4 rounded-2xl border transition space-y-3 ${
      docValue 
        ? 'bg-emerald-50/40 border-emerald-300/80 shadow-xs' 
        : 'bg-slate-50 border-slate-200'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h5 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
            <span>{title}</span>
            {isRequired && <span className="text-red-500">*</span>}
          </h5>
          <p className="text-[11px] text-slate-500 mt-0.5">{description}</p>
        </div>

        {docValue && (
          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Ready in Cloud</span>
          </span>
        )}
      </div>

      {/* If document is already attached, show preview & Re-upload button */}
      {docValue && !isUploading ? (
        <div className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-emerald-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-12 h-14 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 shrink-0">
              <img src={docValue} alt="Preview" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-900 block truncate">
                Document Attached
              </span>
              <span className="text-[10px] text-emerald-700 font-semibold block">
                Saved to Cloud Storage
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPreview}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
              title="Inspect Document"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>

            {/* Instant Re-Upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-900 rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer border border-blue-200"
              title="Replace / Re-upload Document"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Replace</span>
            </button>

            <button
              type="button"
              onClick={onRemove}
              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
              title="Remove Document"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : isUploading ? (
        <div className="space-y-1.5 bg-blue-50/90 p-3 rounded-xl border border-blue-200">
          <div className="flex justify-between text-xs font-bold text-blue-900">
            <span className="flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
              <span>Uploading directly to Cloud Storage...</span>
            </span>
            <span>{uploadProgress || 15}%</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden shadow-inner">
            <div 
              className="bg-blue-600 h-full transition-all duration-300 rounded-full"
              style={{ width: `${uploadProgress || 15}%` }}
            />
          </div>
        </div>
      ) : isCompressing ? (
        <UploadProgressIndicator label={`Optimizing & Compressing ${title}...`} subtext="Automatically resizing and compressing image for instant cloud upload (<300KB)" />
      ) : (
        /* Document upload drop button */
        <div>
          <button
            type="button"
            disabled={isCompressing || isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 hover:border-blue-600 bg-white hover:bg-blue-50/40 text-slate-700 transition flex items-center justify-center gap-2 cursor-pointer font-bold text-xs"
          >
          </button>
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={onFileSelected}
        className="hidden"
      />
    </div>
  );
}
