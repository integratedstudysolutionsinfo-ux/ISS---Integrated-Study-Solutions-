import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { ProgramCategory, CoachingProgram, ProgramBatch } from '../types';

// Predefined Seed Data for Categories
export const SEED_PROGRAM_CATEGORIES: ProgramCategory[] = [
  {
    id: 'cat-test-prep',
    name: 'Test Preparation',
    description: 'Cadet College admissions, ISSB, MDCAT, ECAT, NUMS, and Armed Forces entrance testing.',
    order: 1
  },
  {
    id: 'cat-tuition',
    name: 'School & College Tuition',
    description: 'FSc (Pre-Medical & Pre-Engineering), Matric Science, FBISE & Punjab Board coaching.',
    order: 2
  },
  {
    id: 'cat-languages',
    name: 'Languages & Skills',
    description: 'IELTS Academic & General Training, TOEFL, Spoken English and communication mastery.',
    order: 3
  }
];

// Predefined Seed Data for Programs
export const SEED_PROGRAMS: CoachingProgram[] = [
  {
    id: 'prog-mdcat-2026',
    title: 'MDCAT 2026 Comprehensive Preparation',
    slug: 'mdcat-2026',
    categoryId: 'cat-test-prep',
    categoryName: 'Test Preparation',
    description: 'Premier entrance test prep for PMDC MDCAT, NUMS, and provincial medical colleges with intensive mock exams and analytical reasoning drills.',
    duration: '6 Months Intensive',
    totalFee: 48000,
    syllabus: 'Biology: Cell Biology, Genetics, Physiology, Evolution & Biodiversity\nChemistry: Physical, Organic reaction mechanisms, Inorganic periodic trends\nPhysics: Mechanics, Waves, Thermodynamics, Electromagnetism & Modern Physics\nEnglish & Logical Reasoning: Critical analysis, vocabulary in context, syllogisms',
    facultyIds: ['faculty-1', 'faculty-2'],
    facultyNames: ['Prof. Dr. Ayesha Siddiqui', 'Engr. Bilal Ahmed'],
    isActive: true
  },
  {
    id: 'prog-cadet-prep',
    title: 'Cadet College Entrance Coaching (Class 8th & 1st Year)',
    slug: 'cadet-college-prep',
    categoryId: 'cat-test-prep',
    categoryName: 'Test Preparation',
    description: 'Rigorous academic and psychological preparation for entry into Cadet College Hasan Abdal, Petaro, Kohat, and Military College Jhelum.',
    duration: '4 to 6 Months',
    totalFee: 35000,
    syllabus: 'Mathematics: High-speed mental arithmetic, Algebra, Geometry, Word problems\nEnglish: Essays, grammar rules, letter writing, comprehension\nUrdu: Insha-pardazi, grammar, idioms, poetic explanation\nGeneral Science: Biology basics, physics laws, elementary chemistry\nIntelligence Tests: Verbal & Non-Verbal matrix patterns\nPersonality grooming & Principal mock interviews',
    facultyIds: ['faculty-1', 'faculty-3'],
    facultyNames: ['Prof. Dr. Ayesha Siddiqui', 'Col. (R) Tariq Mahmood'],
    isActive: true
  },
  {
    id: 'prog-issb-mastery',
    title: 'ISSB (Armed Forces Selection Board) Masterclass',
    slug: 'issb-masterclass',
    categoryId: 'cat-test-prep',
    categoryName: 'Test Preparation',
    description: 'Comprehensive psychological profiling, outdoor GTO ground tasks, and Deputy President interview coaching conducted by retired military psychologists.',
    duration: '4 Weeks Intensive',
    totalFee: 28000,
    syllabus: 'Psychological Tests: Word Association Test (WAT), Thematic Apperception Test (TAT), Situation Reaction Tests (SRT), Self Description\nGTO Tasks: Command Tasks, Group Planning Exercises, Progressive Group Tasks, Half Group Tasks\nObstacle Course: Full outdoor obstacle drills and physical stamina training\nInterview Drills: Dyadic interview techniques with retired psychologist officers',
    facultyIds: ['faculty-3'],
    facultyNames: ['Col. (R) Tariq Mahmood'],
    isActive: true
  },
  {
    id: 'prog-fsc-tuition',
    title: 'FSc Pre-Medical & Pre-Engineering (Part I & II)',
    slug: 'fsc-pre-med-pre-eng',
    categoryId: 'cat-tuition',
    categoryName: 'School & College Tuition',
    description: 'Dedicated evening coaching for FBISE and Punjab Board students emphasizing core conceptual mastery and board paper presentation techniques.',
    duration: '1 Academic Year',
    totalFee: 42000,
    syllabus: 'Physics: Complete theoretical framework, conceptual numerical problems, laboratory demonstrations\nChemistry: Stoichiometry, organic synthesis pathways, equilibrium dynamics\nMathematics / Biology: Advanced problem sets, anatomical diagrams, genetics\nPeshawar & Charsadda Board exam presentation workshops and past papers marathon',
    facultyIds: ['faculty-2', 'faculty-1'],
    facultyNames: ['Engr. Bilal Ahmed', 'Prof. Dr. Ayesha Siddiqui'],
    isActive: true
  },
  {
    id: 'prog-matric-science',
    title: 'Matric 9th & 10th Science Intensive Coaching',
    slug: 'matric-science-prep',
    categoryId: 'cat-tuition',
    categoryName: 'School & College Tuition',
    description: 'Focused academic coaching covering Federal & Punjab Board syllabus with daily quizzes, conceptual clarity, and past 10 years question drills.',
    duration: '1 Academic Year',
    totalFee: 32000,
    syllabus: 'Mathematics: Equations, Matrices, Trigonometry, Theorems revision\nPhysics: Units, kinematics, dynamics, light, electricity\nChemistry: Periodic table, atomic structure, acids and bases\nBiology / Computer Science: Detailed syllabus coverage with weekly objective testing',
    facultyIds: ['faculty-2'],
    facultyNames: ['Engr. Bilal Ahmed'],
    isActive: true
  },
  {
    id: 'prog-ielts-band',
    title: 'IELTS Academic & General (Target Band 7.5+)',
    slug: 'ielts-band-mastery',
    categoryId: 'cat-languages',
    categoryName: 'Languages & Skills',
    description: 'Expert IELTS coaching for immigration and university study abroad featuring simulated mock listening, reading, writing, and 1-on-1 speaking interviews.',
    duration: '8 Weeks',
    totalFee: 26000,
    syllabus: 'Listening: Native speaker accents (British, Australian, American), note-taking methods\nReading: Skimming and scanning scientific articles, Headings matching, True/False/Not Given\nWriting: Task 1 data analytics & Task 2 structured argumentative essays\nSpeaking: 1-on-1 fluency drills, pronunciation correction, topic cards practice',
    facultyIds: ['faculty-1'],
    facultyNames: ['Prof. Dr. Ayesha Siddiqui'],
    isActive: true
  }
];

