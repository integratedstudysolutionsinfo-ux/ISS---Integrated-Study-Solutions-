import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { useAuth } from '../../context/AuthContext';
import { 
  formatCnic, 
  cleanCnicDigits,
  ScholarshipRegistration 
} from '../../services/scholarshipTestService';
import { registerApplicantAndSubmitScholarship } from '../../services/applicantService';
import { CbtTest } from '../../services/testService';
import { 
  GraduationCap, 
  Award, 
  User, 
  FileText, 
  Upload, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Loader2, 
  AlertCircle, 
  Copy, 
  Check, 
  Calendar, 
  Clock, 
  MapPin, 
  Trash2, 
  Eye, 
  EyeOff,
  Lock,
  ShieldCheck, 
  Building2, 
  DollarSign 
} from 'lucide-react';

interface ScholarshipApplicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTest?: CbtTest | null;
  onSuccess?: (registration: ScholarshipRegistration) => void;
}

export default function ScholarshipApplicationModal({
  isOpen,
  onClose,
  targetTest,
  onSuccess
}: ScholarshipApplicationModalProps) {
  const navigate = useNavigate();
  const { currentUser, userData } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [lightboxDoc, setLightboxDoc] = useState<{ title: string; url: string } | null>(null);
  const [submittedReg, setSubmittedReg] = useState<ScholarshipRegistration | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal & In-Flow Auth
    studentName: userData?.displayName || userData?.fullName || '',
    fatherName: userData?.fatherName || '',
    cnic: userData?.cnic || '',
    dob: userData?.dob || '',
    phone: userData?.phone || '',
    email: currentUser?.email || userData?.email || '',
    password: '',
    confirmPassword: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    address: '',
    applicantPhotoUrl: userData?.photoBase64 || '',

    // Step 2: Academic
    currentInstitute: '',
    currentClassOrDegree: 'Class 10 (Matric)',
    lastExam: 'Matric / O-Levels',
    obtainedMarks: '',
    totalMarks: '1100',

    // Step 3: Category & Financial
    scholarshipType: 'Need-Based' as 'Merit' | 'Need-Based' | 'Sports' | 'Special Talent',
    householdIncome: '',
    fatherOccupation: '',
    fatherEmploymentStatus: '',
    motherOccupation: '',
    motherEmploymentStatus: '',
    familySize: '',
    earningMembers: '',
    familyMembersDetails: '',
    monthlyIncomeAmount: '',
    monthlyExpenses: '',
    dependentsCount: '',
    siblingsInEducation: '',
    housingStatus: '',
    monthlyRent: '',
    familyAssets: '',
    outstandingDebts: '',
    financialHardship: '',
    existingFinancialSupport: '',
    requestedScholarship: 'Full scholarship (100%)',
    scholarshipDuration: 'Full academic session',

    // Step 4: Statement of Purpose
    reason: '',
    achievements: '',

    // Step 5: Verification Documents (1-3 Mandatory, 4 Non-Mandatory)
    candidateCnicDoc: '', // 1) CNIC (Front/Back) or B-Form or Passport (Mandatory)
    parentCnicDoc: '',    // 2) Parents CNIC (Mother/Father Front & Back) (Mandatory)
    lastExamDmcDoc: '',   // 3) Last Exam DMC / Marksheet (Mandatory)
    incomeProofDoc: '',   // 4) Home Income Proof (Non-mandatory)
    confirmedDeclaration: false
  });

  // Calculate percentage dynamically
  const obtainedNum = parseFloat(formData.obtainedMarks) || 0;
  const totalNum = parseFloat(formData.totalMarks) || 1100;
  const calculatedPercentage = totalNum > 0 ? Number(((obtainedNum / totalNum) * 100).toFixed(1)) : 0;

  // Reset or initialize when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setErrorMsg('');
      setSubmittedReg(null);
      if (currentUser || userData) {
        setFormData(prev => ({
          ...prev,
          studentName: prev.studentName || userData?.displayName || userData?.fullName || '',
          fatherName: prev.fatherName || userData?.fatherName || '',
          cnic: prev.cnic || userData?.cnic || '',
          dob: prev.dob || userData?.dob || '',
          phone: prev.phone || userData?.phone || '',
          email: prev.email || currentUser?.email || userData?.email || '',
          applicantPhotoUrl: prev.applicantPhotoUrl || userData?.photoBase64 || ''
        }));
      }
    }
  }, [isOpen, targetTest, currentUser, userData]);

  if (!isOpen) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'cnic') {
      setFormData(prev => ({ ...prev, cnic: formatCnic(value) }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  // Compress & upload candidate passport photo
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPhoto(true);
      setErrorMsg('');
      const options = {
        maxSizeMB: 0.18,
        maxWidthOrHeight: 600,
        useWebWorker: true,
      };
      const compressed = await imageCompression(file, options);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, applicantPhotoUrl: reader.result as string }));
        setUploadingPhoto(false);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      console.error('Error compressing photo:', err);
      setErrorMsg('Failed to process photo. Please try a different image.');
      setUploadingPhoto(false);
    }
  };

  // Upload supporting documents without trying to run image compression on PDFs.
  const handleSlotDocUpload = async (
    slotKey: 'candidateCnicDoc' | 'parentCnicDoc' | 'lastExamDmcDoc' | 'incomeProofDoc',
    file: File | undefined
  ) => {
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Use a JPG, PNG, WEBP image or PDF document.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Each scholarship document must be 10 MB or smaller.');
      return;
    }

    try {
      setUploadingSlot(slotKey);
      setErrorMsg('');
      const prepared = file.type.startsWith('image/')
        ? await imageCompression(file, { maxSizeMB: 0.35, maxWidthOrHeight: 1400, useWebWorker: true })
        : file;
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the selected document.'));
        reader.onerror = () => reject(new Error('Could not read the selected document.'));
        reader.onabort = () => reject(new Error('Document reading was cancelled.'));
        reader.readAsDataURL(prepared);
      });
      setFormData(prev => ({ ...prev, [slotKey]: dataUrl }));
    } catch (err: any) {
      console.error('Scholarship document preparation failed:', err);
      setErrorMsg(err?.message || 'Failed to prepare this document. Please try again.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSlotDocRemove = (slotKey: 'candidateCnicDoc' | 'parentCnicDoc' | 'lastExamDmcDoc' | 'incomeProofDoc') => {
    setFormData(prev => ({
      ...prev,
      [slotKey]: ''
    }));
  };

  // Mandatory Validation for each step
  const validateStep = (step: number): boolean => {
    setErrorMsg('');

    if (step === 1) {
      if (!formData.studentName.trim()) {
        setErrorMsg('Please enter Candidate Full Name.');
        return false;
      }
      if (!formData.fatherName.trim()) {
        setErrorMsg('Please enter Father / Guardian Name.');
        return false;
      }
      if (cleanCnicDigits(formData.cnic).length < 13) {
        setErrorMsg('Please provide a complete 13-digit CNIC / B-Form number.');
        return false;
      }
      if (!formData.dob) {
        setErrorMsg('Please provide Candidate Date of Birth.');
        return false;
      }
      if (!formData.phone.trim()) {
        setErrorMsg('Please provide an active mobile contact number.');
        return false;
      }
      if (!formData.email.trim()) {
        setErrorMsg('Please provide a valid email address.');
        return false;
      }
      if (!formData.address.trim()) {
        setErrorMsg('Please provide the residential postal address.');
        return false;
      }
      if (!formData.applicantPhotoUrl) {
        setErrorMsg('A passport-size photograph with a plain white background is mandatory. Female applicants may wear niqab in their photograph.');
        return false;
      }

      // In-flow Candidate Account Creation Check (If not already logged in)
      if (!currentUser) {
        if (!formData.password || formData.password.length < 6) {
          setErrorMsg('Password must be at least 6 characters to create your Candidate Account.');
          return false;
        }
        if (formData.password !== formData.confirmPassword) {
          setErrorMsg('Password and Confirm Password do not match.');
          return false;
        }
      }
    }

    if (step === 2) {
      if (!formData.currentInstitute.trim()) {
        setErrorMsg('Please state your current or previous educational institution.');
        return false;
      }
      if (!formData.lastExam.trim()) {
        setErrorMsg('Please select your last examination passed.');
        return false;
      }
      if (!formData.obtainedMarks || obtainedNum <= 0) {
        setErrorMsg('Please enter valid obtained marks.');
        return false;
      }
      if (!formData.totalMarks || totalNum <= 0 || obtainedNum > totalNum) {
        setErrorMsg('Obtained marks cannot exceed total marks.');
        return false;
      }
    }

    if (step === 3) {
      if (!formData.scholarshipType) {
        setErrorMsg('Please select a scholarship category.');
        return false;
      }
      const requiredFinancialFields: Array<[string, string]> = [
        [formData.fatherOccupation, "Please provide your father's occupation."],
        [formData.fatherEmploymentStatus, "Please select your father's employment status."],
        [formData.motherOccupation, "Please provide your mother's occupation."],
        [formData.motherEmploymentStatus, "Please select your mother's employment status."],
        [formData.familySize, "Please enter the total number of family members."],
        [formData.earningMembers, "Please enter the number of earning family members."],
        [formData.dependentsCount, "Please enter the number of financial dependents."],
        [formData.familyMembersDetails, "Please list the family members and what they do."],
        [formData.monthlyIncomeAmount, "Please enter total monthly household income."],
        [formData.monthlyExpenses, "Please enter estimated monthly household expenses."],
        [formData.housingStatus, "Please select your housing arrangement."],
        [formData.householdIncome, "Please select your monthly household income bracket."],
        [formData.financialHardship, "Please explain your financial circumstances."]
      ];
      const missingFinancialField = requiredFinancialFields.find(([value]) => !String(value).trim());
      if (missingFinancialField) {
        setErrorMsg(missingFinancialField[1]);
        return false;
      }
      const familyCount = Number(formData.familySize);
      const earners = Number(formData.earningMembers);
      const dependents = Number(formData.dependentsCount);
      if (![familyCount, earners, dependents].every(Number.isInteger) || familyCount < 1 || earners < 0 || dependents < 0 || earners > familyCount || dependents > familyCount) {
        setErrorMsg('Please enter valid household member counts. Earners and dependents cannot exceed total family members.');
        return false;
      }
      if (Number(formData.monthlyIncomeAmount) < 0 || Number(formData.monthlyExpenses) < 0) {
        setErrorMsg('Monthly income and expenses must be zero or greater.');
        return false;
      }
      if (formData.housingStatus === 'Rented home' && !formData.monthlyRent.trim()) {
        setErrorMsg('Please enter the monthly rent amount.');
        return false;
      }
    }

    if (step === 4) {
      if (!formData.reason.trim() || formData.reason.trim().length < 30) {
        setErrorMsg('Statement of purpose must be at least 30 characters explaining your educational ambition.');
        return false;
      }
      if (!formData.achievements.trim()) {
        setErrorMsg('Please state your academic, co-curricular, or extracurricular achievements (or enter "None" if none).');
        return false;
      }
    }

    if (step === 5) {
      if (!formData.candidateCnicDoc) {
        setErrorMsg('Document #1 is Mandatory: Please upload Candidate CNIC (both front & back), B-Form, or Passport.');
        return false;
      }
      if (!formData.parentCnicDoc) {
        setErrorMsg('Document #2 is Mandatory: Please upload Parent/Guardian CNIC (Mother or Father, both front & back).');
        return false;
      }
      if (!formData.lastExamDmcDoc) {
        setErrorMsg('Document #3 is Mandatory: Please upload your Last Examination DMC / Marksheet.');
        return false;
      }
      // Document #4 (incomeProofDoc) is non-mandatory!
      if (!formData.confirmedDeclaration) {
        setErrorMsg('You must review and tick the declaration checkbox to confirm all details are authentic.');
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setErrorMsg('');
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(5)) return;

    try {
      setSubmitting(true);
      setErrorMsg('');

      const testId = targetTest?.id || 'GENERAL_SCHOLARSHIP';
      const testTitle = targetTest?.title || 'General ISS Scholarship Assessment';
      const subject = targetTest?.subject || 'Comprehensive';
      const testDate = targetTest?.testDate || new Date().toISOString().split('T')[0];
      const testTime = targetTest?.testTime || '10:00 AM PKT';
      const reportingTime = targetTest?.reportingTime || '09:15 AM PKT';
      const venue = targetTest?.examVenue || 'ISS Main Campus, Yousaf Plaza, Mardan Road, Charsadda';
      const examMode = targetTest?.examMode || 'ONLINE_CBT';

      const docList = [
        formData.candidateCnicDoc,
        formData.parentCnicDoc,
        formData.lastExamDmcDoc,
        formData.incomeProofDoc
      ].filter(Boolean) as string[];

      const { uid, registrationId } = await registerApplicantAndSubmitScholarship({
        studentName: formData.studentName,
        fatherName: formData.fatherName,
        cnic: formData.cnic,
        dob: formData.dob,
        phone: formData.phone,
        email: formData.email,
        password: formData.password || undefined,
        photoBase64: formData.applicantPhotoUrl,
        scholarshipData: {
          testId,
          testTitle,
          subject,
          studentName: formData.studentName,
          fatherName: formData.fatherName,
          cnic: formData.cnic,
          phone: formData.phone,
          email: formData.email,
          gender: formData.gender,
          dob: formData.dob,
          address: formData.address,
          currentClassOrDegree: formData.currentClassOrDegree,
          currentInstitute: formData.currentInstitute,
          lastExam: formData.lastExam,
          obtainedMarks: obtainedNum,
          totalMarks: totalNum,
          percentage: calculatedPercentage,
          programAppliedFor: testTitle,
          scholarshipType: formData.scholarshipType,
          householdIncome: formData.householdIncome,
          fatherOccupation: formData.fatherOccupation,
          fatherEmploymentStatus: formData.fatherEmploymentStatus,
          motherOccupation: formData.motherOccupation,
          motherEmploymentStatus: formData.motherEmploymentStatus,
          familySize: Number(formData.familySize),
          earningMembers: Number(formData.earningMembers),
          familyMembersDetails: formData.familyMembersDetails,
          monthlyIncomeAmount: Number(formData.monthlyIncomeAmount),
          monthlyExpenses: Number(formData.monthlyExpenses),
          dependentsCount: Number(formData.dependentsCount),
          siblingsInEducation: Number(formData.siblingsInEducation || 0),
          housingStatus: formData.housingStatus,
          monthlyRent: Number(formData.monthlyRent || 0),
          familyAssets: formData.familyAssets,
          outstandingDebts: formData.outstandingDebts,
          financialHardship: formData.financialHardship,
          existingFinancialSupport: formData.existingFinancialSupport,
          requestedScholarship: formData.requestedScholarship,
          scholarshipDuration: formData.scholarshipDuration,
          reason: formData.reason,
          achievements: formData.achievements,
          candidateCnicDoc: formData.candidateCnicDoc,
          parentCnicDoc: formData.parentCnicDoc,
          lastExamDmcDoc: formData.lastExamDmcDoc,
          incomeProofDoc: formData.incomeProofDoc,
          supportingDocumentsBase64: docList,
          applicantPhotoUrl: formData.applicantPhotoUrl,
          testDate,
          testTime,
          reportingTime,
          venue,
          examMode
        }
      }, currentUser?.uid);

      const reg = {
        id: registrationId,
        trackingId: `ISS-SCH-${registrationId.slice(0, 6).toUpperCase()}`,
        testId,
        testTitle,
        subject,
        studentName: formData.studentName,
        fatherName: formData.fatherName,
        cnic: formData.cnic,
        cleanCnic: cleanCnicDigits(formData.cnic),
        phone: formData.phone,
        email: formData.email,
        gender: formData.gender,
        dob: formData.dob,
        address: formData.address,
        currentClassOrDegree: formData.currentClassOrDegree,
        currentInstitute: formData.currentInstitute,
        lastExam: formData.lastExam,
        obtainedMarks: obtainedNum,
        totalMarks: totalNum,
        percentage: calculatedPercentage,
        programAppliedFor: testTitle,
        scholarshipType: formData.scholarshipType,
        householdIncome: formData.householdIncome,
        fatherOccupation: formData.fatherOccupation,
        fatherEmploymentStatus: formData.fatherEmploymentStatus,
        motherOccupation: formData.motherOccupation,
        motherEmploymentStatus: formData.motherEmploymentStatus,
        familySize: Number(formData.familySize),
        earningMembers: Number(formData.earningMembers),
        familyMembersDetails: formData.familyMembersDetails,
        monthlyIncomeAmount: Number(formData.monthlyIncomeAmount),
        monthlyExpenses: Number(formData.monthlyExpenses),
        dependentsCount: Number(formData.dependentsCount),
        siblingsInEducation: Number(formData.siblingsInEducation || 0),
        housingStatus: formData.housingStatus,
        monthlyRent: Number(formData.monthlyRent || 0),
        familyAssets: formData.familyAssets,
        outstandingDebts: formData.outstandingDebts,
        financialHardship: formData.financialHardship,
        existingFinancialSupport: formData.existingFinancialSupport,
        requestedScholarship: formData.requestedScholarship,
        scholarshipDuration: formData.scholarshipDuration,
        reason: formData.reason,
        achievements: formData.achievements,
        candidateCnicDoc: formData.candidateCnicDoc,
        parentCnicDoc: formData.parentCnicDoc,
        lastExamDmcDoc: formData.lastExamDmcDoc,
        incomeProofDoc: formData.incomeProofDoc,
        supportingDocumentsBase64: docList,
        applicantPhotoUrl: formData.applicantPhotoUrl,
        rollNumber: '',
        isRollNumberPublished: false,
        testDate,
        testTime,
        reportingTime,
        venue,
        examMode,
        createdAt: new Date()
      } as ScholarshipRegistration;

      setSubmittedReg(reg);
      if (onSuccess) onSuccess(reg);
    } catch (err: any) {
      console.error('Error submitting registration:', err);
      setErrorMsg(err.message || 'Failed to submit application. Please check your data and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTrackingId = () => {
    if (!submittedReg?.trackingId) return;
    navigator.clipboard.writeText(submittedReg.trackingId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="relative bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in zoom-in-95 duration-200">
        
        {/* Top Header Bar */}
        <div className="bg-gradient-to-r from-blue-950 via-[#071733] to-blue-900 text-white p-5 sm:p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
                Official Application Form
              </div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-white leading-tight">
                Scholarship Form Registration
              </h2>
            </div>
          </div>

          {targetTest && (
            <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="font-semibold text-white">Target Test: {targetTest.title}</span>
              {targetTest.testDate && (
                <span className="flex items-center gap-1 text-amber-300">
                  <Calendar className="w-3.5 h-3.5" />
                  {targetTest.testDate}
                </span>
              )}
              {targetTest.testTime && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {targetTest.testTime}
                </span>
              )}
            </div>
          )}

          {/* Stepper progress indicator */}
          {!submittedReg && (
            <div className="mt-5 grid grid-cols-5 gap-2">
              {[
                { num: 1, label: 'Personal' },
                { num: 2, label: 'Academic' },
                { num: 3, label: 'Category' },
                { num: 4, label: 'Purpose' },
                { num: 5, label: 'Documents' }
              ].map((s) => (
                <div key={s.num} className="text-center">
                  <div 
                    className={`h-1.5 rounded-full transition-all ${
                      currentStep >= s.num ? 'bg-amber-400' : 'bg-white/20'
                    }`} 
                  />
                  <div className={`mt-1.5 text-[10px] font-bold tracking-wider uppercase truncate ${
                    currentStep === s.num ? 'text-amber-300' : 'text-slate-400'
                  }`}>
                    {s.num}. {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 max-h-[72vh] overflow-y-auto">
          {errorMsg && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Submission Screen */}
          {submittedReg ? (
            <div className="py-6 text-center space-y-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h3 className="text-2xl font-serif font-bold text-slate-900 mb-2">
                  Application Submitted Successfully!
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  Your scholarship registration for <strong className="text-slate-800">{submittedReg.testTitle}</strong> has been logged in the official academy records.
                </p>
              </div>

              {/* Tracking ID Badge */}
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 inline-block text-left max-w-md w-full">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                  Application Tracking ID
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono font-black text-lg text-slate-900">
                    {submittedReg.trackingId || submittedReg.id}
                  </span>
                  <button
                    onClick={handleCopyTrackingId}
                    className="p-1.5 bg-white border border-amber-300 rounded-lg text-amber-700 hover:bg-amber-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Instructions on Roll Number Assignment */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left space-y-2 text-xs text-slate-700">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>Next Steps for Examination:</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Academy Administration reviews documents and assigns roll numbers in sequential order.</li>
                  <li>Once published, search your CNIC <strong className="text-slate-800">({submittedReg.cnic})</strong> in the <strong className="text-slate-800">Scholarship Roll Numbers</strong> section.</li>
                  <li>Download your official verified Roll Number Slip (PDF) and use the assigned Roll Number to access the test.</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <Link
                  to="/applicant"
                  onClick={onClose}
                  className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>Go to Candidate Portal</span>
                </Link>
                <Link
                  to="/scholarship-roll-numbers"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Search Roll Numbers</span>
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* STEP 1: PERSONAL DETAILS */}
              {currentStep === 1 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <User className="w-4 h-4 text-sky-600" />
                      <span>Section 1: Personal & Contact Information</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      All fields marked with an asterisk (<span className="text-red-500 font-bold">*</span>) are mandatory.
                    </p>
                  </div>

                  {/* Photo Upload with live preview */}
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-24 h-28 rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-inner">
                      {formData.applicantPhotoUrl ? (
                        <img 
                          src={formData.applicantPhotoUrl} 
                          alt="Applicant" 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <div className="text-center p-2 text-slate-400">
                          <User className="w-8 h-8 mx-auto mb-1 opacity-40" />
                          <span className="text-[9px] block font-semibold leading-tight">Passport Photo</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5 text-center sm:text-left">
                      <div className="text-xs font-bold text-slate-800">
                        Candidate Photograph <span className="text-red-500">*</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Upload a recent, clear passport-size photograph with a plain white background (JPG/PNG/WEBP, maximum 5 MB). Female applicants may upload their photograph wearing niqab; face covering is permitted. This photo will be used for application identification and official records.
                      </p>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg border border-sky-200 cursor-pointer transition-colors">
                        {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{formData.applicantPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handlePhotoUpload}
                          disabled={uploadingPhoto}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Candidate Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="studentName"
                        value={formData.studentName}
                        onChange={handleInputChange}
                        placeholder="e.g. Muhammad Ahmad"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Father / Guardian Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="fatherName"
                        value={formData.fatherName}
                        onChange={handleInputChange}
                        placeholder="e.g. Abdul Rehman"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        CNIC / B-Form Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="cnic"
                        value={formData.cnic}
                        onChange={handleInputChange}
                        maxLength={15}
                        placeholder="17301-1234567-1"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 font-mono font-semibold"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Date of Birth <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Gender <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="MALE">Male</option>
                        <option value="FEMALE">Female</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Contact Phone / WhatsApp <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="0300-1234567"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Email Address (Used for Login &amp; Notifications) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="candidate@example.com"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                        disabled={!!currentUser}
                      />
                    </div>

                    {!currentUser && (
                      <>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Lock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Create Portal Password <span className="text-red-500">*</span></span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              <span>{showPassword ? 'Hide' : 'Show'}</span>
                            </button>
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            placeholder="Minimum 6 characters"
                            className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 font-mono text-xs"
                            required
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5 text-amber-600" />
                            <span>Confirm Password <span className="text-red-500">*</span></span>
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleInputChange}
                            placeholder="Re-type password"
                            className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 font-mono text-xs"
                            required
                          />
                        </div>
                      </>
                    )}

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Permanent / Postal Address <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="Village / Street, Tehsil & District"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: ACADEMIC RECORD */}
              {currentStep === 2 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-600" />
                      <span>Section 2: Academic Record & Prior Qualifications</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Provide verifiable information regarding your previous academic results.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">
                        Current School / College / Institute <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        name="currentInstitute"
                        value={formData.currentInstitute}
                        onChange={handleInputChange}
                        placeholder="e.g. Govt Higher Secondary School Charsadda"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Current Class / Grade <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="currentClassOrDegree"
                        value={formData.currentClassOrDegree}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Class 7 / 8 (Cadet Prep)">Class 7 / 8 (Cadet College Prep)</option>
                        <option value="Class 9 (SSC-I)">Class 9 (SSC-I)</option>
                        <option value="Class 10 (Matric)">Class 10 (Matric / SSC-II)</option>
                        <option value="Class 11 (FSc-I)">Class 11 (FSc-I)</option>
                        <option value="Class 12 (FSc-II)">Class 12 (FSc-II)</option>
                        <option value="MDCAT / NUMS Aspirant">MDCAT / NUMS Aspirant</option>
                        <option value="Graduate / Competitive Exam">Graduate / Competitive Exam</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Last Examination Passed <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="lastExam"
                        value={formData.lastExam}
                        onChange={handleInputChange}
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 bg-white"
                      >
                        <option value="Middle / Class 8">Middle / Class 8</option>
                        <option value="Matric / O-Levels">Matric / O-Levels</option>
                        <option value="FSc Pre-Medical">FSc Pre-Medical</option>
                        <option value="FSc Pre-Engineering">FSc Pre-Engineering</option>
                        <option value="ICS / General Science">ICS / General Science</option>
                        <option value="Bachelor Degree">Bachelor Degree</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Marks Obtained <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="obtainedMarks"
                        value={formData.obtainedMarks}
                        onChange={handleInputChange}
                        placeholder="e.g. 980"
                        min="1"
                        max="1200"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Total Marks <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="totalMarks"
                        value={formData.totalMarks}
                        onChange={handleInputChange}
                        placeholder="1100"
                        min="100"
                        max="1200"
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500"
                        required
                      />
                    </div>

                    <div className="sm:col-span-2 p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        Calculated Aggregate Percentage:
                      </span>
                      <span className="font-mono font-black text-amber-800 text-sm">
                        {calculatedPercentage}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: SCHOLARSHIP CATEGORY & DETAILED HOUSEHOLD FINANCIAL PROFILE */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-sky-600" />
                      <span>Section 3: Scholarship Selection & Family Financial Assessment</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      This confidential information helps the Scholarship Committee assess financial need fairly. Provide accurate figures in Pakistani Rupees (PKR).
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 space-y-3">
                    <div className="font-bold text-xs text-slate-900">Scholarship category</div>
                    <select name="scholarshipType" value={formData.scholarshipType} onChange={handleInputChange}
                      className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-sky-500">
                      <option value="Need-Based">Need-Based Financial Assistance</option>
                      <option value="Merit">Merit-Based Academic Scholarship</option>
                      <option value="Sports">Sports / Athletics Excellence</option>
                      <option value="Special Talent">Special Talent / Special Circumstances</option>
                    </select>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Scholarship coverage requested *</label>
                        <select name="requestedScholarship" value={formData.requestedScholarship} onChange={handleInputChange}
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
                          <option>Full scholarship (100%)</option><option>75% fee waiver</option><option>50% fee waiver</option><option>25% fee waiver</option><option>Any assistance considered by the committee</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Requested duration *</label>
                        <select name="scholarshipDuration" value={formData.scholarshipDuration} onChange={handleInputChange}
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
                          <option>Full academic session</option><option>One academic term</option><option>Until completion of course</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h5 className="text-xs font-extrabold uppercase tracking-wide text-slate-800">A. Parents' occupation & employment</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div><label className="block font-bold text-slate-700 mb-1">Father's occupation / profession *</label>
                        <input name="fatherOccupation" value={formData.fatherOccupation} onChange={handleInputChange} placeholder="e.g. Teacher, farmer, shopkeeper, labourer" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Father's employment status *</label>
                        <select name="fatherEmploymentStatus" value={formData.fatherEmploymentStatus} onChange={handleInputChange} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white">
                          <option value="">Select status</option><option>Government employee</option><option>Private employee</option><option>Self-employed / business</option><option>Daily wage / labour</option><option>Farmer</option><option>Retired / pensioner</option><option>Unemployed</option><option>Deceased</option><option>Other</option>
                        </select></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Mother's occupation *</label>
                        <input name="motherOccupation" value={formData.motherOccupation} onChange={handleInputChange} placeholder="e.g. Homemaker, teacher, nurse, business" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Mother's employment status *</label>
                        <select name="motherEmploymentStatus" value={formData.motherEmploymentStatus} onChange={handleInputChange} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white">
                          <option value="">Select status</option><option>Homemaker / unpaid care work</option><option>Government employee</option><option>Private employee</option><option>Self-employed / business</option><option>Daily wage / labour</option><option>Retired / pensioner</option><option>Unemployed / seeking work</option><option>Deceased</option><option>Other</option>
                        </select></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h5 className="text-xs font-extrabold uppercase tracking-wide text-slate-800">B. Household composition</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div><label className="block font-bold text-slate-700 mb-1">Total family members *</label><input type="number" min="1" max="40" name="familySize" value={formData.familySize} onChange={handleInputChange} placeholder="e.g. 7" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Earning family members *</label><input type="number" min="0" max="40" name="earningMembers" value={formData.earningMembers} onChange={handleInputChange} placeholder="e.g. 2" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Financial dependents *</label><input type="number" min="0" max="40" name="dependentsCount" value={formData.dependentsCount} onChange={handleInputChange} placeholder="e.g. 5" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                    </div>
                    <div><label className="block font-bold text-xs text-slate-700 mb-1">List each family member, relationship, occupation and whether they earn *</label>
                      <textarea name="familyMembersDetails" rows={4} value={formData.familyMembersDetails} onChange={handleInputChange} placeholder={"Example:\n1. Father – shopkeeper – earns monthly\n2. Mother – homemaker – no income\n3. Brother – university student – dependent\n4. Sister – school student – dependent"} className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-relaxed" /></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div><label className="block font-bold text-slate-700 mb-1">Siblings currently studying</label><input type="number" min="0" name="siblingsInEducation" value={formData.siblingsInEducation} onChange={handleInputChange} placeholder="Number of siblings" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Other sources of family support</label><input name="existingFinancialSupport" value={formData.existingFinancialSupport} onChange={handleInputChange} placeholder="e.g. relatives, pension, assistance or None" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h5 className="text-xs font-extrabold uppercase tracking-wide text-slate-800">C. Monthly household finances (PKR)</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div><label className="block font-bold text-slate-700 mb-1">Total monthly household income *</label><input type="number" min="0" name="monthlyIncomeAmount" value={formData.monthlyIncomeAmount} onChange={handleInputChange} placeholder="Total income from all earners" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Estimated monthly household expenses *</label><input type="number" min="0" name="monthlyExpenses" value={formData.monthlyExpenses} onChange={handleInputChange} placeholder="Food, utilities, transport, education etc." className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div><label className="block font-bold text-slate-700 mb-1">Housing arrangement *</label>
                        <select name="housingStatus" value={formData.housingStatus} onChange={handleInputChange} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white">
                          <option value="">Select housing</option><option>Owned home</option><option>Rented home</option><option>Living with relatives</option><option>Employer-provided accommodation</option><option>Other</option>
                        </select></div>
                      <div><label className="block font-bold text-slate-700 mb-1">Monthly rent (if applicable)</label><input type="number" min="0" name="monthlyRent" value={formData.monthlyRent} onChange={handleInputChange} placeholder="PKR" className="w-full p-2.5 rounded-xl border border-slate-200" /></div>
                    </div>
                    <div><label className="block font-bold text-xs text-slate-700 mb-1">Family assets / property / agricultural land (if any)</label><textarea name="familyAssets" rows={2} value={formData.familyAssets} onChange={handleInputChange} placeholder="Describe briefly or write None" className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                    <div><label className="block font-bold text-xs text-slate-700 mb-1">Loans, debts or outstanding financial obligations</label><textarea name="outstandingDebts" rows={2} value={formData.outstandingDebts} onChange={handleInputChange} placeholder="Mention approximate amount and monthly instalment, or None" className="w-full p-2.5 rounded-xl border border-slate-200 text-xs" /></div>
                    <div><label className="block font-bold text-xs text-slate-700 mb-1">Monthly household income bracket *</label>
                      <select name="householdIncome" value={formData.householdIncome} onChange={handleInputChange} className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs">
                        <option value="">Select income bracket</option><option>Under PKR 35,000 / month</option><option>PKR 35,000 - 60,000 / month</option><option>PKR 60,001 - 100,000 / month</option><option>PKR 100,001 - 150,000 / month</option><option>Above PKR 150,000 / month</option>
                      </select></div>
                  </div>

                  <div className="space-y-2">
                    <h5 className="text-xs font-extrabold uppercase tracking-wide text-slate-800">D. Financial circumstances</h5>
                    <label className="block font-bold text-xs text-slate-700">Explain the circumstances that make financial assistance necessary *</label>
                    <textarea name="financialHardship" rows={4} value={formData.financialHardship} onChange={handleInputChange} placeholder="Describe any unemployment, single-income household, medical expenses, loss of income, multiple students in education, disability-related costs, debt or other circumstances. Include relevant dates and approximate amounts where possible." className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-relaxed" />
                    <p className="text-[10px] text-slate-500">Please disclose only information relevant to assessing your request. Supporting income evidence may be provided in the document section.</p>
                  </div>
                </div>
              )}

              {/* STEP 4: STATEMENT OF PURPOSE */}
              {currentStep === 4 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2">
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-sky-600" />
                      <span>Section 4: Statement of Purpose &amp; Achievements</span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Explain why you deserve this scholarship and how it aligns with your future career.
                    </p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Statement of Purpose / Justification <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="reason"
                        rows={4}
                        value={formData.reason}
                        onChange={handleInputChange}
                        placeholder="Detail your academic dedication, personal background, and career aspirations..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 text-xs leading-relaxed"
                        required
                      />
                      <div className="text-[10px] text-slate-400 text-right">
                        {formData.reason.length} / minimum 30 characters
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        Key Achievements / Distinctions <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        name="achievements"
                        rows={3}
                        value={formData.achievements}
                        onChange={handleInputChange}
                        placeholder="List board positions, school distinctions, sports prizes, debates, or write 'None'..."
                        className="w-full p-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-sky-500 text-xs leading-relaxed"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: SUPPORTING DOCUMENTS & DECLARATION */}
              {currentStep === 5 && (
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <Upload className="w-4 h-4 text-sky-600" />
                        <span>Section 5: Supporting Verification Documents</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Upload documents one by one into the dedicated verification slots below.
                      </p>
                    </div>
                    <div className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 self-start">
                      3 of 4 Documents Mandatory
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {/* DOCUMENT SLOT 1: Candidate CNIC / B-Form / Passport (MANDATORY) */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.candidateCnicDoc ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            1
                          </span>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">
                              Candidate CNIC (Front &amp; Back) / B-Form / Passport
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Valid NADRA CNIC (both sides), Form-B, or Passport photo
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700 border border-red-200 self-start sm:self-auto">
                          * Mandatory
                        </span>
                      </div>

                      {formData.candidateCnicDoc ? (
                        <div className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-emerald-200">
                          <div className="flex items-center gap-3">
                            <img
                              src={formData.candidateCnicDoc}
                              alt="Candidate CNIC / B-Form"
                              onClick={() => setLightboxDoc({ title: 'Candidate CNIC / B-Form / Passport', url: formData.candidateCnicDoc })}
                              className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                            <div>
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Attached &amp; Verified
                              </span>
                              <button
                                type="button"
                                onClick={() => setLightboxDoc({ title: 'Candidate CNIC / B-Form / Passport', url: formData.candidateCnicDoc })}
                                className="text-[10px] text-sky-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> View Preview
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-colors">
                              Replace
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSlotDocUpload('candidateCnicDoc', e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSlotDocRemove('candidateCnicDoc')}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between p-3 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 cursor-pointer transition-colors group">
                          <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            {uploadingSlot === 'candidateCnicDoc' ? (
                              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                            ) : (
                              <Upload className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
                            )}
                            <span className="font-bold">
                              {uploadingSlot === 'candidateCnicDoc' ? 'Compressing document...' : 'Upload Candidate CNIC / B-Form / Passport'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">PNG / JPG</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === 'candidateCnicDoc'}
                            onChange={(e) => handleSlotDocUpload('candidateCnicDoc', e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {/* DOCUMENT SLOT 2: Parents CNIC (MANDATORY) */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.parentCnicDoc ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            2
                          </span>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">
                              Parents CNIC (Mother or Father, Both Front &amp; Back)
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Clear photo or scan of either parent/guardian national identity card
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700 border border-red-200 self-start sm:self-auto">
                          * Mandatory
                        </span>
                      </div>

                      {formData.parentCnicDoc ? (
                        <div className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-emerald-200">
                          <div className="flex items-center gap-3">
                            <img
                              src={formData.parentCnicDoc}
                              alt="Parent CNIC"
                              onClick={() => setLightboxDoc({ title: 'Parent CNIC (Mother/Father Front & Back)', url: formData.parentCnicDoc })}
                              className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                            <div>
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Attached &amp; Verified
                              </span>
                              <button
                                type="button"
                                onClick={() => setLightboxDoc({ title: 'Parent CNIC (Mother/Father Front & Back)', url: formData.parentCnicDoc })}
                                className="text-[10px] text-sky-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> View Preview
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-colors">
                              Replace
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSlotDocUpload('parentCnicDoc', e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSlotDocRemove('parentCnicDoc')}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between p-3 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 cursor-pointer transition-colors group">
                          <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            {uploadingSlot === 'parentCnicDoc' ? (
                              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                            ) : (
                              <Upload className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
                            )}
                            <span className="font-bold">
                              {uploadingSlot === 'parentCnicDoc' ? 'Compressing document...' : 'Upload Parent / Guardian CNIC (Front & Back)'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">PNG / JPG</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === 'parentCnicDoc'}
                            onChange={(e) => handleSlotDocUpload('parentCnicDoc', e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {/* DOCUMENT SLOT 3: Last Exam DMC (MANDATORY) */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.lastExamDmcDoc ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-blue-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            3
                          </span>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">
                              Last Examination DMC (Detailed Marks Certificate) / Marksheet
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Official Board DMC, transcript, or school certificate for your highest completed exam
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700 border border-red-200 self-start sm:self-auto">
                          * Mandatory
                        </span>
                      </div>

                      {formData.lastExamDmcDoc ? (
                        <div className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-emerald-200">
                          <div className="flex items-center gap-3">
                            <img
                              src={formData.lastExamDmcDoc}
                              alt="Last Exam DMC"
                              onClick={() => setLightboxDoc({ title: 'Last Examination DMC / Marksheet', url: formData.lastExamDmcDoc })}
                              className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                            <div>
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Attached &amp; Verified
                              </span>
                              <button
                                type="button"
                                onClick={() => setLightboxDoc({ title: 'Last Examination DMC / Marksheet', url: formData.lastExamDmcDoc })}
                                className="text-[10px] text-sky-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> View Preview
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-colors">
                              Replace
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSlotDocUpload('lastExamDmcDoc', e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSlotDocRemove('lastExamDmcDoc')}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between p-3 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 cursor-pointer transition-colors group">
                          <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            {uploadingSlot === 'lastExamDmcDoc' ? (
                              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                            ) : (
                              <Upload className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
                            )}
                            <span className="font-bold">
                              {uploadingSlot === 'lastExamDmcDoc' ? 'Compressing document...' : 'Upload Last Exam DMC / Transcript'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">PNG / JPG</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === 'lastExamDmcDoc'}
                            onChange={(e) => handleSlotDocUpload('lastExamDmcDoc', e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {/* DOCUMENT SLOT 4: Home Income Proof (NON-MANDATORY / OPTIONAL) */}
                    <div className={`p-4 rounded-2xl border transition-all ${formData.incomeProofDoc ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-slate-400 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            4
                          </span>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">
                              Household Income Proof / Salary Slip / Income Affidavit
                            </span>
                            <span className="text-[10px] text-slate-500">
                              Optional: Salary certificate, pension book, utility bill, or guardian income declaration
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 self-start sm:self-auto">
                          Optional / Non-Mandatory
                        </span>
                      </div>

                      {formData.incomeProofDoc ? (
                        <div className="flex items-center justify-between gap-3 p-2 bg-white rounded-xl border border-emerald-200">
                          <div className="flex items-center gap-3">
                            <img
                              src={formData.incomeProofDoc}
                              alt="Home Income Proof"
                              onClick={() => setLightboxDoc({ title: 'Household Income Proof', url: formData.incomeProofDoc })}
                              className="w-16 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity"
                            />
                            <div>
                              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Attached (Optional)
                              </span>
                              <button
                                type="button"
                                onClick={() => setLightboxDoc({ title: 'Household Income Proof', url: formData.incomeProofDoc })}
                                className="text-[10px] text-sky-600 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" /> View Preview
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg cursor-pointer transition-colors">
                              Replace
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleSlotDocUpload('incomeProofDoc', e.target.files?.[0])}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => handleSlotDocRemove('incomeProofDoc')}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex items-center justify-between p-3 bg-white rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 cursor-pointer transition-colors group">
                          <div className="flex items-center gap-2.5 text-xs text-slate-600">
                            {uploadingSlot === 'incomeProofDoc' ? (
                              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                            ) : (
                              <Upload className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                            )}
                            <span className="font-medium text-slate-500">
                              {uploadingSlot === 'incomeProofDoc' ? 'Compressing document...' : 'Upload Home Income Proof (Optional)'}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-mono">PNG / JPG</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingSlot === 'incomeProofDoc'}
                            onChange={(e) => handleSlotDocUpload('incomeProofDoc', e.target.files?.[0])}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>

                    {/* Solemn Declaration Checkbox */}
                    <div className="pt-3 border-t border-slate-100">
                      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={formData.confirmedDeclaration}
                          onChange={(e) => setFormData(prev => ({ ...prev, confirmedDeclaration: e.target.checked }))}
                          className="mt-0.5 w-4 h-4 rounded text-blue-900 border-slate-300 focus:ring-blue-800"
                        />
                        <span className="leading-relaxed">
                          <strong className="text-slate-900">Solemn Declaration:</strong> I hereby declare that all entries made in this application and attached documents are true and complete. I understand that any false information will result in cancellation of my scholarship candidacy and test eligibility.
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={submitting}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}

                {currentStep < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next Section</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-950" />
                        <span>Submitting Application...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-slate-950" />
                        <span>Submit Official Application</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </form>
          )}
        </div>

      </div>

      {/* High-Resolution Document Lightbox Modal */}
      {lightboxDoc && (
        <div 
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/85 backdrop-blur-xs p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={() => setLightboxDoc(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="font-bold text-xs flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>{lightboxDoc.title}</span>
              </div>
              <button
                onClick={() => setLightboxDoc(null)}
                className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-slate-100 flex-1">
              <img
                src={lightboxDoc.url}
                alt={lightboxDoc.title}
                className="max-h-[75vh] w-auto object-contain rounded-xl shadow-md border border-slate-200"
              />
            </div>
            <div className="p-3 bg-white border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setLightboxDoc(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
