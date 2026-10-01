import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  serverTimestamp,
  getDoc 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface PrestigeWallEntry {
  id?: string;
  institutionName: string;
  institutionLogoBase64: string;
  country: string;
  inspiredLine: string;
  displayOrder: number;
  featured?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface PartnerInstitution {
  id?: string;
  partnerName: string;
  partnerLogoBase64: string;
  partnershipType: 'Academic Affiliation' | 'Clinical Training Partner' | 'Curriculum Collaborator' | 'Regulatory Body' | 'Industry Partner' | string;
  description: string;
  websiteUrl?: string;
  displayOrder: number;
  createdAt?: any;
  updatedAt?: any;
}

export const PRE_SEEDED_PRESTIGE_ENTRIES: PrestigeWallEntry[] = [
  {
    institutionName: "Harvard University",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/2/29/Harvard_shield_wreath.svg/500px-Harvard_shield_wreath.svg.png",
    country: "United States",
    inspiredLine: "For nearly four centuries, Harvard has defined the pursuit of truth (Veritas) and set the global benchmark for intellectual discipline.",
    displayOrder: 1,
    featured: true
  },
  {
    institutionName: "University of Oxford",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/ff/Oxford-University-Circlet.svg/500px-Oxford-University-Circlet.svg.png",
    country: "United Kingdom",
    inspiredLine: "As the oldest university in the English-speaking world, Oxford's tutorial tradition and scholarly rigor remain our guiding light.",
    displayOrder: 2,
    featured: true
  },
  {
    institutionName: "University of Cambridge",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Coat_of_Arms_of_the_University_of_Cambridge.svg/500px-Coat_of_Arms_of_the_University_of_Cambridge.svg.png",
    country: "United Kingdom",
    inspiredLine: "From Newton to Turing, Cambridge embodies the unrelenting curiosity that expands the horizons of human understanding.",
    displayOrder: 3,
    featured: true
  },
  {
    institutionName: "Stanford University",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Seal_of_Leland_Stanford_Junior_University.svg/500px-Seal_of_Leland_Stanford_Junior_University.svg.png",
    country: "United States",
    inspiredLine: "Where pioneering discovery meets fearless innovation, Stanford inspires our scholars to engineer transformative solutions.",
    displayOrder: 4,
    featured: true
  },
  {
    institutionName: "Aga Khan University (AKU)",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/6/6f/Aga_Khan_University_logo.svg/500px-Aga_Khan_University_logo.svg.png",
    country: "Pakistan",
    inspiredLine: "A national beacon of healthcare excellence, ethical clinical pedagogy, and unmatched scientific integrity.",
    displayOrder: 5,
    featured: true
  },
  {
    institutionName: "King's College London",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/a/a2/King%27s_College_London_logo.svg/500px-King%27s_College_London_logo.svg.png",
    country: "United Kingdom",
    inspiredLine: "Dedicated to the service of society through groundbreaking biomedical science and disciplined public service.",
    displayOrder: 6,
    featured: false
  },
  {
    institutionName: "Johns Hopkins University",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/0/02/Johns_Hopkins_University_seal.svg/500px-Johns_Hopkins_University_seal.svg.png",
    country: "United States",
    inspiredLine: "The global standard for medical research and clinical mastery, inspiring our aspiring doctors toward noble service.",
    displayOrder: 7,
    featured: true
  },
  {
    institutionName: "University of Toronto",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/0/04/Utoronto_coa.svg/500px-Utoronto_coa.svg.png",
    country: "Canada",
    inspiredLine: "Exemplifying world-leading research, scientific breakthroughs, and academic inclusivity across disciplines.",
    displayOrder: 8,
    featured: false
  },
  {
    institutionName: "National University of Singapore (NUS)",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/b/b9/NUS_coat_of_arms.svg/500px-NUS_coat_of_arms.svg.png",
    country: "Singapore",
    inspiredLine: "A masterclass in transforming national ambition into world-leading technological innovation and research.",
    displayOrder: 9,
    featured: false
  },
  {
    institutionName: "Lahore University of Management Sciences (LUMS)",
    institutionLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/2/23/LUMS_Logo.svg/500px-LUMS_Logo.svg.png",
    country: "Pakistan",
    inspiredLine: "A vanguard of transformative higher learning and intellectual leadership, empowering Pakistan's brightest minds.",
    displayOrder: 10,
    featured: true
  }
];

export const PRE_SEEDED_PARTNERS: PartnerInstitution[] = [
  {
    partnerName: "Pakistan Medical & Dental Council (PMDC)",
    partnerLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/0/06/PMDC_Pakistan.png/500px-PMDC_Pakistan.png",
    partnershipType: "Regulatory Body",
    description: "Statutory regulatory authority establishing uniform minimum standards of medical and dental education and licensing across Pakistan.",
    websiteUrl: "https://pmdc.pk",
    displayOrder: 1
  },
  {
    partnerName: "Aga Khan University Hospital",
    partnerLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/6/6f/Aga_Khan_University_logo.svg/500px-Aga_Khan_University_logo.svg.png",
    partnershipType: "Clinical Training Partner",
    description: "Renowned academic medical institution collaborating on structured observational clinical rounds and medical candidate seminars.",
    websiteUrl: "https://hospitals.aku.edu",
    displayOrder: 2
  },
  {
    partnerName: "Cambridge Assessment International Education",
    partnerLogoBase64: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c3/Coat_of_Arms_of_the_University_of_Cambridge.svg/500px-Coat_of_Arms_of_the_University_of_Cambridge.svg.png",
    partnershipType: "Curriculum Collaborator",
    description: "Providing world-standardized benchmarks for conceptual learning, analytical aptitude, and international examination prep.",
    websiteUrl: "https://cambridgeinternational.org",
    displayOrder: 3
  },
  {
    partnerName: "University of Peshawar",
    partnerLogoBase64: "https://upload.wikimedia.org/wikipedia/en/thumb/d/db/University_of_Peshawar_logo.svg/500px-University_of_Peshawar_logo.svg.png",
    partnershipType: "Academic Affiliation",
    description: "Historic premier seat of higher learning in Khyber Pakhtunkhwa facilitating academic symposiums and scholastic transitions.",
    websiteUrl: "https://uop.edu.pk",
    displayOrder: 4
  }
];

// 1. Fetch Prestige Wall entries with auto-seeding
export async function fetchPrestigeWallEntries(): Promise<PrestigeWallEntry[]> {
  try {
    const q = query(collection(db, 'prestige_wall'), orderBy('displayOrder', 'asc'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as PrestigeWallEntry));
    }

    // Auto-seed if collection is empty
    await seedPrestigeWallEntries();
    return PRE_SEEDED_PRESTIGE_ENTRIES;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'prestige_wall');
    return PRE_SEEDED_PRESTIGE_ENTRIES;
  }
}