// Predefined Seed Data for Batches
export const SEED_BATCHES: ProgramBatch[] = [
  {
    id: 'batch-mdcat-morning',
    programId: 'prog-mdcat-2026',
    programTitle: 'MDCAT 2026 Comprehensive Preparation',
    name: 'Morning Alpha Batch (Mon-Thu)',
    schedule: 'Mon, Tue, Wed, Thu · 08:30 AM - 12:30 PM',
    capacity: 35,
    enrolledStudentIds: ['std-1', 'std-2', 'std-3', 'std-4', 'std-5'],
    isActive: true
  },
  {
    id: 'batch-mdcat-evening',
    programId: 'prog-mdcat-2026',
    programTitle: 'MDCAT 2026 Comprehensive Preparation',
    name: 'Evening Beta Batch (Mon-Fri)',
    schedule: 'Mon to Fri · 04:00 PM - 07:30 PM',
    capacity: 30,
    enrolledStudentIds: ['std-6', 'std-7'],
    isActive: true
  },
  {
    id: 'batch-cadet-regular',
    programId: 'prog-cadet-prep',
    programTitle: 'Cadet College Entrance Coaching (Class 8th & 1st Year)',
    name: 'Cadet College Regular Batch',
    schedule: 'Mon to Sat · 03:00 PM - 06:30 PM',
    capacity: 25,
    enrolledStudentIds: ['std-1', 'std-3', 'std-8'],
    isActive: true
  },
  {
    id: 'batch-issb-fasttrack',
    programId: 'prog-issb-mastery',
    programTitle: 'ISSB (Armed Forces Selection Board) Masterclass',
    name: 'ISSB 4-Week FastTrack',
    schedule: 'Mon to Fri · 04:30 PM - 08:00 PM + Sat Ground',
    capacity: 20,
    enrolledStudentIds: ['std-2', 'std-5'],
    isActive: true
  },
  {
    id: 'batch-fsc-morning',
    programId: 'prog-fsc-tuition',
    programTitle: 'FSc Pre-Medical & Pre-Engineering (Part I & II)',
    name: 'FSc 1st Year Morning Session',
    schedule: 'Mon to Fri · 09:00 AM - 01:00 PM',
    capacity: 40,
    enrolledStudentIds: ['std-4', 'std-6'],
    isActive: true
  },
  {
    id: 'batch-ielts-evening',
    programId: 'prog-ielts-band',
    programTitle: 'IELTS Academic & General (Target Band 7.5+)',
    name: 'IELTS Evening Band 7.5+ Group',
    schedule: 'Tue, Thu, Sat · 06:00 PM - 08:30 PM',
    capacity: 18,
    enrolledStudentIds: ['std-7', 'std-8'],
    isActive: true
  }
];

