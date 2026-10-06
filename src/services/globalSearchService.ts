import { getCourses, getAnnouncements } from './db';
import { fetchPublishedBlogPosts } from './blogService';
import { fetchPublicScholarshipTests } from './scholarshipTestService';

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  type: 'course' | 'blog' | 'announcement' | 'admission';
  categoryLabel: string;
  url: string;
  iconType?: string;
  badgeColor: string;
}

export interface CategorizedSearchResults {
  courses: SearchResultItem[];
  blogs: SearchResultItem[];
  announcements: SearchResultItem[];
  admissions: SearchResultItem[];
  totalResults: number;
}

// Static Admissions & Aid searchable topics
const ADMISSION_TOPICS: SearchResultItem[] = [
  {
    id: 'adm-overview',
    title: 'Admissions Overview & Guidelines',
    subtitle: 'Cadet College Entry, MDCAT, FSc & Public Service Commission admissions',
    type: 'admission',
    categoryLabel: 'Admissions',
    url: '/admissions',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    id: 'adm-apply',
    title: 'Online Admission Application Form',
    subtitle: 'Submit your online enrollment application to ISS Academy',
    type: 'admission',
    categoryLabel: 'Apply Online',
    url: '/apply',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    id: 'adm-scholarships',
    title: 'Scholarships & Financial Assistance',
    subtitle: 'Merit-based, need-based, and cadet grants up to 100% tuition concession',
    type: 'admission',
    categoryLabel: 'Scholarships',
    url: '/scholarships',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'adm-scholarship-tests',
    title: 'Scholarship Entrance Tests',
    subtitle: 'Take official scholarship CBT mock tests online with roll number & access key',
    type: 'admission',
    categoryLabel: 'Scholarship Exam',
    url: '/scholarship-tests',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'adm-scholarship-roll-numbers',
    title: 'Scholarship Roll Number Slips',
    subtitle: 'Search CNIC to view and download official scholarship examination slip with photo & venue',
    type: 'admission',
    categoryLabel: 'Roll Numbers',
    url: '/scholarship-roll-numbers',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'adm-scholarship-results',
    title: 'Public Scholarship Results & Scorecards',
    subtitle: 'Search official merit exam scores and tuition waiver awards by CNIC',
    type: 'admission',
    categoryLabel: 'Results Search',
    url: '/scholarship-results',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'adm-prospectus',
    title: 'Download Official Academy Prospectus',
    subtitle: 'Complete academic handbook, fee structure, and cadet college wing rules',
    type: 'admission',
    categoryLabel: 'Prospectus',
    url: '/prospectus',
    badgeColor: 'bg-sky-50 text-sky-800 border-sky-200'
  }
];

// Cache memory to make real-time search instant
let cachedData: {
  courses: any[];
  blogs: any[];
  announcements: any[];
  scholarshipTests: any[];
  lastFetched: number;
} | null = null;

const CACHE_TTL = 30000; // 30 seconds

async function loadAllSearchData() {
  const now = Date.now();
  if (cachedData && (now - cachedData.lastFetched < CACHE_TTL)) {
    return cachedData;
  }

  try {
    const [cList, bList, aList, stList] = await Promise.all([
      getCourses().catch(() => []),
      fetchPublishedBlogPosts().catch(() => []),
      getAnnouncements().catch(() => []),
      fetchPublicScholarshipTests().catch(() => [])
    ]);

    cachedData = {
      courses: cList,
      blogs: bList,
      announcements: aList,
      scholarshipTests: stList,
      lastFetched: now
    };

    return cachedData;
  } catch (err) {
    console.error('Error loading search index:', err);
    return cachedData || { courses: [], blogs: [], announcements: [], scholarshipTests: [], lastFetched: now };
  }
}