export async function savePrestigeWallEntry(entry: PrestigeWallEntry, id?: string): Promise<string> {
  const docId = id || entry.id || `prestige-${Date.now()}`;
  try {
    const payload = {
      institutionName: entry.institutionName.trim(),
      institutionLogoBase64: entry.institutionLogoBase64 || '',
      country: entry.country.trim(),
      inspiredLine: entry.inspiredLine.trim(),
      displayOrder: Number(entry.displayOrder) || 1,
      featured: Boolean(entry.featured),
      updatedAt: serverTimestamp(),
      ...(!id && { createdAt: serverTimestamp() })
    };
    await setDoc(doc(db, 'prestige_wall', docId), payload, { merge: true });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `prestige_wall/${docId}`);
    throw err;
  }
}

export async function deletePrestigeWallEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'prestige_wall', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `prestige_wall/${id}`);
    throw err;
  }
}

// 2. Fetch Partner Institutions with auto-seeding
export async function fetchPartnerInstitutions(): Promise<PartnerInstitution[]> {
  try {
    const q = query(collection(db, 'partner_institutions'), orderBy('displayOrder', 'asc'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as PartnerInstitution));
    }

    // Auto-seed if collection is empty
    await seedPartnerInstitutions();
    return PRE_SEEDED_PARTNERS;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'partner_institutions');
    return PRE_SEEDED_PARTNERS;
  }
}

export async function savePartnerInstitution(partner: PartnerInstitution, id?: string): Promise<string> {
  const docId = id || partner.id || `partner-${Date.now()}`;
  try {
    const payload = {
      partnerName: partner.partnerName.trim(),
      partnerLogoBase64: partner.partnerLogoBase64 || '',
      partnershipType: partner.partnershipType || 'Academic Affiliation',
      description: partner.description.trim(),
      websiteUrl: (partner.websiteUrl || '').trim(),
      displayOrder: Number(partner.displayOrder) || 1,
      updatedAt: serverTimestamp(),
      ...(!id && { createdAt: serverTimestamp() })
    };
    await setDoc(doc(db, 'partner_institutions', docId), payload, { merge: true });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `partner_institutions/${docId}`);
    throw err;
  }
}

export async function deletePartnerInstitution(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'partner_institutions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `partner_institutions/${id}`);
    throw err;
  }
}

// Seed Helpers
export async function seedPrestigeWallEntries(): Promise<void> {
  try {
    for (let i = 0; i < PRE_SEEDED_PRESTIGE_ENTRIES.length; i++) {
      const item = PRE_SEEDED_PRESTIGE_ENTRIES[i];
      const docId = `pw-${i + 1}`;
      await setDoc(doc(db, 'prestige_wall', docId), {
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
  } catch (e) {
    console.warn("Could not seed prestige wall entries:", e);
  }
}

export async function seedPartnerInstitutions(): Promise<void> {
  try {
    for (let i = 0; i < PRE_SEEDED_PARTNERS.length; i++) {
      const item = PRE_SEEDED_PARTNERS[i];
      const docId = `pi-${i + 1}`;
      await setDoc(doc(db, 'partner_institutions', docId), {
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
  } catch (e) {
    console.warn("Could not seed partner institutions:", e);
  }
}