// Helper: Ensure Database Initialized
async function ensureSeedData() {
  try {
    const catSnap = await getDocs(collection(db, 'program_categories'));
    if (catSnap.empty) {
      for (const cat of SEED_PROGRAM_CATEGORIES) {
        await setDoc(doc(db, 'program_categories', cat.id), {
          ...cat,
          createdAt: serverTimestamp()
        });
      }
    }

    const progSnap = await getDocs(collection(db, 'programs'));
    if (progSnap.empty) {
      for (const p of SEED_PROGRAMS) {
        await setDoc(doc(db, 'programs', p.id), {
          ...p,
          createdAt: serverTimestamp()
        });
      }
    }

    const batchSnap = await getDocs(collection(db, 'batches'));
    if (batchSnap.empty) {
      for (const b of SEED_BATCHES) {
        await setDoc(doc(db, 'batches', b.id), {
          ...b,
          createdAt: serverTimestamp()
        });
      }
    }
  } catch (err) {
    console.warn("Could not auto-seed programs data:", err);
  }
}

// -------------------------------------------------------------
// 1. Program Categories CRUD
// -------------------------------------------------------------

export async function getProgramCategories(): Promise<ProgramCategory[]> {
  try {
    await ensureSeedData();
    const snap = await getDocs(collection(db, 'program_categories'));
    if (snap.empty) return SEED_PROGRAM_CATEGORIES;
    const cats = snap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramCategory));
    return cats.sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (err) {
    console.error("Error fetching program categories:", err);
    return SEED_PROGRAM_CATEGORIES;
  }
}

export async function createProgramCategory(data: Omit<ProgramCategory, 'id'>): Promise<ProgramCategory> {
  const docRef = await addDoc(collection(db, 'program_categories'), {
    ...data,
    createdAt: serverTimestamp()
  });
  return { id: docRef.id, ...data };
}

export async function updateProgramCategory(id: string, data: Partial<ProgramCategory>): Promise<void> {
  await updateDoc(doc(db, 'program_categories', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteProgramCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'program_categories', id));
}

// -------------------------------------------------------------
// 2. Coaching Programs CRUD
// -------------------------------------------------------------

export async function getCoachingPrograms(categoryId?: string, status?: 'all' | 'active' | 'inactive'): Promise<CoachingProgram[]> {
  try {
    await ensureSeedData();
    const snap = await getDocs(collection(db, 'programs'));
    let progs: CoachingProgram[] = [];

    if (snap.empty) {
      progs = [...SEED_PROGRAMS];
    } else {
      progs = snap.docs.map(d => ({ id: d.id, ...d.data() } as CoachingProgram));
    }

    if (categoryId && categoryId !== 'all') {
      progs = progs.filter(p => p.categoryId === categoryId || p.categoryName === categoryId);
    }

    if (status && status !== 'all') {
      const wantActive = status === 'active';
      progs = progs.filter(p => p.isActive === wantActive);
    }

    return progs;
  } catch (err) {
    console.error("Error fetching programs:", err);
    return SEED_PROGRAMS;
  }
}

