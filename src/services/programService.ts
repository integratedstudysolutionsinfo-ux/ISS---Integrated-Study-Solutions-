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
    description: 'Cadet College admissions, Public Service Commission, MDCAT, ECAT, NUMS, and competitive entrance testing.',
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
    paymentFrequency: 'total-course',
    syllabus: 'Biology: Cell Biology, Genetics, Physiology, Evolution & Biodiversity\nChemistry: Physical, Organic reaction mechanisms, Inorganic periodic trends\nPhysics: Mechanics, Waves, Thermodynamics, Electromagnetism & Modern Physics\nEnglish & Logical Reasoning: Critical analysis, vocabulary in context, syllogisms',
    classScheduleDetails: 'Mon to Fri · Morning (08:30 AM - 12:30 PM) or Evening (03:30 PM - 07:30 PM)',
    certificateAwarded: 'Certificate of Academic Distinction & Medical Entrance Readiness',
    feeStructure: [
      { title: 'Core Faculty Masterclass Tuition', amount: 32000, periodicity: 'one-time', description: 'Comprehensive theoretical coaching and daily problem-solving lectures across all 4 subjects' },
      { title: 'Academy Registration & Enrolment', amount: 3000, periodicity: 'one-time', description: 'Student ID card issuance, portal credentials, and orientation kit' },
      { title: '4-Volume Study Guides & High-Yield MCQs Bank', amount: 6000, periodicity: 'one-time', description: 'Full printed course materials, formula summaries, and mind maps' },
      { title: '12 Full-Length PMDC Diagnostic Mock Exam Series', amount: 7000, periodicity: 'one-time', description: 'Simulated OMR sheet evaluations with computerized comparative merit ranking' }
    ],
    feeNotes: 'Merit-based scholarships up to 50% available based on screening test. Sibling discount of 10% applies. Fee can be paid in 2 equal monthly installments.',
    subjects: [
      {
        name: 'Biology',
        code: 'BIO-PMDC',
        totalHours: '50 Hours',
        topics: [
          'Cell Structure, Function & Organelles',
          'Biological Molecules & Enzymology',
          'Bioenergetics, Photosynthesis & Cellular Respiration',
          'Nervous & Chemical Coordination in Humans',
          'Circulation, Lymphatic System & Immunity',
          'Genetics, DNA Replication & Recombinant Technology',
          'Evolution, Biodiversity & Human Reproduction'
        ],
        learningOutcomes: ['Instant recall of anatomical cycles', 'Flawless identification of enzyme kinetics and diagrams']
      },
      {
        name: 'Chemistry',
        code: 'CHEM-PMDC',
        totalHours: '45 Hours',
        topics: [
          'Stoichiometry & Atomic Structure',
          'Chemical Bonding, Hybridization & Molecular Geometry',
          'Gases, Liquids, Solids & Phase Changes',
          'Chemical Equilibrium & Le Chatelier Principle',
          'Reaction Kinetics & Catalysis',
          'Thermochemistry, Hess Law & Electrochemistry',
          'Alkanes, Alkenes, Alkynes & Arenes Mechanisms',
          'Alkyl Halides, Alcohols, Aldehydes & Carboxylic Acids'
        ],
        learningOutcomes: ['Master organic synthesis roadmaps', 'Solve complex physical numerical equations in under 45 seconds']
      },
      {
        name: 'Physics',
        code: 'PHY-PMDC',
        totalHours: '45 Hours',
        topics: [
          'Vectors, Equilibrium & Newton Laws',
          'Work, Energy, Power & Gravitation',
          'Circular Motion & Angular Momentum',
          'Fluid Dynamics, Viscosity & Bernoulli Principle',
          'Oscillations, Simple Harmonic Motion & Doppler Waves',
          'Current Electricity, Kirchhoff Rules & Capacitors',
          'Electromagnetism, Faraday Law & Induction',
          'Nuclear Physics, Half-Life & Quantum Radiation'
        ],
        learningOutcomes: ['Unit conversion shortcuts without calculators', 'Rapid graphical analysis of kinematics & electrical circuits']
      },
      {
        name: 'English & Logical Reasoning',
        code: 'ENG-LOGIC',
        totalHours: '25 Hours',
        topics: [
          'PMDC High-Frequency 500 Vocabulary Words in Context',
          'Subject-Verb Agreement, Pronoun Antecedents & Modifiers',
          'Sentence Correction & Error Detection Strategies',
          'Reading Comprehension & Central Idea Deduction',
          'Logical Syllogisms, Venn Diagrams & Analytical Deductions'
        ],
        learningOutcomes: ['Eliminate common distractor options', 'Solve reasoning puzzles within 40 seconds']
      }
    ],
    books: [
      { title: 'KPK Textbook Board Biology (Class XI & XII)', authorOrPublisher: 'KPK Textbook Board', type: 'Board Book', isProvidedByAcademy: true },
      { title: 'PMDC MDCAT High-Yield Question Bank (5000+ MCQs)', authorOrPublisher: 'ISS Medical Faculty', type: 'Academy Notes', isProvidedByAcademy: true },
      { title: 'Conceptual Organic Chemistry for Medical Entrants', authorOrPublisher: 'National Book Foundation', type: 'Core Textbook', isProvidedByAcademy: false },
      { title: 'Past 10 Years PMDC & NUMS Solved Papers with Explanations', authorOrPublisher: 'ISS Publications', type: 'Past Papers Solution', isProvidedByAcademy: true }
    ],
    eligibilityCriteria: [
      'FSc Pre-Medical with minimum 65% aggregate marks (completed or waiting for 2nd year results)',
      'A-Level students with Biology, Chemistry & Physics (Equivalence certificate from IBCC required)',
      'Minimum age 16 years at the time of entry test registration'
    ],
    learningOutcomes: [
      'Speed mastery: Solve 200 PMDC MCQs within 180 minutes with 90%+ target accuracy',
      'Cognitive stamina to sustain peak intellectual focus throughout high-stakes exam day',
      'Conceptual command across all 68 micro-domains stipulated in the PMDC test syllabus'
    ],
    pedagogyMethodology: [
      'Daily 4 hours of interactive concept lectures with real-time digital board illustrations',
      'Daily 30-minute diagnostic quiz on topics taught in the previous session',
      'Weekly Saturday grand cumulative unit tests with computer-scored merit rosters',
      'Bi-weekly 1-on-1 counseling with current medical college position holders'
    ],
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
    description: 'Rigorous academic, intelligence, and psychological preparation for entry into Cadet College Hasan Abdal, Kohat, Petaro, and Military College Jhelum.',
    duration: '4 to 6 Months',
    totalFee: 8500,
    paymentFrequency: 'monthly',
    syllabus: 'Mathematics: High-speed mental arithmetic, Algebra, Geometry, Word problems\nEnglish: Essays, grammar rules, letter writing, comprehension\nUrdu: Insha-pardazi, grammar, idioms, poetic explanation\nGeneral Science: Biology basics, physics laws, elementary chemistry\nIntelligence Tests: Verbal & Non-Verbal matrix patterns\nPersonality grooming & Principal mock interviews',
    classScheduleDetails: 'Mon to Sat · 03:00 PM - 06:30 PM (Physical Drills on Saturday mornings)',
    certificateAwarded: 'Cadet College Selection Readiness Certification',
    feeStructure: [
      { title: 'Academic Tuition & Intelligence Coaching', amount: 6000, periodicity: 'monthly', description: 'Math, English, Urdu, General Science & Intelligence matrix coaching' },
      { title: 'Physical Conditioning & Obstacle Grounds Drill', amount: 1500, periodicity: 'monthly', description: 'Outdoor physical agility, running stamina, and posture grooming' },
      { title: 'Daily Test Series Stationery & Monthly Assessment Kit', amount: 1000, periodicity: 'monthly', description: 'Weekly question sets, OMR evaluation, and monthly progress cards' }
    ],
    feeNotes: 'Billed monthly. Outstation hostel accommodation, hygienic mess, and 24/7 warden supervision available at PKR 18,000/month.',
    subjects: [
      {
        name: 'Mathematics',
        code: 'MATH-CADET',
        totalHours: '40 Hours',
        topics: [
          'High-speed Mental Arithmetic & Fractions',
          'Algebraic Expressions, Linear Equations & Factorization',
          'Geometry: Triangles, Angles, Areas & Volumes',
          'Percentages, Profit & Loss, Ratio & Proportion',
          'Unitary Method & Challenging Word Problems'
        ],
        learningOutcomes: ['Calculator-free mental calculations in under 30 seconds', 'Step-by-step presentation for full marks']
      },
      {
        name: 'English Language & Composition',
        code: 'ENG-CADET',
        totalHours: '35 Hours',
        topics: [
          'Descriptive, Narrative & Argumentative Essay Composition',
          'Grammar Fundamentals: All 12 Tenses, Active & Passive Voice',
          'Direct & Indirect Speech Rules and Conversions',
          'Formal Letter, Application & Story Writing',
          'Unseen Comprehension Passages & Summary Writing'
        ],
        learningOutcomes: ['Rich vocabulary usage and error-free sentence framing', 'High-scoring essay structure']
      },
      {
        name: 'Urdu (Insha & Qawaid)',
        code: 'URD-CADET',
        totalHours: '30 Hours',
        topics: [
          'Insha-pardazi: Urdu Mazmoon Naweesi on Current Themes',
          'Khatoot-Naweesi (Letters) & Darkhwast (Applications)',
          'Qawaid: Ism, Zameer, Sifat, Tazkeer-o-Tanees, Mutazad & Mutaradif',
          'Ash\'aar ki Tashreeh & Markazi Khayal',
          'Urdu Imla (Spellings) & Muhawarat ka Jumlon mein Istemal'
        ],
        learningOutcomes: ['Fluent, expressive Urdu handwriting and prose delivery', 'Complete grasp of board grammar rules']
      },
      {
        name: 'General Science',
        code: 'SCI-CADET',
        totalHours: '25 Hours',
        topics: [
          'Human Organ Systems (Digestive, Respiratory, Circulatory)',
          'Ecosystems, Food Chains & Environmental Adaptations',
          'Matter, Elements, Compounds, Mixtures & Solutions',
          'Force, Friction, Pressure, Sound, Light & Magnetism'
        ],
        learningOutcomes: ['Precise scientific definitions and labeled anatomical diagrams']
      },
      {
        name: 'Intelligence & Personality Grooming',
        code: 'INTEL-CADET',
        totalHours: '20 Hours',
        topics: [
          'Verbal Intelligence: Number Series, Word Analogies, Coding/Decoding',
          'Non-Verbal Intelligence: Pattern Matrices, Spatial Rotation, Odd One Out',
          'Principal & Defense Officer Mock Interview Rounds',
          'Physical Bearing, Eye Contact, Posture & Table Manners'
        ],
        learningOutcomes: ['95%+ score in Intelligence screening matrix tests', 'Confident, disciplined presence during interviews']
      }
    ],
    books: [
      { title: 'Federal & KPK Board Class 7th & 8th Mathematics & English', authorOrPublisher: 'Federal / KPK Textbook Board', type: 'Board Book', isProvidedByAcademy: true },
      { title: 'ISS Cadet College Comprehensive Entrance Guidebook', authorOrPublisher: 'ISS Senior Faculty', type: 'Academy Notes', isProvidedByAcademy: true },
      { title: 'Cadet Colleges Past 10 Years Solved Papers Compendium', authorOrPublisher: 'Dogar Brothers & ISS Research Wing', type: 'Past Papers Solution', isProvidedByAcademy: true },
      { title: 'Verbal & Non-Verbal Intelligence Practice Manual', authorOrPublisher: 'Col. (R) Tariq Mahmood', type: 'Reference Manual', isProvidedByAcademy: true }
    ],
    eligibilityCriteria: [
      'For Class 8th Entry: Age between 11.5 and 13.5 years on 1st April of entry year',
      'For 1st Year Entry: Passed Matric with minimum 75% marks and age under 17 years',
      'Good physical health, normal eyesight (glasses within limits permissible by colleges)'
    ],
    learningOutcomes: [
      'Complete mastery of entrance test syllabi across Hasan Abdal, Kohat, and MCJ',
      'Sharp verbal and non-verbal reasoning aptitude under time constraints',
      'Leadership demeanor and polite, assertive conversational English'
    ],
    pedagogyMethodology: [
      'Classroom lectures with daily board drills followed by targeted homework',
      'Weekly Sunday simulated entrance test modeled on actual Cadet College question papers',
      'Physical stamina runs and posture correction under supervision of ex-military instructors',
      'Video-recorded mock interviews with comprehensive personalized feedback'
    ],
    facultyIds: ['faculty-1', 'faculty-3'],
    facultyNames: ['Prof. Dr. Ayesha Siddiqui', 'Col. (R) Tariq Mahmood'],
    isActive: true
  },
  {
    id: 'prog-psc-mastery',
    title: 'Public Service Commission (KPPSC / FPSC) Masterclass',
    slug: 'public-service-commission-masterclass',
    categoryId: 'cat-test-prep',
    categoryName: 'Test Preparation',
    description: 'Comprehensive preparation for Provincial & Federal Public Service Commission competitive exams, screening tests, analytical essay writing, and interview guidance.',
    duration: '8 Weeks Comprehensive',
    totalFee: 24000,
    paymentFrequency: 'quarterly',
    syllabus: 'General Knowledge & Current Affairs: Pakistan Affairs, International Relations, Everyday Science\nEnglish Essay & Precis: Analytical essay writing, comprehension, composition rules\nScreening Test Techniques: Rapid MCQs strategy, past paper solution marathons\nInterview Preparation: Mock panels, personality grooming, dyadic interview drills',
    classScheduleDetails: 'Mon to Fri · 04:30 PM - 08:00 PM (Designed for working graduates)',
    certificateAwarded: 'Public Service Commission Preparatory Diploma',
    feeStructure: [
      { title: 'Quarterly Tuition & Analytical Seminars', amount: 18000, periodicity: 'quarterly', description: 'In-depth seminar instruction on Pakistan Affairs, Current Affairs, English & General Knowledge' },
      { title: 'Exclusive Research Dossiers & Monthly Digests', amount: 3500, periodicity: 'one-time', description: 'Updated socio-economic dossiers, foreign policy analysis papers & past exam solutions' },
      { title: 'Mock Interview Panels with Veteran Civil Officers', amount: 2500, periodicity: 'quarterly', description: 'Dyadic panel simulation with structured grading rubrics and recorded review' }
    ],
    feeNotes: 'Investment is billed quarterly (every 3 months). Flexible installment arrangements available upon request.',
    subjects: [
      {
        name: 'Pakistan Affairs & Geopolitics',
        code: 'PSC-PA',
        totalHours: '40 Hours',
        topics: [
          'Ideology of Pakistan, 1940 Resolution & Independence Movement',
          'Constitutional History: 1956, 1962 & 1973 Constitution (Amendments 18th to 26th)',
          'Economy of Pakistan: Fiscal Deficit, Energy Crisis & IMF Programs',
          'Foreign Policy: Pakistan Relations with US, China (CPEC), Central Asia & Middle East',
          'Internal Security, Water Scarcity & National Integration'
        ],
        learningOutcomes: ['Synthesize multi-dimensional historical arguments with statistical evidence']
      },
      {
        name: 'English Essay & Precis Composition',
        code: 'PSC-ENG',
        totalHours: '35 Hours',
        topics: [
          'Analytical Essay Writing: Outline Formulation & Thesis Statements',
          'Socio-Economic, Democratic & Educational Thematic Essays',
          'Precis Writing: 1/3rd Rule, Sentence Compression & Title Selection',
          'Grammar, Sentence Correction, Prepositions & Pair of Words',
          'Reading Comprehension & Critical Analysis'
        ],
        learningOutcomes: ['Write a coherent 2000-word essay in 2 hours', 'Produce a crisp precis in 25 minutes']
      },
      {
        name: 'Everyday Science & General Ability',
        code: 'PSC-SCI',
        totalHours: '30 Hours',
        topics: [
          'Physical Sciences: Universe, Solar System, Plate Tectonics & Climate Change',
          'Biological Sciences: Human Physiology, Vitamins, Diseases & Nutrition',
          'Information Technology: Hardware, Cloud Computing, AI & Cybersecurity',
          'Quantitative Reasoning: Basic Math, Probability, Percentages & Logic'
        ],
        learningOutcomes: ['Answer everyday science objective questions with 90%+ confidence']
      },
      {
        name: 'Viva Voce & Personality Assessment',
        code: 'PSC-VIVA',
        totalHours: '20 Hours',
        topics: [
          'Panel Interview Etiquette & Non-Verbal Communication',
          'Administrative Ethics, Case Scenarios & Decision Making',
          'Opinion Articulation on Sensitive National Dilemmas',
          'Individual Psychological Profiling & Self-Correction'
        ],
        learningOutcomes: ['Composed demeanor and structured responses under panel scrutiny']
      }
    ],
    books: [
      { title: 'Trek to Pakistan (1857 - 1947)', authorOrPublisher: 'Prof. Ahmad Saeed', type: 'Core Textbook', isProvidedByAcademy: true },
      { title: 'Exploring the World of English', authorOrPublisher: 'Saadat Ali Shah', type: 'Reference Manual', isProvidedByAcademy: true },
      { title: 'Everyday Science Comprehensive Compendium', authorOrPublisher: 'ISS Senior Civil Faculty', type: 'Academy Notes', isProvidedByAcademy: true },
      { title: 'KPPSC & FPSC General Recruitment 10-Year Solved Papers', authorOrPublisher: 'ISS Research Wing', type: 'Past Papers Solution', isProvidedByAcademy: true },
      { title: 'Jahangir World Times Current Affairs Archives', authorOrPublisher: 'JWT Publications', type: 'Reference Manual', isProvidedByAcademy: false }
    ],
    eligibilityCriteria: [
      'Bachelor’s Degree (14 or 16 years education) with minimum 2nd Division from HEC recognized university',
      'Age limit as prescribed by relevant KPPSC or FPSC recruitment advertisement'
    ],
    learningOutcomes: [
      'High-scoring analytical essay writing skill with contemporary citations',
      'Exemplary performance in one-paper General Knowledge screening tests',
      'Refined communication poise aligned with public sector leadership requirements'
    ],
    pedagogyMethodology: [
      'Interactive lectures with daily current affairs discussion and critical debating',
      'Weekly essay checking with detailed margins notes and one-on-one critique sessions',
      'Mock written screening tests every alternate week on OMR sheets',
      'Live mock panel interviews presided over by retired civil servants'
    ],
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
    description: 'Dedicated evening coaching for FBISE and Punjab/KPK Board students emphasizing core conceptual mastery and board paper presentation techniques.',
    duration: '1 Academic Year',
    totalFee: 42000,
    paymentFrequency: 'annually',
    syllabus: 'Physics: Complete theoretical framework, conceptual numerical problems, laboratory demonstrations\nChemistry: Stoichiometry, organic synthesis pathways, equilibrium dynamics\nMathematics / Biology: Advanced problem sets, anatomical diagrams, genetics\nPeshawar & Charsadda Board exam presentation workshops and past papers marathon',
    classScheduleDetails: 'Mon to Fri · 03:30 PM - 07:30 PM',
    certificateAwarded: 'FSc Academic Coaching Distinction Certificate',
    feeStructure: [
      { title: 'Annual Tuition for 4 Science Subjects', amount: 32000, periodicity: 'annually', description: 'Covers Physics, Chemistry, Biology/Math, and English across the entire academic year' },
      { title: 'Lab Demonstrations & Practical Notebook Guidance', amount: 4000, periodicity: 'annually', description: 'Hands-on laboratory apparatus demonstrations and practical exam drills' },
      { title: 'Monthly Grand Test Series & Board Exam Model Papers', amount: 6000, periodicity: 'annually', description: 'Comprehensive subjective paper evaluations by senior board examiners' }
    ],
    feeNotes: 'Annual investment payable in 3 easy installments. 15% concession for students with 90%+ marks in Matric.',
    subjects: [
      {
        name: 'Physics (XI & XII)',
        code: 'PHY-FSC',
        totalHours: '80 Hours',
        topics: ['Measurements & Vectors', 'Force, Motion & Work Energy', 'Circular & Wave Motion', 'Thermodynamics & Heat', 'Electrostatics & Current', 'Electromagnetism & Electronics', 'Modern Physics & Nuclear Physics']
      },
      {
        name: 'Chemistry (XI & XII)',
        code: 'CHEM-FSC',
        totalHours: '80 Hours',
        topics: ['Basic Chemical Concepts', 'States of Matter & Atomic Structure', 'Chemical Equilibrium & Kinetics', 'Inorganic Periodic Trends', 'Aliphatic & Aromatic Hydrocarbons', 'Functional Groups & Organic Synthesis']
      },
      {
        name: 'Biology / Mathematics (XI & XII)',
        code: 'BIO-MATH-FSC',
        totalHours: '80 Hours',
        topics: ['Cell Biology & Genetics / Functions & Limits', 'Human Physiology / Differentiation & Integration', 'Biotechnology / Analytic Geometry & Conic Sections', 'Ecology / Vectors & Linear Programming']
      }
    ],
    books: [
      { title: 'KPK / Federal Board Science Textbooks (XI & XII)', authorOrPublisher: 'Textbook Board', type: 'Board Book', isProvidedByAcademy: true },
      { title: 'ISS Chapter-Wise Conceptual Numerical & Solved Guides', authorOrPublisher: 'ISS Senior Faculty', type: 'Academy Notes', isProvidedByAcademy: true },
      { title: 'Past 10 Years Board Solved Papers with Marking Schemes', authorOrPublisher: 'ISS Publications', type: 'Past Papers Solution', isProvidedByAcademy: true }
    ],
    eligibilityCriteria: [
      'Enrolled in FSc Pre-Medical or Pre-Engineering Part 1 or Part 2 in FBISE / BISE Peshawar / Charsadda',
      'Minimum 60% marks in Matriculation'
    ],
    learningOutcomes: [
      'Secure 90%+ marks in Board Examinations with flawless answer sheet presentation',
      'Build strong foundational concepts that translate smoothly into MDCAT / ECAT success'
    ],
    pedagogyMethodology: [
      'Comprehensive textbook syllabus coverage with daily concept explanations',
      'Daily 20-minute board presentation tips and handwriting refinement',
      'Weekly Sunday chapter-wise examinations graded according to official board criteria'
    ],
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
    description: 'Focused academic coaching covering Federal & Provincial Board syllabus with daily quizzes, conceptual clarity, and past 10 years question drills.',
    duration: '1 Academic Year',
    totalFee: 4500,
    paymentFrequency: 'monthly',
    syllabus: 'Mathematics: Equations, Matrices, Trigonometry, Theorems revision\nPhysics: Units, kinematics, dynamics, light, electricity\nChemistry: Periodic table, atomic structure, acids and bases\nBiology / Computer Science: Detailed syllabus coverage with weekly objective testing',
    classScheduleDetails: 'Mon to Fri · 04:00 PM - 07:00 PM',
    certificateAwarded: 'Matric Science Achievement Certificate',
    feeStructure: [
      { title: 'Monthly Tuition for 4 Science Subjects', amount: 3500, periodicity: 'monthly', description: 'Covers Mathematics, Physics, Chemistry, and Biology/Computer' },
      { title: 'Test Series & Monthly Progress Report', amount: 1000, periodicity: 'monthly', description: 'Weekly tests, parent-teacher meetings, and performance analytics' }
    ],
    feeNotes: 'Billed monthly. Special discounts for siblings studying together at ISS Academy.',
    subjects: [
      {
        name: 'Mathematics',
        code: 'MAT-910',
        totalHours: '50 Hours',
        topics: ['Matrices & Determinants', 'Real & Complex Numbers', 'Algebraic Expressions & Formulas', 'Linear Equations & Inequalities', 'Geometry Theorems Revision']
      },
      {
        name: 'Physics',
        code: 'PHY-910',
        totalHours: '40 Hours',
        topics: ['Kinematics & Dynamics', 'Turning Effect of Forces', 'Gravitation & Work Energy', 'Properties of Matter & Thermal Physics', 'Electricity & Magnetism']
      },
      {
        name: 'Chemistry',
        code: 'CHEM-910',
        totalHours: '40 Hours',
        topics: ['Fundamentals of Chemistry', 'Structure of Atoms', 'Periodic Table & Periodicity', 'Chemical Bonding', 'Physical States of Matter', 'Solutions & Electrochemistry']
      }
    ],
    books: [
      { title: 'Board Textbooks for Class 9th & 10th (Science Group)', authorOrPublisher: 'KPK / Federal Board', type: 'Board Book', isProvidedByAcademy: true },
      { title: 'ISS Matric High-Scorer Notes & Theorems Guide', authorOrPublisher: 'ISS Faculty', type: 'Academy Notes', isProvidedByAcademy: true }
    ],
    eligibilityCriteria: ['Enrolled in Class 9th or 10th Science Group in any recognized board'],
    learningOutcomes: ['Attain Grade A+ (80%+) in Matriculation examinations', 'Rock-solid mathematical and scientific foundations'],
    pedagogyMethodology: ['Daily conceptual classes', 'Weekly test session with board-style subjective marking'],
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
    paymentFrequency: 'total-course',
    syllabus: 'Listening: Native speaker accents (British, Australian, American), note-taking methods\nReading: Skimming and scanning scientific articles, Headings matching, True/False/Not Given\nWriting: Task 1 data analytics & Task 2 structured argumentative essays\nSpeaking: 1-on-1 fluency drills, pronunciation correction, topic cards practice',
    classScheduleDetails: 'Mon to Thu · 05:00 PM - 07:00 PM or Weekend Batch',
    certificateAwarded: 'IELTS International English Proficiency Certificate',
    feeStructure: [
      { title: 'Comprehensive 8-Week 4-Module Tuition', amount: 18000, periodicity: 'one-time', description: 'Listening, Reading, Writing (Task 1 & 2), and Speaking intensive workshops' },
      { title: 'Cambridge Official IELTS Practice Materials Kit (Vol 15-19)', amount: 4000, periodicity: 'one-time', description: 'Original audio tracks, question booklets, and model answer archives' },
      { title: '4 British Council / IDP Simulated Full Mock Tests', amount: 4000, periodicity: 'one-time', description: 'Full timed mocks with 1-on-1 examiner speaking feedback and band estimation' }
    ],
    feeNotes: 'One-time total course fee. Free repeat guarantee if target band is not achieved (terms apply).',
    subjects: [
      {
        name: 'Listening Mastery',
        code: 'IELTS-LIS',
        totalHours: '15 Hours',
        topics: ['British, Australian & American Accent Decryption', 'Speed Note-Taking & Section 1-4 Techniques', 'Form Completion, Map Labeling & Multiple Choice Strategies']
      },
      {
        name: 'Reading Strategies',
        code: 'IELTS-RDG',
        totalHours: '20 Hours',
        topics: ['Skimming, Scanning & Intensive Reading Methods', 'True / False / Not Given & Yes / No / Not Given Mastery', 'Headings Matching & Summary Completion without Reading Entire Passage']
      },
      {
        name: 'Academic Writing (Task 1 & 2)',
        code: 'IELTS-WRT',
        totalHours: '25 Hours',
        topics: ['Task 1: Graph, Chart, Process Diagram & Map Synthesizing', 'Task 2: Essay Structures, Thesis Formulations & Band 8 Lexical Resources', 'Cohesion, Coherence & Grammatical Range Refinement']
      },
      {
        name: 'Speaking Fluency & Pronunciation',
        code: 'IELTS-SPK',
        totalHours: '15 Hours',
        topics: ['Part 1 Introduction & Natural Conversational Flow', 'Part 2 Cue Card 2-Minute Speech Structuring', 'Part 3 Abstract Analytical Discussion & Idiomatic Expressions']
      }
    ],
    books: [
      { title: 'Cambridge IELTS Academic Practice Books (15 to 19)', authorOrPublisher: 'Cambridge University Press', type: 'Core Textbook', isProvidedByAcademy: true },
      { title: 'The Official Cambridge Guide to IELTS', authorOrPublisher: 'Pauline Cullen et al.', type: 'Reference Manual', isProvidedByAcademy: true },
      { title: 'ISS Band 8+ Vocabulary & Idiomatic Language Toolkit', authorOrPublisher: 'ISS Language Wing', type: 'Academy Notes', isProvidedByAcademy: true }
    ],
    eligibilityCriteria: ['Basic intermediate conversational English proficiency', 'Aspirants preparing for study abroad, work visas or immigration'],
    learningOutcomes: ['Achieve minimum Band 7.5 overall with no individual sub-band below 7.0', 'Fluency and natural confidence in English professional environments'],
    pedagogyMethodology: ['Real-time audio lab listening sessions', 'Individual 1-on-1 daily speaking simulations recorded for review', 'Daily essay checking with certified examiner band breakdown'],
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
    id: 'batch-psc-fasttrack',
    programId: 'prog-psc-mastery',
    programTitle: 'Public Service Commission (KPPSC / FPSC) Masterclass',
    name: 'Public Service Commission 4-Week FastTrack',
    schedule: 'Mon to Fri · 04:30 PM - 08:00 PM',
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
      const data = { id: snap.id, ...snap.data() } as CoachingProgram;
      const seedMatch = SEED_PROGRAMS.find(sp => sp.id === data.id || sp.slug === data.slug);
      if (seedMatch) {
        return {
          ...seedMatch,
          ...data,
          feeStructure: (data.feeStructure && data.feeStructure.length > 0) ? data.feeStructure : seedMatch.feeStructure,
          subjects: (data.subjects && data.subjects.length > 0) ? data.subjects : seedMatch.subjects,
          books: (data.books && data.books.length > 0) ? data.books : seedMatch.books,
          eligibilityCriteria: (data.eligibilityCriteria && data.eligibilityCriteria.length > 0) ? data.eligibilityCriteria : seedMatch.eligibilityCriteria,
          learningOutcomes: (data.learningOutcomes && data.learningOutcomes.length > 0) ? data.learningOutcomes : seedMatch.learningOutcomes,
          pedagogyMethodology: (data.pedagogyMethodology && data.pedagogyMethodology.length > 0) ? data.pedagogyMethodology : seedMatch.pedagogyMethodology,
          feeNotes: data.feeNotes || seedMatch.feeNotes,
          certificateAwarded: data.certificateAwarded || seedMatch.certificateAwarded,
          classScheduleDetails: data.classScheduleDetails || seedMatch.classScheduleDetails,
        };
      }
      return data;
    }
    return SEED_PROGRAMS.find(p => p.id === id) || null;
  } catch (err) {
    return SEED_PROGRAMS.find(p => p.id === id) || null;
  }
}

