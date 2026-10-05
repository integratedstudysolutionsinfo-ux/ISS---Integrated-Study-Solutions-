import { 
  collection, 
  getDocs, 
  getDoc,
  doc, 
  setDoc, 
  deleteDoc, 
  updateDoc,
  query, 
  where, 
  orderBy, 
  limit,
  increment,
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export interface BlogPost {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageBase64: string;
  category: string;
  tags: string[];
  authorId: string;
  authorName: string;
  authorPhotoBase64?: string;
  readingTimeMinutes: number;
  isPublished: boolean;
  isFeatured: boolean;
  views: number;
  publishedAt?: any;
  createdAt?: any;
  updatedAt?: any;
  seoTitle?: string;
  seoDescription?: string;
}

export interface BlogCategory {
  id?: string;
  name: string;
  slug: string;
  description: string;
  color: 'sky' | 'amber' | 'emerald' | 'rose' | 'violet' | string;
  createdAt?: any;
}

export const PRE_SEEDED_CATEGORIES: BlogCategory[] = [
  {
    name: "Study Tips",
    slug: "study-tips",
    description: "Cognitive science, active recall techniques, and memory retention strategies.",
    color: "sky"
  },
  {
    name: "Exam Updates",
    slug: "exam-updates",
    description: "Curriculum adjustments, date sheets, and syllabus alerts for PMDC, MDCAT & Cadet entries.",
    color: "amber"
  },
  {
    name: "Success Stories",
    slug: "success-stories",
    description: "Inspiring journeys of scholars and cadets who achieved their career milestones.",
    color: "emerald"
  },
  {
    name: "Announcements",
    slug: "announcements",
    description: "Official institutional updates, new cohort registrations, and academic workshops.",
    color: "rose"
  }
];

export const PRE_SEEDED_POSTS: Omit<BlogPost, 'id'>[] = [
  {
    title: "How to Master Spaced Repetition for Cadet College and MDCAT Prep",
    slug: "how-to-master-spaced-repetition-for-cadet-college-and-mdcat-prep",
    excerpt: "Discover how cognitive science, active recall, and interval review transform memorization into long-term intuitive problem-solving.",
    content: `
      <h2>The Cognitive Foundation of Academic Mastery</h2>
      <p>Every candidate facing competitive entrance exams like MDCAT, Cadet College entry, or Public Service Commission encounters the fundamental limitation of short-term memory: the forgetting curve. German psychologist Hermann Ebbinghaus proved that within 48 hours of learning new material, over 70% of details are lost unless reinforced systematically.</p>
      
      <h3>1. Active Recall Over Passive Review</h3>
      <p>Re-reading textbooks or highlighting sentences creates an illusion of competence. In reality, the brain only forms durable neural connections when forced to retrieve information from memory. Test yourself before checking the answer key.</p>
      
      <blockquote>"True scholarship is not measured by the volume of notes you transcribe, but by the speed and accuracy with which your mind retrieves fundamental principles under pressure."</blockquote>

      <h3>2. The Optimized Spaced Repetition Schedule</h3>
      <p>Apply our proven 4-stage interval cycle:</p>
      <ul>
        <li><strong>Day 1:</strong> Initial deep conceptual grasp and foundational problem-solving.</li>
        <li><strong>Day 3:</strong> First flashcard retrieval and mock diagnostic questions.</li>
        <li><strong>Day 7:</strong> Synthesis with related syllabus domains (e.g. Organic Chemistry + Biochemistry).</li>
        <li><strong>Day 21:</strong> Full-length timed mock simulation.</li>
      </ul>

      <h3>3. Institutional Environment & Discipline</h3>
      <p>At Integrated Study Solutions (ISS Academy), structured daily revision circles and mentor feedback ensure scholars never fall prey to eleventh-hour cramming. Consistency always outlasts sporadic intensity.</p>
    `,
    coverImageBase64: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80",
    category: "Study Tips",
    tags: ["Study Tips", "MDCAT", "Cadet Prep", "Active Recall"],
    authorId: "admin-dir-1",
    authorName: "Dr. Muhammad Yaseen Shahid",
    authorPhotoBase64: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    readingTimeMinutes: 4,
    isPublished: true,
    isFeatured: true,
    views: 342,
    seoTitle: "Mastering Spaced Repetition for Cadet & MDCAT Exams | Integrated Study Solutions",
    seoDescription: "Learn how active recall and spaced repetition scientifically improve retention and entrance test ranks."
  },
  {
    title: "Understanding the Latest PMDC NRE & MDCAT Curriculum Benchmarks",
    slug: "understanding-the-latest-pmdc-nre-and-mdcat-curriculum-benchmarks",
    excerpt: "A comprehensive breakdown of recent syllabus shifts, clinical reasoning questions, and strategic preparation tactics for candidates.",
    content: `
      <h2>The Evolution of Medical Entry Examinations</h2>
      <p>The Pakistan Medical & Dental Council (PMDC) has progressively shifted testing methodology from rote memory questions toward high-yield clinical vignettes and scenario-based problem solving.</p>
      
      <h3>Key Curriculum Highlights</h3>
      <p>Candidates preparing for upcoming testing cycles must note three critical changes:</p>
      <ul>
        <li><strong>Clinical Correlation:</strong> Biology questions now test biochemical manifestations and pathological implications rather than mere textbook definitions.</li>
        <li><strong>Numerical Aptitude in Physics:</strong> Heavy emphasis on SI unit conversions, electromagnetism, and rotational kinematics.</li>
        <li><strong>English & Logical Reasoning:</strong> Higher standard of vocabulary in context and conditional logic deductions.</li>
      </ul>

      <h3>Recommended Strategic Timeline</h3>
      <p>Candidates should reserve a minimum of 16 weeks prior to examination date for full-length past paper simulations under strictly timed conditions.</p>
    `,
    coverImageBase64: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
    category: "Exam Updates",
    tags: ["PMDC", "MDCAT", "Medical", "Curriculum"],
    authorId: "admin-dir-1",
    authorName: "Dr. Muhammad Yaseen Shahid",
    authorPhotoBase64: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    readingTimeMinutes: 3,
    isPublished: true,
    isFeatured: false,
    views: 218,
    seoTitle: "PMDC NRE & MDCAT Syllabus Updates 2026-2027 | Integrated Study Solutions",
    seoDescription: "Analyze the latest PMDC and MDCAT testing pattern adjustments and prepare strategically."
  },
  {
    title: "From ISS Academy to Officer Rank: Hamza's Journey",
    slug: "from-iss-academy-to-officer-rank-hamzas-journey",
    excerpt: "How academic discipline, mock interview panels, and dedicated mentorship propelled Hamza through the Public Service Commission competitive examination.",
    content: `
      <h2>The Path to Public Service Leadership</h2>
      <p>Securing selection through the Public Service Commission is one of the most demanding trials a young candidate can undertake. Hamza arrived at ISS Academy with raw enthusiasm but needed systematic refinement in general knowledge, precis writing, and interview psychology.</p>
      
      <h3>Overcoming the Written Examination & Interview Panels</h3>
      <p>Through our dedicated mock testing rounds and experienced civil mentors, Hamza developed sharp analytical communication and interview poise. Under pressure, true competence reveals itself.</p>

      <blockquote>"The faculty taught me that public service is not merely about passing a test; it is about cultivating analytical clarity, integrity, and dedication to societal progress."</blockquote>

      <h3>Advice for Prospective Candidates</h3>
      <p>Start preparation early. Read international current affairs daily, and never simulate a persona during interview rounds — authenticity and grounded reasoning are what commission assessors value above all.</p>
    `,
    coverImageBase64: "https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1200&q=80",
    category: "Success Stories",
    tags: ["Public Service Commission", "Competitive Exams", "Success Story", "Leadership"],
    authorId: "admin-dir-1",
    authorName: "Dr. Muhammad Yaseen Shahid",
    authorPhotoBase64: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    readingTimeMinutes: 4,
    isPublished: true,
    isFeatured: false,
    views: 489,
    seoTitle: "Hamza's Journey to Public Service Commission Success | ISS Academy",
    seoDescription: "Read how Hamza prepared with ISS Academy mentors to achieve recommendation at Public Service Commission."
  },
  {
    title: "Inauguration of the 2026-2027 Intensive Preparation Cohort",
    slug: "inauguration-of-the-2026-2027-intensive-preparation-cohort",
    excerpt: "Integrated Study Solutions announces comprehensive admissions for medical entry prep, Cadet College training, and specialized IELTS coaching.",
    content: `
      <h2>A New Academic Chapter Begins</h2>
      <p>We are delighted to formally announce the inauguration of our 2026-2027 academic admissions cycle across all our primary flagship preparation programs.</p>

      <h3>Programs Now Enrolling</h3>
      <ul>
        <li><strong>Cadet College Entrance Track:</strong> Rigorous 3 to 6 months intensive training for Class 7, 8, and 9 aspirants.</li>
        <li><strong>MDCAT & Medical Preparation:</strong> Comprehensive laboratory and diagnostic testing under senior medical faculty.</li>
        <li><strong>Public Service Commission Preparation:</strong> Intensive preparatory track with analytical essay writing, current affairs, and mock interview panels.</li>
        <li><strong>IELTS & TOEFL Masterclass:</strong> Advanced language proficiency workshops for foreign university scholarships.</li>
      </ul>

      <p>Prospective scholars and parents are invited to book a counseling session or complete their application via the online portal.</p>
    `,
    coverImageBase64: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80",
    category: "Announcements",
    tags: ["Admissions", "Cadet College", "MDCAT", "Cohorts"],
    authorId: "admin-dir-1",
    authorName: "Dr. Muhammad Yaseen Shahid",
    authorPhotoBase64: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    readingTimeMinutes: 2,
    isPublished: true,
    isFeatured: false,
    views: 195,
    seoTitle: "2026-2027 Admissions Open | The Atlas Academy",
    seoDescription: "Join The Atlas Academy for top-ranked entrance exam coaching and Cadet College preparation."
  }
];

// Helper: Calculate Reading Time
export function calculateReadingTime(htmlContent: string): number {
  const wordsPerMinute = 200;
  const cleanText = htmlContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
}

// Helper: Generate URL slug
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// 1. Fetch published posts for public blog
export async function fetchPublishedBlogPosts(): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, 'blog_posts'),
      where('isPublished', '==', true),
      orderBy('publishedAt', 'desc')
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as BlogPost));
    }

    // Auto-seed if empty
    await seedBlogData();
    return PRE_SEEDED_POSTS.map((p, idx) => ({ id: `post-${idx + 1}`, ...p } as BlogPost));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'blog_posts');
    return PRE_SEEDED_POSTS.map((p, idx) => ({ id: `post-${idx + 1}`, ...p } as BlogPost));
  }
}

