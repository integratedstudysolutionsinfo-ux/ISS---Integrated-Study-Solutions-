import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp, 
  collection, 
  getDocs, 
  query, 
  where,
  updateDoc,
  arrayUnion,
  arrayRemove
} from 'firebase/firestore';
import { db, firebaseConfig, auth } from '../../firebase';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { getCoachingPrograms, getAllBatches } from '../../services/programService';
import { CoachingProgram, ProgramBatch } from '../../types';
import imageCompression from 'browser-image-compression';
import { 
  User, 
  GraduationCap, 
  ShieldCheck, 
  KeyRound, 
  Upload, 
  Camera, 
  Trash2, 
  ArrowLeft, 
  Save, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  FileDown
} from 'lucide-react';
import { generateStudentDossierPdf, resolveStudentDossierPhoto } from '../../utils/studentDossierPdfGenerator';
import { createIssStudentRollNumber, isOfficialIssStudentRollNumber, reserveIssStudentRollNumber } from '../../utils/rollNumber';
import { fetchOriginalAdmissionDetails } from '../../services/studentService';

export default function StudentForm() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  // Programs and Batches from Firestore
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Status and Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Section A: Personal Information
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Male');
  const [cnic, setCnic] = useState('');
  const [bloodGroup, setBloodGroup] = useState('A+');
  const [nationality, setNationality] = useState('Pakistani');
  const [domicile, setDomicile] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [sameAddress, setSameAddress] = useState(true);

  // Section B: Academic Information
  const [previousSchool, setPreviousSchool] = useState('');
  const [lastExamPassed, setLastExamPassed] = useState('Matric (Science)');
  const [obtainedMarks, setObtainedMarks] = useState<string>('950');
  const [totalMarks, setTotalMarks] = useState<string>('1100');
  const [passingYear, setPassingYear] = useState('2025');
  const [boardUniversity, setBoardUniversity] = useState('BISE Peshawar');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [originalBatchId, setOriginalBatchId] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [admissionDate, setAdmissionDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [group, setGroup] = useState('');

  // Section C: Guardian & Emergency Contact
  const [guardianName, setGuardianName] = useState('');
  const [relationToStudent, setRelationToStudent] = useState('Father');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianCnic, setGuardianCnic] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Section D: Account Credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [existingUserId, setExistingUserId] = useState('');
  const [studentDocumentId, setStudentDocumentId] = useState('');
  const [originalApplicationId, setOriginalApplicationId] = useState('');
  const [originalApplicationCollection, setOriginalApplicationCollection] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [originalAdmissionFields, setOriginalAdmissionFields] = useState<Record<string, any>>({});
  const [originalAdmissionDocuments, setOriginalAdmissionDocuments] = useState<Record<string, string>>({});
  const [originalApplicationKind, setOriginalApplicationKind] = useState('');

  // Load programs, batches and existing student data
  useEffect(() => {
    async function loadData() {
      try {
        setLoadingInitial(true);
        const [progsData, batchesData] = await Promise.all([
          getCoachingPrograms(undefined, 'all'),
          getAllBatches()
        ]);
        setPrograms(progsData);
        setBatches(batchesData);

        if (progsData.length > 0 && !selectedProgramId) {
          setSelectedProgramId(progsData[0].id);
        }

        if (isEditMode && id) {
          // Fetch student
          let studentData: any = null;
          const directDoc = await getDoc(doc(db, 'students', id));
          if (directDoc.exists()) {
            studentData = { id: directDoc.id, ...directDoc.data() };
          } else {
            const lookups = [
              query(collection(db, 'students'), where('userId', '==', id)),
              query(collection(db, 'students'), where('rollNo', '==', id)),
              query(collection(db, 'students'), where('rollNumber', '==', id)),
              query(collection(db, 'students'), where('studentId', '==', id))
            ];
            for (const lookup of lookups) {
              const snap = await getDocs(lookup);
              if (!snap.empty) {
                studentData = { id: snap.docs[0].id, ...snap.docs[0].data() };
                break;
              }
            }
          }

          if (studentData) {
            setExistingUserId(studentData.userId || studentData.id || id);
            setStudentDocumentId(studentData.id || id);
            setFullName(studentData.fullName || '');
            setFatherName(studentData.fatherName || studentData.parentName || '');
            setMotherName(studentData.motherName || studentData.motherFullName || '');
            setDob(studentData.dob || '');
            setGender(studentData.gender || 'Male');
            setCnic(studentData.cnic || '');
            setBloodGroup(studentData.bloodGroup || 'A+');
            setNationality(studentData.nationality || 'Pakistani');
            setDomicile(studentData.domicile || '');
            setPermanentAddress(studentData.permanentAddress || '');
            setCurrentAddress(studentData.currentAddress || '');
            setSameAddress(studentData.sameAddress !== false);
            setPhotoBase64(studentData.photoBase64 || studentData.profilePhoto || '');
            const originalApplication = await fetchOriginalAdmissionDetails(studentData);
            const applicationFields = studentData.admissionApplicationFields || studentData.applicationFields || originalApplication.admissionApplicationFields || {};
            const applicationDocuments = studentData.applicationDocuments || originalApplication.applicationDocuments || {};
            setOriginalAdmissionFields(applicationFields);
            setOriginalApplicationId(originalApplication.admissionApplicationId || studentData.admissionApplicationId || '');
            setOriginalApplicationCollection(originalApplication.admissionSourceCollection || studentData.admissionSourceCollection || '');
            setOriginalAdmissionDocuments(applicationDocuments);
            if (!studentData.photoBase64 && !studentData.profilePhoto && applicationDocuments.profilePhoto) setPhotoBase64(applicationDocuments.profilePhoto);
            setOriginalApplicationKind(studentData.applicationKind || originalApplication.applicationKind || '');
            const fieldValue = (key: string) => String(applicationFields[key] ?? '');
            setFatherName(studentData.fatherName || fieldValue('fatherName'));
            setMotherName(studentData.motherName || fieldValue('motherName') || fieldValue('motherFullName') || fieldValue('nameOfMother') || fieldValue('mother_name'));
            setDob(studentData.dob || fieldValue('dateOfBirth'));
            setGender(studentData.gender || fieldValue('gender') || 'Male');
            setCnic(studentData.cnic || fieldValue('cnicBFormNumber') || fieldValue('identityNumber'));
            setBloodGroup(studentData.bloodGroup || fieldValue('bloodGroup') || 'A+');
            setNationality(studentData.nationality || fieldValue('nationality') || 'Pakistani');
            setDomicile(studentData.domicile || [fieldValue('domicileDistrict'), fieldValue('domicileProvince')].filter(Boolean).join(', '));
            setPermanentAddress(studentData.permanentAddress || fieldValue('permanentAddress') || fieldValue('residentialAddress'));
            setCurrentAddress(studentData.currentAddress || fieldValue('currentAddress'));
            setPreviousSchool(studentData.previousSchool || fieldValue('lastSchoolName') || fieldValue('lastCurrentSchool'));
            setLastExamPassed(studentData.lastExamPassed || fieldValue('lastClassPassed') || fieldValue('lastExamPassed') || 'Matric (Science)');
            setObtainedMarks(String(studentData.obtainedMarks ?? fieldValue('obtainedMarks')));
            setTotalMarks(String(studentData.totalMarks ?? fieldValue('totalMarks') ?? '1100'));
            setPassingYear(String(studentData.passingYear || fieldValue('lastPassingYear') || ''));
            setBoardUniversity(studentData.boardUniversity || fieldValue('boardUniversity') || fieldValue('schoolBoardName'));
            setGuardianName(studentData.guardianName || fieldValue('guardianName') || fieldValue('fatherName'));
            setGuardianPhone(studentData.guardianPhone || fieldValue('guardianContact') || fieldValue('fatherWhatsApp') || fieldValue('whatsappNumber') || fieldValue('mobileNumber'));
            setGuardianCnic(studentData.guardianCnic || fieldValue('fatherCnic'));
            setEmergencyContactName(studentData.emergencyContactName || fieldValue('emergencyContactPersonName') || fieldValue('emergencyContactName'));
            setEmergencyContactPhone(studentData.emergencyContactPhone || fieldValue('emergencyContactNumber') || fieldValue('emergencyContactPhone'));

            if (studentData.programId) {
              setSelectedProgramId(studentData.programId);
            } else if (studentData.courseIds && studentData.courseIds[0]) {
              setSelectedProgramId(studentData.courseIds[0]);
            }
            // Only retain a batch assignment when its actual batch document exists.
            // Older records may contain the placeholder ID "general", which is not a real batch.
            const savedBatchId = String(studentData.batchId || '').trim();
            const savedBatchExists = batchesData.some(batch => batch.id === savedBatchId);
            setSelectedBatchId(savedBatchExists ? savedBatchId : '');
            setOriginalBatchId(savedBatchExists ? savedBatchId : '');
            setRollNo(isOfficialIssStudentRollNumber(studentData.rollNo || studentData.registrationNumber) ? String(studentData.rollNo || studentData.registrationNumber).toUpperCase() : '');
            setAdmissionDate(studentData.admissionDate || new Date().toISOString().split('T')[0]);
            setGroup(studentData.group || '');

            setRelationToStudent(studentData.relationToStudent || 'Father');
            setEmail(studentData.email || fieldValue('email') || studentData.applicantEmail || '');

          } else {
            setErrorMessage('Student record not found. Checked document ID, account UID, roll number and legacy student ID.');
          }
        } else {
          // New student number is derived from the CNIC/B-Form and admission date once identity details are entered.
          setRollNo('');
          setPassword('issPass123@');
        }
      } catch (err) {
        console.error('Error initializing student form:', err);
        setErrorMessage('Failed to load initial data.');
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, [id, isEditMode]);

  useEffect(() => {
    let active = true;
    setPhotoPreviewUrl('');
    if (!photoBase64) return () => { active = false; };
    if (photoBase64.startsWith('data:image/') || /^https?:\/\//i.test(photoBase64)) {
      setPhotoPreviewUrl(photoBase64);
      return () => { active = false; };
    }
    (async () => {
      try {
        let asset: any = null;
        try { asset = JSON.parse(photoBase64); } catch {}
        const user = auth.currentUser;
        if (!user) return;
        const token = await user.getIdToken();
        const body = originalApplicationId
          ? (originalApplicationCollection === 'applications'
            ? { workspaceApplicationId: originalApplicationId, field: 'profilePhoto' }
            : { applicationId: originalApplicationId, field: 'photoBase64' })
          : { asset };
        const response = await fetch('/api/cloudinary/access', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.url && active) setPhotoPreviewUrl(String(result.url));
      } catch (error) {
        console.warn('Unable to resolve student portrait preview:', error);
      }
    })();
    return () => { active = false; };
  }, [photoBase64, originalApplicationId, originalApplicationCollection]);

  // Sync father name to guardian if blank
  const handleFatherNameChange = (val: string) => {
    setFatherName(val);
    if (!guardianName || guardianName === fatherName) {
      setGuardianName(val);
    }
  };

  // Profile Picture Upload & Compression (strictly under 300KB)
  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check mime type
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (JPEG, PNG, WebP).');
      return;
    }

    setCompressingPhoto(true);
    setPhotoError('');

    try {
      const options = {
        maxSizeMB: 0.28, // strictly under 300KB
        maxWidthOrHeight: 800,
        useWebWorker: true,
        fileType: 'image/jpeg',
      };

      const compressedBlob = await imageCompression(file, options);
      const reader = new FileReader();
      reader.readAsDataURL(compressedBlob);
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        setPhotoBase64(base64Data);
        setCompressingPhoto(false);
      };
      reader.onerror = () => {
        setPhotoError('Failed to read image after compression.');
        setCompressingPhoto(false);
      };
    } catch (err: any) {
      console.error('Compression failed:', err);
      setPhotoError('Failed to compress image. Please choose another picture.');
      setCompressingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoBase64('');
    setPhotoError('');
  };

  // Filter batches for selected program
  const availableBatches = batches.filter(
    b => !selectedProgramId || b.programId === selectedProgramId
  );

  const selectedProgramObj = programs.find(p => p.id === selectedProgramId);
  const selectedBatchObj = batches.find(b => b.id === selectedBatchId);

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);

    try {
      if (!fullName.trim()) throw new Error('Full Name is required.');
      if (!email.trim()) throw new Error('Email is required.');
      const preservedRoll = isOfficialIssStudentRollNumber(rollNo) ? rollNo.toUpperCase() : '';
      const generatedRoll = preservedRoll || createIssStudentRollNumber(cnic, admissionDate);
      if (!generatedRoll) throw new Error('Enter the student CNIC/B-Form number before assigning the ISS Student Number.');
      if (!/^\\d{13}$/.test(String(cnic || '').replace(/\\D/g, ''))) throw new Error('Enter a valid 13-digit CNIC/B-Form number before assigning the ISS Student Number.');

      const enrolledProgramTitle = selectedProgramObj?.title || 'Comprehensive Coaching Program';
      const academicBatchName = selectedBatchObj?.name || 'General Academic Batch';

      const dossierData = {
        fullName: fullName.trim(),
        fatherName: fatherName.trim(),
        motherName: motherName.trim(),
        parentName: fatherName.trim() || guardianName.trim(),
        dob,
        gender,
        cnic: cnic.trim(),
        bloodGroup,
        nationality: nationality.trim() || 'Pakistani',
        domicile: domicile.trim(),
        permanentAddress: permanentAddress.trim(),
        currentAddress: sameAddress ? permanentAddress.trim() : currentAddress.trim(),
        sameAddress,
        photoBase64,
        admissionApplicationId: originalApplicationId,
        admissionSourceCollection: originalApplicationCollection,
        admissionApplicationFields: originalAdmissionFields,
        applicationFields: originalAdmissionFields,
        applicationDocuments: originalAdmissionDocuments,
        applicationKind: originalApplicationKind,

        previousSchool: previousSchool.trim(),
        lastExamPassed,
        obtainedMarks: Number(obtainedMarks) || 0,
        totalMarks: Number(totalMarks) || 1100,
        passingYear,
        boardUniversity: boardUniversity.trim(),
        programId: selectedProgramId,
        enrolledProgram: enrolledProgramTitle,
        batchId: selectedBatchId || '',
        academicBatch: academicBatchName,
        rollNo: generatedRoll,\n        registrationNumber: generatedRoll,
        admissionDate,
        group: group.trim(),

        guardianName: guardianName.trim() || fatherName.trim(),
        relationToStudent,
        guardianPhone: guardianPhone.trim(),
        guardianCnic: guardianCnic.trim(),
        emergencyContactName: emergencyContactName.trim() || guardianName.trim(),
        emergencyContactPhone: emergencyContactPhone.trim() || guardianPhone.trim(),

        // Backward compatibility
        email: email.trim().toLowerCase(),
        phone: guardianPhone.trim(),
        batch: academicBatchName,
        courseTitle: enrolledProgramTitle,
        courseIds: selectedProgramId ? [selectedProgramId] : [],
        role: 'student',
      };

      // Validate the newly selected batch before changing the student record.
      // Legacy records may contain batchId="general" even though no such batch document exists.
      if (selectedBatchId) {
        const selectedBatchSnapshot = await getDoc(doc(db, 'batches', selectedBatchId));
        if (!selectedBatchSnapshot.exists()) {
          throw new Error('The selected batch no longer exists. Refresh the page and choose an available batch.');
        }
      }

      if (isEditMode && id) {
        // Update existing record
        const docId = studentDocumentId || id;
        const accountUid = existingUserId || docId;
        await reserveIssStudentRollNumber(generatedRoll, accountUid, docId);\n        await setDoc(doc(db, 'students', docId), {
          ...dossierData,
          studentId: docId,
          userId: accountUid,
          updatedAt: serverTimestamp()
        }, { merge: true });

        // Keep the student's batch assignment and batch roster synchronized.
        if (originalBatchId && originalBatchId !== selectedBatchId) {
          const previousBatchRef = doc(db, 'batches', originalBatchId);
          const previousBatchSnapshot = await getDoc(previousBatchRef);
          if (previousBatchSnapshot.exists()) {
            await updateDoc(previousBatchRef, {
              enrolledStudentIds: arrayRemove(accountUid),
              updatedAt: serverTimestamp()
            });
          } else {
            // Older student records sometimes refer to a non-existent placeholder batch such as "general".
            // Do not fail an otherwise valid dossier update trying to remove membership from a missing document.
            console.info(`Skipped removal from missing legacy batch: ${originalBatchId}`);
          }
        }
        if (selectedBatchId) {
          // arrayUnion is idempotent and also repairs a missing roster entry on an unchanged assignment.
          await updateDoc(doc(db, 'batches', selectedBatchId), {
            enrolledStudentIds: arrayUnion(accountUid),
            updatedAt: serverTimestamp()
          });
        }

        // Also update users/{docId}
        try {
          await setDoc(doc(db, 'users', accountUid), {
            uid: docId,
            email: email.trim().toLowerCase(),
            displayName: fullName.trim(),
            fullName: fullName.trim(),
            rollNo: generatedRoll,
            registrationNumber: generatedRoll,
            role: 'student',
            updatedAt: serverTimestamp()
          }, { merge: true });
        } catch (uErr) {
          console.warn('Could not sync user profile:', uErr);
        }

        setSuccessMessage(`Dossier for ${fullName} updated successfully!`);
        setTimeout(() => navigate('/admin/students'), 1500);
      } else {
        // Provision New Account via Secondary Auth instance
        if (!password || password.length < 6) {
          throw new Error('Temporary password must be at least 6 characters.');
        }

        // 1. Create secondary app instance to avoid logging out the Admin
        let secondaryApp = getApps().find(app => app.name === 'Secondary');
        if (!secondaryApp) {
          secondaryApp = initializeApp(firebaseConfig, 'Secondary');
        }
        const secondaryAuth = getAuth(secondaryApp);

        // 2. Create the user
        const userCredential = await createUserWithEmailAndPassword(
          secondaryAuth, 
          email.trim().toLowerCase(), 
          password
        );
        const newUid = userCredential.user.uid;

        // 3. Immediately sign out of the secondary app
        await signOut(secondaryAuth);

        await reserveIssStudentRollNumber(generatedRoll, newUid, newUid);\n\n        // 4. Save to users/{newUid}
        await setDoc(doc(db, 'users', newUid), {
          uid: newUid,
          email: email.trim().toLowerCase(),
          role: 'student',
          displayName: fullName.trim(),
          fullName: fullName.trim(),
          rollNo: generatedRoll,
          registrationNumber: generatedRoll,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // 5. Save to students/{newUid} with all form details and userId: newUid
        await setDoc(doc(db, 'students', newUid), {
          ...dossierData,
          studentId: newUid,
          userId: newUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        if (selectedBatchId) {
          await updateDoc(doc(db, 'batches', selectedBatchId), {
            enrolledStudentIds: arrayUnion(newUid),
            updatedAt: serverTimestamp()
          });
        }

        setToast({ type: 'success', text: `Student account "${fullName}" provisioned successfully!` });
        setSuccessMessage(`Student account "${fullName}" (${rollNo}) provisioned successfully!`);
        setTimeout(() => navigate('/admin/students'), 1600);
      }
    } catch (err: any) {
      console.error('Save student error:', err);
      if (err?.code === 'auth/email-already-in-use') {
        const errorText = 'This email is already registered.';
        setToast({ type: 'error', text: errorText });
        setErrorMessage(errorText);
      } else if (err?.code === 'auth/weak-password') {
        const errorText = 'Temporary password must be at least 6 characters.';
        setToast({ type: 'error', text: errorText });
        setErrorMessage(errorText);
      } else {
        const errorText = err?.message || 'Failed to save student dossier. Check your input.';
        setToast({ type: 'error', text: errorText });
        setErrorMessage(errorText);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadDossier = async () => {
    setIsGeneratingPdf(true);
    try {
      await generateStudentDossierPdf({
        studentId: existingUserId || id || 'preview',
        userId: existingUserId || id || 'preview',
        fullName: fullName || 'Candidate Student',
        email,
        rollNo: rollNo || 'ISS-2026-PREVIEW',
        photoBase64,
        admissionApplicationFields: originalAdmissionFields,
        applicationDocuments: originalAdmissionDocuments,
        applicationKind: originalApplicationKind,
        admissionApplicationId: originalApplicationId,
        admissionSourceCollection: originalApplicationCollection,
        fatherName,
        dob,
        gender,
        cnic,
        bloodGroup,
        nationality,
        domicile,
        permanentAddress,
        currentAddress,
        sameAddress,
        previousSchool,
        lastExamPassed,
        obtainedMarks,
        totalMarks,
        passingYear,
        boardUniversity,
        programId: selectedProgramId,
        enrolledProgram: selectedProgramObj?.title || 'Cadet College & Entry Test Preparation',
        batchId: selectedBatchId,
        academicBatch: selectedBatchObj?.name || 'Academic Batch 2026',
        admissionDate,
        guardianName,
        relationToStudent,
        guardianPhone,
        guardianCnic,
        emergencyContactName,
        emergencyContactPhone,
        courseIds: selectedProgramId ? [selectedProgramId] : [],
        courseTitle: selectedProgramObj?.title || 'Academic Coaching',
        batch: selectedBatchObj?.name || 'Academic Batch 2026',
        phone: guardianPhone,
        parentName: fatherName || guardianName
      });
    } catch (err) {
      console.error('PDF error:', err);
      alert('Failed to generate dossier PDF.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="w-9 h-9 text-amber-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading student dossier form...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16 font-['Poppins',sans-serif]">
      {toast && (
        <ToastNotification 
          toast={toast} 
          onClose={() => setToast(null)} 
        />
      )}

      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <Link
            to="/admin/students"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-900 transition-colors uppercase tracking-wider mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Students Roster</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-serif font-black text-slate-900 flex items-center gap-2.5">
            <GraduationCap className="w-7 h-7 text-blue-900" />
            <span>{isEditMode ? 'Edit Student Dossier' : 'Comprehensive Student Dossier Form'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {isEditMode 
              ? 'Update personal, academic history, guardian details, and photo record.' 
              : 'Provision official student admission, credentials, and full academic record.'}
          </p>
        </div>

        {isEditMode && (
          <button
            type="button"
            onClick={handleDownloadDossier}
            disabled={isGeneratingPdf}
            className="inline-flex items-center gap-2 bg-slate-900 hover:bg-blue-950 text-white font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all text-xs cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-auto"
          >
            {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 text-amber-400" />}
            <span>Download Dossier PDF</span>
          </button>
        )}
      </div>

      {/* Notifications */}
      {errorMessage && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-2xl flex items-start gap-3 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-red-800 font-medium leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {successMessage && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-2xl flex items-start gap-3 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-emerald-800 font-bold leading-relaxed">{successMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* =========================================================================
            SECTION A: PERSONAL INFORMATION
        ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-900 font-bold flex items-center justify-center text-sm">
              A
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-serif">Personal Information &amp; Portrait</h2>
              <p className="text-xs text-slate-500">Student identity, contact details, and compressed photograph.</p>
            </div>
          </div>

          {/* Profile Picture Upload Section */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group shrink-0">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden shadow-xs">
                {photoBase64 ? (
                  <img 
                    src={photoBase64} 
                    alt="Student Portrait" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center text-slate-400 gap-1.5 p-2 text-center">
                    <User className="w-10 h-10 text-slate-300" />
                    <span className="text-[10px] font-semibold">No Photo Uploaded</span>
                  </div>
                )}
              </div>

              {photoBase64 && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute -top-2 -right-2 p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md transition-all cursor-pointer"
                  title="Remove Photograph"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="space-y-2 text-center sm:text-left flex-1">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Cadet Profile Picture (High-Res)
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
                Upload from device gallery or take photo with camera. Images are automatically compressed to 
                <span className="font-semibold text-blue-900"> under 300KB </span>
                using client-side compression and stored in Firestore for dossier cards and PDF generation.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 justify-center sm:justify-start">
                <label className="inline-flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-xs cursor-pointer transition-colors">
                  {compressingPhoto ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{compressingPhoto ? 'Compressing...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileChange}
                    disabled={compressingPhoto}
                    className="hidden"
                  />
                </label>

                <label className="inline-flex items-center gap-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs cursor-pointer transition-colors">
                  <Camera className="w-4 h-4" />
                  <span>Take Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="user"
                    onChange={handlePhotoFileChange}
                    disabled={compressingPhoto}
                    className="hidden"
                  />
                </label>
              </div>

              {photoError && (
                <p className="text-xs text-red-600 font-medium pt-1">{photoError}</p>
              )}
            </div>
          </div>

          {/* Form Fields: Personal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Muhammad Hamza"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Father / Guardian Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={fatherName}
                onChange={(e) => handleFatherNameChange(e.target.value)}
                placeholder="e.g. Tariq Mehmood"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Mother Name
              </label>
              <input
                type="text"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                placeholder="Enter mother's full name"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                CNIC / B-Form Number
              </label>
              <input
                type="text"
                value={cnic}
                onChange={(e) => { setCnic(e.target.value); if (!isOfficialIssStudentRollNumber(rollNo)) setRollNo(createIssStudentRollNumber(e.target.value, admissionDate)); }}
                placeholder="e.g. 17301-1234567-1"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Blood Group
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nationality
              </label>
              <input
                type="text"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                placeholder="Pakistani"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Domicile (District / City)
              </label>
              <input
                type="text"
                value={domicile}
                onChange={(e) => setDomicile(e.target.value)}
                placeholder="e.g. Peshawar, Charsadda, Mardan, Swat"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Complete Permanent Address
              </label>
              <textarea
                rows={2}
                value={permanentAddress}
                onChange={(e) => setPermanentAddress(e.target.value)}
                placeholder="House No, Street, Village/Town, Tehsil & District"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div className="sm:col-span-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Current / Postal Address
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-blue-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAddress}
                    onChange={(e) => setSameAddress(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-900 focus:ring-blue-900 cursor-pointer"
                  />
                  <span>Same as Permanent Address</span>
                </label>
              </div>

              {!sameAddress && (
                <textarea
                  rows={2}
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                  placeholder="Current residential or postal address"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900 animate-in fade-in duration-150"
                />
              )}
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION B: ACADEMIC INFORMATION
        ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 font-bold flex items-center justify-center text-sm">
              B
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-serif">Academic History &amp; Program Enrollment</h2>
              <p className="text-xs text-slate-500">Past educational background, entrance program selection, and roll number.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Previous School / College Attended
              </label>
              <input
                type="text"
                value={previousSchool}
                onChange={(e) => setPreviousSchool(e.target.value)}
                placeholder="e.g. Army Public School Peshawar, Cadet College Hasanabdal"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Last Examination Passed
              </label>
              <input
                type="text"
                value={lastExamPassed}
                onChange={(e) => setLastExamPassed(e.target.value)}
                placeholder="e.g. Matric, FSc Part-1, O-Level"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Obtained Marks / Total Marks
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={obtainedMarks}
                  onChange={(e) => setObtainedMarks(e.target.value)}
                  placeholder="Obtained"
                  className="w-1/2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                />
                <span className="text-slate-400 font-bold">/</span>
                <input
                  type="number"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  placeholder="Total"
                  className="w-1/2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Year of Passing
              </label>
              <input
                type="text"
                value={passingYear}
                onChange={(e) => setPassingYear(e.target.value)}
                placeholder="2025"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Board / University
              </label>
              <input
                type="text"
                value={boardUniversity}
                onChange={(e) => setBoardUniversity(e.target.value)}
                placeholder="e.g. BISE Peshawar, FBISE Islamabad, Cambridge"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Group / Section
              </label>
              <input
                type="text"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                placeholder="e.g. Group A, Section 1, Morning"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Enrolled Coaching Program <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={selectedProgramId}
                onChange={(e) => {
                  setSelectedProgramId(e.target.value);
                  setSelectedBatchId('');
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} {p.categoryName ? `(${p.categoryName})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Academic Batch <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              >
                <option value="">-- Select Batch Schedule --</option>
                {availableBatches.length > 0 ? (
                  availableBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.schedule})
                    </option>
                  ))
                ) : (
                  batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.schedule})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Student Registration / Roll Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={rollNo}
                  readOnly
                  placeholder="Generated from CNIC/B-Form (YYISSXXX)"
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-bold text-blue-950 uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Admission Date
              </label>
              <input
                type="date"
                value={admissionDate}
                onChange={(e) => { setAdmissionDate(e.target.value); if (!isOfficialIssStudentRollNumber(rollNo)) setRollNo(createIssStudentRollNumber(cnic, e.target.value)); }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION C: GUARDIAN & EMERGENCY CONTACT
        ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-800 font-bold flex items-center justify-center text-sm">
              C
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-serif">Guardian &amp; Emergency Contacts</h2>
              <p className="text-xs text-slate-500">Official parents/guardians and urgent notification contacts.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Guardian Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="e.g. Tariq Mehmood"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Relation to Student
              </label>
              <select
                value={relationToStudent}
                onChange={(e) => setRelationToStudent(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Brother">Brother</option>
                <option value="Uncle">Uncle</option>
                <option value="Guardian">Legal Guardian</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Guardian Phone Number (WhatsApp) <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="+92 300 1234567"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Guardian CNIC Number
              </label>
              <input
                type="text"
                value={guardianCnic}
                onChange={(e) => setGuardianCnic(e.target.value)}
                placeholder="17301-7654321-1"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Emergency Contact Name
              </label>
              <input
                type="text"
                value={emergencyContactName}
                onChange={(e) => setEmergencyContactName(e.target.value)}
                placeholder="Alternate Contact Person"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Emergency Contact Phone
              </label>
              <input
                type="tel"
                value={emergencyContactPhone}
                onChange={(e) => setEmergencyContactPhone(e.target.value)}
                placeholder="+92 312 9876543"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION D: ACCOUNT CREDENTIALS
        ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="w-8 h-8 rounded-xl bg-purple-50 text-purple-900 font-bold flex items-center justify-center text-sm">
              D
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-serif">Account Credentials &amp; Portal Login</h2>
              <p className="text-xs text-slate-500">
                Authentication details used by the student to access the Cadet &amp; Academic Portal.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Official Student Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student.name@iss.edu.pk or gmail"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-medium text-slate-900"
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                The student will use this email address to log in to the Student Portal.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                {isEditMode ? 'Reset Temporary Password (Optional)' : 'Temporary Password'} <span className="text-red-500">{isEditMode ? '' : '*'}</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required={!isEditMode}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isEditMode ? 'Leave blank to preserve current password' : 'e.g. issPass123@'}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-900 focus:bg-white font-mono font-medium text-slate-900"
                />
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                Provisioned using a separate Firebase Auth instance without disconnecting current Admin session.
              </span>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-900 font-bold flex items-center justify-center text-sm">E</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-serif">Original Admission Application</h2>
              <p className="text-xs text-slate-500">Original submitted answers and document checklist. These source responses are preserved separately from the editable student profile.</p>
            </div>
          </div>
          {Object.keys(originalAdmissionFields).length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(originalAdmissionFields).filter(([key,value]) => !['profilePhoto','photoBase64'].includes(key) && value !== '' && value !== null && value !== undefined).map(([key,value]) => (
                <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{key.replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase())}</p>
                  <p className="mt-1 text-sm font-medium text-slate-800 whitespace-pre-wrap break-words">{Array.isArray(value) ? value.join(' • ') : typeof value === 'object' ? JSON.stringify(value) : String(value)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">No linked original application responses were found for this student. Existing student profile information remains editable above.</p>
          )}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Submitted Documents</h3>
            {Object.keys(originalAdmissionDocuments).filter(key => originalAdmissionDocuments[key]).length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.keys(originalAdmissionDocuments).filter(key => originalAdmissionDocuments[key]).map(key => (
                  <span key={key} className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-900">{key.replace(/([A-Z])/g,' $1')}</span>
                ))}
              </div>
            ) : <p className="mt-2 text-xs text-slate-500">No uploaded documents are linked to this application.</p>}
          </div>
        </section>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <Link
            to="/admin/students"
            className="w-full sm:w-auto text-center px-6 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 transition-colors text-sm cursor-pointer"
          >
            Cancel &amp; Return
          </Link>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {isEditMode && (
              <button
                type="button"
                onClick={handleDownloadDossier}
                disabled={isGeneratingPdf}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-5 py-3 rounded-xl text-sm transition-all cursor-pointer"
              >
                {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 text-blue-900" />}
                <span>Dossier PDF</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting || compressingPhoto}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-950 to-blue-900 hover:from-blue-900 hover:to-blue-800 text-white font-bold px-7 py-3 rounded-xl shadow-md hover:shadow-lg transition-all text-sm cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Saving Dossier...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-amber-400" />
                  <span>{isEditMode ? 'Update Student Record' : 'Save & Provision Account'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