export async function getProgramBySlug(slug: string): Promise<CoachingProgram | null> {
  try {
    const progs = await getCoachingPrograms();
    const found = progs.find(p => p.slug === slug || p.id === slug) || null;
    if (found) {
      const seedMatch = SEED_PROGRAMS.find(sp => sp.slug === found.slug || sp.id === found.id);
      if (seedMatch) {
        return {
          ...seedMatch,
          ...found,
          feeStructure: (found.feeStructure && found.feeStructure.length > 0) ? found.feeStructure : seedMatch.feeStructure,
          subjects: (found.subjects && found.subjects.length > 0) ? found.subjects : seedMatch.subjects,
          books: (found.books && found.books.length > 0) ? found.books : seedMatch.books,
          eligibilityCriteria: (found.eligibilityCriteria && found.eligibilityCriteria.length > 0) ? found.eligibilityCriteria : seedMatch.eligibilityCriteria,
          learningOutcomes: (found.learningOutcomes && found.learningOutcomes.length > 0) ? found.learningOutcomes : seedMatch.learningOutcomes,
          pedagogyMethodology: (found.pedagogyMethodology && found.pedagogyMethodology.length > 0) ? found.pedagogyMethodology : seedMatch.pedagogyMethodology,
          feeNotes: found.feeNotes || seedMatch.feeNotes,
          certificateAwarded: found.certificateAwarded || seedMatch.certificateAwarded,
          classScheduleDetails: found.classScheduleDetails || seedMatch.classScheduleDetails,
        };
      }
      return found;
    }
    return SEED_PROGRAMS.find(p => p.slug === slug || p.id === slug) || null;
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