// 2. Fetch single post by slug
export async function fetchBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  try {
    const q = query(
      collection(db, 'blog_posts'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return { id: snap.docs[0].id, ...snap.docs[0].data() } as BlogPost;
    }

    // Fallback to sample posts
    const match = PRE_SEEDED_POSTS.find(p => p.slug === slug);
    if (match) {
      return { id: 'sample-post', ...match } as BlogPost;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `blog_posts/${slug}`);
    return null;
  }
}

// 3. Fetch related posts by category
export async function fetchRelatedBlogPosts(category: string, currentPostId?: string, count: number = 3): Promise<BlogPost[]> {
  try {
    const q = query(
      collection(db, 'blog_posts'),
      where('isPublished', '==', true),
      where('category', '==', category),
      limit(count + 1)
    );
    const snap = await getDocs(q);
    const posts = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as BlogPost))
      .filter(p => p.id !== currentPostId)
      .slice(0, count);

    return posts;
  } catch (err) {
    console.warn("Related posts notice:", err);
    return PRE_SEEDED_POSTS
      .filter(p => p.category === category)
      .slice(0, count)
      .map((p, idx) => ({ id: `rel-${idx}`, ...p } as BlogPost));
  }
}

// 4. Increment Views
export async function incrementPostViews(postId: string): Promise<void> {
  if (!postId || postId.startsWith('sample-')) return;
  try {
    const postRef = doc(db, 'blog_posts', postId);
    await updateDoc(postRef, {
      views: increment(1)
    });
  } catch (err) {
    // Non-blocking view increment
    console.warn("View increment skipped:", err);
  }
}

