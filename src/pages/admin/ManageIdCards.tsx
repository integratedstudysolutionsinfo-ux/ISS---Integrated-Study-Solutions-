import React, { useEffect, useState, useMemo } from 'react';
import { 
  CreditCard, 
  Search, 
  Download, 
  Eye, 
  CheckCircle2, 
  AlertTriangle,
  AlertCircle, 
  Loader2, 
  RefreshCw, 
  Check, 
  X, 
  Plus, 
  Edit3, 
  Trash2, 
  ShieldAlert, 
  ShieldCheck, 
  Printer, 
  RotateCcw,
  FileText,
  User,
  Upload,
  Calendar,
  Phone,
  Droplet,
  Layers,
  Sparkles,
  Palette
} from 'lucide-react';
import { StudentProfile } from '../../services/studentService';
import { adminFetchStudents } from '../../services/adminService';
import { StudentIdCard } from '../../types';
import { 
  getAllIdCards, 
  getAllIdCardsList, 
  saveIdCard, 
  createIdCard, 
  updateIdCard, 
  revokeIdCard, 
  reinstateIdCard, 
  deleteIdCard 
} from '../../services/idCardService';
import { 
  generateSingleIdCardPdf, 
  generateBulkIdCardsPdf, 
  IdCardTheme, 
  ID_CARD_THEMES, 
  ThemeConfig, 
  buildCustomThemeConfig, 
  getThemeConfig 
} from '../../utils/idCardPdfGenerator';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

const PALETTE_PRESETS = [
  {
    name: 'Navy & Amber Gold',
    headerBgHex: '#0F172A',
    accentHex: '#F59E0B',
    bodyBgHex: '#F8FAFC',
    labelHex: '#475569',
    valueHex: '#0F172A',
    badgeLabel: 'NAVY & GOLD PREP WING'
  },
  {
    name: 'Deep Crimson & Platinum',
    headerBgHex: '#4C0519',
    accentHex: '#E2E8F0',
    bodyBgHex: '#FFF1F2',
    labelHex: '#881337',
    valueHex: '#1E293B',
    badgeLabel: 'CRIMSON HONORS ACADEMY'
  },
  {
    name: 'Emerald & Bronze',
    headerBgHex: '#064E3B',
    accentHex: '#D97706',
    bodyBgHex: '#ECFDF5',
    labelHex: '#047857',
    valueHex: '#064E3B',
    badgeLabel: 'EMERALD CADET WING'
  },
  {
    name: 'Imperial Purple & Soft Gold',
    headerBgHex: '#3B0764',
    accentHex: '#FBBF24',
    bodyBgHex: '#FAF5FF',
    labelHex: '#6B21A8',
    valueHex: '#1E1B4B',
    badgeLabel: 'IMPERIAL ENTRANCE WING'
  },
  {
    name: 'Ocean Teal & Silver',
    headerBgHex: '#0F4C5C',
    accentHex: '#38BDF8',
    bodyBgHex: '#F0FDFA',
    labelHex: '#134E4A',
    valueHex: '#0F172A',
    badgeLabel: 'INTERNATIONAL LANGUAGES WING'
  },
  {
    name: 'Onyx Black & Scarlet',
    headerBgHex: '#18181B',
    accentHex: '#EF4444',
    bodyBgHex: '#FAFAFA',
    labelHex: '#52525B',
    valueHex: '#09090B',
    badgeLabel: 'EXECUTIVE ADMISSIONS WING'
  }
];

