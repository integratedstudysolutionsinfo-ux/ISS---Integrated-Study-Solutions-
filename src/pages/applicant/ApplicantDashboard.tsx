import React, { useState, useEffect } from 'react';
import { APPLICATION_FORMS, type ApplicationKind } from '../../features/applications/applicationTypes';
import { mapNewApplicationForAdmin } from '../../features/applications/applicationAdminAdapter';
import ApplicationFormWorkspace from '../../features/applications/ApplicationFormWorkspace';
import { subscribeToApplications, type ApplicantApplicationRecord } from '../../features/applications/applicationService';
import { useNavigate, Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../context/AuthContext';
import { 
  subscribeToApplicantAdmissions, 
  subscribeToApplicantScholarships,
  subscribeToApplicantDrafts,
  deleteAdmissionDraft,
  registerApplicantAndSubmitAdmission,
  submitProvisionDocuments,
  reuploadAdmissionDocument
} from '../../services/applicantService';
import { 
  fetchPublicScholarshipTests, 
  ScholarshipRegistration 
} from '../../services/scholarshipTestService';
import { CbtTest } from '../../services/testService';
import { AdmissionApplication, Course } from '../../types';
import ScholarshipApplicationModal from '../../components/scholarship/ScholarshipApplicationModal';
import DocumentViewerModal from '../../components/common/DocumentViewerModal';
import DetailedAdmissionFormModal from '../../components/applicant/DetailedAdmissionFormModal';
import RegularCoachingAdmissionModal from '../../components/applicant/RegularCoachingAdmissionModal';
import ScienceResearchWorkbench from '../../components/science/ScienceResearchWorkbench';
import DocketIdBadge from '../../components/common/DocketIdBadge';
import { formatDocketId } from '../../utils/docketIdFormatter';
import imageCompression from 'browser-image-compression';
import { uploadFileToCloudinary, serializeCloudinaryAsset } from '../../services/cloudinaryUploadService';
import { validateImageFileSize } from '../../utils/imageValidation';
import { 
  ShieldCheck, 
  User, 
  CreditCard, 
  Calendar, 
  Clock, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Printer, 
  ExternalLink, 
  Building2, 
  GraduationCap, 
  Award, 
  HelpCircle, 
  LogOut, 
  FlaskConical,
  ArrowRight,
  Eye,
  MapPin,
  ChevronRight,
  Phone,
  Mail,
  Plus,
  Sparkles,
  BookOpen,
  Camera,
  Upload,
  Send,
  Loader2,
  X,
  DollarSign,
  AlertTriangle,
  FileCheck,
  Check,
  RefreshCw
} from 'lucide-react';

export default function ApplicantDashboard() {
  const { currentUser, userData, signOut } = useAuth();
  const navigate = useNavigate();

  // Data States
  const [legacyAdmissions, setLegacyAdmissions] = useState<AdmissionApplication[]>([]);
  const [newFormAdmissions, setNewFormAdmissions] = useState<AdmissionApplication[]>([]);
  const [scholarships, setScholarships] = useState<ScholarshipRegistration[]>([]);
  const [programs, setPrograms] = useState<Course[]>([]);
  const [scholarshipTests, setScholarshipTests] = useState<CbtTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [newApplications, setNewApplications] = useState<ApplicantApplicationRecord[]>([]);
  const [selectedApplicationKind, setSelectedApplicationKind] = useState<ApplicationKind | null>(null);
  const [editingApplicationDraft, setEditingApplicationDraft] = useState<ApplicantApplicationRecord | null>(null);

  // Active View Tab
  const [activeTab, setActiveTab] = useState<'all' | 'programs' | 'scholarships' | 'submissions' | 'science'>('all');
  const [draftApplications, setDraftApplications] = useState<AdmissionApplication[]>([]);
  const [resumingDraft, setResumingDraft] = useState<AdmissionApplication | null>(null);

  // Modals
  const [selectedScholarshipTest, setSelectedScholarshipTest] = useState<CbtTest | null>(null);
  const [isScholarshipModalOpen, setIsScholarshipModalOpen] = useState(false);
  const [selectedAdmissionProgram, setSelectedAdmissionProgram] = useState<Course | null>(null);
  const [isAdmissionModalOpen, setIsAdmissionModalOpen] = useState(false);

  // Quick Admission Form State (inside Modal)
  const [shiftPreference, setShiftPreference] = useState<'Morning' | 'Evening' | 'Weekend'>('Morning');
  const [applicantMessage, setApplicantMessage] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(userData?.photoBase64 || null);
  const [candidateCnicDoc, setCandidateCnicDoc] = useState<string | null>(null);
  const [parentCnicDoc, setParentCnicDoc] = useState<string | null>(null);
  const [lastExamDmcDoc, setLastExamDmcDoc] = useState<string | null>(null);
  const [submittingAdmission, setSubmittingAdmission] = useState(false);
  const [admissionError, setAdmissionError] = useState<string | null>(null);
  const [admissionSuccess, setAdmissionSuccess] = useState<string | null>(null);
  const [compressing, setCompressing] = useState<string | null>(null);

  // Administrative Provision Action Panel State
  const [stagedProvisionDocs, setStagedProvisionDocs] = useState<Record<string, string>>({});
  const [compressingProvisionSlot, setCompressingProvisionSlot] = useState<string | null>(null);
  const [provisionReplyNote, setProvisionReplyNote] = useState('');
  const [submittingProvisionReply, setSubmittingProvisionReply] = useState(false);
  const [provisionSuccessMsg, setProvisionSuccessMsg] = useState<string | null>(null);
  const [provisionErrorMsg, setProvisionErrorMsg] = useState<string | null>(null);

  // Instant Document Re-upload State
  const [reuploadingAppId, setReuploadingAppId] = useState<string | null>(null);
  const [reuploadingSlotKey, setReuploadingSlotKey] = useState<string | null>(null);
  const [reuploadSuccessMsg, setReuploadSuccessMsg] = useState<string | null>(null);

  // Interactive Document Viewer State
  const [activeViewerDoc, setActiveViewerDoc] = useState<{
    title: string;
    url: string;
    applicationId?: string;
    field?: string;
    date?: string;
  } | null>(null);

  const applicantUid = currentUser?.uid || '';
  const applicantEmail = currentUser?.email || userData?.email || '';
  const applicantCnic = userData?.cnic || '';
  const applicantPathway = String(userData?.admissionPathway || userData?.admissionType || 'cadet_college');
  const isScholarshipApplicant = applicantPathway === 'scholarship';
  const hasLegacyApplicationData = Boolean(userData?.admissionPathway || userData?.admissionType || admissions.length || scholarships.length || draftApplications.length);

  // 1. Subscribe to Candidate's Submitted Records & Drafts
  useEffect(() => {
    if (!applicantUid && !applicantEmail) {
      setLoading(false);
      return;
    }

    const unsubAdmissions = subscribeToApplicantAdmissions(
      applicantUid,
      applicantEmail,
      applicantCnic,
      (data) => {
        setLegacyAdmissions(data);
        setLoading(false);
      }
    );

    const unsubScholarships = subscribeToApplicantScholarships(
      applicantUid,
      applicantEmail,
      applicantCnic,
      (data) => {
        setScholarships(data);
        setLoading(false);
      }
    );

    const unsubDrafts = subscribeToApplicantDrafts(
      applicantUid,
      applicantEmail,
      (drafts) => {
        setDraftApplications(drafts);
      }
    );

    return () => {
      unsubAdmissions();
      unsubScholarships();
      unsubDrafts();
    };
  }, [applicantUid, applicantEmail, applicantCnic]);

  // New application records are independent of the legacy profile pathway.
  useEffect(() => {
    if (!applicantUid) return;
    return subscribeToApplications(applicantUid, (records) => {
      setNewApplications(records);
      const mapped = records.filter(record => record.status !== 'draft').map(record => mapNewApplicationForAdmin(record));
      setNewFormAdmissions(mapped);
    }, (error) => console.error('Application catalogue subscription failed:', error));
  }, [applicantUid]);

  // 2. Fetch Available Academic Programs
  useEffect(() => {
    let unsubCourses = () => {};
    const unsubPrograms = onSnapshot(
      collection(db, 'programs'), 
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map(d => ({
            id: d.id,
            title: d.data().title || d.id,
            name: d.data().title || d.id,
            slug: d.data().slug || d.id,
            category: d.data().categoryName || 'Academic Coaching',
            duration: d.data().duration || 'Full Session',
            fee: d.data().totalFee || 0,
            paymentFrequency: d.data().paymentFrequency || 'total-course',
            description: d.data().description || 'Comprehensive academic coaching and test preparation cohort.'
          } as Course));
          setPrograms(list);
        } else {
          unsubCourses = onSnapshot(
            collection(db, 'courses'), 
            (cSnap) => {
              const cList = cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Course));
              setPrograms(cList);
            }
          );
        }
      }
    );

    // 3. Fetch Public Scholarship Tests
    fetchPublicScholarshipTests().then(tests => {
      setScholarshipTests(tests);
    });

    return () => {
      unsubPrograms();
      unsubCourses();
    };
  }, []);

  // Keep legacy and new-form subscriptions separate so either listener can
  // refresh without overwriting records delivered by the other listener.
  const admissions = [...legacyAdmissions, ...newFormAdmissions].sort((a: any, b: any) => {
    const aTime = a._submittedAt?.toMillis?.() || a.submittedAt?.toMillis?.() || 0;
    const bTime = b._submittedAt?.toMillis?.() || b.submittedAt?.toMillis?.() || 0;
    return bTime - aTime;
  });
  const latestAdmission = admissions[0] || null;
  const latestScholarship = scholarships[0] || null;
  const provisionApp = admissions.find(a => a.status === 'provision') || (latestAdmission?.status === 'provision' ? latestAdmission : null);
  const officeVisitApp = admissions.find(a => a.status === 'office_visit_scheduled') || (latestAdmission?.status === 'office_visit_scheduled' ? latestAdmission : null);
  const verificationPendingApp = admissions.find(a => a.status === 'verification_pending' || a.status === 'pending');

  // Direct-to-Cloud Document Upload Handler
  const handleDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    slotName: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAdmissionError(null);
    if (file.size > 10 * 1024 * 1024) {
      setAdmissionError(`"${slotName}" exceeds 10MB limit. Please choose a smaller file.`);
      return;
    }

    setCompressing(slotName);

    try {
      if (!currentUser?.uid) throw new Error('Please sign in before uploading documents.');
      const asset = await uploadFileToCloudinary(file, 'admission', currentUser.uid, undefined, 10);
      setter(serializeCloudinaryAsset(asset));
    } catch (error: any) {
      console.error(`Error uploading ${slotName}:`, error);
      setAdmissionError(error.message || `Failed to process ${slotName}. Please try a smaller image.`);
    } finally {
      setCompressing(null);
    }
  };

  // Open Admission Modal for a specific program
  const handleOpenAdmissionModal = (prog: Course) => {
    setSelectedAdmissionProgram(prog);
    setAdmissionError(null);
    setAdmissionSuccess(null);
    setIsAdmissionModalOpen(true);
  };

  // Instant Document Direct Re-upload Handler (directly uploads to Firebase Storage and saves download URL)
  const handleInstantDocReupload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    applicationId: string,
    docKey: string,
    docTitle: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setAdmissionError(`"${docTitle}" exceeds 10MB limit.`);
      return;
    }

    setReuploadingAppId(applicationId);
    setReuploadingSlotKey(docKey);
    setAdmissionError(null);

    try {
      if (!currentUser?.uid) throw new Error('Please sign in before replacing documents.');
      const asset = await uploadFileToCloudinary(file, 'admission', currentUser.uid, undefined, 10);
      await reuploadAdmissionDocument(applicationId, docKey, serializeCloudinaryAsset(asset), currentUser.uid);
      setReuploadSuccessMsg(`"${docTitle}" successfully uploaded to cloud storage!`);
      setTimeout(() => setReuploadSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error('Error re-uploading document:', err);
      setAdmissionError(err.message || `Failed to re-upload ${docTitle}. Please try again.`);
    } finally {
      setReuploadingAppId(null);
      setReuploadingSlotKey(null);
    }
  };

  // Submit Admission Application from candidate portal
  const handleSubmitAdmissionForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmissionProgram) return;

    if (!photoPreview && !userData?.photoBase64) {
      setAdmissionError('Candidate passport photograph is mandatory.');
      return;
    }
    if (!candidateCnicDoc) {
      setAdmissionError('Candidate CNIC / B-Form document is mandatory.');
      return;
    }
    if (!parentCnicDoc) {
      setAdmissionError('Parent / Guardian CNIC document is mandatory.');
      return;
    }
    if (!lastExamDmcDoc) {
      setAdmissionError('Last Exam DMC / Marksheet document is mandatory.');
      return;
    }

    setSubmittingAdmission(true);
    setAdmissionError(null);

    try {
      const payload = {
        name: userData?.displayName || userData?.fullName || currentUser?.displayName || 'Candidate',
        fatherName: userData?.fatherName || '',
        cnic: userData?.cnic || '',
        dob: userData?.dob || '',
        phone: userData?.phone || '',
        email: currentUser?.email || userData?.email || '',
        course: selectedAdmissionProgram.title || selectedAdmissionProgram.name || 'Academic Coaching',
        programId: selectedAdmissionProgram.id,
        shiftPreference,
        message: applicantMessage,
        photoBase64: photoPreview || userData?.photoBase64 || '',
        candidateCnicDoc,
        parentCnicDoc,
        lastExamDmcDoc
      };

      const result = await registerApplicantAndSubmitAdmission(payload, currentUser?.uid);
      setAdmissionSuccess(`Admission application submitted successfully! Docket ID: ${result.docketNumber}`);
      setTimeout(() => {
        setIsAdmissionModalOpen(false);
        setActiveTab('submissions');
      }, 1800);
    } catch (err: any) {
      console.error('Error submitting admission:', err);
      setAdmissionError(err.message || 'Failed to submit admission application.');
    } finally {
      setSubmittingAdmission(false);
    }
  };

  // Print Test Roll Number Slip for scholarship applicants
  const handlePrintSlip = (reg: ScholarshipRegistration) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const testTitle = reg.testTitle || 'ISS Annual Scholarship Diagnostic Examination';
    const rollNo = reg.rollNumber || 'PENDING-VERIFICATION';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Test Roll Number Slip — ${rollNo}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 10px; }
          .header { border-bottom: 3px double #0f172a; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
          .inst-name { font-size: 20px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: #0f172a; }
          .inst-tag { font-size: 11px; color: #475569; margin-top: 2px; }
          .slip-badge { display: inline-block; margin-top: 8px; font-size: 12px; font-weight: 800; text-transform: uppercase; padding: 4px 12px; background: #0f172a; color: #ffffff; border-radius: 4px; }
          .grid { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 20px; }
          .info-table { width: 100%; border-collapse: collapse; font-size: 12px; }
          .info-table td { padding: 6px 10px; border: 1px solid #cbd5e1; }
          .info-table td.label { font-weight: bold; background: #f8fafc; width: 35%; color: #334155; }
          .photo-box { width: 110px; height: 130px; border: 2px dashed #94a3b8; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 11px; color: #64748b; }
          .photo-box img { width: 100%; height: 100%; object-fit: cover; }
          .roll-highlight { font-size: 20px; font-family: monospace; font-weight: 900; color: #1e3a8a; background: #eff6ff; padding: 6px 12px; border-radius: 6px; border: 1px solid #bfdbfe; display: inline-block; }
          .instructions { margin-top: 25px; padding: 12px; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 6px; font-size: 11px; line-height: 1.6; }
          .instructions h5 { margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; color: #0f172a; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 11px; color: #475569; padding-top: 10px; border-top: 1px solid #cbd5e1; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="inst-name">Integrated Study Solutions (ISS)</div>
          <div class="inst-tag">Testing &amp; Admissions Board • Charsadda Campus</div>
          <div class="slip-badge">Official Test Roll Number Slip</div>
        </div>

        <div class="grid">
          <div style="flex: 1;">
            <table class="info-table">
              <tr>
                <td class="label">Roll Number:</td>
                <td><span class="roll-highlight">${rollNo}</span></td>
              </tr>
              <tr>
                <td class="label">Candidate Name:</td>
                <td><strong>${reg.studentName || userData?.displayName || 'Candidate'}</strong></td>
              </tr>
              <tr>
                <td class="label">Father's Name:</td>
                <td>${reg.fatherName || userData?.fatherName || 'On Record'}</td>
              </tr>
              <tr>
                <td class="label">CNIC / B-Form:</td>
                <td><strong style="font-family: monospace;">${reg.cnic || userData?.cnic || 'Verified'}</strong></td>
              </tr>
              <tr>
                <td class="label">Test Applied For:</td>
                <td><strong>${testTitle}</strong></td>
              </tr>
              <tr>
                <td class="label">Test Center / Lab:</td>
                <td>${reg.testCenter || reg.venue || 'ISS Central Computer Lab & Examination Hall, Charsadda'}</td>
              </tr>
              <tr>
                <td class="label">Test Date &amp; Time:</td>
                <td><strong>${reg.testDate || 'As announced on schedule'} · Reporting: ${reg.reportingTime || '08:30 AM'}</strong></td>
              </tr>
            </table>
          </div>
          <div style="width: 120px; flex-shrink: 0; text-align: center;">
            <div class="photo-box">
              ${reg.applicantPhotoUrl || userData?.photoBase64 ? `<img src="${reg.applicantPhotoUrl || userData?.photoBase64}" />` : 'Candidate Photo'}
            </div>
            <div style="margin-top: 6px; font-size: 10px; color: #64748b;">Verified Identity</div>
          </div>
        </div>

        <div class="instructions">
          <h5>Important Examination Instructions:</h5>
          <ol style="margin: 0; padding-left: 18px;">
            <li>Bring this printed Roll Number Slip along with your original CNIC / B-Form or Student ID Card.</li>
            <li>Reporting time is strictly 30 minutes before the scheduled exam commencement. Late arrivals will not be accommodated.</li>
            <li>Mobile phones, smartwatches, and programmable calculators are strictly prohibited inside the examination center.</li>
            <li>Failure to produce original identity documents may result in disqualification.</li>
          </ol>
        </div>

        <div class="footer">
          <div>Verified By: <strong>Admissions &amp; Testing Desk</strong></div>
          <div>Printed on: ${new Date().toLocaleString()}</div>
          <div>Controller of Examinations, ISS</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 400);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Handle uploading requested document for provision item
  const handleProvisionDocUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotId: string,
    slotTitle: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProvisionErrorMsg(null);
    setCompressingProvisionSlot(slotTitle);

    try {
      // Compress photographs only. Preserve PDF bytes and MIME type unchanged.
      const uploadFile = file.type.startsWith('image/')
        ? await imageCompression(file, { maxSizeMB: 0.18, maxWidthOrHeight: 1600, useWebWorker: false })
        : file;
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = String(reader.result || '');
        if (!base64) {
          setProvisionErrorMsg(`Could not read ${slotTitle}. Please choose the file again.`);
        } else {
          setStagedProvisionDocs(prev => ({ ...prev, [slotId]: base64 }));
        }
        setCompressingProvisionSlot(null);
      };
      reader.onerror = () => {
        setProvisionErrorMsg(`Could not read ${slotTitle}. Please try again.`);
        setCompressingProvisionSlot(null);
      };
      reader.readAsDataURL(uploadFile);
    } catch (err) {
      console.error("Provision doc compression error:", err);
      setProvisionErrorMsg(`Failed to compress ${slotTitle}. Please upload a smaller photo or scan.`);
      setCompressingProvisionSlot(null);
    }
  };

  const handleRemoveStagedProvisionDoc = (slotId: string) => {
    setStagedProvisionDocs(prev => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  // Submit staged provision documents to admissions board
  const handleSubmitProvisionResponse = async (appId: string) => {
    if (Object.keys(stagedProvisionDocs).length === 0) {
      setProvisionErrorMsg('Please select and upload at least one requested document before submitting.');
      return;
    }

    setSubmittingProvisionReply(true);
    setProvisionErrorMsg(null);
    setProvisionSuccessMsg(null);

    try {
      const activeProvision: any = admissions.find((item: any) => item.id === appId && item.status === 'provision');
      await submitProvisionDocuments(appId, stagedProvisionDocs, provisionReplyNote, activeProvision?._sourceCollection === 'applications' ? 'applications' : 'admission_applications');
      setProvisionSuccessMsg('Your requested documents have been sent to the Admissions Committee. Your application remains in Provision until an administrator reviews your documents.');
      setStagedProvisionDocs({});
      setProvisionReplyNote('');
    } catch (err: any) {
      console.error("Submit provision documents error:", err);
      setProvisionErrorMsg(err.message || 'Failed to submit documents. Please try again.');
    } finally {
      setSubmittingProvisionReply(false);
    }
  };

  // Print official Office Visit Call Pass
  const handlePrintOfficeVisitPass = (app: AdmissionApplication) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }
    const dateStr = app.officeVisitDetails?.scheduledDate || app.officeVisitDate || 'As Scheduled';
    const timeStr = app.officeVisitDetails?.scheduledTime || '10:00 AM';
    const venueStr = app.officeVisitDetails?.venue || 'ISS Admissions Office, Main Campus, Charsadda';
    const contactStr = app.officeVisitDetails?.contactPerson || 'Admissions Desk';
    const instructions = app.officeVisitDetails?.instructions || 'Please bring original CNIC / B-Form, Matric/F.Sc DMCs, and 4 passport size photographs.';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Campus Office Visit Call Pass — ${app.id}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; padding: 15px; }
          .header { border-bottom: 3px double #0f172a; padding-bottom: 12px; margin-bottom: 20px; text-align: center; }
          .inst-name { font-size: 22px; font-weight: 800; text-transform: uppercase; color: #0f172a; }
          .inst-tag { font-size: 11px; color: #475569; margin-top: 3px; }
          .pass-badge { display: inline-block; margin-top: 10px; font-size: 12px; font-weight: 800; text-transform: uppercase; padding: 5px 14px; background: #0369a1; color: #ffffff; border-radius: 4px; }
          .info-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
          .info-table td { padding: 8px 12px; border: 1px solid #cbd5e1; }
          .info-table td.label { font-weight: bold; background: #f8fafc; width: 32%; color: #334155; }
          .highlight { font-size: 15px; font-weight: bold; color: #0369a1; }
          .box { padding: 14px; border: 1px solid #0284c7; background: #f0f9ff; border-radius: 6px; font-size: 12px; line-height: 1.6; margin-bottom: 20px; }
          .checklist { padding: 14px; border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 6px; font-size: 12px; line-height: 1.6; }
          .checklist h5 { margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase; color: #0f172a; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 11px; color: #475569; padding-top: 10px; border-top: 1px solid #cbd5e1; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="inst-name">Integrated Study Solutions (ISS)</div>
          <div class="inst-tag">Admissions &amp; Academic Board • Charsadda Campus</div>
          <div class="pass-badge">Official Campus Office Visit Call Pass</div>
        </div>

        <div class="box">
          <strong>VERIFICATION STATUS: PRE-APPROVED FOR IN-PERSON FORMALITIES</strong><br />
          This pass confirms that your academic application and uploaded documentation have cleared initial committee review. You are requested to attend in-person verification as scheduled below.
        </div>

        <table class="info-table">
          <tr>
            <td class="label">Docket Tracking ID:</td>
            <td><strong style="font-family: monospace;">${app.id}</strong></td>
          </tr>
          <tr>
            <td class="label">Candidate Name:</td>
            <td><strong>${app.fullName}</strong></td>
          </tr>
          <tr>
            <td class="label">Father's Name:</td>
            <td>${app.fatherName}</td>
          </tr>
          <tr>
            <td class="label">CNIC / B-Form:</td>
            <td><strong style="font-family: monospace;">${app.cnic}</strong></td>
          </tr>
          <tr>
            <td class="label">Applied Program:</td>
            <td><strong>${app.enrolledProgram || app.course}</strong></td>
          </tr>
          <tr>
            <td class="label">Scheduled Date &amp; Time:</td>
            <td><span class="highlight">${dateStr} · Reporting at ${timeStr}</span></td>
          </tr>
          <tr>
            <td class="label">Designated Campus Venue:</td>
            <td><strong>${venueStr}</strong></td>
          </tr>
          <tr>
            <td class="label">Admissions Officer / Desk:</td>
            <td>${contactStr}</td>
          </tr>
        </table>

        <div class="checklist">
          <h5>Mandatory Original Documents Required at Office Visit:</h5>
          <ol style="margin: 0; padding-left: 18px;">
            <li>Original Candidate CNIC or NADRA B-Form.</li>
            <li>Original Matriculation / F.Sc / O-Level Detail Marks Certificates (DMCs).</li>
            <li>Copy of Father or Guardian CNIC card.</li>
            <li>Four (4) recent passport-sized photographs with blue/white background.</li>
            <li>This printed Office Visit Call Pass.</li>
          </ol>
          <div style="margin-top: 10px; font-size: 11px; color: #475569;">
            <strong>Special Instructions:</strong> ${instructions}
          </div>
        </div>

        <div class="footer">
          <div>Authorized by: <strong>Admissions Clearance Committee</strong></div>
          <div>Printed on: ${new Date().toLocaleString()}</div>
          <div>ISS Admissions Directorate</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 400);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="min-h-screen bg-slate-50 font-['Poppins',sans-serif] pb-16">
      
      {/* Top Navigation Bar */}
      <nav className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-200 text-slate-950 font-bold flex items-center justify-center font-serif text-lg shadow-sm">
              ISS
            </Link>
            <div>
              <div className="font-bold text-sm tracking-tight">Integrated Study Solutions</div>
              <div className="text-[10px] text-amber-400 font-semibold uppercase tracking-wider">Candidate &amp; Applicant Discovery Portal</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
              <User className="w-3.5 h-3.5 text-amber-400" />
              <span>{userData?.displayName || currentUser?.email}</span>
            </div>
            <button
              onClick={() => signOut().then(() => navigate('/'))}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-blue-800">Applicant Services</p><h2 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Choose an Application Form</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">Your account gives you access to all five application types. Select the one you need; each form has its own sections, documents and submission record.</p></div>
            <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold text-slate-600">5 application types</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {APPLICATION_FORMS.map((form,index) => {
              const existing = newApplications.filter(record => record.applicationKind === form.kind);
              const draft = existing.find(record => record.status === 'draft');
              const submitted = existing.filter(record => record.status !== 'draft').length;
              const accent = form.accent === 'amber' ? 'border-amber-200 bg-amber-50/50' : form.accent === 'teal' ? 'border-teal-200 bg-teal-50/40' : form.accent === 'violet' ? 'border-violet-200 bg-violet-50/40' : form.accent === 'blue' ? 'border-blue-200 bg-blue-50/40' : 'border-slate-200 bg-slate-50';
              return <article key={form.kind} className={'flex min-h-[190px] flex-col rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md '+accent}>
                <div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Form {index+1}</p><h3 className="mt-1 text-sm font-extrabold text-slate-900">{form.title}</h3></div><span className="rounded-xl bg-white/80 px-2.5 py-1 text-[10px] font-bold text-slate-600">{submitted} submitted</span></div>
                <p className="mt-2 text-xs leading-5 text-slate-600">{form.description}</p><p className="mt-2 text-[10px] leading-4 text-slate-500">{form.focus}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">{draft&&<button onClick={()=>{setEditingApplicationDraft(draft);setSelectedApplicationKind(form.kind);}} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50">Resume draft</button>}<button onClick={()=>{setEditingApplicationDraft(null);setSelectedApplicationKind(form.kind);}} className="rounded-xl bg-[#10233f] px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-900">{draft?'Start another':'Start application'} →</button></div>
              </article>;
            })}
          </div>
          {newApplications.length>0&&<div className="mt-6 border-t border-slate-100 pt-5"><h3 className="text-xs font-extrabold text-slate-800">Your Application Activity</h3><div className="mt-3 space-y-2">{newApplications.map(record=><div key={record.id} className="flex flex-col gap-2 rounded-xl border border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold text-slate-800">{record.title}</p><p className="mt-1 text-[10px] text-slate-500">Updated {record.updatedAt?.toDate?.()?.toLocaleString?.()||'recently'}</p></div><div className="flex items-center gap-2"><span className={'rounded-full px-2.5 py-1 text-[10px] font-bold '+(record.status==='draft'?'bg-amber-100 text-amber-800':'bg-blue-100 text-blue-800')}>{record.status==='draft'?'Draft':record.status.replaceAll('_',' ')}</span>{record.status==='draft'&&<button onClick={()=>{setEditingApplicationDraft(record);setSelectedApplicationKind(record.applicationKind);}} className="text-[11px] font-bold text-blue-900 underline">Continue</button>}</div></div>)}</div></div>}
        </section>
        
        {hasLegacyApplicationData && <>
        {/* Banner: Resume Incomplete Draft Application */}
        {!isScholarshipApplicant && draftApplications.length > 0 && (
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 border border-amber-400">
            <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-start gap-4 z-10">
              <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                <Clock className="w-8 h-8 text-white animate-pulse" />
              </div>
              <div>
                <div className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider mb-2">
                  Incomplete Draft Application Saved
                </div>
                <h3 className="text-xl sm:text-2xl font-black">Resume Your Admission Application</h3>
                <p className="text-amber-100 text-sm mt-1 max-w-xl">
                  You left off at Step {draftApplications[0].currentStep || 1} ({draftApplications[0].course || 'Admission Program'}). Pick up right where you left off with all your previously entered data and documents saved!
                </p>
              </div>
            </div>
            <div className="z-10 flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-end">
              <button
                type="button"
                onClick={async () => {
                  const draftId = draftApplications[0]?.id;
                  if (draftId) {
                    setDraftApplications(prev => prev.filter(d => d.id !== draftId));
                    await deleteAdmissionDraft(draftId);
                  }
                }}
                className="w-full sm:w-auto px-4 py-3 bg-black/20 hover:bg-black/35 text-white font-bold text-xs rounded-2xl transition border border-white/20 cursor-pointer text-center"
                title="Discard this saved draft"
              >
                Discard Draft
              </button>
              <button
                onClick={() => {
                  setResumingDraft(draftApplications[0]);
                  setSelectedAdmissionProgram(null);
                  setIsAdmissionModalOpen(true);
                }}
                className="w-full sm:w-auto px-6 py-3 bg-white text-orange-600 font-extrabold rounded-2xl shadow-lg hover:bg-orange-50 transition-all flex items-center justify-center gap-2 cursor-pointer group"
              >
                <span>Resume Application</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        )}

        {/* Banner: Verified Identity Strip */}
        <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 rounded-3xl p-7 text-white shadow-xl relative overflow-hidden border border-blue-800/40">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-300 text-[11px] font-bold px-3 py-1 rounded-full border border-amber-400/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Candidate Account (Stage 1 Complete)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-serif tracking-tight">
                Welcome, {userData?.displayName || 'Applicant'}
              </h1>
              <p className="text-xs sm:text-sm text-blue-200 leading-relaxed">
                National Identity CNIC: <strong className="text-white font-mono">{userData?.cnic || 'Verified'}</strong> · Father: <strong className="text-white">{userData?.fatherName || 'On Record'}</strong> · Phone: <strong className="text-white">{userData?.phone || 'On Record'}</strong>. Select your academic programs or scholarship diagnostic assessments below.
              </p>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row gap-3">
              {!isScholarshipApplicant && (
                <button
                  onClick={() => { setEditingApplicationDraft(null); setSelectedApplicationKind('cadet_college'); }}
                  className="px-5 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm rounded-2xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Fill {applicantPathway === 'regular_coaching' ? 'Regular Coaching' : 'Cadet College'} Form</span>
                </button>
              )}
              {isScholarshipApplicant && (
                <button
                  onClick={() => {
                    setSelectedScholarshipTest(scholarshipTests[0] || null);
                    setIsScholarshipModalOpen(true);
                  }}
                  className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-2xl border border-white/20 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Continue Scholarship Application</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* DEDICATED PROVISION BANNER & ACTION PANEL (Core User Requirement) */}
        {provisionApp && (
          <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-orange-500/10 border-2 border-amber-400 rounded-3xl p-6 sm:p-8 space-y-6 shadow-lg animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-amber-200 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 font-black text-[11px] uppercase tracking-wider">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Administrative Provision Notice — Action Required</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  Required Document Clarification: {provisionApp.enrolledProgram || provisionApp.course}
                </h3>
                <p className="text-xs text-slate-600">
                  Application Tracking ID: <strong className="font-mono text-slate-800">{provisionApp.id}</strong>. Status stays in <span className="font-bold text-amber-800">Provision &amp; Pending Verification</span> until resolved.
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] text-slate-500 block">Current Pipeline Stage</span>
                <span className="font-bold text-amber-800 text-xs bg-amber-100 px-3 py-1 rounded-full border border-amber-300 inline-block mt-0.5">
                  Action Required by Student
                </span>
              </div>
            </div>

            {/* Admin remarks callout */}
            <div className="p-4 bg-white rounded-2xl border border-amber-300/80 shadow-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 uppercase tracking-wider">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Admissions Board Remarks &amp; Deficiencies</span>
              </div>
              <p className="text-xs text-slate-800 leading-relaxed font-medium bg-amber-50/60 p-3 rounded-xl border border-amber-200">
                {provisionApp.provisionRemarks || 'Please re-upload clear copies of requested academic documents.'}
              </p>
            </div>

            {/* Feedback messages */}
            {provisionSuccessMsg && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-xs text-emerald-900 font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{provisionSuccessMsg}</span>
              </div>
            )}

            {provisionErrorMsg && (
              <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl text-xs text-rose-900 font-bold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>{provisionErrorMsg}</span>
              </div>
            )}

            {/* Interactive Document Attachment Panel */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Upload className="w-4 h-4 text-amber-600" />
                  <span>Upload Requested Document Attachments</span>
                </h4>
                <span className="text-[11px] text-slate-500">
                  JPG, PNG, or PDF format supported
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(provisionApp.provisionRequestedDocs && provisionApp.provisionRequestedDocs.length > 0 
                  ? provisionApp.provisionRequestedDocs 
                  : [
                      { id: 'candidateCnicDoc', label: 'Candidate CNIC / B-Form (Clear Scan)', required: true },
                      { id: 'lastExamDmcDoc', label: 'Last Exam DMC / Marksheet', required: true }
                    ]
                ).map((docItem: any) => {
                  const isStaged = Boolean(stagedProvisionDocs[docItem.id]);
                  const isPreviouslyUploaded = docItem.status === 'uploaded' || Boolean(docItem.fileUrl);

                  return (
                    <div 
                      key={docItem.id}
                      className={`p-4 rounded-2xl border transition flex flex-col justify-between space-y-3 ${
                        isStaged
                          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                          : isPreviouslyUploaded
                          ? 'bg-blue-50/60 border-blue-200 text-blue-950'
                          : 'bg-white border-amber-300/80 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h5 className="font-bold text-xs text-slate-900 truncate">
                              {docItem.label}
                            </h5>
                            {docItem.required && (
                              <span className="text-[10px] text-rose-600 font-bold">*Required</span>
                            )}
                          </div>
                          {docItem.description && (
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                              {docItem.description}
                            </p>
                          )}
                        </div>

                        <div>
                          {isStaged ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-300">
                              <Check className="w-3 h-3" /> Ready
                            </span>
                          ) : isPreviouslyUploaded ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full border border-blue-300">
                              <FileCheck className="w-3 h-3" /> Uploaded
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full border border-amber-300">
                              Action Required
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        {isStaged ? (
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2">
                              <img 
                                src={stagedProvisionDocs[docItem.id]} 
                                alt="" 
                                className="w-10 h-10 rounded-lg object-cover border border-emerald-300"
                              />
                              <span className="text-xs font-semibold text-emerald-800">
                                Document Attached
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveStagedProvisionDoc(docItem.id)}
                              className="text-xs text-rose-600 hover:text-rose-800 font-bold cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <label className="w-full py-2.5 px-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 border-dashed rounded-xl cursor-pointer text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 transition hover:border-amber-400">
                            <Upload className="w-3.5 h-3.5 text-amber-600" />
                            <span>
                              {compressingProvisionSlot === docItem.label 
                                ? 'Compressing file...' 
                                : (isPreviouslyUploaded ? 'Re-upload / Replace File' : 'Select File to Upload')}
                            </span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              disabled={compressingProvisionSlot === docItem.label}
                              onChange={e => handleProvisionDocUpload(e, docItem.id, docItem.label)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Student Reply Note */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Optional Clarification Note to Admissions Board:
                </label>
                <textarea
                  rows={2}
                  value={provisionReplyNote}
                  onChange={e => setProvisionReplyNote(e.target.value)}
                  placeholder="e.g. I have re-uploaded my clear CNIC scan and attached the requested certificate..."
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => handleSubmitProvisionResponse(provisionApp.id!)}
                  disabled={submittingProvisionReply || Object.keys(stagedProvisionDocs).length === 0}
                  className="px-6 py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition cursor-pointer flex items-center gap-2"
                >
                  {submittingProvisionReply ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Documents...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Documents for Administrative Review</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* OFFICE VISIT SCHEDULED CALLOUT */}
        {officeVisitApp && (
          <div className="bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-blue-500/10 border-2 border-sky-400 rounded-3xl p-6 sm:p-8 space-y-5 shadow-lg animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-200 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-600 text-white font-extrabold text-[11px] uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Stage 3 Milestone: Campus Office Visit Scheduled</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  Verification Approved — Attend In-Person Campus Verification
                </h3>
                <p className="text-xs text-slate-600">
                  Application Docket: <strong className="font-mono text-slate-800">{officeVisitApp.id}</strong> · Program: <strong className="text-sky-900">{officeVisitApp.enrolledProgram || officeVisitApp.course}</strong>
                </p>
              </div>

              <button
                onClick={() => handlePrintOfficeVisitPass(officeVisitApp)}
                className="px-5 py-2.5 bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4" />
                <span>Print Office Visit Call Pass</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-sky-200 shadow-xs text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Reporting Date &amp; Time</span>
                <strong className="text-slate-900 text-sm">
                  {officeVisitApp.officeVisitDetails?.scheduledDate || officeVisitApp.officeVisitDate || 'As Announced'}
                  {' '}at{' '}
                  {officeVisitApp.officeVisitDetails?.scheduledTime || '10:00 AM'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Designated Venue</span>
                <strong className="text-slate-900 text-sm">
                  {officeVisitApp.officeVisitDetails?.venue || 'ISS Admissions Office, Main Campus, Charsadda'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Contact Desk</span>
                <strong className="text-slate-900 text-sm">
                  {officeVisitApp.officeVisitDetails?.contactPerson || 'Admissions Counselor Desk'}
                </strong>
              </div>
            </div>

            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-2xl text-xs space-y-2 text-sky-950">
              <div className="font-bold flex items-center gap-1.5 uppercase text-[11px] text-sky-900">
                <CheckCircle2 className="w-4 h-4 text-sky-700" />
                <span>Mandatory Original Physical Documents Required at Desk:</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                <li>Original Candidate CNIC or NADRA B-Form.</li>
                <li>Original Matric / F.Sc / O-Level Detail Marks Certificates (DMCs) with 1 set of photocopies.</li>
                <li>Copy of Father or Guardian CNIC card.</li>
                <li>Four (4) recent passport-sized photographs (blue/white background).</li>
                <li>Printed copy of this Campus Office Visit Call Pass.</li>
              </ul>
              {officeVisitApp.officeVisitDetails?.instructions && (
                <p className="pt-1 text-slate-600 text-[11px] border-t border-sky-200/80">
                  <strong>Admissions Desk Guidance:</strong> {officeVisitApp.officeVisitDetails.instructions}
                </p>
              )}
            </div>
          </div>
        )}

        {/* VERIFICATION PENDING STATUS NOTICE */}
        {!provisionApp && !officeVisitApp && (latestAdmission?.status === 'verification_pending' || latestAdmission?.status === 'pending') && (
          <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-950 flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-0.5">
              <strong className="block text-amber-950 font-bold text-xs uppercase">
                Application Submitted — Document Verification Pending
              </strong>
              <p className="text-slate-700 leading-relaxed">
                Your admission application for <strong>{latestAdmission.enrolledProgram || latestAdmission.course}</strong> (Docket #{latestAdmission.id}) is actively under review by the ISS Admissions Board. If any additional documents or re-uploads are required, a provision notice will appear directly on this dashboard.
              </p>
            </div>
          </div>
        )}

        {/* Notice of Stage Progression */}
        <div className="p-4 bg-slate-100/90 border border-slate-200 rounded-2xl text-xs text-slate-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-slate-900 font-bold text-xs uppercase mb-0.5">
              Candidate Portal Status &amp; Roadmap
            </strong>
            <p className="leading-relaxed">
              You are currently logged into the <strong>Candidate Portal (Stage 2)</strong>. You have full access to submit admission forms and scholarship exam registrations. Full student portal modules (enrolled courses, class routines, fee vouchers, and exam gradebook) will unlock automatically when administrative office registration is completed. Your login credentials will remain unchanged.
            </p>
          </div>
        </div>

        {/* Dynamic Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'all' ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            All Portals &amp; Opportunities
          </button>
          {!isScholarshipApplicant && <button
            onClick={() => setActiveTab('programs')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'programs' ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Available Academic Programs ({programs.length})</span>
          </button>}
          {isScholarshipApplicant && <button
            onClick={() => setActiveTab('scholarships')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'scholarships' ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>Scholarship Application ({scholarshipTests.length})</span>
          </button>}
          <button
            onClick={() => setActiveTab('submissions')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'submissions' ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>My Submitted Applications ({admissions.length + scholarships.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('science')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'science' ? 'bg-blue-950 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 text-teal-400" />
            <span>Science &amp; Workbench</span>
          </button>
        </div>

        {activeTab === 'science' && <ScienceResearchWorkbench />}

        {/* SECTION 1: STAGE PROGRESSION TRACKER */}
        {!isScholarshipApplicant && (activeTab === 'all' || activeTab === 'submissions') && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg sm:text-xl font-bold font-serif text-slate-900">
                  Admission Review &amp; Onboarding Pipeline
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official transparent milestones for document verification, test roll number slips, and office registration.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Stage 1 */}
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Stage 1</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <h4 className="font-bold text-xs text-slate-900">Candidate Bio Registered</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Verified CNIC ({userData?.cnic || 'On Record'}) and candidate credentials active.
                </p>
              </div>

              {/* Stage 2 */}
              <div className={`p-4 rounded-2xl space-y-2 border transition ${
                (latestAdmission?.status === 'approved' || latestAdmission?.status === 'admitted' || latestAdmission?.status === 'office_visit_scheduled' || latestAdmission?.status === 'documents_verified')
                  ? 'bg-emerald-50 border-emerald-300'
                  : latestAdmission?.status === 'provision'
                  ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-300'
                  : 'bg-blue-50 border-blue-200'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider">Stage 2</span>
                  {(latestAdmission?.status === 'approved' || latestAdmission?.status === 'admitted' || latestAdmission?.status === 'office_visit_scheduled' || latestAdmission?.status === 'documents_verified') ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : latestAdmission?.status === 'provision' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-700 animate-bounce" />
                  ) : (
                    <Clock className="w-4 h-4 text-blue-600 animate-pulse" />
                  )}
                </div>
                <h4 className="font-bold text-xs text-slate-900">
                  {latestAdmission?.status === 'provision'
                    ? 'Administrative Provision'
                    : latestAdmission?.status === 'office_visit_scheduled' || latestAdmission?.status === 'documents_verified' || latestAdmission?.status === 'approved'
                    ? 'Documents Cleared'
                    : 'Verification Pending'}
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {latestAdmission?.status === 'provision'
                    ? 'Board requested additional documents. Resolve via Action Panel above.'
                    : (latestAdmission?.status === 'approved' || latestAdmission?.status === 'documents_verified' || latestAdmission?.status === 'office_visit_scheduled')
                    ? 'CNIC, Guardian CNIC, and DMCs cleared by Admissions Committee.'
                    : 'Admissions committee reviews submitted transcripts & documents.'}
                </p>
              </div>

              {/* Stage 3 */}
              <div className={`p-4 rounded-2xl space-y-2 border transition ${
                (latestAdmission?.status === 'office_visit_scheduled' || latestAdmission?.status === 'approved' || latestAdmission?.status === 'admitted' || latestScholarship?.rollNumber)
                  ? 'bg-sky-50 border-sky-300'
                  : 'bg-slate-50 border-slate-200 opacity-80'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Stage 3</span>
                  {(latestAdmission?.status === 'approved' || latestAdmission?.status === 'admitted') ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : latestAdmission?.status === 'office_visit_scheduled' ? (
                    <Building2 className="w-4 h-4 text-sky-700 animate-pulse" />
                  ) : latestScholarship?.rollNumber ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <h4 className="font-bold text-xs text-slate-900">
                  {latestAdmission?.status === 'office_visit_scheduled'
                    ? 'Campus Office Call Scheduled'
                    : latestScholarship
                    ? 'Test Roll Number Issued'
                    : 'Physical Office Call'}
                </h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {latestAdmission?.status === 'office_visit_scheduled'
                    ? `Visit scheduled for ${latestAdmission.officeVisitDetails?.scheduledDate || latestAdmission.officeVisitDate || 'upcoming date'}. Print call pass above.`
                    : latestScholarship?.rollNumber
                    ? `Roll Number assigned: ${latestScholarship.rollNumber}. Slip ready to print.`
                    : 'Issued upon committee verification clearance.'}
                </p>
              </div>

              {/* Stage 4 */}
              <div className={`p-4 rounded-2xl space-y-2 border ${
                (userData?.role === 'student' || latestAdmission?.status === 'admitted' || latestAdmission?.status === 'approved')
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-slate-50 border-slate-200 opacity-60'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Stage 4</span>
                  <GraduationCap className="w-4 h-4 text-slate-400" />
                </div>
                <h4 className="font-bold text-xs text-slate-900">Student Portal Unlock</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  1-Click registration by Admin will unlock full courses, class schedules, and ID cards.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: AVAILABLE ACADEMIC PROGRAMS & ADMISSION FORMS */}
        {!isScholarshipApplicant && (activeTab === 'all' || activeTab === 'programs') && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                  Admissions Catalog
                </span>
                <h3 className="text-lg sm:text-xl font-bold font-serif text-slate-900 mt-1">
                  Available Academic Coaching Cohorts
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Explore available programmes. Start an application using the five form choices above.
                </p>
              </div>
            </div>

            {programs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                Loading active academic programs...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {programs.map((prog) => (
                  <div 
                    key={prog.id} 
                    className="bg-slate-50/70 hover:bg-slate-50 rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-blue-900">{prog.category || 'Coaching'}</span>
                        <span>{prog.duration || 'Session'}</span>
                      </div>
                      <h4 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-blue-950 transition">
                        {prog.title || prog.name}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {prog.description || 'Intensive pedagogical coaching, weekly test series, and board exam preparation.'}
                      </p>
                      {prog.fee ? (
                        <div className="pt-2 text-xs font-bold text-slate-900">
                          PKR {Number(prog.fee).toLocaleString()} <span className="text-[10px] font-normal text-slate-500">({prog.paymentFrequency || 'total'})</span>
                        </div>
                      ) : null}
                    </div>

                    <button
                      onClick={() => { setEditingApplicationDraft(null); setSelectedApplicationKind('regular_coaching'); }}
                      className="w-full py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Fill Admission Form</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: AVAILABLE SCHOLARSHIP EXAMS & FORMS */}
        {isScholarshipApplicant && (activeTab === 'all' || activeTab === 'scholarships') && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                  Scholarships &amp; Grants
                </span>
                <h3 className="text-lg sm:text-xl font-bold font-serif text-slate-900 mt-1">
                  Active Scholarship Diagnostic Examinations
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Apply for merit-based and need-based tuition waivers. Approved candidates receive instant test roll number slips.
                </p>
              </div>
            </div>

            {scholarshipTests.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-500 space-y-2">
                <Award className="w-8 h-8 text-amber-400 mx-auto" />
                <p>General ISS Annual Scholarship Registration is currently accepting candidates.</p>
                <button
                  onClick={() => {
                    setSelectedScholarshipTest(null);
                    setIsScholarshipModalOpen(true);
                  }}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Apply for General Scholarship
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {scholarshipTests.map((t) => (
                  <div 
                    key={t.id} 
                    className="bg-amber-50/30 hover:bg-amber-50/60 rounded-2xl border border-amber-200/80 p-5 flex flex-col justify-between space-y-4 hover:shadow-md transition group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-amber-800 font-semibold">
                        <span>{t.subject || 'Comprehensive'}</span>
                        <span>{t.testDate || 'Upcoming'}</span>
                      </div>
                      <h4 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-amber-900 transition">
                        {t.title}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        Venue: {t.examVenue || 'ISS Main Examination Hall, Charsadda'}
                      </p>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        <span>Reporting: {t.reportingTime || '08:30 AM'}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedScholarshipTest(t);
                        setIsScholarshipModalOpen(true);
                      }}
                      className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Apply for Scholarship</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECTION 4: MY SUBMITTED APPLICATIONS & ROLL SLIPS */}
        {(activeTab === 'all' || activeTab === 'submissions') && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold font-serif text-slate-900">
                  Submitted Applications &amp; Petitions Record
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Full list of admission requests and scholarship test registrations linked to CNIC {userData?.cnic}.
                </p>
              </div>
            </div>

            {admissions.length === 0 && scholarships.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500 space-y-3">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p>No applications submitted yet. Browse the catalogs above to submit your form.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Admission Applications */}
                {admissions.map(app => (
                  <div key={app.id} className="p-5 bg-slate-50 hover:bg-slate-100/80 rounded-2xl border border-slate-200 space-y-3.5 text-xs transition">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <DocketIdBadge application={app} size="sm" />
                          <strong className="text-slate-900 text-sm">{app.enrolledProgram || app.course}</strong>
                        </div>
                        <p className="text-slate-500 text-[11px]">
                          Shift: <strong>{app.shiftPreference || 'Morning'}</strong> · Submitted: {app.submittedAt?.toDate?.()?.toLocaleDateString() || 'Recent'}
                        </p>
                      </div>
                      <div>
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          app.status === 'approved' || app.status === 'admitted' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                          app.status === 'provision' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                          app.status === 'office_visit_scheduled' ? 'bg-sky-100 text-sky-800 border border-sky-300' :
                          app.status === 'rejected' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                          'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}>
                          {app.status === 'approved' || app.status === 'admitted' ? 'Admission Approved (Admitted)' :
                           app.status === 'provision' ? 'Administrative Provision' :
                           app.status === 'office_visit_scheduled' ? 'Office Visit Scheduled' :
                           app.status === 'rejected' ? 'Rejected' :
                           'Verification Pending'}
                        </span>
                      </div>
                    </div>

                    {/* Uploaded Documents Quick Access & Instant Re-Upload Strip */}
                    <div className="space-y-2 pt-2 border-t border-slate-200/70">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                          Application Documents &amp; Verification Scans:
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium">
                          Click &quot;Replace&quot; to re-upload if wrong document or size issue
                        </span>
                      </div>

                      {reuploadSuccessMsg && reuploadingAppId === app.id && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{reuploadSuccessMsg}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                        {[
                          { key: 'photo', label: 'Passport Photo', url: app.photoBase64 },
                          { key: 'candidateCnicDoc', label: 'Candidate CNIC', url: app.candidateCnicDoc || app.dynamicDocuments?.candidateCnicDoc },
                          { key: 'parentCnicDoc', label: 'Guardian CNIC', url: app.parentCnicDoc || app.dynamicDocuments?.parentCnicDoc },
                          { key: 'lastExamDmcDoc', label: 'Marksheet / DMC', url: app.lastExamDmcDoc || app.dynamicDocuments?.lastExamDmcDoc },
                          { key: 'slcDoc', label: 'School Leaving (SLC)', url: app.slcDoc || app.dynamicDocuments?.slcDoc },
                          { key: 'feeChallanDoc', label: 'Bank Challan Receipt', url: app.feeChallanDoc || app.dynamicDocuments?.feeChallanDoc },
                        ].map((docSlot) => {
                          const isCurrentlyUploading = reuploadingAppId === app.id && reuploadingSlotKey === docSlot.key;
                          return (
                            <div 
                              key={docSlot.key}
                              className={`p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 transition ${
                                docSlot.url 
                                  ? 'bg-white border-slate-200 hover:border-blue-300 shadow-2xs' 
                                  : 'bg-slate-100/60 border-dashed border-slate-300'
                              }`}
                            >
                              <div>
                                <span className="text-[10px] font-bold text-slate-800 block truncate" title={docSlot.label}>
                                  {docSlot.label}
                                </span>
                                <span className={`text-[9px] font-semibold block ${docSlot.url ? 'text-emerald-700' : 'text-slate-400'}`}>
                                  {docSlot.url ? 'Attached' : 'Optional / Missing'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 pt-1 border-t border-slate-100">
                                {docSlot.url && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveViewerDoc({ title: docSlot.label, url: docSlot.url!, applicationId: app.id, field: docSlot.key === 'photo' ? 'photoBase64' : docSlot.key })}
                                    className="p-1 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded-md cursor-pointer transition"
                                    title={`View ${docSlot.label}`}
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <label className={`flex-1 py-1 px-1.5 rounded-md text-[10px] font-bold text-center cursor-pointer transition flex items-center justify-center gap-1 ${
                                  docSlot.url
                                    ? 'bg-blue-50 hover:bg-blue-100 text-blue-950 border border-blue-200'
                                    : 'bg-slate-200/80 hover:bg-slate-300 text-slate-700'
                                }`}>
                                  {isCurrentlyUploading ? (
                                    <Loader2 className="w-3 h-3 animate-spin text-blue-900" />
                                  ) : (
                                    <RefreshCw className="w-2.5 h-2.5" />
                                  )}
                                  <span>{isCurrentlyUploading ? 'Saving...' : docSlot.url ? 'Replace' : '+ Upload'}</span>
                                  <input
                                    type="file"
                                    accept="image/*,.pdf"
                                    disabled={isCurrentlyUploading}
                                    onChange={(e) => handleInstantDocReupload(e, app.id || '', docSlot.key, docSlot.label)}
                                    className="hidden"
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Status context callouts */}
                    {app.status === 'provision' && (
                      <div className="p-3 bg-amber-100/70 border border-amber-300 rounded-xl text-amber-950 space-y-1">
                        <strong className="block text-[11px] text-amber-900">Provision Guidance:</strong>
                        <p className="text-[11px]">{app.provisionRemarks || 'Action required: Please upload the missing or re-requested documents via the Action Panel.'}</p>
                      </div>
                    )}

                    {app.status === 'office_visit_scheduled' && (
                      <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-[11px] text-sky-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <strong>Campus Office Visit Scheduled:</strong>
                          <span className="ml-1 text-slate-700">
                            {app.officeVisitDetails?.scheduledDate || app.officeVisitDate} at {app.officeVisitDetails?.scheduledTime || '10:00 AM'} ({app.officeVisitDetails?.venue || 'ISS Admissions Office'})
                          </span>
                        </div>
                        <button
                          onClick={() => handlePrintOfficeVisitPass(app)}
                          className="px-3 py-1.5 bg-sky-700 hover:bg-sky-600 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Call Pass</span>
                        </button>
                      </div>
                    )}

                    {(app.status === 'approved' || app.status === 'admitted') && (
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-950 flex items-center justify-between">
                        <div>
                          <strong>Enrollment Confirmed:</strong> Registered with Roll No: <span className="font-mono font-bold text-emerald-800">{app.rollNo || 'Issued'}</span>.
                        </div>
                        <Link
                          to="/student"
                          className="px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition"
                        >
                          <span>Open Student Portal</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    )}

                    {(!app.status || app.status === 'pending' || app.status === 'verification_pending') && (
                      <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-100 text-[11px] text-blue-950 flex items-start gap-2">
                        <Clock className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                        <div>
                          <strong>Verification in Progress:</strong> Applications are verified in order of submission. Please check this portal regularly for administrative updates.
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Scholarship Applications */}
                {scholarships.map(sch => (
                  <div key={sch.id} className="p-5 bg-amber-50/50 hover:bg-amber-50 rounded-2xl border border-amber-200 space-y-3 text-xs transition">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                            {sch.trackingId || sch.id}
                          </span>
                          <strong className="text-slate-900 text-sm">{sch.testTitle || 'Scholarship Diagnostic Exam'}</strong>
                        </div>
                        <p className="text-slate-600 text-[11px]">
                          Category: <strong>{sch.scholarshipType || 'Merit'}</strong> · Applied: {sch.appliedAt?.toDate?.()?.toLocaleDateString() || 'Recent'}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {sch.rollNumber ? (
                          <button
                            onClick={() => handlePrintSlip(sch)}
                            className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print Roll Slip ({sch.rollNumber})</span>
                          </button>
                        ) : (
                          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                            Under Document Review
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        </>}

      </main>

      {selectedApplicationKind && (
        <ApplicationFormWorkspace
          kind={selectedApplicationKind}
          initialDraft={editingApplicationDraft}
          onClose={() => { setSelectedApplicationKind(null); setEditingApplicationDraft(null); }}
        />
      )}

      {/* Legacy admission modals are retained only for existing applicants. */}
      {hasLegacyApplicationData && !isScholarshipApplicant && ((userData?.admissionPathway === 'regular_coaching' || userData?.admissionType === 'regular_coaching') ? (
        <RegularCoachingAdmissionModal
          isOpen={isAdmissionModalOpen}
          onClose={() => {
            setIsAdmissionModalOpen(false);
            setResumingDraft(null);
          }}
          program={selectedAdmissionProgram}
          courses={programs}
          user={currentUser}
          userData={userData}
          initialDraft={resumingDraft}
          onSuccess={(appId) => {
            setIsAdmissionModalOpen(false);
            setResumingDraft(null);
            setDraftApplications([]);
            setAdmissionSuccess(`Admission application submitted successfully! Tracking ID: ${appId}`);
            setActiveTab('submissions');
          }}
        />
      ) : (
        <DetailedAdmissionFormModal
          isOpen={isAdmissionModalOpen}
          onClose={() => {
            setIsAdmissionModalOpen(false);
            setResumingDraft(null);
          }}
          program={selectedAdmissionProgram}
          courses={programs}
          user={currentUser}
          userData={userData}
          initialDraft={resumingDraft}
          onSuccess={(appId) => {
            setIsAdmissionModalOpen(false);
            setResumingDraft(null);
            setDraftApplications([]);
            setAdmissionSuccess(`Admission application submitted successfully! Tracking ID: ${appId}`);
            setActiveTab('submissions');
          }}
        />
      ))}

      {/* MODAL 2: SCHOLARSHIP APPLICATION MODAL */}
      {hasLegacyApplicationData && isScholarshipApplicant && <ScholarshipApplicationModal
        isOpen={isScholarshipModalOpen}
        onClose={() => setIsScholarshipModalOpen(false)}
        targetTest={selectedScholarshipTest}
        onSuccess={() => {
          setIsScholarshipModalOpen(false);
          setActiveTab('submissions');
        }}
      />}

      {/* MODAL 3: INTERACTIVE DOCUMENT VIEWER */}
      {activeViewerDoc && (
        <DocumentViewerModal
          isOpen={true}
          onClose={() => setActiveViewerDoc(null)}
          documentTitle={activeViewerDoc.title}
          documentUrl={activeViewerDoc.url}
          applicationId={activeViewerDoc.applicationId}
          documentField={activeViewerDoc.field}
          applicantName={userData?.displayName || 'Candidate'}
          applicantCnic={userData?.cnic}
          documentDate={activeViewerDoc.date}
        />
      )}

    </div>
  );
}