// 5. Admin: Fetch all posts (Drafts + Published)
export async function fetchAllBlogPostsAdmin(): Promise<BlogPost[]> {
  try {
    const q = query(collection(db, 'blog_posts'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as BlogPost));
    }

    await seedBlogData();
    return PRE_SEEDED_POSTS.map((p, idx) => ({ id: `post-${idx + 1}`, ...p } as BlogPost));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'blog_posts');
    return PRE_SEEDED_POSTS.map((p, idx) => ({ id: `post-${idx + 1}`, ...p } as BlogPost));
  }
}

// 6. Admin: Save / Update Blog Post
export async function saveBlogPost(post: Partial<BlogPost>, id?: string): Promise<string> {
  const docId = id || post.id || `post-${Date.now()}`;
  try {
    const content = post.content || '';
    const readingTimeMinutes = calculateReadingTime(content);
    const slug = post.slug ? generateSlug(post.slug) : generateSlug(post.title || 'article');

    const payload = {
      title: (post.title || '').trim(),
      slug,
      excerpt: (post.excerpt || '').trim().slice(0, 250),
      content,
      coverImageBase64: post.coverImageBase64 || '',
      category: post.category || 'Study Tips',
      tags: Array.isArray(post.tags) ? post.tags : [],
      authorId: post.authorId || 'admin',
      authorName: post.authorName || 'Dr. Muhammad Yaseen Shahid',
      authorPhotoBase64: post.authorPhotoBase64 || '',
      readingTimeMinutes,
      isPublished: Boolean(post.isPublished),
      isFeatured: Boolean(post.isFeatured),
      views: Number(post.views) || 0,
      seoTitle: (post.seoTitle || post.title || '').trim(),
      seoDescription: (post.seoDescription || post.excerpt || '').trim(),
      updatedAt: serverTimestamp(),
      ...(post.isPublished && !post.publishedAt ? { publishedAt: serverTimestamp() } : {}),
      ...(!id ? { createdAt: serverTimestamp() } : {})
    };

    await setDoc(doc(db, 'blog_posts', docId), payload, { merge: true });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `blog_posts/${docId}`);
    throw err;
  }
}