export default function ManageIdCards() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [idCardsMap, setIdCardsMap] = useState<Record<string, StudentIdCard>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'revoked' | 'unissued'>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectedTheme, setSelectedTheme] = useState<IdCardTheme>('cadet_college');
  
  // Custom Theme State
  const [customTheme, setCustomTheme] = useState(() => {
    if (typeof localStorage !== 'undefined') {
      try {
        const saved = localStorage.getItem('iss_custom_id_card_theme');
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return {
      name: '🎨 Custom Admin Theme',
      category: 'Customized Institutional Color Theme',
      headerBgHex: '#0F172A',
      accentHex: '#F59E0B',
      bodyBgHex: '#F8FAFC',
      labelHex: '#475569',
      valueHex: '#0F172A',
      badgeLabel: 'OFFICIAL STUDENT ID CARD'
    };
  });

  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  const activeThemeConfig: ThemeConfig = useMemo(() => {
    if (selectedTheme === 'custom') {
      return buildCustomThemeConfig(customTheme);
    }
    return ID_CARD_THEMES[selectedTheme as Exclude<IdCardTheme, 'custom'>] || ID_CARD_THEMES.cadet_college;
  }, [selectedTheme, customTheme]);

  const handleSaveCustomTheme = (updated: typeof customTheme) => {
    setCustomTheme(updated);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('iss_custom_id_card_theme', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    setSelectedTheme('custom');
    setIsCustomizerOpen(false);
    setToast({ type: 'success', text: 'Customized color theme saved and activated!' });
  };
  
  // Generating / Loading states
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [bulkGenerating, setBulkGenerating] = useState(false);
  const [previewCard, setPreviewCard] = useState<StudentIdCard | null>(null);
  const [previewFace, setPreviewFace] = useState<'front' | 'back' | 'both'>('front');
  const [hoverFlipEnabled, setHoverFlipEnabled] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Issue / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Revocation Modal State
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [revokingCard, setRevokingCard] = useState<StudentIdCard | null>(null);
  const [revokeReason, setRevokeReason] = useState('Administrative Revocation');
  const [isRevoking, setIsRevoking] = useState(false);

  // Form Fields (All Plain Text)
  const [formFields, setFormFields] = useState({
    studentId: '',
    studentName: '',
    fatherName: '',
    rollNo: '',
    program: '',
    group: 'Pre-Cadet Alpha',
    address: 'Charsadda, KPK',
    serialNo: 'ISS-SN-2026-0001',
    batch: 'General',
    session: '2026-2027',
    dob: '',
    bloodGroup: '',
    allergies: 'None',
    cnic: '',
    guardianName: '',
    guardianPhone: '',
    issuedDate: 'JAN 2026',
    validUntil: 'DEC 2027',
    photoBase64: '',
    isActive: true,
    isRevoked: false,
    revokedReason: ''
  });

  const generateNextSerialNo = (cardsMap: Record<string, StudentIdCard>): string => {
    let maxNum = 0;
    Object.values(cardsMap).forEach(c => {
      if (c.serialNo) {
        const match = c.serialNo.match(/(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      }
    });
    const nextSeq = String(maxNum + 1).padStart(4, '0');
    return `ISS-SN-${new Date().getFullYear()}-${nextSeq}`;
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [studentsList, cardsMap] = await Promise.all([
        adminFetchStudents(),
        getAllIdCards()
      ]);
      setStudents(studentsList);
      setIdCardsMap(cardsMap);
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to load students or ID card records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const constructDefaultCardFromStudent = (student: StudentProfile): StudentIdCard => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
    const studentIdentifier = student.id || student.studentId || `STU-${Date.now()}`;
    const roll = student.rollNo || 'ISS-2026-000';
    const autoSerial = (student as any).serialNo || generateNextSerialNo(idCardsMap);
    return {
      studentId: studentIdentifier,
      studentName: student.fullName || 'Student Name',
      fatherName: student.fatherName || student.parentName || student.guardianName || 'Parent / Guardian',
      rollNo: roll,
      program: student.enrolledProgram || student.courseTitle || 'Cadet Wing & Academic Excellence',
      group: student.group || (student as any).section || 'Pre-Cadet Alpha',
      address: student.currentAddress || student.permanentAddress || 'Charsadda, KPK',
      serialNo: autoSerial,
      batch: student.academicBatch || student.batch || 'General',
      session: student.academicBatch || student.batch || '2026-2027',
      dob: student.dob || '2008-01-01',
      bloodGroup: student.bloodGroup || 'O+',
      allergies: (student as any).allergies || (student as any).medicalNotes || 'None',
      cnic: student.cnic || 'N/A',
      guardianName: student.guardianName || student.parentName || student.fatherName || 'Parent / Guardian',
      guardianPhone: student.guardianPhone || student.emergencyContactPhone || student.phone || '0300-0000000',
      photoBase64: student.photoBase64 || '',
      qrCodeData: `${origin}/verify/${roll}?sn=${autoSerial}`,
      issuedDate: student.admissionDate || 'JAN 2026',
      validUntil: 'DEC 2027',
      isActive: true,
      isRevoked: false
    };
  };

  const handleOpenCreateModal = () => {
    setModalMode('create');
    setEditingCardId(null);
    setFormFields({
      studentId: `STU-${Math.floor(1000 + Math.random() * 9000)}`,
      studentName: '',
      fatherName: '',
      rollNo: `ISS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      program: 'Cadet College Entry Prep (Senior Wing)',
      group: 'Pre-Cadet Alpha',
      address: 'Charsadda, KPK',
      serialNo: generateNextSerialNo(idCardsMap),
      batch: 'General',
      session: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
      dob: '2008-05-15',
      bloodGroup: 'B+',
      allergies: 'None',
      cnic: '',
      guardianName: '',
      guardianPhone: '',
      issuedDate: `JAN ${new Date().getFullYear()}`,
      validUntil: `DEC ${new Date().getFullYear() + 1}`,
      photoBase64: '',
      isActive: true,
      isRevoked: false,
      revokedReason: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (card: StudentIdCard) => {
    setModalMode('edit');
    setEditingCardId(card.id || card.studentId || card.rollNo);
    setFormFields({
      studentId: card.studentId || '',
      studentName: card.studentName || '',
      fatherName: card.fatherName || card.guardianName || '',
      rollNo: card.rollNo || '',
      program: card.program || '',
      group: card.group || (card as any).section || 'Pre-Cadet Alpha',
      address: card.address || (card as any).studentAddress || (card as any).currentAddress || 'Charsadda, KPK',
      serialNo: card.serialNo || generateNextSerialNo(idCardsMap),
      batch: card.batch || 'General',
      session: card.session || card.batch || '2026-2027',
      dob: card.dob || '',
      bloodGroup: card.bloodGroup || '',
      allergies: card.allergies || 'None',
      cnic: card.cnic || '',
      guardianName: card.guardianName || '',
      guardianPhone: card.guardianPhone || '',
      issuedDate: card.issuedDate || 'JAN 2026',
      validUntil: card.validUntil || 'DEC 2027',
      photoBase64: card.photoBase64 || '',
      isActive: card.isActive !== undefined ? card.isActive : true,
      isRevoked: Boolean(card.isRevoked),
      revokedReason: card.revokedReason || ''
    });
    setIsModalOpen(true);
  };

  const handleAutofillFromStudent = (studentId: string) => {
    const student = students.find(s => (s.id || s.studentId) === studentId);
    if (!student) return;
    const defaultData = constructDefaultCardFromStudent(student);
    setFormFields({
      studentId: student.id || student.studentId || '',
      studentName: student.fullName || defaultData.studentName,
      fatherName: student.fatherName || student.parentName || student.guardianName || defaultData.fatherName || '',
      rollNo: student.rollNo || defaultData.rollNo,
      program: student.enrolledProgram || student.courseTitle || defaultData.program,
      group: student.group || (student as any).section || defaultData.group || 'Pre-Cadet Alpha',
      address: student.currentAddress || student.permanentAddress || defaultData.address || 'Charsadda, KPK',
      serialNo: defaultData.serialNo || generateNextSerialNo(idCardsMap),
      batch: student.academicBatch || student.batch || defaultData.batch,
      session: student.academicBatch || student.batch || defaultData.session || '2026-2027',
      dob: student.dob || defaultData.dob,
      bloodGroup: student.bloodGroup || defaultData.bloodGroup,
      allergies: (student as any).allergies || (student as any).medicalNotes || defaultData.allergies || 'None',
      cnic: student.cnic || defaultData.cnic,
      guardianName: student.guardianName || student.parentName || student.fatherName || defaultData.guardianName,
      guardianPhone: student.guardianPhone || student.emergencyContactPhone || student.phone || defaultData.guardianPhone,
      issuedDate: defaultData.issuedDate || 'JAN 2026',
      validUntil: defaultData.validUntil,
      photoBase64: student.photoBase64 || '',
      isActive: true,
      isRevoked: false,
      revokedReason: ''
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormFields(prev => ({ ...prev, photoBase64: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFields.studentName.trim() || !formFields.rollNo.trim()) {
      setToast({ type: 'error', text: 'Student Name and Roll Number are required.' });
      return;
    }

    try {
      setIsSaving(true);
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://iss.edu.pk';
      const cleanRoll = formFields.rollNo.trim();
      const targetCardId = editingCardId || formFields.studentId.trim() || cleanRoll;
      const cleanSerial = formFields.serialNo.trim() || generateNextSerialNo(idCardsMap);

      const cardData: StudentIdCard = {
        id: targetCardId,
        studentId: formFields.studentId.trim() || targetCardId,
        studentName: formFields.studentName.trim(),
        fatherName: formFields.fatherName.trim(),
        rollNo: cleanRoll,
        program: formFields.program.trim(),
        group: formFields.group.trim(),
        address: formFields.address.trim(),
        serialNo: cleanSerial,
        batch: formFields.batch.trim() || 'General',
        session: formFields.session.trim() || '2026-2027',
        dob: formFields.dob.trim(),
        bloodGroup: formFields.bloodGroup.trim(),
        allergies: formFields.allergies.trim() || 'None',
        cnic: formFields.cnic.trim(),
        guardianName: formFields.guardianName.trim(),
        guardianPhone: formFields.guardianPhone.trim(),
        issuedDate: formFields.issuedDate.trim(),
        validUntil: formFields.validUntil.trim(),
        photoBase64: formFields.photoBase64,
        qrCodeData: `${origin}/verify/${cleanRoll}?sn=${cleanSerial}`,
        isActive: formFields.isActive,
        isRevoked: formFields.isRevoked,
        revokedReason: formFields.isRevoked ? formFields.revokedReason.trim() : ''
      };

      await saveIdCard(targetCardId, cardData);

      setIdCardsMap(prev => ({
        ...prev,
        [targetCardId]: cardData,
        [cleanRoll]: cardData,
        [formFields.studentId.trim()]: cardData
      }));

      setToast({ 
        type: 'success', 
        text: modalMode === 'create' 
          ? `Successfully issued Smart ID Card for ${formFields.studentName}` 
          : `Updated ID Card for ${formFields.studentName}` 
      });

      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to save ID Card record.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenRevokeModal = (card: StudentIdCard) => {
    setRevokingCard(card);
    setRevokeReason(card.revokedReason || 'Administrative Revocation');
    setIsRevokeModalOpen(true);
  };

  const handleConfirmRevoke = async () => {
    if (!revokingCard) return;
    const cardId = revokingCard.id || revokingCard.studentId || revokingCard.rollNo;
    try {
      setIsRevoking(true);
      await revokeIdCard(cardId, revokeReason.trim() || 'Administrative Revocation');
      
      const updatedCard = {
        ...revokingCard,
        isActive: false,
        isRevoked: true,
        revokedReason: revokeReason.trim() || 'Administrative Revocation'
      };

      setIdCardsMap(prev => ({ ...prev, [cardId]: updatedCard }));
      setToast({ type: 'success', text: `Revoked ID Card for ${revokingCard.studentName}` });
      setIsRevokeModalOpen(false);
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to revoke ID card.' });
    } finally {
      setIsRevoking(false);
    }
  };

  const handleReinstate = async (card: StudentIdCard) => {
    const cardId = card.id || card.studentId || card.rollNo;
    try {
      await reinstateIdCard(cardId);
      const updatedCard = {
        ...card,
        isActive: true,
        isRevoked: false,
        revokedReason: ''
      };
      setIdCardsMap(prev => ({ ...prev, [cardId]: updatedCard }));
      setToast({ type: 'success', text: `Reinstated ID Card for ${card.studentName} (Active)` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to reinstate ID card.' });
    }
  };

  const handleDelete = async (card: StudentIdCard) => {
    if (!window.confirm(`Are you sure you want to permanently delete the ID card record for ${card.studentName}?`)) {
      return;
    }
    const cardId = card.id || card.studentId || card.rollNo;
    try {
      await deleteIdCard(cardId);
      setIdCardsMap(prev => {
        const next = { ...prev };
        delete next[cardId];
        delete next[card.rollNo];
        delete next[card.studentId];
        return next;
      });
      setToast({ type: 'success', text: `Deleted ID Card record for ${card.studentName}` });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to delete ID card record.' });
    }
  };

  const handleGenerateSingle = async (cardOrStudent: StudentIdCard | StudentProfile) => {
    const sId = (cardOrStudent as any).id || (cardOrStudent as any).studentId || (cardOrStudent as any).rollNo;
    try {
      setGeneratingId(sId);
      let cardData: StudentIdCard;
      if ('guardianPhone' in cardOrStudent) {
        cardData = cardOrStudent as StudentIdCard;
      } else {
        cardData = idCardsMap[sId] || constructDefaultCardFromStudent(cardOrStudent as StudentProfile);
        await saveIdCard(sId, cardData);
      }

      await generateSingleIdCardPdf(cardData, activeThemeConfig);
      setIdCardsMap(prev => ({ ...prev, [sId]: cardData }));
      setToast({ type: 'success', text: `ID Card generated & downloaded (${activeThemeConfig.name}) for ${cardData.studentName}` });
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to generate ID card PDF.' });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleBulkGenerate = async () => {
    if (selectedStudentIds.length === 0) {
      setToast({ type: 'error', text: 'Please select at least one student for bulk generation.' });
      return;
    }

    try {
      setBulkGenerating(true);
      const cardsToGenerate: StudentIdCard[] = [];

      let currentMax = 0;
      Object.values(idCardsMap).forEach(c => {
        if (c.serialNo) {
          const match = c.serialNo.match(/(\d+)$/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > currentMax) currentMax = num;
          }
        }
      });

      for (const sId of selectedStudentIds) {
        let existingCard = idCardsMap[sId];
        if (!existingCard) {
          const student = students.find(s => (s.id || s.studentId) === sId);
          if (student) {
            existingCard = constructDefaultCardFromStudent(student);
          }
        }

        if (existingCard) {
          if (!existingCard.serialNo) {
            currentMax += 1;
            const seqStr = String(currentMax).padStart(4, '0');
            existingCard = {
              ...existingCard,
              serialNo: `ISS-SN-${new Date().getFullYear()}-${seqStr}`
            };
            await saveIdCard(sId, existingCard);
          }
          cardsToGenerate.push(existingCard);
        }
      }

      await generateBulkIdCardsPdf(cardsToGenerate, activeThemeConfig);
      setToast({ 
        type: 'success', 
        text: `Generated printable 8-per-page A4 PDF (${activeThemeConfig.name}) with sequential serial tracking for ${cardsToGenerate.length} students!` 
      });
      await loadData();
    } catch (err) {
      console.error(err);
      setToast({ type: 'error', text: 'Failed to generate bulk ID cards.' });
    } finally {
      setBulkGenerating(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedStudentIds.length === filteredList.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredList.map(item => item.id));
    }
  };

  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Build a consolidated list combining registered students and standalone issued cards
  const allCardRecordsList: StudentIdCard[] = Object.values(idCardsMap).reduce((acc: StudentIdCard[], card) => {
    if (!acc.some(c => c.rollNo === card.rollNo || (c.id && c.id === card.id))) {
      acc.push(card);
    }
    return acc;
  }, []);

  // Filter list
  const filteredList = students.map(st => {
    const sId = st.id || st.studentId;
    const existingCard = idCardsMap[sId] || idCardsMap[st.rollNo || ''];
    return {
      isFromRoster: true,
      studentProfile: st,
      card: existingCard || constructDefaultCardFromStudent(st),
      hasCard: Boolean(existingCard),
      id: sId
    };
  }).concat(
    allCardRecordsList
      .filter(card => !students.some(st => (st.id || st.studentId) === card.studentId || st.rollNo === card.rollNo))
      .map(standaloneCard => ({
        isFromRoster: false,
        studentProfile: null as any,
        card: standaloneCard,
        hasCard: true,
        id: standaloneCard.id || standaloneCard.rollNo
      }))
  ).filter(item => {
    const s = search.toLowerCase();
    const nameMatch = (item.card.studentName || '').toLowerCase().includes(s);
    const rollMatch = (item.card.rollNo || '').toLowerCase().includes(s);
    const progMatch = (item.card.program || '').toLowerCase().includes(s);
    const cnicMatch = (item.card.cnic || '').toLowerCase().includes(s);

    if (!nameMatch && !rollMatch && !progMatch && !cnicMatch) return false;

    if (statusFilter === 'active') return item.hasCard && item.card.isActive && !item.card.isRevoked;
    if (statusFilter === 'revoked') return item.hasCard && Boolean(item.card.isRevoked);
    if (statusFilter === 'unissued') return !item.hasCard;
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-1">
            <CreditCard className="w-3.5 h-3.5 text-amber-600" />
            <span>Official Student Credentials</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-slate-900">
            Student Smart ID Card Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Issue, edit, revoke, and print high-resolution biometric Smart ID cards. All fields editable in plain text for administrators.
          </p>
        </div>

        {/* Action Buttons & Theme Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Theme Selector Dropdown & Customize Button */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-2xs">
            <Palette className="w-4 h-4 text-amber-600 ml-1 shrink-0" />
            <span className="text-xs font-bold text-slate-700 hidden sm:inline">Theme:</span>
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1">
              <div 
                className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" 
                style={{ backgroundColor: activeThemeConfig.headerBgHex || '#1B3A2F' }}
                title={activeThemeConfig.category}
              />
              <select
                value={selectedTheme}
                onChange={(e) => setSelectedTheme(e.target.value as IdCardTheme)}
                className="bg-transparent text-slate-900 text-xs font-bold focus:outline-none cursor-pointer"
              >
                {Object.values(ID_CARD_THEMES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.category})
                  </option>
                ))}
                <option value="custom">🎨 Custom Color Theme ({customTheme.name || 'Custom'})</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setIsCustomizerOpen(true)}
              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition-all shadow-2xs inline-flex items-center gap-1 cursor-pointer"
              title="Design Custom Palette"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Refresh ID Cards"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-slate-950" />
            <span>+ Issue New ID Card</span>
          </button>

          <button
            onClick={handleBulkGenerate}
            disabled={bulkGenerating || selectedStudentIds.length === 0}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {bulkGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4 text-amber-400" />}
            <span>Print Bulk A4 ({selectedStudentIds.length})</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 w-full max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, roll number, program, CNIC..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-amber-500 outline-none shadow-2xs"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold self-stretch md:self-auto overflow-x-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({filteredList.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'active' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-emerald-700'
            }`}
          >
            Active &amp; Issued
          </button>
          <button
            onClick={() => setStatusFilter('revoked')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'revoked' ? 'bg-white text-rose-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-rose-700'
            }`}
          >
            Revoked
          </button>
          <button
            onClick={() => setStatusFilter('unissued')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              statusFilter === 'unissued' ? 'bg-white text-slate-800 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending Issue
          </button>
        </div>
      </div>

      {/* ID Cards Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500 mx-auto mb-2" />
            <span className="text-xs text-slate-500">Loading student ID cards...</span>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-sm">No student ID cards found matching filter criteria.</p>
            <button
              onClick={handleOpenCreateModal}
              className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Issue First ID Card</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3.5 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedStudentIds.length > 0 && selectedStudentIds.length === filteredList.length}
                      onChange={handleSelectAll}
                      className="rounded text-amber-600 focus:ring-amber-400"
                    />
                  </th>
                  <th className="py-3.5 px-4">Student &amp; Guardian</th>
                  <th className="py-3.5 px-4">Roll Number</th>
                  <th className="py-3.5 px-4">Program &amp; Batch</th>
                  <th className="py-3.5 px-4">Card Validity</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredList.map((item) => {
                  const { card, hasCard, id } = item;
                  const isSelected = selectedStudentIds.includes(id);
                  const isRevoked = Boolean(card.isRevoked);

                  return (
                    <tr 
                      key={id} 
                      className={`hover:bg-slate-50/80 transition-colors ${isSelected ? 'bg-amber-50/30' : ''} ${isRevoked ? 'bg-red-50/20' : ''}`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectStudent(id)}
                          className="rounded text-amber-600 focus:ring-amber-400"
                        />
                      </td>

                      {/* Photo & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            {card.photoBase64 ? (
                              <img
                                src={card.photoBase64}
                                alt={card.studentName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center font-bold font-serif text-slate-700 bg-sky-50 text-sky-700">
                                {card.studentName?.charAt(0) || 'S'}
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{card.studentName}</div>
                            <div className="text-[11px] text-slate-400">
                              {card.guardianName ? `Guardian: ${card.guardianName}` : (card.cnic || 'CNIC: N/A')}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Roll No */}
                      <td className="py-3.5 px-4 font-mono font-bold text-sky-700">
                        {card.rollNo || 'Pending'}
                      </td>

                      {/* Program */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{card.program || 'Cadet Wing'}</div>
                        <div className="text-[11px] text-slate-400">Batch: {card.batch || '2026'}</div>
                      </td>

                      {/* Validity */}
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-600">
                        {card.validUntil || 'DEC 2027'}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {isRevoked ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold rounded-full">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Revoked</span>
                          </span>
                        ) : hasCard ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">
                            <span>Pending Issue</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Preview Button */}
                          <button
                            type="button"
                            onClick={() => setPreviewCard(card)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors cursor-pointer"
                            title="Preview ID Card"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(card)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Edit / Update ID Card (Plain Text)"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          {/* Revoke / Reinstate Toggle */}
                          {isRevoked ? (
                            <button
                              type="button"
                              onClick={() => handleReinstate(card)}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1"
                              title="Reinstate ID Card to Active Status"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Reinstate</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenRevokeModal(card)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Revoke / Deactivate ID Card"
                            >
                              <ShieldAlert className="w-4 h-4" />
                            </button>
                          )}

                          {/* Download / Generate Single PDF */}
                          <button
                            type="button"
                            disabled={generatingId === id}
                            onClick={() => handleGenerateSingle(card)}
                            className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition-colors shadow-2xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Download Printable ID Card PDF"
                          >
                            {generatingId === id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">PDF</span>
                          </button>

                          {/* Delete Card Record */}
                          <button
                            type="button"
                            onClick={() => handleDelete(card)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete ID Card Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ISSUE / EDIT ID CARD MODAL (ALL PLAIN TEXT INPUTS) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 my-8 animate-in zoom-in-95 duration-150">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                  {modalMode === 'create' ? 'Issue New Credential' : 'Update Credential'}
                </span>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  {modalMode === 'create' ? 'Issue Student Smart ID Card' : `Update ID Card: ${formFields.studentName}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All fields are editable plain text for complete administrative flexibility.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Autofill Helper for Roster Students */}
            {modalMode === 'create' && students.length > 0 && (
              <div className="mb-6 p-4 bg-amber-50/60 border border-amber-200/80 rounded-2xl">
                <label className="block text-xs font-bold text-amber-900 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Autofill from Enrolled Student Roster (Optional)</span>
                </label>
                <select
                  onChange={(e) => handleAutofillFromStudent(e.target.value)}
                  defaultValue=""
                  className="w-full bg-white border border-amber-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-amber-400"
                >
                  <option value="">-- Choose enrolled student to autofill or type freely below --</option>
                  {students.map(s => (
                    <option key={s.id || s.studentId} value={s.id || s.studentId}>
                      {s.fullName} ({s.rollNo || 'No Roll'}) - {s.enrolledProgram || 'General'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Student Full Name (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formFields.studentName}
                    onChange={(e) => setFormFields({ ...formFields, studentName: e.target.value })}
                    placeholder="e.g., Muhammad Ali Khan"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Roll Number (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Roll Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formFields.rollNo}
                    onChange={(e) => setFormFields({ ...formFields, rollNo: e.target.value })}
                    placeholder="e.g., ISS-2026-105"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-sky-700 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Card Serial Number (Sequential Batch Tracking) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">
                      Card Serial Number (Sequential)
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormFields({ ...formFields, serialNo: generateNextSerialNo(idCardsMap) })}
                      className="text-[10px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded cursor-pointer"
                    >
                      ⚡ Auto-Next Sequence
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formFields.serialNo}
                    onChange={(e) => setFormFields({ ...formFields, serialNo: e.target.value })}
                    placeholder="e.g., ISS-SN-2026-0001"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Father Name (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Father Name (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.fatherName}
                    onChange={(e) => setFormFields({ ...formFields, fatherName: e.target.value })}
                    placeholder="e.g., Shahid Gul"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Enrolled Program / Department (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Program / Wing / Department
                  </label>
                  <input
                    type="text"
                    value={formFields.program}
                    onChange={(e) => setFormFields({ ...formFields, program: e.target.value })}
                    placeholder="e.g., Cadet College Entry Prep (Pre-Cadet)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Academic Group (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Academic Group / Section
                  </label>
                  <input
                    type="text"
                    value={formFields.group}
                    onChange={(e) => setFormFields({ ...formFields, group: e.target.value })}
                    placeholder="e.g., Pre-Cadet Alpha or Medical"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Residential Address (Plain Text) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Permanent / Residential Address
                  </label>
                  <input
                    type="text"
                    value={formFields.address}
                    onChange={(e) => setFormFields({ ...formFields, address: e.target.value })}
                    placeholder="e.g., House #12, St #4, Main Bazar, Charsadda, KPK"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Issued Date (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Issued Date (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.issuedDate}
                    onChange={(e) => setFormFields({ ...formFields, issuedDate: e.target.value })}
                    placeholder="e.g., JAN 2026"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Blood Group (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Blood Group (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.bloodGroup}
                    onChange={(e) => setFormFields({ ...formFields, bloodGroup: e.target.value })}
                    placeholder="e.g., O+, B+, A-, AB+"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Allergies / Medical Notes (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Allergies / Medical Notes (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.allergies}
                    onChange={(e) => setFormFields({ ...formFields, allergies: e.target.value })}
                    placeholder="e.g., None or Dust / Penicillin Allergy"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Date of Birth (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date of Birth (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.dob}
                    onChange={(e) => setFormFields({ ...formFields, dob: e.target.value })}
                    placeholder="e.g., 2008-04-15"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* CNIC / B-Form (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student CNIC / B-Form (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.cnic}
                    onChange={(e) => setFormFields({ ...formFields, cnic: e.target.value })}
                    placeholder="e.g., 37405-1234567-1"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Valid Until (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Card Validity / Expiry (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.validUntil}
                    onChange={(e) => setFormFields({ ...formFields, validUntil: e.target.value })}
                    placeholder="e.g., DEC 2027 or Graduation"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Guardian Name (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Guardian / Father Name (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.guardianName}
                    onChange={(e) => setFormFields({ ...formFields, guardianName: e.target.value })}
                    placeholder="e.g., Tariq Mahmood Khan"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Guardian Phone (Plain Text) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Guardian Emergency Phone (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.guardianPhone}
                    onChange={(e) => setFormFields({ ...formFields, guardianPhone: e.target.value })}
                    placeholder="e.g., 0300-1234567"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Student ID / Internal Reference (Plain Text) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student System ID / Reference (Plain Text)
                  </label>
                  <input
                    type="text"
                    value={formFields.studentId}
                    onChange={(e) => setFormFields({ ...formFields, studentId: e.target.value })}
                    placeholder="e.g., STU-1049"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono text-slate-600 focus:bg-white focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                {/* Photo Upload & Preview */}
                <div className="sm:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-16 h-20 rounded-xl bg-slate-200 border border-slate-300 overflow-hidden flex items-center justify-center shrink-0">
                    {formFields.photoBase64 ? (
                      <img src={formFields.photoBase64} alt="Student Preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>

                  <div className="flex-1 space-y-1 text-center sm:text-left">
                    <span className="block text-xs font-bold text-slate-800">Student ID Photo (Optional)</span>
                    <p className="text-[11px] text-slate-500">Upload portrait photo for PVC printed card. (Concealed on public verification for privacy).</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <label className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer shadow-2xs inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-amber-600" />
                        <span>Upload Photo File</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {formFields.photoBase64 && (
                        <button
                          type="button"
                          onClick={() => setFormFields(prev => ({ ...prev, photoBase64: '' }))}
                          className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          Remove Photo
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Revocation Status in Edit Mode */}
                {modalMode === 'edit' && (
                  <div className="sm:col-span-2 p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="block text-xs font-bold text-slate-800">ID Card Revocation State</span>
                        <span className="text-[11px] text-slate-500">Deactivate card verification if student departed or card was reported lost.</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formFields.isRevoked}
                          onChange={(e) => setFormFields({ ...formFields, isRevoked: e.target.checked, isActive: !e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-rose-600"></div>
                      </label>
                    </div>

                    {formFields.isRevoked && (
                      <div>
                        <label className="block text-xs font-bold text-rose-700 mb-1">
                          Revocation Reason (Plain Text Notice)
                        </label>
                        <input
                          type="text"
                          value={formFields.revokedReason}
                          onChange={(e) => setFormFields({ ...formFields, revokedReason: e.target.value })}
                          placeholder="e.g., Replacement Card Issued / Student Graduated"
                          className="w-full px-3.5 py-2 bg-rose-50/60 border border-rose-200 rounded-xl text-xs font-medium text-rose-900 outline-none focus:ring-2 focus:ring-rose-400"
                        />
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{modalMode === 'create' ? 'Save & Issue ID Card' : 'Update ID Card Record'}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* REVOKE REASON MODAL */}
      {isRevokeModalOpen && revokingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-rose-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Revoke Credential
              </span>
              <h3 className="font-serif font-bold text-xl text-slate-900 mt-0.5">
                Revoke {revokingCard.studentName}'s ID Card
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Revoking this Smart ID Card will immediately flag it as <strong className="text-rose-600">Revoked / Inactive</strong> on the central verification portal.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Revocation (Plain Text)
              </label>
              <input
                type="text"
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g., Lost Card Replacement, Completed Term, Disciplinary Action"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:ring-2 focus:ring-rose-500 outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsRevokeModalOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRevoking}
                onClick={handleConfirmRevoke}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isRevoking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                <span>Confirm Revocation</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal (Front & Back Interactive Simulation & Print) */}
      {previewCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto id-card-print-modal-wrapper">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 animate-in zoom-in-95 duration-150 id-card-print-modal-card">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Smart ID Card Preview &amp; Print
                </span>
                <h3 className="font-serif font-bold text-xl text-slate-900">
                  {previewCard.studentName}
                </h3>
              </div>
              <button
                onClick={() => {
                  setPreviewCard(null);
                  setPreviewFace('front');
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Switch between Front, Back, or Both (Print Sheet) & Theme Selector */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100 p-1.5 rounded-xl no-print">
              <div className="flex items-center gap-1 flex-1">
                <button
                  type="button"
                  onClick={() => setPreviewFace('front')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewFace === 'front' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Front Face
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFace('back')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewFace === 'back' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Back Face
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFace('both')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewFace === 'both' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Both Faces (Print Layout)
                </button>
              </div>

              {/* Theme Selector inside Modal */}
              <div className="flex items-center gap-2 px-2.5 py-1 bg-white rounded-lg border border-slate-200">
                <Palette className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <div 
                  className="w-3 h-3 rounded-full border border-slate-300 shrink-0" 
                  style={{ backgroundColor: activeThemeConfig.headerBgHex || '#1B3A2F' }}
                />
                <span className="text-[11px] font-bold text-slate-600">Theme:</span>
                <select
                  value={selectedTheme}
                  onChange={(e) => setSelectedTheme(e.target.value as IdCardTheme)}
                  className="bg-transparent text-slate-900 text-xs font-bold focus:outline-none cursor-pointer"
                >
                  {Object.values(ID_CARD_THEMES).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                  <option value="custom">🎨 Custom Color Theme ({customTheme.name || 'Custom'})</option>
                </select>
                <button
                  type="button"
                  onClick={() => setIsCustomizerOpen(true)}
                  className="px-2 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded font-bold text-[10px] transition-colors cursor-pointer"
                >
                  Palette
                </button>
              </div>
            </div>

            {/* Interactive 3D Flip Card Container */}
            {previewFace !== 'both' ? (
              <div className="flex flex-col items-center gap-3">
                {/* 3D Flip Stage */}
                <div
                  onClick={() => setPreviewFace(prev => (prev === 'front' ? 'back' : 'front'))}
                  className={`card-flip-stage ${hoverFlipEnabled ? 'flip-hover' : ''} cursor-pointer select-none w-full max-w-sm mx-auto group`}
                  title="Click or hover to flip card"
                >
                  <div className={`card-flip-inner ${previewFace === 'back' ? 'is-flipped' : ''}`}>
                    {/* FRONT FACE */}
                    {(() => {
                      const theme = activeThemeConfig;
                      return (
                        <div 
                          className="card-face-front id-card-physical-frame w-full rounded-2xl border-2 overflow-hidden shadow-lg p-5 space-y-3 relative text-left transition-all"
                          style={{ backgroundColor: theme.bodyBgHex, borderColor: theme.accentHex }}
                        >
                          {/* Centered Background Watermark */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <img
                              src="https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png"
                              alt="ISS Logo Watermark"
                              className="w-32 h-32 object-contain opacity-[0.18] select-none"
                            />
                          </div>

                          {/* Header Band */}
                          <div 
                            className="text-white p-2.5 -mx-5 -mt-5 rounded-t-xl flex items-center justify-between border-b-2 relative z-10"
                            style={{ backgroundColor: theme.headerBgHex, borderBottomColor: theme.accentHex }}
                          >
                            <div className="flex-1 pr-2 min-w-0">
                              <span className="font-serif font-bold text-xs block truncate">INTEGRATED STUDY SOLUTIONS</span>
                              <span className="text-[9px] font-bold tracking-wider block truncate" style={{ color: theme.accentHex }}>
                                {theme.badgeLabel}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[9px] font-mono font-bold bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/20 whitespace-nowrap">
                                SN: {(previewCard.serialNo || 'ISS-SN-2026-0001').replace(/^ISS-SN-/, '')}
                              </span>
                              <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${previewCard.isRevoked ? 'bg-rose-500 text-white' : 'bg-white/20 text-white'}`}>
                                {previewCard.isRevoked ? 'REVOKED' : 'OFFICIAL'}
                              </span>
                            </div>
                          </div>

                          {/* Top Section: Left Picture & Right Details */}
                          <div className="flex items-start gap-3 pt-1 relative z-10">
                            <div 
                              className="w-18 h-22 rounded-lg bg-white border-2 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs"
                              style={{ borderColor: theme.accentHex }}
                            >
                              {previewCard.photoBase64 ? (
                                <img src={previewCard.photoBase64} alt={previewCard.studentName} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center font-bold text-slate-400 text-[10px]">
                                  <User className="w-6 h-6 mb-1" />
                                  <span>PHOTO</span>
                                </div>
                              )}
                            </div>

                            <div className="flex-1 space-y-1 text-xs">
                              <div>
                                <div className="font-bold text-sm leading-tight uppercase font-serif" style={{ color: theme.headerBgHex }}>
                                  {previewCard.studentName}
                                </div>
                                <div className="text-[10px] font-mono mt-0.5" style={{ color: theme.labelHex }}>
                                  Ref: {previewCard.studentId || previewCard.rollNo}
                                </div>
                              </div>

                              <div 
                                className="inline-block border font-mono font-bold text-xs px-2.5 py-0.5 rounded-md"
                                style={{ backgroundColor: '#ffffff', borderColor: theme.accentHex, color: theme.headerBgHex }}
                              >
                                ROLL: {previewCard.rollNo}
                              </div>

                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="font-bold uppercase" style={{ color: theme.labelHex }}>F/NAME:</span>
                                <span className="font-semibold" style={{ color: theme.valueHex }}>{previewCard.fatherName || previewCard.guardianName || 'Parent / Guardian'}</span>
                              </div>

                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="font-bold uppercase" style={{ color: theme.labelHex }}>DOB:</span>
                                <span className="font-semibold" style={{ color: theme.valueHex }}>{previewCard.dob || 'N/A'}</span>
                              </div>

                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="font-bold uppercase" style={{ color: theme.labelHex }}>BG:</span>
                                <span className="font-bold font-mono" style={{ color: theme.headerBgHex }}>{previewCard.bloodGroup || 'O+'}</span>
                              </div>

                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="font-bold uppercase" style={{ color: theme.labelHex }}>ALLERGIES:</span>
                                <span className="font-semibold text-rose-700" style={{ color: theme.valueHex }}>{previewCard.allergies || 'None'}</span>
                              </div>

                              <div className="flex items-center gap-1 text-[11px]">
                                <span className="font-bold uppercase" style={{ color: theme.labelHex }}>CNIC:</span>
                                <span className="font-mono" style={{ color: theme.valueHex }}>{previewCard.cnic || 'N/A'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Bottom Section: Program, Group, Valid Thru, Issued, and Address */}
                          <div className="pt-2 border-t space-y-1 text-xs relative z-10" style={{ borderColor: theme.accentHex }}>
                            {/* Grid Row 1: PROGRAM & GROUP */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="flex items-baseline gap-1">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>PROGRAM:</span>
                                <span className="font-semibold truncate text-[11px]" style={{ color: theme.valueHex }}>{previewCard.program}</span>
                              </div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>GROUP:</span>
                                <span className="font-semibold truncate text-[11px]" style={{ color: theme.valueHex }}>{previewCard.group || 'N/A'}</span>
                              </div>
                            </div>

                            {/* Grid Row 2: ISSUED & VALID THRU */}
                            <div className="grid grid-cols-2 gap-2">
                              <div className="flex items-baseline gap-1">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>ISSUED:</span>
                                <span className="font-semibold text-[11px]" style={{ color: theme.valueHex }}>{previewCard.issuedDate || 'JAN 2026'}</span>
                              </div>
                              <div className="flex items-baseline gap-1">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>VALID THRU:</span>
                                <span className="font-bold font-mono text-[11px]" style={{ color: theme.headerBgHex }}>{previewCard.validUntil || 'DEC 2027'}</span>
                              </div>
                            </div>

                            {/* Row 3: Dynamic Multi-Line ADDRESS */}
                            <div className="flex items-start gap-1 pt-0.5 leading-tight">
                              <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>ADDRESS:</span>
                              <span className="font-semibold text-[10px] break-words flex-1" style={{ color: theme.valueHex }}>
                                {previewCard.address || (previewCard as any).studentAddress || (previewCard as any).currentAddress || 'Charsadda, KPK'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* BACK FACE */}
                    {(() => {
                      const theme = activeThemeConfig;
                      return (
                        <div 
                          className="card-face-back id-card-physical-frame w-full rounded-2xl border-2 overflow-hidden shadow-lg p-5 space-y-3 relative text-left transition-all"
                          style={{ backgroundColor: theme.bodyBgHex, borderColor: theme.accentHex }}
                        >
                          {/* Centered Background Watermark */}
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <img
                              src="https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png"
                              alt="ISS Logo Watermark"
                              className="w-32 h-32 object-contain opacity-[0.18] select-none"
                            />
                          </div>

                          {/* Header Band */}
                          <div 
                            className="text-white p-2.5 -mx-5 -mt-5 rounded-t-xl flex items-center justify-between border-b-2 relative z-10"
                            style={{ backgroundColor: theme.headerBgHex, borderBottomColor: theme.accentHex }}
                          >
                            <span className="font-serif font-bold text-xs">EMERGENCY &amp; VERIFICATION DETAILS</span>
                            <span className="text-[10px] font-bold uppercase" style={{ color: theme.accentHex }}>BACK FACE</span>
                          </div>

                          <div className="flex items-start justify-between gap-4 pt-1 relative z-10">
                            {/* Left Column: Contacts & Identity */}
                            <div className="flex-1 space-y-1.5 text-xs max-w-[280px]">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>GUARDIAN:</span>
                                <span className="font-bold truncate" style={{ color: theme.valueHex }}>{previewCard.guardianName || 'Parent / Guardian'}</span>
                              </div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>EMERGENCY PHONE:</span>
                                <span className="font-semibold font-mono" style={{ color: theme.valueHex }}>{previewCard.guardianPhone || 'N/A'}</span>
                              </div>
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-[10px] font-bold uppercase shrink-0" style={{ color: theme.labelHex }}>CNIC / B-FORM:</span>
                                <span className="font-mono" style={{ color: theme.valueHex }}>{previewCard.cnic || 'N/A'}</span>
                              </div>

                              <div className="pt-1.5 border-t text-[10px] space-y-0.5" style={{ borderColor: theme.accentHex }}>
                                <div className="font-bold" style={{ color: theme.headerBgHex }}>INTEGRATED STUDY SOLUTIONS</div>
                                <div className="truncate" style={{ color: theme.labelHex }}>Phone: +92 300 5020980</div>
                                <div className="truncate" style={{ color: theme.labelHex }}>Campus: Yousaf Plaza, Mardan Road Charsadda</div>
                              </div>
                            </div>

                            {/* Right Column: QR Code on Back Face */}
                            <div className="flex flex-col items-center shrink-0">
                              <div 
                                className="w-13 h-13 bg-white border-2 rounded-lg p-1 flex items-center justify-center shadow-2xs"
                                style={{ borderColor: theme.accentHex }}
                              >
                                <div className="w-full h-full rounded-md flex items-center justify-center text-white text-[8px] font-mono text-center p-0.5" style={{ backgroundColor: theme.headerBgHex }}>
                                  [QR CODE]
                                </div>
                              </div>
                              <span 
                                className="text-[7px] font-normal uppercase mt-1 px-1.5 py-[1px] rounded border tracking-tight"
                                style={{ backgroundColor: '#ffffff', borderColor: theme.accentHex, color: theme.headerBgHex }}
                              >
                                SCAN TO VERIFY
                              </span>
                            </div>
                          </div>

                          {/* Instructions Disclaimer */}
                          <div 
                            className="p-2.5 border rounded-xl text-[10px] italic space-y-0.5"
                            style={{ backgroundColor: '#ffffff', borderColor: theme.accentHex, color: theme.labelHex }}
                          >
                            <p>1. Official institutional property of Integrated Study Solutions.</p>
                            <p>2. If found, please return to any nearest post office or academy reception.</p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Interactive Flip Hint & Hover Toggle */}
                <div className="flex items-center justify-between w-full max-w-sm px-1 text-[11px] text-slate-500 no-print">
                  <button
                    type="button"
                    onClick={() => setPreviewFace(prev => (prev === 'front' ? 'back' : 'front'))}
                    className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-800 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Click to flip to {previewFace === 'front' ? 'Back Face' : 'Front Face'}</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-500 hover:text-slate-700">
                    <input
                      type="checkbox"
                      checked={hoverFlipEnabled}
                      onChange={e => setHoverFlipEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 w-3.5 h-3.5"
                    />
                    <span>Hover to flip</span>
                  </label>
                </div>
              </div>
            ) : (
              /* BOTH FACES (PRINT SHEET VIEW) */
              <div className="id-card-print-sheet flex flex-col items-center gap-6">
                {/* FRONT FACE */}
                <div className="id-card-physical-frame w-full max-w-sm rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-lg p-5 space-y-3 relative text-left">
                  {/* Centered Background Watermark (18% Opacity) */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                    <img
                      src="https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png"
                      alt="ISS Logo Watermark"
                      className="w-32 h-32 object-contain opacity-[0.18] select-none"
                    />
                  </div>

                  {/* Header Navy Band */}
                  <div className="bg-slate-950 text-white p-2.5 -mx-5 -mt-5 rounded-t-xl flex items-center justify-between border-b-2 border-amber-500 relative z-10">
                    <span className="font-serif font-bold text-xs truncate flex-1 pr-2 min-w-0">INTEGRATED STUDY SOLUTIONS</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[9px] font-mono font-bold bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/20 whitespace-nowrap">
                        SN: {(previewCard.serialNo || 'ISS-SN-2026-0001').replace(/^ISS-SN-/, '')}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full whitespace-nowrap ${previewCard.isRevoked ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950'}`}>
                        {previewCard.isRevoked ? 'REVOKED' : 'OFFICIAL'}
                      </span>
                    </div>
                  </div>

                  {/* Top Section: Left Picture & Right Details (In front of picture) */}
                  <div className="flex items-start gap-3 pt-1 relative z-10">
                    {/* Left Column: Picture (Width reduced by 1 point) */}
                    <div className="w-18 h-22 rounded-lg bg-slate-100 border-2 border-amber-400 overflow-hidden shrink-0 flex items-center justify-center">
                      {previewCard.photoBase64 ? (
                        <img src={previewCard.photoBase64} alt={previewCard.studentName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center font-bold text-slate-400 text-[10px]">
                          <User className="w-6 h-6 mb-1" />
                          <span>PHOTO</span>
                        </div>
                      )}
                    </div>

                    {/* Right Column (In front of Picture): Name, Roll No, Father Name, DOB, Blood Group, CNIC */}
                    <div className="flex-1 space-y-1 text-xs">
                      <div>
                        <div className="font-bold text-sm text-slate-900 leading-tight">{previewCard.studentName}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">Ref: {previewCard.studentId || previewCard.rollNo}</div>
                      </div>

                      <div className="inline-block bg-amber-50 border border-amber-300 text-amber-900 font-mono font-bold text-xs px-2.5 py-0.5 rounded-md">
                        ROLL: {previewCard.rollNo}
                      </div>

                      <div className="text-slate-600 flex items-center gap-1 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase">F/NAME:</span>
                        <span className="font-semibold text-slate-800">{previewCard.fatherName || previewCard.guardianName || 'Parent / Guardian'}</span>
                      </div>

                      <div className="text-slate-600 flex items-center gap-1 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase">DOB:</span>
                        <span className="font-semibold text-slate-800">{previewCard.dob || 'N/A'}</span>
                      </div>

                      <div className="text-slate-600 flex items-center gap-1 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase">BG:</span>
                        <span className="font-bold text-rose-600 font-mono">{previewCard.bloodGroup || 'O+'}</span>
                      </div>

                      <div className="text-slate-600 flex items-center gap-1 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase">ALLERGIES:</span>
                        <span className="font-semibold text-rose-700">{previewCard.allergies || 'None'}</span>
                      </div>

                      <div className="text-slate-600 flex items-center gap-1 text-[11px]">
                        <span className="font-bold text-slate-500 uppercase">CNIC:</span>
                        <span className="font-mono text-slate-800">{previewCard.cnic || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Section: Program, Group, Valid Thru, Issued, and Address */}
                  <div className="pt-2 border-t border-slate-200 space-y-1 text-xs relative z-10">
                    {/* Grid Row 1: PROGRAM & GROUP */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">PROGRAM:</span>
                        <span className="font-semibold text-slate-900 truncate text-[11px]">{previewCard.program}</span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">GROUP:</span>
                        <span className="font-semibold text-slate-900 truncate text-[11px]">{previewCard.group || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Grid Row 2: ISSUED & VALID THRU */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">ISSUED:</span>
                        <span className="font-semibold text-slate-800 text-[11px]">{previewCard.issuedDate || 'JAN 2026'}</span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">VALID THRU:</span>
                        <span className="font-bold text-emerald-700 font-mono text-[11px]">{previewCard.validUntil || 'DEC 2027'}</span>
                      </div>
                    </div>

                    {/* Row 3: Dynamic Multi-Line ADDRESS */}
                    <div className="flex items-start gap-1 pt-0.5 leading-tight">
                      <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">ADDRESS:</span>
                      <span className="font-semibold text-[10px] text-slate-800 break-words flex-1">
                        {previewCard.address || (previewCard as any).studentAddress || 'Charsadda, KPK'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* BACK FACE */}
                <div className="id-card-physical-frame w-full max-w-sm rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-lg p-5 space-y-3 relative text-left">
                  {/* Centered Background Watermark (18% Opacity) */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                    <img
                      src="https://i.postimg.cc/nzTj01ZL/5BEFA9AD-1359-4367-B772-C8291848C516.png"
                      alt="ISS Logo Watermark"
                      className="w-32 h-32 object-contain opacity-[0.18] select-none"
                    />
                  </div>

                  {/* Header Band */}
                  <div className="bg-slate-950 text-white p-2.5 -mx-5 -mt-5 rounded-t-xl flex items-center justify-between border-b-2 border-amber-500 relative z-10">
                    <span className="font-serif font-bold text-xs">EMERGENCY &amp; VERIFICATION DETAILS</span>
                    <span className="text-[10px] font-bold uppercase text-amber-400">BACK FACE</span>
                  </div>

                  <div className="flex items-start justify-between gap-4 pt-1 relative z-10">
                    {/* Left Column: Contacts & Identity (strictly max width to prevent QR overlap) */}
                    <div className="flex-1 space-y-1.5 text-xs max-w-[280px]">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">GUARDIAN:</span>
                        <span className="font-bold text-slate-900 truncate">{previewCard.guardianName || 'Parent / Guardian'}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">EMERGENCY PHONE:</span>
                        <span className="font-semibold font-mono text-slate-800">{previewCard.guardianPhone || 'N/A'}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">CNIC / B-FORM:</span>
                        <span className="font-mono text-slate-700">{previewCard.cnic || 'N/A'}</span>
                      </div>

                      <div className="pt-1.5 border-t border-slate-100 text-[10px] text-slate-500 space-y-0.5">
                        <div className="font-bold text-slate-800">INTEGRATED STUDY SOLUTIONS</div>
                        <div className="truncate">Phone: +92 300 5020980</div>
                        <div className="truncate text-slate-400">Campus: Yousaf Plaza, Mardan Road Charsadda</div>
                      </div>
                    </div>

                    {/* Right Column: QR Code on Back Face */}
                    <div className="flex flex-col items-center shrink-0">
                      {(() => {
                        const activeTheme = activeThemeConfig;
                        return (
                          <>
                            <div 
                              className="w-13 h-13 bg-white border-2 rounded-lg p-1 flex items-center justify-center shadow-2xs"
                              style={{ borderColor: activeTheme.accentHex }}
                            >
                              <div className="w-full h-full rounded-md flex items-center justify-center text-white text-[8px] font-mono text-center p-0.5" style={{ backgroundColor: activeTheme.headerBgHex }}>
                                [QR CODE]
                              </div>
                            </div>
                            <span 
                              className="text-[7px] font-normal uppercase mt-1 px-1.5 py-[1px] rounded border tracking-tight"
                              style={{ backgroundColor: '#ffffff', borderColor: activeTheme.accentHex, color: activeTheme.headerBgHex }}
                            >
                              SCAN TO VERIFY
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Instructions Disclaimer */}
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-500 italic space-y-0.5">
                    <p>1. Official institutional property of Integrated Study Solutions.</p>
                    <p>2. If found, please return to any nearest post office or academy reception.</p>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={() => {
                  setPreviewCard(null);
                  setPreviewFace('front');
                }}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close Preview
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-amber-400" />
                <span>Print Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  generateSingleIdCardPdf(previewCard, activeThemeConfig);
                  setPreviewCard(null);
                  setPreviewFace('front');
                }}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF ({activeThemeConfig.name})</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CUSTOM COLOR THEME CUSTOMIZER MODAL */}
      {isCustomizerOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-100 my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-600">
                  <Palette className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-serif font-bold text-slate-900">
                    Custom ID Card Color Theme Generator
                  </h3>
                  <p className="text-xs text-slate-500">
                    Design a custom color theme for printed PVC ID cards and PDF exports.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content: Split View (Live Minified Card Preview + Color Controls) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Live Card Preview (5 cols) */}
              <div className="lg:col-span-5 bg-slate-100/70 rounded-2xl p-4 border border-slate-200 flex flex-col items-center justify-center space-y-4">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Live Custom Card Preview
                </span>

                {/* Minified Front Face Preview */}
                {(() => {
                  const previewThemeConfig = buildCustomThemeConfig(customTheme);
                  return (
                    <div className="w-full max-w-[300px] space-y-3">
                      {/* FRONT CARD PREVIEW */}
                      <div 
                        className="rounded-2xl border-2 overflow-hidden shadow-md p-4 space-y-2 relative text-left transition-all"
                        style={{ backgroundColor: previewThemeConfig.bodyBgHex, borderColor: previewThemeConfig.accentHex }}
                      >
                        {/* Header Band */}
                        <div 
                          className="text-white p-2 -mx-4 -mt-4 rounded-t-xl flex items-center justify-between border-b-2 relative z-10"
                          style={{ backgroundColor: previewThemeConfig.headerBgHex, borderBottomColor: previewThemeConfig.accentHex }}
                        >
                          <div>
                            <span className="font-serif font-bold text-[11px] block">INTEGRATED STUDY SOLUTIONS</span>
                            <span className="text-[8px] font-bold tracking-wider block" style={{ color: previewThemeConfig.accentHex }}>
                              {previewThemeConfig.badgeLabel || 'CUSTOM ACADEMY WING'}
                            </span>
                          </div>
                          <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-white/20 text-white">
                            PREVIEW
                          </span>
                        </div>

                        {/* Card Content */}
                        <div className="flex items-start gap-3 pt-1 relative z-10">
                          {/* Photo */}
                          <div 
                            className="w-12 h-15 bg-slate-200 border-2 rounded-lg shrink-0 flex items-center justify-center"
                            style={{ borderColor: previewThemeConfig.accentHex }}
                          >
                            <User className="w-6 h-6 text-slate-400" />
                          </div>

                          {/* Data Fields */}
                          <div className="flex-1 space-y-0.5 text-[10px]">
                            <div className="font-bold text-xs font-serif uppercase truncate" style={{ color: previewThemeConfig.headerBgHex }}>
                              Muhammad Ali Khan
                            </div>
                            <div 
                              className="inline-block border font-mono font-bold text-[9px] px-1.5 py-0.2 rounded"
                              style={{ backgroundColor: '#ffffff', borderColor: previewThemeConfig.accentHex, color: previewThemeConfig.headerBgHex }}
                            >
                              ROLL: ISS-2026-105
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-bold uppercase" style={{ color: previewThemeConfig.labelHex }}>PROGRAM:</span>
                              <span className="font-semibold truncate" style={{ color: previewThemeConfig.valueHex }}>Pre-Cadet Prep</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-bold uppercase" style={{ color: previewThemeConfig.labelHex }}>BG:</span>
                              <span className="font-bold" style={{ color: previewThemeConfig.headerBgHex }}>B+</span>
                            </div>
                          </div>
                        </div>

                        {/* Bottom bar */}
                        <div className="pt-1 border-t flex items-center justify-between text-[9px]" style={{ borderColor: previewThemeConfig.accentHex }}>
                          <span className="font-bold" style={{ color: previewThemeConfig.headerBgHex }}>VALID: DEC 2027</span>
                          <span style={{ color: previewThemeConfig.labelHex }}>iss.edu.pk/verify</span>
                        </div>
                      </div>

                      <div className="text-center">
                        <span className="text-[11px] text-slate-500 font-medium">
                          Primary Header: <span className="font-mono font-bold text-slate-800">{previewThemeConfig.headerBgHex}</span> | Accent: <span className="font-mono font-bold text-slate-800">{previewThemeConfig.accentHex}</span>
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Right Column: Customizer Controls & Preset Swatches (7 cols) */}
              <div className="lg:col-span-7 space-y-5">
                
                {/* Presets Grid */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Quick Preset Color Swatches
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PALETTE_PRESETS.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setCustomTheme((prev: any) => ({
                            ...prev,
                            headerBgHex: p.headerBgHex,
                            accentHex: p.accentHex,
                            bodyBgHex: p.bodyBgHex,
                            labelHex: p.labelHex,
                            valueHex: p.valueHex,
                            badgeLabel: p.badgeLabel
                          }));
                        }}
                        className="p-2 bg-slate-50 hover:bg-white border border-slate-200 hover:border-amber-400 rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-2xs group text-left"
                      >
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <div className="w-4 h-2.5 rounded-t" style={{ backgroundColor: p.headerBgHex }} />
                          <div className="w-4 h-1.5 rounded-b" style={{ backgroundColor: p.accentHex }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="block text-[11px] font-bold text-slate-800 truncate group-hover:text-amber-700">
                            {p.name}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Controls */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Custom Theme Color Settings
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    
                    {/* Header Primary Color */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Header / Primary Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customTheme.headerBgHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, headerBgHex: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <input
                          type="text"
                          value={customTheme.headerBgHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, headerBgHex: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {/* Accent / Metallic Border Color */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Accent / Border Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customTheme.accentHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, accentHex: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <input
                          type="text"
                          value={customTheme.accentHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, accentHex: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {/* Label Text Color */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Field Label Text Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customTheme.labelHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, labelHex: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <input
                          type="text"
                          value={customTheme.labelHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, labelHex: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {/* Value Text Color */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Data Value Text Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customTheme.valueHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, valueHex: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <input
                          type="text"
                          value={customTheme.valueHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, valueHex: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                    {/* Background Color */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700">
                        Card Background Color
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={customTheme.bodyBgHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, bodyBgHex: e.target.value })}
                          className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 p-0"
                        />
                        <input
                          type="text"
                          value={customTheme.bodyBgHex}
                          onChange={(e) => setCustomTheme({ ...customTheme, bodyBgHex: e.target.value })}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      </div>
                    </div>

                  </div>

                  {/* Badge Label Title */}
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Header Subtitle / Wing Name
                    </label>
                    <input
                      type="text"
                      value={customTheme.badgeLabel}
                      onChange={(e) => setCustomTheme({ ...customTheme, badgeLabel: e.target.value })}
                      placeholder="e.g., OFFICIAL STUDENT ID CARD or SPECIAL CAMPUS WING"
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                </div>

              </div>

            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(false)}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveCustomTheme(customTheme)}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save &amp; Activate Custom Theme</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

    </div>
  );
}