export async function getProgramById(id: string): Promise<CoachingProgram | null> {
  try {
    const docRef = doc(db, 'programs', id);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as CoachingProgram;
    }
    return SEED_PROGRAMS.find(p => p.id === id) || null;
  } catch (err) {
    return SEED_PROGRAMS.find(p => p.id === id) || null;
  }
}

export async function getProgramBySlug(slug: string): Promise<CoachingProgram | null> {
  try {
    const progs = await getCoachingPrograms();
    return progs.find(p => p.slug === slug || p.id === slug) || null;
  } catch (err) {
    return SEED_PROGRAMS.find(p => p.slug === slug || p.id === slug) || null;
  }
}

export async function createCoachingProgram(data: Omit<CoachingProgram, 'id'>): Promise<CoachingProgram> {
  const docRef = await addDoc(collection(db, 'programs'), {
    ...data,
    createdAt: serverTimestamp()
  });
  return { id: docRef.id, ...data };
}

export async function updateCoachingProgram(id: string, data: Partial<CoachingProgram>): Promise<void> {
  await updateDoc(doc(db, 'programs', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteCoachingProgram(id: string): Promise<void> {
  await deleteDoc(doc(db, 'programs', id));
  // Clean up batches associated with this program
  try {
    const bSnap = await getDocs(query(collection(db, 'batches'), where('programId', '==', id)));
    for (const d of bSnap.docs) {
      await deleteDoc(doc(db, 'batches', d.id));
    }
  } catch (err) {
    console.warn("Error deleting program batches:", err);
  }
}

// -------------------------------------------------------------
// 3. Batches CRUD
// -------------------------------------------------------------

export async function getBatchesByProgram(programId: string): Promise<ProgramBatch[]> {
  try {
    await ensureSeedData();
    const snap = await getDocs(query(collection(db, 'batches'), where('programId', '==', programId)));
    if (snap.empty) {
      return SEED_BATCHES.filter(b => b.programId === programId);
    }
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramBatch));
  } catch (err) {
    console.error("Error fetching batches:", err);
    return SEED_BATCHES.filter(b => b.programId === programId);
  }
}

export async function getAllBatches(): Promise<ProgramBatch[]> {
  try {
    await ensureSeedData();
    const snap = await getDocs(collection(db, 'batches'));
    if (snap.empty) return SEED_BATCHES;
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as ProgramBatch));
  } catch (err) {
    console.error("Error fetching all batches:", err);
    return SEED_BATCHES;
  }
}

export async function createBatch(data: Omit<ProgramBatch, 'id'>): Promise<ProgramBatch> {
  const docRef = await addDoc(collection(db, 'batches'), {
    ...data,
    enrolledStudentIds: data.enrolledStudentIds || [],
    createdAt: serverTimestamp()
  });
  return { id: docRef.id, ...data };
}

export async function updateBatch(id: string, data: Partial<ProgramBatch>): Promise<void> {
  await updateDoc(doc(db, 'batches', id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteBatch(id: string): Promise<void> {
  await deleteDoc(doc(db, 'batches', id));
}

// Helper to fetch details of students enrolled in a batch
export async function getBatchEnrolledStudents(studentIds: string[]): Promise<any[]> {
  if (!studentIds || studentIds.length === 0) return [];
  try {
    const studentsSnap = await getDocs(collection(db, 'students'));
    if (studentsSnap.empty) {
      // Fallback dummy roster
      return studentIds.map((id, index) => ({
        id,
        fullName: `Cadet Student ${index + 1}`,
        rollNumber: `ISS-2026-${1000 + index}`,
        email: `student${index + 1}@iss.edu.pk`,
        contactNumber: `+92 300 123456${index}`,
        status: 'ACTIVE'
      }));
    }
    const all = studentsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    const filtered = all.filter(s => studentIds.includes(s.id));
    if (filtered.length > 0) return filtered;
    
    return studentIds.map((id, index) => ({
      id,
      fullName: `Cadet Student ${index + 1}`,
      rollNumber: `ISS-2026-${1000 + index}`,
      email: `student${index + 1}@iss.edu.pk`,
      contactNumber: `+92 300 123456${index}`,
      status: 'ACTIVE'
    }));
  } catch (err) {
    return [];
  }
}