// 7. Admin: Delete Post
export async function deleteBlogPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blog_posts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `blog_posts/${id}`);
    throw err;
  }
}

// 8. Categories CRUD
export async function fetchBlogCategories(): Promise<BlogCategory[]> {
  try {
    const q = query(collection(db, 'blog_categories'), orderBy('name', 'asc'));
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as BlogCategory));
    }

    await seedBlogData();
    return PRE_SEEDED_CATEGORIES;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'blog_categories');
    return PRE_SEEDED_CATEGORIES;
  }
}

export async function saveBlogCategory(cat: Partial<BlogCategory>, id?: string): Promise<string> {
  const docId = id || cat.id || `cat-${Date.now()}`;
  try {
    const payload = {
      name: (cat.name || '').trim(),
      slug: generateSlug(cat.name || 'category'),
      description: (cat.description || '').trim(),
      color: cat.color || 'sky',
      createdAt: serverTimestamp()
    };
    await setDoc(doc(db, 'blog_categories', docId), payload, { merge: true });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `blog_categories/${docId}`);
    throw err;
  }
}

export async function deleteBlogCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blog_categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `blog_categories/${id}`);
    throw err;
  }
}

// 9. Auto-seeding
export async function seedBlogData(): Promise<void> {
  try {
    // 1. Seed Categories
    for (let i = 0; i < PRE_SEEDED_CATEGORIES.length; i++) {
      const c = PRE_SEEDED_CATEGORIES[i];
      const docId = `cat-${c.slug}`;
      await setDoc(doc(db, 'blog_categories', docId), {
        ...c,
        createdAt: serverTimestamp()
      }, { merge: true });
    }

    // 2. Seed Posts
    for (let i = 0; i < PRE_SEEDED_POSTS.length; i++) {
      const p = PRE_SEEDED_POSTS[i];
      const docId = `post-${i + 1}`;
      await setDoc(doc(db, 'blog_posts', docId), {
        ...p,
        publishedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    }
  } catch (e) {
    console.warn("Blog auto-seed notice:", e);
  }
}
