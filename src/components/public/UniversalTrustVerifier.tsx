import React, { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { 
  QrCode, 
  Search, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Award, 
  IdCard, 
  FileText, 
  User, 
  Calendar, 
  MapPin, 
  ShieldCheck, 
  Camera, 
  CameraOff, 
  Loader2, 
  Building2, 
  ArrowRight,
  TrendingUp,
  Percent,
  Lock,
  Stamp,
  Globe,
  CreditCard,
  Ticket,
  DollarSign,
  Download
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { collection, getDocs, query, where, getDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import { generateCertificatePdf } from '../../utils/certificatePdfGenerator';
import { Certificate } from '../../types';


export type CredentialCategory = 'RESULTS' | 'ADMIT_CARDS' | 'ID_CARDS' | 'CERTIFICATES' | 'EVENT_PASSES' | 'INVOICES';

export interface DynamicVerifiedRecord {
  category: CredentialCategory;
  type: string; // e.g. "Scholarship Result", "Institutional Admit Card", etc.
  title: string;
  subtitle: string;
  recipientName: string;
  fatherName?: string;
  cnic?: string;
  identifier: string; // Serial, rollNo, invoiceNo, etc.
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'BLOCKED_PENDING' | 'VERIFIED' | 'PAID' | 'PARTIALLY_PAID' | 'UNPAID';
  issuedAt?: string;
  details: Record<string, any>;
}

export default function UniversalTrustVerifier() {
  const { id: routeId } = useParams<{ id: string }>();
  const { search } = useLocation();

  const [activeCategory, setActiveCategory] = useState<CredentialCategory>('RESULTS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [verifiedRecords, setVerifiedRecords] = useState<DynamicVerifiedRecord[]>([]);
  const [verifiedRecord, setVerifiedRecord] = useState<DynamicVerifiedRecord | null>(null);
  const [downloadingCert, setDownloadingCert] = useState<boolean>(false);

  useEffect(() => {
    if (verifiedRecords.length > 0) {
      const match = verifiedRecords.find(r => r.category === activeCategory);
      setVerifiedRecord(match || null);
    } else {
      setVerifiedRecord(null);
    }
  }, [activeCategory, verifiedRecords]);

  // Camera QR Scanner states
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const scannerId = 'universal-qr-reader';

  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const queryParams = new URLSearchParams(search);
    const typeParam = queryParams.get('type');
    const idParam = queryParams.get('id') || routeId;

    if (idParam) {
      let matchedCategory: CredentialCategory = 'RESULTS';
      
      if (typeParam) {
        const normType = typeParam.toLowerCase().replace(/[^a-z]/g, '');
        if (normType === 'result' || normType === 'results' || normType === 'merit' || normType === 'score') {
          matchedCategory = 'RESULTS';
        } else if (normType === 'admitcard' || normType === 'admitcards' || normType === 'rollno' || normType === 'rollnumber' || normType === 'slip') {
          matchedCategory = 'ADMIT_CARDS';
        } else if (normType === 'idcard' || normType === 'idcards' || normType === 'studentid' || normType === 'id') {
          matchedCategory = 'ID_CARDS';
        } else if (normType === 'certificate' || normType === 'certificates' || normType === 'cert') {
          matchedCategory = 'CERTIFICATES';
        } else if (normType === 'eventpass' || normType === 'eventpasses' || normType === 'gatepass' || normType === 'pass') {
          matchedCategory = 'EVENT_PASSES';
        } else if (normType === 'invoice' || normType === 'invoices' || normType === 'feeinvoice' || normType === 'bill' || normType === 'fee') {
          matchedCategory = 'INVOICES';
        }
      } else {
        // Auto-guess based on query format
        const cleanId = idParam.trim().toUpperCase();
        if (cleanId.startsWith('ISS-CERT-')) {
          matchedCategory = 'CERTIFICATES';
        } else if (cleanId.startsWith('PASS-EVT-')) {
          matchedCategory = 'EVENT_PASSES';
        } else if (cleanId.startsWith('ISS-INV-') || cleanId.includes('-INV-')) {
          matchedCategory = 'INVOICES';
        } else if (cleanId.startsWith('ISS-')) {
          matchedCategory = 'ID_CARDS';
        }
      }

      setActiveCategory(matchedCategory);
      setSearchQuery(idParam);
      performVerification(idParam, matchedCategory);
    }
  }, [routeId, search]);


  const performVerification = async (queryStr: string, forcedCategory?: CredentialCategory) => {
    const cleanQuery = queryStr.trim();
    if (!cleanQuery) return;

    // Helper functions for precise matching
    const isCnicFormat = (val: string) => {
      const digits = val.replace(/[^0-9]/g, '');
      return digits.length === 13;
    };

    const normalizeCnic = (val: any): string => {
      if (!val) return '';
      return String(val).replace(/[^0-9]/g, '');
    };

    const normalizeIdentifier = (val: any): string => {
      if (!val) return '';
      return String(val).replace(/[\s-]/g, '').trim().toUpperCase();
    };

    const isCnicSearch = isCnicFormat(cleanQuery);

    try {
      setLoading(true);
      setHasSearched(true);
      setVerifiedRecords([]);
      setVerifiedRecord(null);
      setMessage(null);

      const tempRecords: DynamicVerifiedRecord[] = [];

      // Parallel fetching from all relevant collections
      const [
        subSnap,
        resSnap,
        sRegSnap,
        cardsSnap,
        idCardsSnap,
        certsSnap,
        passesSnap,
        invSnap
      ] = await Promise.all([
        getDocs(collection(db, 'scholarship_submissions')),
        getDocs(collection(db, 'results')),
        getDocs(collection(db, 'scholarship_registrations')),
        getDocs(collection(db, 'institutional_admit_cards')),
        getDocs(collection(db, 'id_cards')),
        getDocs(collection(db, 'certificates')),
        getDocs(collection(db, 'event_passes')),
        getDocs(collection(db, 'invoices'))
      ]);

      // 1. RESULTS: Scholarship submissions
      subSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.cnic && normalizeCnic(data.cnic) === qCnic) || 
                    (data.cleanCnic && normalizeCnic(data.cleanCnic) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.rollNumber && normalizeIdentifier(data.rollNumber) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'RESULTS',
            type: 'Scholarship Merit Result',
            title: data.testTitle || 'Diagnostic Scholarship Test 2026',
            subtitle: 'National Merit Scholarship Program',
            recipientName: data.studentName || data.fullName || 'Scholarship Candidate',
            fatherName: data.fatherName,
            cnic: data.cnic,
            identifier: data.rollNumber || d.id,
            status: 'VERIFIED',
            issuedAt: data.submittedAt?.toDate ? data.submittedAt.toDate().toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB'),
            details: {
              obtainedMarks: data.score || data.obtainedMarks || 0,
              totalMarks: data.totalMarks || 100,
              percentage: data.percentage || 0,
              scholarshipAward: data.scholarshipAward || data.tier || '25% Tuition Waiver',
              rank: data.rank || 'Merit Position Holders'
            }
          });
        }
      });

      // 2. RESULTS: Institutional results
      resSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.studentCnic && normalizeCnic(data.studentCnic) === qCnic) ||
                    (data.cnic && normalizeCnic(data.cnic) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.studentRollNo && normalizeIdentifier(data.studentRollNo) === qId) ||
                    (data.rollNo && normalizeIdentifier(data.rollNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'RESULTS',
            type: 'Official Exam Result Card',
            title: data.examTitle || 'Institutional Terminal Assessment',
            subtitle: 'Academic Grading & Merit Registry',
            recipientName: data.studentName || data.fullName || 'Student',
            identifier: data.studentRollNo || data.rollNo || data.studentId || d.id,
            status: 'VERIFIED',
            issuedAt: data.gradedAt || new Date().toLocaleDateString('en-GB'),
            details: {
              obtainedMarks: data.obtainedMarks || data.totalScore || 0,
              totalMarks: data.totalMarks || 100,
              percentage: data.percentage || 0,
              grade: data.grade || 'Pass',
              remarks: data.remarks || 'Satisfactory academic performance.'
            }
          });
        }
      });

      // 3. ADMIT CARDS: Scholarship registrations
      sRegSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.cnic && normalizeCnic(data.cnic) === qCnic) ||
                    (data.cleanCnic && normalizeCnic(data.cleanCnic) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.rollNumber && normalizeIdentifier(data.rollNumber) === qId) ||
                    (data.trackingId && normalizeIdentifier(data.trackingId) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'ADMIT_CARDS',
            type: 'Scholarship Admission Roll Slip',
            title: data.testTitle || 'Merit Scholarship Diagnostic Test 2026',
            subtitle: 'Official Candidate Entrance Ticket',
            recipientName: data.studentName || data.fullName || 'Candidate',
            fatherName: data.fatherName,
            cnic: data.cnic,
            identifier: data.rollNumber || data.trackingId || d.id,
            status: 'VERIFIED',
            details: {
              testDate: data.testDate || '2026-10-25',
              testTime: data.testTime || '10:00 AM PKT',
              venue: data.testVenue || data.venue || 'ISS Main Campus, Charsadda Campus',
              appliedCourse: data.courseTitle || data.programAppliedFor || 'National Scholarship Wing'
            }
          });
        }
      });

      // 4. ADMIT CARDS: Institutional admit cards
      cardsSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.cnic && normalizeCnic(data.cnic) === qCnic) ||
                    (data.studentCnic && normalizeCnic(data.studentCnic) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.rollNo && normalizeIdentifier(data.rollNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'ADMIT_CARDS',
            type: 'Institutional Examination Admit Card',
            title: data.examTitle || 'Midterm Assessment Slip',
            subtitle: 'Roll Number Slips & Clearance Slip',
            recipientName: data.studentName || 'Candidate',
            fatherName: data.fatherName,
            cnic: data.cnic,
            identifier: data.rollNo || data.studentId || d.id,
            status: data.eligibilityStatus === 'ADMIN_WAIVED' ? 'VERIFIED' : 
                    (data.eligibilityStatus === 'ELIGIBLE' ? 'ACTIVE' : 'BLOCKED_PENDING'),
            details: {
              program: data.programName || 'Cadet prep',
              attendance: data.attendancePercentage || 0,
              feeBalance: data.feeBalance || 0,
              eligibility: data.eligibilityStatus || 'ELIGIBLE',
              waiverReason: data.waiverReason || '',
              batch: data.batchName || 'Batch 2026'
            }
          });
        }
      });

      // 5. ID CARDS
      idCardsSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.cnic && normalizeCnic(data.cnic) === qCnic) ||
                    (data.cnicNumber && normalizeCnic(data.cnicNumber) === qCnic) ||
                    (data.bformNumber && normalizeCnic(data.bformNumber) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.rollNo && normalizeIdentifier(data.rollNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'ID_CARDS',
            type: 'Official Student Identity Profile',
            title: 'Student Identity Card',
            subtitle: 'Official Enrolled Student Profile',
            recipientName: data.studentName || data.fullName || 'Student Name',
            fatherName: data.fatherName || data.parentName || 'Guardian',
            cnic: data.cnic,
            identifier: data.rollNo || data.studentId || d.id,
            status: data.isRevoked ? 'REVOKED' : data.isActive ? 'ACTIVE' : 'EXPIRED',
            issuedAt: data.issuedDate || new Date().toLocaleDateString('en-GB'),
            details: {
              program: data.program || 'Regular Coaching',
              batch: data.batch || 'Batch 2026-27',
              bloodGroup: data.bloodGroup || 'O+ / Unknown',
              dob: data.dob || 'N/A',
              validUntil: data.validUntil || 'Active Session',
              revokedReason: data.revokedReason || ''
            }
          });
        }
      });

      // 6. CERTIFICATES
      certsSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = (data.cnic && normalizeCnic(data.cnic) === qCnic) ||
                    (data.studentCnic && normalizeCnic(data.studentCnic) === qCnic);
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.certificateNumber && normalizeIdentifier(data.certificateNumber) === qId) ||
                    (data.rollNo && normalizeIdentifier(data.rollNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (data.registrationNo && normalizeIdentifier(data.registrationNo) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          const certObj: Certificate = {
            id: d.id,
            studentId: data.studentId || '',
            studentName: data.studentName || '',
            rollNo: data.rollNo || '',
            certificateType: data.certificateType || '',
            title: data.title || '',
            description: data.description || '',
            program: data.program || '',
            courseTitle: data.courseTitle || '',
            session: data.session || '',
            cnic: data.cnic || '',
            studentCnic: data.studentCnic || '',
            guardianCnic: data.guardianCnic || '',
            signedBy: data.signedBy || '',
            signatureBase64: data.signatureBase64 || '',
            sealBase64: data.sealBase64 || '',
            registrationNo: data.registrationNo || '',
            logoBase64: data.logoBase64 || '',
            issuedBy: data.issuedBy || '',
            issuedAt: data.issuedAt,
            certificateNumber: data.certificateNumber || '',
            qrCodeData: data.qrCodeData || '',
            isRevoked: data.isRevoked || false,
            revokedReason: data.revokedReason || ''
          };

          tempRecords.push({
            category: 'CERTIFICATES',
            type: 'Official Graduating / Merit Certificate',
            title: data.title || 'Certificate of Academic Excellence',
            subtitle: `${data.certificateType || 'Merit'} Registry Certificate`,
            recipientName: data.studentName || 'Recipient',
            identifier: data.certificateNumber || data.rollNo || d.id,
            status: data.isRevoked ? 'REVOKED' : 'VERIFIED',
            issuedAt: data.issuedAt?.toDate ? data.issuedAt.toDate().toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB'),
            details: {
              description: data.description || 'Awarded for exceptional academic results.',
              issuedBy: data.issuedBy || 'Director of Examinations',
              rollNo: data.rollNo || 'N/A',
              originalCert: certObj
            }
          });
        }
      });

      // 7. EVENT PASSES
      passesSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = data.cnic && normalizeCnic(data.cnic) === qCnic;
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.passNo && normalizeIdentifier(data.passNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'EVENT_PASSES',
            type: 'Official Event Entry Pass',
            title: data.eventTitle || 'Campus Event Entry Pass',
            subtitle: 'Security Entrance Verification Card',
            recipientName: data.studentName || 'Registered Student',
            fatherName: data.fatherName,
            cnic: data.cnic,
            identifier: data.passNo || d.id,
            status: data.checkedIn ? 'EXPIRED' : (data.status === 'approved' ? 'ACTIVE' : 'BLOCKED_PENDING'),
            details: {
              eventDate: data.eventDate || '2026-10-30',
              eventTime: data.eventTime || '10:00 AM',
              venue: data.venue || 'ISS Auditorium',
              studentId: data.studentId || 'N/A',
              checkedIn: data.checkedIn || false,
              checkedInAt: data.checkedInAt || '',
              checkedInBy: data.checkedInBy || ''
            }
          });
        }
      });

      // 8. INVOICES
      invSnap.docs.forEach(d => {
        const data = d.data();
        let matched = false;
        if (isCnicSearch) {
          const qCnic = normalizeCnic(cleanQuery);
          matched = data.cnic && normalizeCnic(data.cnic) === qCnic;
        } else {
          const qId = normalizeIdentifier(cleanQuery);
          matched = (data.invoiceNumber && normalizeIdentifier(data.invoiceNumber) === qId) ||
                    (data.studentRollNo && normalizeIdentifier(data.studentRollNo) === qId) ||
                    (data.studentId && normalizeIdentifier(data.studentId) === qId) ||
                    (d.id && normalizeIdentifier(d.id) === qId);
        }

        if (matched) {
          tempRecords.push({
            category: 'INVOICES',
            type: 'Official Fee Receipt & Voucher Ledger',
            title: `Fee Invoice Receipt: ${data.invoiceNumber || 'INV-2026'}`,
            subtitle: 'Accounts Department Receipt Verification',
            recipientName: data.studentName || 'Student Name',
            identifier: data.invoiceNumber || d.id,
            status: data.status || 'UNPAID',
            issuedAt: data.issuedDate || new Date().toLocaleDateString('en-GB'),
            details: {
              studentRollNo: data.studentRollNo || 'N/A',
              courseTitle: data.courseTitle || 'Academic Program',
              totalAmount: data.totalAmount || 0,
              amountPaid: data.amountPaid || 0,
              balance: data.balance || 0,
              dueDate: data.dueDate || 'N/A',
              updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toLocaleDateString('en-GB') : 'N/A'
            }
          });
        }
      });

      setVerifiedRecords(tempRecords);

      // Auto-set the tab and prefill verifiedRecord with first matched record category
      const targetCat = forcedCategory || (tempRecords.length > 0 ? tempRecords[0].category : activeCategory);
      setActiveCategory(targetCat);
      const matchedRec = tempRecords.find(r => r.category === targetCat) || tempRecords[0] || null;
      setVerifiedRecord(matchedRec);

    } catch (err) {
      console.error('Universal Verification Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartScanner = async () => {
    setScanError(null);
    setIsScanning(true);

    setTimeout(async () => {
      try {
        const html5Qrcode = new Html5Qrcode(scannerId);
        html5QrcodeRef.current = html5Qrcode;

        await html5Qrcode.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 }
          },
          (text) => {
            handleScannedText(text);
          },
          () => {}
        );
      } catch (err: any) {
        console.error('QR start fail:', err);
        const isNotAllowed = err.name === 'NotAllowedError' || err.message?.includes('Permission denied') || err.message?.includes('userMedia') || err.message?.includes('NotAllowedError');
        if (isNotAllowed) {
          setScanError('IFRAME_PERMISSION_DENIED');
        } else {
          setScanError('Could not start camera scanner. Ensure camera permissions are granted.');
        }
        setIsScanning(false);
      }
    }, 100);
  };

  const handleStopScanner = async () => {
    if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
      try {
        await html5QrcodeRef.current.stop();
        html5QrcodeRef.current = null;
      } catch (err) {
        console.error('Stop scanner error:', err);
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      if (html5QrcodeRef.current && html5QrcodeRef.current.isScanning) {
        html5QrcodeRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const handleScannedText = async (text: string) => {
    await handleStopScanner();
    let queryValue = text.trim();

    try {
      const obj = JSON.parse(text);
      // Support structured JSON payloads
      if (obj.docType === 'INSTITUTIONAL_EVENT_PASS' && obj.passNo) {
        setActiveCategory('EVENT_PASSES');
        queryValue = obj.passNo;
        performVerification(obj.passNo, 'EVENT_PASSES');
        return;
      } else if (obj.docType === 'INSTITUTIONAL_EVENT_PASS' && obj.studentId) {
        setActiveCategory('EVENT_PASSES');
        queryValue = obj.studentId;
        performVerification(obj.studentId, 'EVENT_PASSES');
        return;
      } else if (obj.docType === 'INSTITUTIONAL_EXAM_ADMIT_CARD' && obj.rollNo) {
        setActiveCategory('ADMIT_CARDS');
        queryValue = obj.rollNo;
        performVerification(obj.rollNo, 'ADMIT_CARDS');
        return;
      } else if (obj.rollNo) {
        queryValue = obj.rollNo;
      } else if (obj.studentId) {
        queryValue = obj.studentId;
      } else if (obj.certificateNumber) {
        setActiveCategory('CERTIFICATES');
        queryValue = obj.certificateNumber;
        performVerification(obj.certificateNumber, 'CERTIFICATES');
        return;
      }
    } catch {
      // Raw string fallback check
      if (text.includes('/verify/')) {
        const parts = text.split('/verify/');
        queryValue = parts[parts.length - 1];
      }
    }

    setSearchQuery(queryValue);
    performVerification(queryValue);
  };

  // Simulation Triggers for Sandbox Testers
  const triggerSimulation = async (simType: CredentialCategory) => {
    setLoading(true);
    setHasSearched(true);
    setMessage(null);
    setActiveCategory(simType);

    setTimeout(async () => {
      try {
        if (simType === 'RESULTS') {
          // Check results collection
          const snap = await getDocs(collection(db, 'results'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.studentRollNo || first.rollNo || first.studentId, 'RESULTS');
          } else {
            setVerifiedRecord({
              category: 'RESULTS',
              type: 'Scholarship Merit Result',
              title: 'Diagnostic Talent Scholarship Exam 2026',
              subtitle: 'Merit List Result Scorecard',
              recipientName: 'Hamza Ali Bangash',
              fatherName: 'Javed Ali',
              cnic: '17101-7719283-5',
              identifier: 'ISS-2026-103',
              status: 'VERIFIED',
              details: {
                obtainedMarks: 88,
                totalMarks: 100,
                percentage: 88,
                scholarshipAward: '50% Tuition Waiver (Category A)',
                rank: 'Top 5 Merit List'
              }
            });
            setLoading(false);
          }
        } else if (simType === 'ADMIT_CARDS') {
          const snap = await getDocs(collection(db, 'institutional_admit_cards'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.rollNo || first.studentId, 'ADMIT_CARDS');
          } else {
            setVerifiedRecord({
              category: 'ADMIT_CARDS',
              type: 'Institutional Exam Admit Card',
              title: 'Midterm Examination Spring 2026',
              subtitle: 'Candidate Roll Number Admission Slip',
              recipientName: 'Muhammad Usman Khan',
              fatherName: 'Tariq Mehmood',
              cnic: '17101-8392019-3',
              identifier: 'ISS-2026-101',
              status: 'VERIFIED', // via Admin Waiver
              details: {
                program: 'Cadet College Prep Wing',
                attendance: 68,
                feeBalance: 15000,
                eligibility: 'ADMIN_WAIVED',
                waiverReason: 'Director approved special exam clearance under sports exemption.',
                batch: 'Alpha Batch 2026-27'
              }
            });
            setLoading(false);
          }
        } else if (simType === 'ID_CARDS') {
          const snap = await getDocs(collection(db, 'id_cards'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.rollNo || first.studentId, 'ID_CARDS');
          } else {
            setVerifiedRecord({
              category: 'ID_CARDS',
              type: 'Official Student Identity Profile',
              title: 'Student Identity Card',
              subtitle: 'Official Enrolled Student Profile',
              recipientName: 'Shahzaib Ahmed',
              fatherName: 'Ahmed Bilal',
              cnic: '17101-4491023-1',
              identifier: 'ISS-2026-102',
              status: 'ACTIVE',
              details: {
                program: 'Matric Science Coaching',
                batch: 'Morning Session 2026',
                bloodGroup: 'B+ Positive',
                dob: '12/04/2009',
                validUntil: '31/08/2027',
                revokedReason: ''
              }
            });
            setLoading(false);
          }
        } else if (simType === 'CERTIFICATES') {
          const snap = await getDocs(collection(db, 'certificates'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.certificateNumber || first.rollNo, 'CERTIFICATES');
          } else {
            setVerifiedRecord({
              category: 'CERTIFICATES',
              type: 'Official Graduating Certificate',
              title: 'Certificate of Academic Excellence',
              subtitle: 'Central Board Toppers Registry',
              recipientName: 'Zainab Fatima',
              identifier: 'ISS-CERT-2026-0001',
              status: 'VERIFIED',
              issuedAt: '25/08/2026',
              details: {
                description: 'For achieving historic 1st Position in the Board of Intermediate and Secondary Education Charsadda Prep Division with distinction marks.',
                issuedBy: 'Niaz Muhammad (Director of Examinations)',
                rollNo: 'ISS-2026-104'
              }
            });
            setLoading(false);
          }
        } else if (simType === 'EVENT_PASSES') {
          const snap = await getDocs(collection(db, 'event_passes'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.passNo || first.studentId, 'EVENT_PASSES');
          } else {
            setVerifiedRecord({
              category: 'EVENT_PASSES',
              type: 'Official Event Entry Pass',
              title: 'Annual Science & Robotics Exhibition 2026',
              subtitle: 'Security Entrance Verification Card',
              recipientName: 'Muhammad Usman Khan',
              fatherName: 'Tariq Mehmood',
              cnic: '17101-8392019-3',
              identifier: 'PASS-EVT-2026-9081',
              status: 'EXPIRED', // already checked in for test
              details: {
                eventDate: '2026-10-30',
                eventTime: '09:30 AM PKT',
                venue: 'ISS Main Auditorium, Charsadda Campus',
                studentId: 'ISS-2026-101',
                checkedIn: true,
                checkedInAt: '2026-10-30T10:14:18.000Z',
                checkedInBy: 'Official Gatekeeper'
              }
            });
            setLoading(false);
          }
        } else if (simType === 'INVOICES') {
          const snap = await getDocs(collection(db, 'invoices'));
          if (!snap.empty) {
            const first = snap.docs[0].data();
            performVerification(first.invoiceNumber || first.id, 'INVOICES');
          } else {
            setVerifiedRecord({
              category: 'INVOICES',
              type: 'Official Fee Receipt & Voucher Ledger',
              title: 'Fee Invoice Receipt: INV-2026-1002',
              subtitle: 'Accounts Clearance Receipt Verification',
              recipientName: 'Muhammad Usman Khan',
              identifier: 'INV-2026-1002',
              status: 'PARTIALLY_PAID',
              issuedAt: '01/10/2026',
              details: {
                studentRollNo: 'ISS-2026-101',
                courseTitle: 'Cadet College Prep Wing Tuition',
                totalAmount: 45000,
                amountPaid: 30000,
                balance: 15000,
                dueDate: '10/10/2026',
                updatedAt: '03/10/2026'
              }
            });
            setLoading(false);
          }
        }
      } catch (e) {
        setLoading(false);
      }
    }, 100);
  };

  const categoriesList: Array<{ id: CredentialCategory; label: string; icon: any }> = [
    { id: 'RESULTS', label: 'Results & Scores', icon: TrendingUp },
    { id: 'ADMIT_CARDS', label: 'Admit Cards / Slips', icon: Ticket },
    { id: 'ID_CARDS', label: 'Student ID Cards', icon: IdCard },
    { id: 'CERTIFICATES', label: 'Certificates', icon: Award },
    { id: 'EVENT_PASSES', label: 'Event Entry Passes', icon: FileText },
    { id: 'INVOICES', label: 'Fee Invoices', icon: DollarSign }
  ];

  return (
    <div className="space-y-6">
      
      {/* 1. Categorized Tab Selectors */}
      <div className="bg-slate-50 p-2 rounded-2xl border border-slate-200 flex flex-wrap gap-1.5 justify-center">
        {categoriesList.map(cat => {
          const IconObj = cat.icon;
          const isActive = activeCategory === cat.id;
          const count = verifiedRecords.filter(r => r.category === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                if (verifiedRecords.length === 0) {
                  setHasSearched(false);
                  setMessage(null);
                }
              }}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[11px] font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                isActive ? 'bg-blue-950 text-white shadow' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <IconObj className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
              <span>{cat.label.toUpperCase()}</span>
              {count > 0 && (
                <span className={`ml-1.5 px-1.5 py-0.5 text-[9px] font-black rounded-full leading-none ${
                  isActive ? 'bg-amber-400 text-slate-900' : 'bg-blue-900 text-white'
                }`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Primary Search Container */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        
        {/* Verification Form Bar */}
        <div className="space-y-4">
          <label className="text-xs font-black uppercase text-slate-500 block tracking-wider">
            Verify {activeCategory.replace('_', ' ')}: Input Reference Code
          </label>
          
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              performVerification(searchQuery);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeCategory === 'RESULTS' ? 'e.g. Enter Roll No, CNIC, or Student ID...' :
                  activeCategory === 'ADMIT_CARDS' ? 'e.g. Enter Roll No or Student ID...' :
                  activeCategory === 'ID_CARDS' ? 'e.g. Enter Roll No, Student ID...' :
                  activeCategory === 'CERTIFICATES' ? 'e.g. Enter ISS-CERT-2026-0001 or Roll No...' :
                  activeCategory === 'EVENT_PASSES' ? 'e.g. Enter PASS-EVT-XXXX or Student ID...' :
                  'e.g. Enter Fee Invoice Code INV-2026-XXXX...'
                }
                className="w-full text-xs sm:text-sm pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition bg-slate-50 font-mono"
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition-all shrink-0 cursor-pointer disabled:opacity-50"
            >
              Verify Record
            </button>
          </form>

          {/* Quick Simulation Row */}
          <div className="pt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
            <span>🛠️ Test Verifications:</span>
            <button onClick={() => triggerSimulation('RESULTS')} className="px-2 py-1 bg-blue-50 text-blue-800 rounded-md hover:bg-blue-100 transition font-bold border border-blue-200">📊 Results</button>
            <button onClick={() => triggerSimulation('ADMIT_CARDS')} className="px-2 py-1 bg-amber-50 text-amber-800 rounded-md hover:bg-amber-100 transition font-bold border border-amber-200">🎟️ Admit Cards</button>
            <button onClick={() => triggerSimulation('ID_CARDS')} className="px-2 py-1 bg-sky-50 text-sky-800 rounded-md hover:bg-sky-100 transition font-bold border border-sky-200">🪪 ID Cards</button>
            <button onClick={() => triggerSimulation('CERTIFICATES')} className="px-2 py-1 bg-violet-50 text-violet-800 rounded-md hover:bg-violet-100 transition font-bold border border-violet-200">📜 Certificates</button>
            <button onClick={() => triggerSimulation('EVENT_PASSES')} className="px-2 py-1 bg-pink-50 text-pink-800 rounded-md hover:bg-pink-100 transition font-bold border border-pink-200">🎫 Passes</button>
            <button onClick={() => triggerSimulation('INVOICES')} className="px-2 py-1 bg-emerald-50 text-emerald-800 rounded-md hover:bg-emerald-100 transition font-bold border border-emerald-200">🧾 Receipts</button>
          </div>
        </div>

        {/* Browser Camera Viewfinder Area */}
        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-900" />
              Scan QR Code via Camera
            </span>

            {isScanning ? (
              <button 
                onClick={handleStopScanner}
                className="inline-flex items-center gap-1 px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[10px] font-bold transition"
              >
                <CameraOff className="w-3.5 h-3.5" /> Stop Camera
              </button>
            ) : (
              <button 
                onClick={handleStartScanner}
                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-[10px] font-bold transition"
              >
                <Camera className="w-3.5 h-3.5" /> Start QR Scanner
              </button>
            )}
          </div>

          <div className="flex flex-col items-center justify-center min-h-[190px] bg-slate-950 rounded-2xl overflow-hidden relative border border-slate-800 p-6">
            {isScanning ? (
              <div className="w-full max-w-[240px] overflow-hidden rounded-xl border border-dashed border-slate-700 relative">
                <div id={scannerId} className="w-full"></div>
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-40 h-44 border-2 border-amber-500 rounded-lg animate-pulse opacity-30"></div>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-2 max-w-xs text-slate-400">
                <QrCode className="w-10 h-10 text-slate-500 mx-auto" />
                <p className="text-[10px]">
                  Position your document's security QR code in front of the camera stream to verify instantly.
                </p>
              </div>
            )}

            {/* Sandbox Iframe Camera Permission denial message */}
            {scanError && (
              <div className="absolute inset-x-4 bottom-4 p-4 bg-slate-900 border border-rose-800 text-rose-200 rounded-xl space-y-2 text-center shadow-lg z-20">
                {scanError === 'IFRAME_PERMISSION_DENIED' ? (
                  <div className="space-y-3">
                    <p className="text-[10px] leading-relaxed font-semibold text-slate-100">
                      🔒 Secure Sandbox Restriction:<br />
                      Browsers block camera access inside nested preview iframes. Click below to open the verification portal directly in a clean tab where standard camera prompts work flawlessly!
                    </p>
                    <a
                      href={window.location.origin + "/verify"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-black rounded-xl shadow-md transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Open Verify Portal
                    </a>
                  </div>
                ) : (
                  <p className="text-[10px] font-semibold">{scanError}</p>
                )}
                <button 
                  onClick={() => setScanError(null)} 
                  className="text-[9px] text-slate-400 hover:text-slate-300 underline font-bold block mx-auto pt-1"
                >
                  Dismiss Warning
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Verification Result Sheets Display */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-md">
          <Loader2 className="w-8 h-8 animate-spin text-blue-900 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-700">Connecting to Central Registry ledger...</p>
        </div>
      ) : hasSearched && (verifiedRecord || verifiedRecords.length > 0) ? (
        <div className="space-y-4">
          {verifiedRecords.length > 1 && (
            <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 text-xs text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-300">
              <span className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                Found {verifiedRecords.length} matched verified records for this search. Switch tabs or click categories to view details:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {categoriesList.map(cat => {
                  const count = verifiedRecords.filter(r => r.category === cat.id).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[10px] transition ${
                        activeCategory === cat.id ? 'bg-blue-950 text-white shadow-xs' : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {cat.label.replace(' & Scores', '').replace(' / Slips', '')} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {verifiedRecord ? (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in duration-300">
          
          {/* Top Verification Header Bar */}
          <div className="p-6 bg-emerald-600 text-white text-center space-y-1 relative">
            <div className="w-12 h-12 bg-white/20 backdrop-blur-xs rounded-full flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-7 h-7 text-white" />
            </div>
            <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-700/60 px-3 py-0.5 rounded-full inline-block">
              Authentic &amp; Verified Record
            </span>
            <h2 className="text-xl font-serif font-black">{verifiedRecord.title}</h2>
            <p className="text-[11px] text-emerald-100">{verifiedRecord.type}</p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            
            {/* 1. RESULTS TYPE */}
            {verifiedRecord.category === 'RESULTS' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                  <TrendingUp className="w-8 h-8 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">Academic Scorecard</span>
                    <h4 className="font-serif font-black text-slate-900 text-sm">{verifiedRecord.title}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">STUDENT FULL NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">ROLL NUMBER</span>
                    <span className="font-bold text-blue-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  {verifiedRecord.cnic && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px] font-bold mb-0.5">CNIC / B-FORM</span>
                      <span className="font-bold font-mono text-slate-800 text-sm">{verifiedRecord.cnic}</span>
                    </div>
                  )}
                  {verifiedRecord.fatherName && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px] font-bold mb-0.5">FATHER NAME</span>
                      <span className="font-bold text-slate-800 text-sm">{verifiedRecord.fatherName}</span>
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-3">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Academic Performance Summary</span>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">TOTAL SCORE</span>
                      <strong className="text-sm font-mono text-slate-800">{verifiedRecord.details.obtainedMarks} / {verifiedRecord.details.totalMarks}</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">PERCENTAGE</span>
                      <strong className="text-sm font-mono text-blue-900">{verifiedRecord.details.percentage}%</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-400 block">GRADE / RANK</span>
                      <strong className="text-sm font-black text-emerald-700">{verifiedRecord.details.grade || verifiedRecord.details.rank || 'Pass'}</strong>
                    </div>
                  </div>

                  {verifiedRecord.details.scholarshipAward && (
                    <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 font-bold">
                      🏆 Assigned Scholarship Benefit: {verifiedRecord.details.scholarshipAward}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. ADMIT CARDS TYPE */}
            {verifiedRecord.category === 'ADMIT_CARDS' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-rose-50 rounded-2xl border border-rose-200">
                  <Ticket className="w-8 h-8 text-rose-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-rose-800 font-bold uppercase tracking-wider block">Candidate Slip Entry</span>
                    <h4 className="font-serif font-black text-slate-900 text-sm">{verifiedRecord.title}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">CANDIDATE FULL NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">OFFICIAL ROLL NO</span>
                    <span className="font-bold text-blue-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  {verifiedRecord.fatherName && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px] font-bold mb-0.5">FATHER NAME</span>
                      <span className="font-bold text-slate-800 text-sm">{verifiedRecord.fatherName}</span>
                    </div>
                  )}
                  {verifiedRecord.cnic && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px] font-bold mb-0.5">CNIC NUMBER</span>
                      <span className="font-bold font-mono text-slate-800 text-sm">{verifiedRecord.cnic}</span>
                    </div>
                  )}
                </div>

                {verifiedRecord.details.testDate ? (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Scholarship Exam Timings &amp; Venue</span>
                    <p className="font-medium text-slate-800">Date: <strong className="text-slate-950">{verifiedRecord.details.testDate}</strong> ({verifiedRecord.details.testTime})</p>
                    <p className="font-medium text-slate-800 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> Venue: {verifiedRecord.details.venue}</p>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2 text-xs">
                    <span className="text-slate-400 block text-[10px] font-bold uppercase">Accounts &amp; Attendance Clearances</span>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-slate-500 block">Attendance:</span>
                        <strong className={verifiedRecord.details.attendance >= 75 ? 'text-emerald-700' : 'text-rose-600'}>
                          {verifiedRecord.details.attendance}% ({verifiedRecord.details.attendance >= 75 ? 'Verified' : 'Below Threshold'})
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Outstanding dues:</span>
                        <strong className={verifiedRecord.details.feeBalance <= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                          {verifiedRecord.details.feeBalance <= 0 ? 'Cleared' : `PKR ${verifiedRecord.details.feeBalance.toLocaleString()}`}
                        </strong>
                      </div>
                    </div>

                    {verifiedRecord.details.eligibility === 'ADMIN_WAIVED' && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 space-y-1">
                        <strong className="block text-[10px] uppercase font-bold text-blue-800">Administrative Waiver Override Active:</strong>
                        <p className="italic text-[11px]">"{verifiedRecord.details.waiverReason || 'Director approved special exam clearance.'}"</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 3. STUDENT ID CARDS TYPE */}
            {verifiedRecord.category === 'ID_CARDS' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-sky-50 rounded-2xl border border-sky-200">
                  <IdCard className="w-8 h-8 text-sky-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-sky-800 font-bold uppercase tracking-wider block">ID Card Details</span>
                    <h4 className="font-serif font-black text-slate-900 text-sm">Active Enrolled Student Profile</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">STUDENT FULL NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">STUDENT ROLL NUMBER</span>
                    <span className="font-bold text-blue-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">ACADEMIC PROGRAM</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.program}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">BLOOD GROUP / DOB</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.bloodGroup} • {verifiedRecord.details.dob}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <span className="text-slate-400 block text-[10px] font-bold mb-1">VALIDITY TIMELINE</span>
                  <p className="font-semibold text-slate-700">Valid Until: <span className="text-emerald-600 font-bold">{verifiedRecord.details.validUntil}</span></p>
                </div>
              </div>
            )}

            {/* 4. ACADEMIC CERTIFICATES TYPE */}
            {verifiedRecord.category === 'CERTIFICATES' && (
              <div className="space-y-4">
                {verifiedRecord.status === 'REVOKED' ? (
                  <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-2xl flex items-start gap-3">
                    <AlertTriangle className="w-6 h-6 text-amber-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-amber-700 tracking-wider">Warning</span>
                      <h4 className="font-extrabold text-xs text-amber-950 mt-0.5">Certificate Revoked / Inactive</h4>
                      <p className="text-[10px] text-amber-800 mt-0.5">
                        This certificate has been formally revoked and is no longer valid.
                        {verifiedRecord.details.originalCert?.revokedReason && (
                          <span className="block mt-1 font-semibold">Reason: {verifiedRecord.details.originalCert.revokedReason}</span>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-200">
                    <Award className="w-8 h-8 text-amber-600 shrink-0" />
                    <div>
                      <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">Award Details</span>
                      <h4 className="font-serif font-black text-slate-900 text-sm">{verifiedRecord.title}</h4>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">RECIPIENT FULL NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">SERIAL CERTIFICATE NO</span>
                    <span className="font-bold text-blue-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">ISSUING OFFICE</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.issuedBy}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">REGISTERED ON</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.issuedAt}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-600">
                  <span className="text-slate-400 block text-[10px] font-bold mb-1">OFFICIAL CITATION NOTE</span>
                  <p className="italic leading-relaxed">"{verifiedRecord.details.description}"</p>
                </div>

                {/* PDF Download Action Button */}
                {verifiedRecord.status !== 'REVOKED' && verifiedRecord.details.originalCert && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={async () => {
                        try {
                          setDownloadingCert(true);
                          await generateCertificatePdf(verifiedRecord.details.originalCert);
                        } catch (err) {
                          console.error('Download certificate error:', err);
                        } finally {
                          setDownloadingCert(false);
                        }
                      }}
                      disabled={downloadingCert}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
                    >
                      {downloadingCert ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                          <span>Generating PDF...</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5 text-amber-400" />
                          <span>Download Certificate PDF</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}


            {/* 5. EVENT ENTRANCE PASSES TYPE */}
            {verifiedRecord.category === 'EVENT_PASSES' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-2xl border border-purple-200">
                  <Ticket className="w-8 h-8 text-purple-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-purple-800 font-bold uppercase tracking-wider block">Event Entry pass details</span>
                    <h4 className="font-serif font-black text-slate-900 text-sm">{verifiedRecord.title}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">REGISTERED VISITOR NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">OFFICIAL PASS NO</span>
                    <span className="font-bold text-purple-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">EVENT TIMING</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.eventDate} ({verifiedRecord.details.eventTime})</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">VENUE</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.venue}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase mb-1.5">Gate Checked-In Status</span>
                  {verifiedRecord.details.checkedIn ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl space-y-1">
                      <strong className="block text-[10px] text-amber-800 uppercase font-black">Gate Entry Completed (Pass Claimed)</strong>
                      <p className="text-[11px]">This ticket was marked checked-in at the entrance hall at <strong>{new Date(verifiedRecord.details.checkedInAt).toLocaleTimeString()}</strong> by {verifiedRecord.details.checkedInBy || 'Security Desk'}.</p>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl space-y-0.5">
                      <strong className="block text-[10px] text-emerald-800 uppercase font-black">Active &amp; Ready for Entry</strong>
                      <p className="text-[11px]">This ticket is verified, approved, and currently waiting first entrance admission.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 6. FEE INVOICES TYPE */}
            {verifiedRecord.category === 'INVOICES' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
                  <DollarSign className="w-8 h-8 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">Invoice Ledger Details</span>
                    <h4 className="font-serif font-black text-slate-900 text-sm">{verifiedRecord.title}</h4>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">STUDENT FULL NAME</span>
                    <span className="font-extrabold text-slate-900 text-sm">{verifiedRecord.recipientName.toUpperCase()}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">INVOICE SERIAL NO</span>
                    <span className="font-bold text-blue-900 font-mono text-sm">{verifiedRecord.identifier}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">STUDENT ROLL NUMBER</span>
                    <span className="font-bold text-slate-800 font-mono text-sm">{verifiedRecord.details.studentRollNo}</span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <span className="text-slate-400 block text-[10px] font-bold mb-0.5">ACCOUNTS ITEM</span>
                    <span className="font-bold text-slate-800 text-sm">{verifiedRecord.details.courseTitle}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-2">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase">Invoice Amount Breakdown</span>
                  <div className="grid grid-cols-3 gap-2 text-center text-slate-700">
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 block">TOTAL VOUCHER</span>
                      <strong className="text-xs font-mono text-slate-800">PKR {verifiedRecord.details.totalAmount.toLocaleString()}</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 block">AMOUNT PAID</span>
                      <strong className="text-xs font-mono text-blue-900">PKR {verifiedRecord.details.amountPaid.toLocaleString()}</strong>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                      <span className="text-[9px] text-slate-400 block">PENDING DUE</span>
                      <strong className="text-xs font-mono text-slate-800">PKR {verifiedRecord.details.balance.toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Voucher Due Date: <strong className="text-slate-700">{verifiedRecord.details.dueDate}</strong></span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                      verifiedRecord.status === 'PAID' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                      verifiedRecord.status === 'PARTIALLY_PAID' ? 'bg-amber-50 text-amber-900 border border-amber-300' :
                      'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}>
                      {verifiedRecord.status}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Signature Seals Footer */}
            <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400 font-medium">
              <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Valid Integrity Check • ISS Secure Registry
              </span>
              <span>Checked on: {new Date().toLocaleDateString('en-GB')}</span>
            </div>

          </div>

        </div>
          ) : (
            <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-xl text-center space-y-4 animate-in fade-in duration-300">
              <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border border-amber-100">
                <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
              </div>

              <div className="space-y-1">
                <span className="inline-block text-[9px] font-black uppercase tracking-widest text-amber-600 bg-amber-50 px-3 py-0.5 rounded-full border border-amber-100">
                  Matches Found In Other Categories
                </span>
                <h2 className="text-xl font-serif font-black text-slate-900 pt-1">
                  Record Exists in Other Tabs
                </h2>
                <p className="text-slate-500 text-xs max-w-sm mx-auto">
                  No registered <strong className="text-slate-800">{activeCategory.toLowerCase().replace('_', ' ')}</strong> matches this query, but matched records exist in other divisions. Click below to view:
                </p>
              </div>

              <div className="flex flex-wrap gap-2 justify-center max-w-md mx-auto pt-2">
                {categoriesList.map(cat => {
                  const count = verifiedRecords.filter(r => r.category === cat.id).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className="px-3 py-2 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 font-bold text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{cat.label} ({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      ) : hasSearched && !verifiedRecord ? (
        
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-red-200 shadow-xl text-center space-y-4 animate-in fade-in duration-300">
          <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto border border-rose-100">
            <XCircle className="w-8 h-8" />
          </div>

          <div className="space-y-1">
            <span className="inline-block text-[9px] font-black uppercase tracking-widest text-rose-600 bg-rose-50 px-3 py-0.5 rounded-full border border-rose-100">
              Record Unverified
            </span>
            <h2 className="text-xl font-serif font-black text-slate-900 pt-1">
              Credential Verification Failed
            </h2>
            <p className="text-slate-500 text-xs max-w-sm mx-auto">
              No official registered {activeCategory.toLowerCase().replace('_', ' ')} record matches the provided reference: <strong className="font-mono text-slate-800">{searchQuery}</strong>.
            </p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 max-w-sm mx-auto text-left space-y-1">
            <strong className="text-slate-700 block">Verification Tips:</strong>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
              <li>Ensure the active pre-selector category is correct.</li>
              <li>Double-check reference character digits and hyphens.</li>
              <li>Ensure you have typed any prefixes correctly.</li>
            </ul>
          </div>

          <button
            onClick={() => {
              setSearchQuery('');
              setHasSearched(false);
              setVerifiedRecord(null);
            }}
            className="px-5 py-2 bg-slate-950 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-md"
          >
            Clear Search
          </button>
        </div>

      ) : (
        
        <div className="bg-slate-50 rounded-3xl p-8 text-center text-slate-400 space-y-2 border-2 border-dashed border-slate-200">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="font-bold text-xs text-slate-600">Secure Audit Network is Ready</h4>
          <p className="text-[10px] text-slate-400 max-w-xs mx-auto leading-relaxed">
            Please choose a category from the tabs above, enter its reference ID, or start the camera scanner to verify instant authenticity.
          </p>
        </div>

      )}

    </div>
  );
}
