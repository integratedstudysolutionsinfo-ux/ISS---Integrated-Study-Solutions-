import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  Users, 
  Calendar, 
  Clock, 
  DollarSign, 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Layers,
  ArrowRight,
  CreditCard,
  Receipt,
  BookMarked,
  ListChecks,
  Award,
  Calculator,
  Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  CoachingProgram, 
  ProgramCategory, 
  FacultyMember, 
  PaymentFrequency, 
  getPaymentFrequencyMeta,
  FeeItem,
  SubjectCurriculum,
  CourseBook
} from '../../types';
import { doc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { uploadFileToCloudinary } from '../../services/cloudinaryUploadService';
import { 
  getCoachingPrograms, 
  getProgramCategories, 
  createCoachingProgram, 
  updateCoachingProgram, 
  getAllBatches
} from '../../services/programService';
import { getFaculty } from '../../services/db';
import ManageBatchesModal from '../../components/admin/ManageBatchesModal';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManagePrograms() {
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyMember[]>([]);
  const [batchCountMap, setBatchCountMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Delete & Toast State
  const [deleteTarget, setDeleteTarget] = useState<CoachingProgram | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedPaymentFreq, setSelectedPaymentFreq] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<CoachingProgram | null>(null);
  const [selectedProgramForBatches, setSelectedProgramForBatches] = useState<CoachingProgram | null>(null);

  // Active Tab in Program Editor Modal
  const [editorTab, setEditorTab] = useState<'basic' | 'fee' | 'curriculum' | 'books' | 'outcomes' | 'faculty'>('basic');

  // Form Fields - Basic
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [totalFee, setTotalFee] = useState<number>(35000);
  const [paymentFrequency, setPaymentFrequency] = useState<PaymentFrequency>('total-course');
  const [classScheduleDetails, setClassScheduleDetails] = useState('');
  const [certificateAwarded, setCertificateAwarded] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [assignedFacultyIds, setAssignedFacultyIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBookIndex, setUploadingBookIndex] = useState<number | null>(null);

  // Form Fields - Comprehensive Fee & Course Structure
  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [feeNotes, setFeeNotes] = useState('');
  const [subjectsList, setSubjectsList] = useState<SubjectCurriculum[]>([]);
  const [booksList, setBooksList] = useState<CourseBook[]>([]);
  const [eligibilityText, setEligibilityText] = useState('');
  const [outcomesText, setOutcomesText] = useState('');
  const [methodologyText, setMethodologyText] = useState('');
  const [draftTopic, setDraftTopic] = useState<Record<number, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [progs, cats, facs, batches] = await Promise.all([
        getCoachingPrograms(),
        getProgramCategories(),
        getFaculty(),
        getAllBatches()
      ]);

      setPrograms(progs);
      setCategories(cats);
      setFacultyList(facs);

      // Build batch count map
      const map: Record<string, number> = {};
      batches.forEach(b => {
        map[b.programId] = (map[b.programId] || 0) + 1;
      });
      setBatchCountMap(map);

      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
    } catch (err) {
      console.error("Failed to load coaching programs:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingProgram(null);
    setEditorTab('basic');
    setTitle('');
    setCategoryId(categories[0]?.id || 'cat-test-prep');
    setDescription('');
    setDuration('4 to 6 Months');
    setTotalFee(35000);
    setPaymentFrequency('monthly');
    setClassScheduleDetails('Mon to Fri · 04:00 PM - 07:00 PM');
    setCertificateAwarded('Certificate of Academic Distinction');
    setSyllabus('');
    setAssignedFacultyIds([]);
    setIsActive(true);
    setFeeItems([
      { title: 'Academic Tuition & Classes', amount: 25000, periodicity: 'monthly', description: 'Subject lectures and regular tutorials' },
      { title: 'Admission & Student Registration', amount: 3000, periodicity: 'one-time', description: 'Enrolment, ID card and student file' },
      { title: 'Study Notes & Test Series Kit', amount: 7000, periodicity: 'one-time', description: 'Printed compendiums and weekly mock sheets' }
    ]);
    setFeeNotes('Merit scholarships up to 50% available on qualifying entrance evaluation. Sibling discount of 10% applies.');
    setSubjectsList([
      {
        name: 'Core Module 1',
        code: 'MOD-101',
        totalHours: '40 Hours',
        topics: ['Fundamental Concepts & Definitions', 'Analytical Problem Sets', 'Past Papers Applications']
      }
    ]);
    setBooksList([
      { title: 'Official Board Textbook', authorOrPublisher: 'Textbook Board', type: 'Board Book', isProvidedByAcademy: true },
      { title: 'ISS High-Scorer Notes & Question Bank', authorOrPublisher: 'ISS Academic Faculty', type: 'Academy Notes', isProvidedByAcademy: true }
    ]);
    setEligibilityText('Minimum 60% in preceding academic qualification\nStrong passion for disciplined learning');
    setOutcomesText('Comprehensive subject mastery\nSpeed and precision in solving examination questions\nHigh confidence during interviews and oral tests');
    setMethodologyText('Daily concept instruction with multimedia presentations\nWeekly timed assessments modeled on official examination boards\n1-on-1 personalized academic counseling');
    setDraftTopic({});
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (prog: CoachingProgram) => {
    setEditingProgram(prog);
    setEditorTab('basic');
    setTitle(prog.title || '');
    setCategoryId(prog.categoryId || categories[0]?.id || 'cat-test-prep');
    setDescription(prog.description || '');
    setDuration(prog.duration || '');
    setTotalFee(prog.totalFee ?? 0);
    setPaymentFrequency(prog.paymentFrequency || 'total-course');
    setClassScheduleDetails(prog.classScheduleDetails || '');
    setCertificateAwarded(prog.certificateAwarded || '');
    setSyllabus(prog.syllabus || '');
    setAssignedFacultyIds(prog.facultyIds || []);
    setIsActive(prog.isActive ?? true);

    // Fee Items
    if (prog.feeStructure && prog.feeStructure.length > 0) {
      setFeeItems(prog.feeStructure);
    } else {
      setFeeItems([
        { title: 'Academic Tuition & Masterclasses', amount: Math.round((prog.totalFee || 30000) * 0.8), periodicity: prog.paymentFrequency === 'total-course' ? 'one-time' : (prog.paymentFrequency || 'monthly'), description: 'Core lectures and regular classes' },
        { title: 'Study Materials & Test Series', amount: Math.round((prog.totalFee || 30000) * 0.2), periodicity: 'one-time', description: 'Complete notes and assessments' }
      ]);
    }
    setFeeNotes(prog.feeNotes || '');

    // Subjects & Topics
    if (prog.subjects && prog.subjects.length > 0) {
      setSubjectsList(prog.subjects);
    } else if (prog.syllabus) {
      const lines = prog.syllabus.split('\n').filter(Boolean);
      const generatedSubjects: SubjectCurriculum[] = lines.map((line, idx) => {
        const parts = line.split(':');
        const sName = parts[0]?.trim() || `Subject ${idx + 1}`;
        const sTopics = parts[1] ? parts[1].split(',').map(t => t.trim()).filter(Boolean) : [line];
        return {
          name: sName,
          code: `SUB-${idx + 1}`,
          totalHours: '30 Hours',
          topics: sTopics
        };
      });
      setSubjectsList(generatedSubjects);
    } else {
      setSubjectsList([]);
    }

    // Books
    setBooksList(prog.books && prog.books.length > 0 ? prog.books : [
      { title: 'Prescribed Board Textbook', authorOrPublisher: 'Provincial / Federal Board', type: 'Board Book', isProvidedByAcademy: true }
    ]);

    // Eligibility, Outcomes, Methodology
    setEligibilityText((prog.eligibilityCriteria && prog.eligibilityCriteria.length > 0) 
      ? prog.eligibilityCriteria.join('\n') 
      : 'Minimum 60% marks in prerequisite qualification\nValid academic credentials');
    
    setOutcomesText((prog.learningOutcomes && prog.learningOutcomes.length > 0)
      ? prog.learningOutcomes.join('\n')
      : 'Complete conceptual mastery of the prescribed syllabus\nAbility to tackle competitive exam papers with speed and accuracy');

    setMethodologyText((prog.pedagogyMethodology && prog.pedagogyMethodology.length > 0)
      ? prog.pedagogyMethodology.join('\n')
      : 'Daily interactive lectures and daily problem quizzes\nWeekly mock examinations with individual performance feedback');

    setDraftTopic({});
    setIsFormModalOpen(true);
  };

  const handleToggleFaculty = (facId: string) => {
    setAssignedFacultyIds(prev => 
      prev.includes(facId) ? prev.filter(id => id !== facId) : [...prev, facId]
    );
  };

  const generateSlug = (text: string) => {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  // Fee Items Handlers
  const handleAddFeeItem = () => {
    setFeeItems(prev => [
      ...prev,
      {
        title: '',
        amount: 5000,
        periodicity: paymentFrequency === 'total-course' ? 'one-time' : paymentFrequency,
        description: ''
      }
    ]);
  };

  const handleUpdateFeeItem = (index: number, field: keyof FeeItem, value: any) => {
    setFeeItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveFeeItem = (index: number) => {
    setFeeItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleSumFeeItems = () => {
    const sum = feeItems.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    setTotalFee(sum);
  };

  // Subjects Handlers
  const handleAddSubject = () => {
    setSubjectsList(prev => [
      ...prev,
      {
        name: '',
        code: '',
        totalHours: '30 Hours',
        topics: [],
        feeAmount: 0,
        feePeriodicity: 'monthly'
      }
    ]);
  };

  const handleUpdateSubject = (index: number, field: keyof SubjectCurriculum, value: any) => {
    setSubjectsList(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveSubject = (index: number) => {
    setSubjectsList(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddTopic = (subjectIndex: number) => {
    const text = (draftTopic[subjectIndex] || '').trim();
    if (!text) return;
    setSubjectsList(prev => {
      const copy = [...prev];
      copy[subjectIndex] = {
        ...copy[subjectIndex],
        topics: [...(copy[subjectIndex].topics || []), text]
      };
      return copy;
    });
    setDraftTopic(prev => ({ ...prev, [subjectIndex]: '' }));
  };

  const handleRemoveTopic = (subjectIndex: number, topicIndex: number) => {
    setSubjectsList(prev => {
      const copy = [...prev];
      copy[subjectIndex] = {
        ...copy[subjectIndex],
        topics: copy[subjectIndex].topics.filter((_, i) => i !== topicIndex)
      };
      return copy;
    });
  };

  // Books Handlers
  const handleAddBook = () => {
    setBooksList(prev => [
      ...prev,
      {
        title: '',
        authorOrPublisher: '',
        type: 'Core Textbook',
        isProvidedByAcademy: true,
        downloadVisibility: 'everyone'
      }
    ]);
  };

  const handleUpdateBook = (index: number, field: keyof CourseBook, value: any) => {
    setBooksList(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveBook = (index: number) => {
    setBooksList(prev => prev.filter((_, i) => i !== index));
  };

  const handleUploadBookFile = async (index: number, file?: File) => {
    if (!file) return;
    const user = auth.currentUser;
    if (!user) { setToast({ type: 'error', text: 'Please sign in again before uploading course materials.' }); return; }
    setUploadingBookIndex(index);
    try {
      const asset = await uploadFileToCloudinary(file, 'course_material', user.uid, undefined, 30);
      setBooksList(prev => prev.map((book, i) => i === index ? { ...book, fileAsset: { provider: 'cloudinary', publicId: asset.publicId, resourceType: 'raw', format: asset.format, version: asset.version, bytes: asset.bytes, originalName: asset.originalName, ownerUid: asset.ownerUid, category: 'course_material', deliveryType: 'public' } } : book));
      setToast({ type: 'success', text: 'Course material uploaded successfully.' });
    } catch (error) {
      console.error('Course material upload failed:', error);
      setToast({ type: 'error', text: error instanceof Error ? error.message : 'Unable to upload this course material.' });
    } finally { setUploadingBookIndex(null); }
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !categoryId) return;

    setSaving(true);
    try {
      const catObj = categories.find(c => c.id === categoryId);
      const catName = catObj?.name || 'Test Preparation';
      const facultyNames = facultyList
        .filter(f => assignedFacultyIds.includes(f.id))
        .map(f => f.name);

      const slug = editingProgram?.slug || generateSlug(title);

      // Construct syllabus text outline as fallback
      const syllabusOutline = subjectsList.length > 0 
        ? subjectsList.map(s => `${s.name}: ${s.topics.join(', ')}`).join('\n')
        : syllabus.trim();

      const programData: Omit<CoachingProgram, 'id'> = {
        title: title.trim(),
        slug,
        categoryId,
        categoryName: catName,
        description: description.trim(),
        duration: duration.trim(),
        totalFee: Number(totalFee),
        paymentFrequency,
        syllabus: syllabusOutline,
        classScheduleDetails: classScheduleDetails.trim(),
        certificateAwarded: certificateAwarded.trim(),
        feeStructure: feeItems,
        feeNotes: feeNotes.trim(),
        subjects: subjectsList,
        books: booksList,
        eligibilityCriteria: eligibilityText.split('\n').map(s => s.trim()).filter(Boolean),
        learningOutcomes: outcomesText.split('\n').map(s => s.trim()).filter(Boolean),
        pedagogyMethodology: methodologyText.split('\n').map(s => s.trim()).filter(Boolean),
        facultyIds: assignedFacultyIds,
        facultyNames,
        isActive
      };

      if (editingProgram) {
        await updateCoachingProgram(editingProgram.id, programData);
        setToast({ type: 'success', text: 'Program updated successfully!' });
      } else {
        await createCoachingProgram(programData);
        setToast({ type: 'success', text: 'New program created successfully!' });
      }

      setIsFormModalOpen(false);
      setEditingProgram(null);
      await loadData();
    } catch (err: any) {
      console.error("Error saving coaching program:", err);
      setToast({ type: 'error', text: err?.code === 'permission-denied' ? 'Your admin account is not authorized by Firestore rules. Verify that your user profile has the admin role.' : 'Failed to save program details. Please check the required fields and try again.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (prog: CoachingProgram) => {
    const count = batchCountMap[prog.id] || 0;
    if (count > 0) {
      setDeleteWarning(`Cannot delete this program because it has ${count} active ${count === 1 ? 'batch' : 'batches'}/students. Please reassign or remove them first.`);
    } else {
      setDeleteWarning(null);
    }
    setDeleteTarget(prog);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteWarning) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'programs', deleteTarget.id));
      setPrograms(prev => prev.filter(p => p.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Error deleting coaching program:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
      setDeleteWarning(null);
    }
  };

  // Filtered Programs
  const filteredPrograms = programs.filter(prog => {
    const matchesCat = selectedCategory === 'all' || prog.categoryId === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || 
      (selectedStatus === 'active' ? prog.isActive : !prog.isActive);
    const progFreq = prog.paymentFrequency || 'total-course';
    const matchesFreq = selectedPaymentFreq === 'all' || progFreq === selectedPaymentFreq;
    const matchesSearch = prog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prog.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesStatus && matchesFreq && matchesSearch;
  });

  return (
    <div className="space-y-8 font-['Poppins',sans-serif] pb-16">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-900 px-3 py-1 rounded-full">
              Academics & Batches
            </span>
            <Link 
              to="/admin/program-categories" 
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline ml-2"
            >
              <Layers className="w-3.5 h-3.5" /> Manage Categories →
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Coaching Programs & Batches</h1>
          <p className="text-slate-500 text-sm mt-1">
            Differentiate academic subjects from full coaching programs (MDCAT, Cadet College, Public Service Commission, FSc).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/program-categories"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-2xl text-xs transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4 text-slate-500" />
            <span>Categories</span>
          </Link>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-2xl transition-all shadow-sm hover:shadow text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Program</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search programs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-slate-50"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="text-xs font-semibold px-3 py-2 bg-slate-50 rounded-xl border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Payment Cycle Filter */}
          <select
            value={selectedPaymentFreq}
            onChange={e => setSelectedPaymentFreq(e.target.value)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 rounded-xl border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Payment Cycles</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="annually">Annually</option>
            <option value="total-course">Total Course Fee</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value as any)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 rounded-xl border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Programs Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center items-center">
            <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div className="text-center py-20 px-4 space-y-3">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No Coaching Programs Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Create a new coaching program or adjust your filters to view active academy courses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Program Title</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Duration</th>
                  <th className="py-4 px-6">Investment &amp; Schedule</th>
                  <th className="py-4 px-6">Assigned Faculty</th>
                  <th className="py-4 px-6">Batches</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPrograms.map(prog => {
                  const batchCount = batchCountMap[prog.id] || 0;
                  const freqMeta = getPaymentFrequencyMeta(prog.paymentFrequency);

                  return (
                    <tr key={prog.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Program Title */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 hover:text-blue-900 cursor-pointer" onClick={() => setSelectedProgramForBatches(prog)}>
                          {prog.title}
                        </div>
                        <div className="text-xs text-slate-400 font-mono mt-0.5">/{prog.slug}</div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                          {prog.categoryName || 'Test Preparation'}
                        </span>
                      </td>

                      {/* Duration */}
                      <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{prog.duration}</span>
                        </div>
                      </td>

                      {/* Fee & Payment Frequency */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 text-xs">
                          PKR {prog.totalFee.toLocaleString()}
                          {freqMeta.key !== 'total-course' && (
                            <span className="text-slate-500 font-normal ml-1">{freqMeta.suffix}</span>
                          )}
                        </div>
                        <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
                          {freqMeta.badge}
                        </span>
                      </td>

                      {/* Assigned Faculty */}
                      <td className="py-4 px-6">
                        {prog.facultyNames && prog.facultyNames.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {prog.facultyNames.map((name, i) => (
                              <span key={i} className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                                {name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No faculty assigned</span>
                        )}
                      </td>

                      {/* Batches count */}
                      <td className="py-4 px-6">
                        <button
                          onClick={() => setSelectedProgramForBatches(prog)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-amber-600" />
                          <span>{batchCount} {batchCount === 1 ? 'Batch' : 'Batches'}</span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {prog.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                            <XCircle className="w-3 h-3" /> Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedProgramForBatches(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Manage Batches"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Edit Program"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDeleteClick(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Program"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Program Create / Edit Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs font-['Poppins',sans-serif] animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div>
                <h3 className="text-lg font-bold">
                  {editingProgram ? 'Edit Coaching Program & Curriculum' : 'Create Coaching Program & Curriculum'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manage complete course details, fee breakdown, subjects, prescribed books, and batch rules.
                </p>
              </div>
              <button 
                onClick={() => setIsFormModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 text-lg leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center gap-1 px-4 sm:px-6 pt-3 bg-slate-100 border-b border-slate-200 overflow-x-auto text-xs font-semibold scrollbar-thin">
              <button
                type="button"
                onClick={() => setEditorTab('basic')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'basic' ? 'bg-white border-slate-300 text-blue-900 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>General &amp; Schedule</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('fee')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'fee' ? 'bg-white border-slate-300 text-emerald-800 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                <span>Fee Breakdown ({feeItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('curriculum')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'curriculum' ? 'bg-white border-slate-300 text-blue-900 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <ListChecks className="w-3.5 h-3.5 text-blue-600" />
                <span>Subjects &amp; Topics ({subjectsList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('books')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'books' ? 'bg-white border-slate-300 text-amber-900 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5 text-amber-600" />
                <span>Books &amp; Materials ({booksList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('outcomes')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'outcomes' ? 'bg-white border-slate-300 text-purple-900 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-purple-600" />
                <span>Eligibility &amp; Outcomes</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('faculty')}
                className={`px-3.5 py-2.5 rounded-t-xl border-t border-x transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
                  editorTab === 'faculty' ? 'bg-white border-slate-300 text-slate-900 font-bold -mb-px' : 'text-slate-600 hover:text-slate-900 border-transparent'
                }`}
              >
                <Users className="w-3.5 h-3.5 text-slate-500" />
                <span>Faculty ({assignedFacultyIds.length})</span>
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveProgram} className="p-6 overflow-y-auto space-y-5 flex-1">
              
              {/* TAB 1: BASIC INFORMATION & SCHEDULE */}
              {editorTab === 'basic' && (
                <div className="space-y-4 animate-in fade-in duration-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Program Title *</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="e.g. MDCAT 2026 Comprehensive Preparation"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category *</label>
                      <select
                        value={categoryId}
                        onChange={e => setCategoryId(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                      >
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Duration *</label>
                      <input
                        type="text"
                        required
                        value={duration}
                        onChange={e => setDuration(e.target.value)}
                        placeholder="e.g. 6 Months Intensive"
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Total Investment Amount (PKR) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={totalFee}
                        onChange={e => setTotalFee(Number(e.target.value))}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Payment Billing Period *
                      </label>
                      <select
                        value={paymentFrequency}
                        onChange={e => setPaymentFrequency(e.target.value as PaymentFrequency)}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white font-medium"
                      >
                        <option value="monthly">Monthly (Billed / month)</option>
                        <option value="quarterly">Quarterly (Billed / 3 months)</option>
                        <option value="annually">Annually (Billed / year)</option>
                        <option value="total-course">Total Course Fee (One-Time)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                      <select
                        value={isActive ? 'true' : 'false'}
                        onChange={e => setIsActive(e.target.value === 'true')}
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                      >
                        <option value="true">Active (Published on Website)</option>
                        <option value="false">Inactive / Draft</option>
                      </select>
                    </div>
                  </div>

                  {/* Public Display Preview Box */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 text-slate-600">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <span className="font-semibold text-slate-700">Public Container Display Preview:</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-blue-950 text-sm">
                        PKR {totalFee.toLocaleString()} {getPaymentFrequencyMeta(paymentFrequency).key !== 'total-course' ? getPaymentFrequencyMeta(paymentFrequency).suffix : ''}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getPaymentFrequencyMeta(paymentFrequency).pillBg} ${getPaymentFrequencyMeta(paymentFrequency).pillText} ${getPaymentFrequencyMeta(paymentFrequency).pillBorder}`}>
                        {getPaymentFrequencyMeta(paymentFrequency).badge}
                      </span>
                      <span className="text-[11px] text-slate-500 italic">({getPaymentFrequencyMeta(paymentFrequency).billingDescription})</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Class Schedule &amp; Timings</label>
                      <input
                        type="text"
                        value={classScheduleDetails}
                        onChange={e => setClassScheduleDetails(e.target.value)}
                        placeholder="e.g. Mon to Fri · Morning (08:30 AM - 12:30 PM) or Evening"
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Official Certificate / Credential Awarded</label>
                      <input
                        type="text"
                        value={certificateAwarded}
                        onChange={e => setCertificateAwarded(e.target.value)}
                        placeholder="e.g. Certificate of Medical Entrance Readiness &amp; Distinction"
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Course Overview Description *</label>
                    <textarea
                      rows={3}
                      required
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="Comprehensive overview of curriculum, methodology, and learning outcomes..."
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: ITEMIZED FEE STRUCTURE & POLICIES */}
              {editorTab === 'fee' && (
                <div className="space-y-5 animate-in fade-in duration-100">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-emerald-50/60 border border-emerald-200 p-4 rounded-2xl">
                    <div>
                      <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                        <Receipt className="w-4 h-4 text-emerald-700" /> Itemized Fee Structure
                      </h4>
                      <p className="text-xs text-emerald-800 mt-0.5">
                        Break down the total program investment into clear line items (Tuition, Admission, Notes Kit, Tests).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSumFeeItems}
                        className="px-3 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                        title="Calculate Total Fee from Item Sum"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Sum Total ({feeItems.reduce((acc, i) => acc + (Number(i.amount) || 0), 0).toLocaleString()} PKR)</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAddFeeItem}
                        className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Fee Item</span>
                      </button>
                    </div>
                  </div>

                  {/* Fee Items Table */}
                  <div className="space-y-3">
                    {feeItems.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 space-y-2">
                        <Receipt className="w-8 h-8 mx-auto text-slate-300" />
                        <p className="text-xs font-medium">No itemized fee items added yet.</p>
                        <button
                          type="button"
                          onClick={handleAddFeeItem}
                          className="text-xs text-blue-600 font-bold hover:underline"
                        >
                          + Add First Line Item
                        </button>
                      </div>
                    ) : (
                      feeItems.map((item, idx) => (
                        <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 hover:border-slate-300 transition-colors">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                            <div className="flex-1 w-full">
                              <input
                                type="text"
                                value={item.title}
                                onChange={e => handleUpdateFeeItem(idx, 'title', e.target.value)}
                                placeholder="e.g. Academic Tuition & Masterclasses"
                                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white"
                              />
                            </div>
                            <div className="w-full sm:w-36">
                              <div className="relative">
                                <span className="absolute left-2.5 top-1.5 text-[10px] font-bold text-slate-400">PKR</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={item.amount}
                                  onChange={e => handleUpdateFeeItem(idx, 'amount', Number(e.target.value))}
                                  placeholder="Amount"
                                  className="w-full pl-10 pr-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white text-right"
                                />
                              </div>
                            </div>
                            <div className="w-full sm:w-36">
                              <select
                                value={item.periodicity || 'one-time'}
                                onChange={e => handleUpdateFeeItem(idx, 'periodicity', e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                              >
                                <option value="one-time">One-Time Fee</option>
                                <option value="monthly">Monthly</option>
                                <option value="quarterly">Quarterly</option>
                                <option value="annually">Annually</option>
                                <option value="per-test">Per Test</option>
                              </select>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveFeeItem(idx)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer self-end sm:self-auto"
                              title="Delete Item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={item.description || ''}
                            onChange={e => handleUpdateFeeItem(idx, 'description', e.target.value)}
                            placeholder="Optional note e.g. Includes access to online test portal and video lectures"
                            className="w-full px-3 py-1 text-[11px] text-slate-600 rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                      ))
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Fee Policies, Sibling Concessions &amp; Installment Terms
                    </label>
                    <textarea
                      rows={3}
                      value={feeNotes}
                      onChange={e => setFeeNotes(e.target.value)}
                      placeholder="e.g. Merit scholarships up to 50% available on qualifying entrance test. 10% sibling discount applies. Payable in 2 equal monthly installments."
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: SUBJECTS & DETAILED TOPICS */}
              {editorTab === 'curriculum' && (
                <div className="space-y-5 animate-in fade-in duration-100">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-blue-50/60 border border-blue-200 p-4 rounded-2xl">
                    <div>
                      <h4 className="text-sm font-bold text-blue-950 flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 text-blue-700" /> Subjects &amp; Detailed Curriculum Breakdown
                      </h4>
                      <p className="text-xs text-blue-800 mt-0.5">
                        Define each subject taught, lecture hours, and the specific syllabus topics covered.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddSubject}
                      className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Subject</span>
                    </button>
                  </div>

                  {/* Subjects List */}
                  <div className="space-y-4">
                    {subjectsList.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 space-y-2">
                        <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
                        <p className="text-xs font-medium">No subjects added yet.</p>
                        <button
                          type="button"
                          onClick={handleAddSubject}
                          className="text-xs text-blue-600 font-bold hover:underline"
                        >
                          + Add First Subject
                        </button>
                      </div>
                    ) : (
                      subjectsList.map((subj, sIdx) => (
                        <div key={sIdx} className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                            <div className="flex-1 w-full">
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Subject Name *</label>
                              <input
                                type="text"
                                value={subj.name}
                                onChange={e => handleUpdateSubject(sIdx, 'name', e.target.value)}
                                placeholder="e.g. Biology"
                                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white"
                              />
                            </div>
                            <div className="w-full sm:w-36">
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Code</label>
                              <input
                                type="text"
                                value={subj.code || ''}
                                onChange={e => handleUpdateSubject(sIdx, 'code', e.target.value)}
                                placeholder="e.g. BIO-PMDC"
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                              />
                            </div>
                            <div className="w-full sm:w-36">
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-0.5">Total Hours</label>
                              <input
                                type="text"
                                value={subj.totalHours || ''}
                                onChange={e => handleUpdateSubject(sIdx, 'totalHours', e.target.value)}
                                placeholder="e.g. 50 Hours"
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                              />
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mt-2">Subject Fee (PKR)
                                <input type="number" min="0" value={subj.feeAmount ?? ''} onChange={e => handleUpdateSubject(sIdx, 'feeAmount', e.target.value === '' ? undefined : Number(e.target.value))} placeholder="e.g. 5000" className="mt-1 w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white" />
                              </label>
                              <label className="block text-[10px] font-bold text-slate-500 uppercase mt-2">Billing period
                                <select value={subj.feePeriodicity || 'monthly'} onChange={e => handleUpdateSubject(sIdx, 'feePeriodicity', e.target.value)} className="mt-1 w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white">
                                  <option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="annually">Annually</option><option value="one-time">One-time</option>
                                </select>
                              </label>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubject(sIdx)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer self-end sm:self-auto mt-4 sm:mt-0"
                              title="Delete Subject"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Topics Section */}
                          <div className="pt-2 border-t border-slate-200">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                              Topics Covered ({subj.topics?.length || 0})
                            </label>
                            
                            {/* Current Topics Badges */}
                            <div className="flex flex-wrap gap-1.5 mb-2.5">
                              {subj.topics && subj.topics.map((t, tIdx) => (
                                <span key={tIdx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs shadow-2xs">
                                  <span>{t}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTopic(sIdx, tIdx)}
                                    className="text-slate-400 hover:text-rose-600 text-xs leading-none font-bold"
                                  >
                                    ✕
                                  </button>
                                </span>
                              ))}
                            </div>

                            {/* Add Topic Input */}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={draftTopic[sIdx] || ''}
                                onChange={e => setDraftTopic(prev => ({ ...prev, [sIdx]: e.target.value }))}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddTopic(sIdx);
                                  }
                                }}
                                placeholder="Type a syllabus topic and click Add (or press Enter)..."
                                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddTopic(sIdx)}
                                className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-900 font-bold text-xs rounded-lg transition-colors cursor-pointer shrink-0"
                              >
                                + Add Topic
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: BOOKS & STUDY MATERIALS */}
              {editorTab === 'books' && (
                <div className="space-y-5 animate-in fade-in duration-100">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-amber-50/60 border border-amber-200 p-4 rounded-2xl">
                    <div>
                      <h4 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                        <BookMarked className="w-4 h-4 text-amber-700" /> Prescribed Books &amp; Reference Materials
                      </h4>
                      <p className="text-xs text-amber-800 mt-0.5">
                        List all textbooks, past papers, notes compendiums, and test kit manuals used in this course.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddBook}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Book / Material</span>
                    </button>
                  </div>

                  {/* Books List */}
                  <div className="space-y-3">
                    {booksList.length === 0 ? (
                      <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 space-y-2">
                        <BookMarked className="w-8 h-8 mx-auto text-slate-300" />
                        <p className="text-xs font-medium">No books specified yet.</p>
                        <button
                          type="button"
                          onClick={handleAddBook}
                          className="text-xs text-blue-600 font-bold hover:underline"
                        >
                          + Add First Prescribed Book
                        </button>
                      </div>
                    ) : (
                      booksList.map((book, bIdx) => (
                        <div key={bIdx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                            <div className="flex-1 w-full">
                              <input
                                type="text"
                                value={book.title}
                                onChange={e => handleUpdateBook(bIdx, 'title', e.target.value)}
                                placeholder="Book Title e.g. KPK Textbook Board Biology XI &amp; XII"
                                className="w-full px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white"
                              />
                            </div>
                            <div className="w-full sm:w-48">
                              <input
                                type="text"
                                value={book.authorOrPublisher}
                                onChange={e => handleUpdateBook(bIdx, 'authorOrPublisher', e.target.value)}
                                placeholder="Author / Publisher"
                                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                              />
                            </div>
                            <div className="w-full sm:w-40">
                              <select
                                value={book.type || 'Core Textbook'}
                                onChange={e => handleUpdateBook(bIdx, 'type', e.target.value)}
                                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white font-medium"
                              >
                                <option value="Core Textbook">Core Textbook</option>
                                <option value="Board Book">Board Book</option>
                                <option value="Past Papers Solution">Past Papers Solution</option>
                                <option value="Academy Notes">Academy Notes</option>
                                <option value="Reference Manual">Reference Manual</option>
                              </select>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveBook(bIdx)}
                              className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer self-end sm:self-auto"
                              title="Delete Book"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          
                          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                            <input
                              type="checkbox"
                              checked={book.isProvidedByAcademy ?? true}
                              onChange={e => handleUpdateBook(bIdx, 'isProvidedByAcademy', e.target.checked)}
                              className="rounded text-amber-600 focus:ring-amber-500"
                            />
                            <span>Provided by Academy in the student course kit</span>
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                            <label className="block text-[10px] font-bold text-slate-600 uppercase">Download access
                              <select value={book.downloadVisibility || 'everyone'} onChange={e => handleUpdateBook(bIdx, 'downloadVisibility', e.target.value)} className="mt-1 w-full px-3 py-2 text-xs font-medium normal-case rounded-lg border border-slate-300 bg-white">
                                <option value="everyone">Visitors and students</option><option value="visitors">Visitors (public download)</option><option value="students">Students only</option>
                              </select>
                            </label>
                            <div className="flex flex-col justify-end gap-1">
                              <label className="text-[10px] font-bold text-slate-600 uppercase">Upload PDF / book file</label>
                              <input type="file" accept=".pdf,.doc,.docx" onChange={e => { void handleUploadBookFile(bIdx, e.target.files?.[0]); e.currentTarget.value = ''; }} disabled={uploadingBookIndex !== null} className="w-full text-[11px] file:mr-2 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-blue-900 file:text-white disabled:opacity-50" />
                              {uploadingBookIndex === bIdx && <span className="text-[11px] text-blue-700 font-semibold">Uploading securely…</span>}
                              {book.fileAsset && <span className="text-[11px] text-emerald-700 font-semibold">Uploaded: {book.fileAsset.originalName}</span>}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 5: ELIGIBILITY & LEARNING OUTCOMES */}
              {editorTab === 'outcomes' && (
                <div className="space-y-4 animate-in fade-in duration-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Eligibility &amp; Admission Prerequisites (One criterion per line)
                    </label>
                    <textarea
                      rows={3}
                      value={eligibilityText}
                      onChange={e => setEligibilityText(e.target.value)}
                      placeholder="Minimum 65% aggregate in FSc Pre-Medical&#10;A-Level with IBCC Equivalence&#10;Age criteria compliant with admission regulations"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Key Learning Outcomes &amp; Skills Acquired (One outcome per line)
                    </label>
                    <textarea
                      rows={3}
                      value={outcomesText}
                      onChange={e => setOutcomesText(e.target.value)}
                      placeholder="Solve 200 competitive MCQs in under 3 hours with 90%+ target accuracy&#10;Master negative marking avoidance strategies&#10;Complete recall of high-frequency formulas and conceptual cycles"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Teaching Pedagogy &amp; Testing Methodology (One method per line)
                    </label>
                    <textarea
                      rows={3}
                      value={methodologyText}
                      onChange={e => setMethodologyText(e.target.value)}
                      placeholder="Daily 4-hour concept instruction with smart board demonstrations&#10;Weekly Saturday grand unit tests with computerized merit ranking&#10;Bi-weekly 1-on-1 counseling with top position holders"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-600 font-mono"
                    />
                  </div>
                </div>
              )}

              {/* TAB 6: FACULTY & FALLBACK SYLLABUS */}
              {editorTab === 'faculty' && (
                <div className="space-y-4 animate-in fade-in duration-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Assign Teaching Faculty</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50">
                      {facultyList.map(fac => {
                        const isChecked = assignedFacultyIds.includes(fac.id);
                        return (
                          <label 
                            key={fac.id}
                            className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                              isChecked ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleFaculty(fac.id)}
                              className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">{fac.name}</span>
                            <span className="text-[10px] text-slate-400">({fac.subject})</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                      Legacy Syllabus Text (Auto-generated fallback)
                    </label>
                    <textarea
                      rows={3}
                      value={syllabus}
                      onChange={e => setSyllabus(e.target.value)}
                      placeholder="One topic per line for legacy displays..."
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                    />
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Tab: <strong className="text-slate-800 uppercase">{editorTab}</strong>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsFormModalOpen(false)}
                    className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{editingProgram ? 'Save Program Changes' : 'Publish Coaching Program'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batches Management Modal */}
      {selectedProgramForBatches && (
        <ManageBatchesModal
          isOpen={!!selectedProgramForBatches}
          onClose={() => setSelectedProgramForBatches(null)}
          program={selectedProgramForBatches}
          onBatchUpdated={loadData}
        />
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteWarning(null);
        }}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.title || ''}
        itemType="coaching program"
        warningMessage={deleteWarning}
        isDeleting={isDeleting}
      />

      {/* Toast Notification */}
      <ToastNotification
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