export async function performGlobalSearch(queryText: string): Promise<CategorizedSearchResults> {
  const query = queryText.trim().toLowerCase();

  if (!query) {
    return {
      courses: [],
      blogs: [],
      announcements: [],
      admissions: [],
      totalResults: 0
    };
  }

  const { courses, blogs, announcements, scholarshipTests } = await loadAllSearchData();

  // 1. Match Courses
  const matchedCourses: SearchResultItem[] = courses
    .filter(c => {
      const titleMatch = (c.title || '').toLowerCase().includes(query);
      const catMatch = (c.category || '').toLowerCase().includes(query);
      const descMatch = (c.description || '').toLowerCase().includes(query);
      const instMatch = (c.instructor || '').toLowerCase().includes(query);
      return titleMatch || catMatch || descMatch || instMatch;
    })
    .slice(0, 4)
    .map(c => ({
      id: c.id || c.slug,
      title: c.title,
      subtitle: `${c.category || 'Course'} • ${c.duration || 'Session'}`,
      type: 'course',
      categoryLabel: c.category || 'Program',
      url: `/courses/${c.slug || c.id}`,
      badgeColor: 'bg-sky-50 text-sky-800 border-sky-200'
    }));

  // 2. Match Blogs
  const matchedBlogs: SearchResultItem[] = blogs
    .filter(b => {
      const titleMatch = (b.title || '').toLowerCase().includes(query);
      const excerptMatch = (b.excerpt || '').toLowerCase().includes(query);
      const catMatch = (b.category || '').toLowerCase().includes(query);
      const tagsMatch = (b.tags || []).some((t: string) => t.toLowerCase().includes(query));
      return titleMatch || excerptMatch || catMatch || tagsMatch;
    })
    .slice(0, 4)
    .map(b => ({
      id: b.id || b.slug,
      title: b.title,
      subtitle: b.excerpt || `Article in ${b.category || 'Blog'}`,
      type: 'blog',
      categoryLabel: b.category || 'Article',
      url: `/blog/${b.slug || b.id}`,
      badgeColor: 'bg-violet-50 text-violet-800 border-violet-200'
    }));

  // 3. Match Announcements
  const matchedAnnouncements: SearchResultItem[] = announcements
    .filter(a => {
      const titleMatch = (a.title || '').toLowerCase().includes(query);
      const contentMatch = (a.content || '').toLowerCase().includes(query);
      const dateMatch = (a.date || '').toLowerCase().includes(query);
      return titleMatch || contentMatch || dateMatch;
    })
    .slice(0, 4)
    .map(a => ({
      id: a.id || a.slug || a.title,
      title: a.title,
      subtitle: a.date ? `Posted on ${a.date}` : (a.content ? a.content.substring(0, 60) + '...' : 'Campus Notice'),
      type: 'announcement',
      categoryLabel: a.category || 'Notice',
      url: '/announcements',
      badgeColor: 'bg-rose-50 text-rose-800 border-rose-200'
    }));

  // 4. Match Admissions & Scholarships
  const matchedAdmissions: SearchResultItem[] = ADMISSION_TOPICS.filter(item => {
    const titleMatch = item.title.toLowerCase().includes(query);
    const subMatch = item.subtitle.toLowerCase().includes(query);
    const catMatch = item.categoryLabel.toLowerCase().includes(query);
    return titleMatch || subMatch || catMatch;
  });

  // Also include matching scholarship tests in admissions
  const matchedScholarshipTests: SearchResultItem[] = scholarshipTests
    .filter(st => {
      const titleMatch = (st.title || '').toLowerCase().includes(query);
      const subjMatch = (st.subject || '').toLowerCase().includes(query);
      return titleMatch || subjMatch;
    })
    .map(st => ({
      id: `st-${st.id}`,
      title: `Scholarship Test: ${st.title}`,
      subtitle: `${st.subject || 'Entrance Exam'} • ${st.totalMarks || 100} Marks`,
      type: 'admission',
      categoryLabel: 'Scholarship Exam',
      url: '/scholarship-tests',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200'
    }));

  const allAdmissions = [...matchedAdmissions, ...matchedScholarshipTests].slice(0, 4);

  const totalResults = matchedCourses.length + matchedBlogs.length + matchedAnnouncements.length + allAdmissions.length;

  return {
    courses: matchedCourses,
    blogs: matchedBlogs,
    announcements: matchedAnnouncements,
    admissions: allAdmissions,
    totalResults
  };
}
