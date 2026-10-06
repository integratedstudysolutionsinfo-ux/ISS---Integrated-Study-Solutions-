import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  updateDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';

export interface NewsTickerItem {
  id: string;
  headline: string;
  badgeText: string; // e.g. "ADMISSIONS OPEN", "SCHOLARSHIP", "EXAM NOTICE", "URGENT"
  badgeColor: 'amber' | 'rose' | 'emerald' | 'blue' | 'purple';
  linkUrl?: string; // e.g. "/scholarship-tests", "/apply", "/scholarship-roll-numbers"
  isActive: boolean;
  order: number;
  createdAt?: any;
  updatedAt?: any;
}

export const DEFAULT_TICKER_ITEMS: NewsTickerItem[] = [
  {
    id: 'default-1',
    headline: 'Admissions Open for Cadet College Entry Test, Matric & F.Sc Coaching Session 2026-27 • Reserve Your Seat',
    badgeText: 'ADMISSIONS OPEN',
    badgeColor: 'amber',
    linkUrl: '/apply',
    isActive: true,
    order: 1
  },
  {
    id: 'default-2',
    headline: 'Official Merit Scholarship Entrance Tests Announced • Submit Application & Download Official Roll Number Slip',
    badgeText: 'SCHOLARSHIP',
    badgeColor: 'emerald',
    linkUrl: '/scholarship-tests',
    isActive: true,
    order: 2
  },
  {
    id: 'default-3',
    headline: 'Public Service Commission & Medical Wing Coaching Batches Commencing This Week at Charsadda Campus',
    badgeText: 'NEW BATCHES',
    badgeColor: 'blue',
    linkUrl: '/courses',
    isActive: true,
    order: 3
  },
  {
    id: 'default-4',
    headline: 'Check Official Scholarship Results & Tuition Fee Concession Awards via CNIC Search',
    badgeText: 'RESULTS LIVE',
    badgeColor: 'purple',
    linkUrl: '/scholarship-results',
    isActive: true,
    order: 4
  }
];

/**
 * Real-time subscription to active news ticker items for the public website.
 * Falls back to DEFAULT_TICKER_ITEMS if none configured in Firestore.
 */
export function subscribeToActiveNewsTicker(
  callback: (items: NewsTickerItem[]) => void
): () => void {
  try {
    const colRef = collection(db, 'news_ticker');
    const unsub = onSnapshot(
      colRef,
      (snapshot) => {
        if (snapshot.empty) {
          callback(DEFAULT_TICKER_ITEMS);
          return;
        }

        const items: NewsTickerItem[] = snapshot.docs
          .map(d => ({ id: d.id, ...d.data() } as NewsTickerItem))
          .filter(item => item.isActive !== false)
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        if (items.length === 0) {
          callback(DEFAULT_TICKER_ITEMS);
        } else {
          callback(items);
        }
      },
      (error) => {
        console.warn('News ticker subscription notice:', error);
        callback(DEFAULT_TICKER_ITEMS);
      }
    );

    return unsub;
  } catch (err) {
    console.error('Error in subscribeToActiveNewsTicker:', err);
    callback(DEFAULT_TICKER_ITEMS);
    return () => {};
  }
}

/**
 * Fetch all news ticker items for Admin Management (including inactive ones)
 */
export async function fetchAdminNewsTickerItems(): Promise<NewsTickerItem[]> {
  try {
    const snap = await getDocs(collection(db, 'news_ticker'));
    if (snap.empty) {
      return DEFAULT_TICKER_ITEMS;
    }

    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as NewsTickerItem))
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (err) {
    console.error('Error fetching admin news ticker items:', err);
    return DEFAULT_TICKER_ITEMS;
  }
}

/**
 * Save (create or update) a news ticker headline
 */
export async function saveNewsTickerItem(item: Partial<NewsTickerItem>): Promise<string> {
  const id = item.id || `ticker-${Date.now()}`;
  const ref = doc(db, 'news_ticker', id);

  const payload = {
    id,
    headline: (item.headline || '').trim(),
    badgeText: (item.badgeText || 'ANNOUNCEMENT').trim().toUpperCase(),
    badgeColor: item.badgeColor || 'amber',
    linkUrl: (item.linkUrl || '').trim(),
    isActive: item.isActive !== undefined ? item.isActive : true,
    order: item.order !== undefined ? Number(item.order) : 1,
    updatedAt: serverTimestamp(),
    ...(!item.id ? { createdAt: serverTimestamp() } : {})
  };

  await setDoc(ref, payload, { merge: true });
  return id;
}

/**
 * Delete a news ticker headline
 */
export async function deleteNewsTickerItem(id: string): Promise<void> {
  await deleteDoc(doc(db, 'news_ticker', id));
}

/**
 * Toggle active state of a ticker item
 */
export async function toggleNewsTickerActive(id: string, isActive: boolean): Promise<void> {
  const ref = doc(db, 'news_ticker', id);
  await updateDoc(ref, {
    isActive,
    updatedAt: serverTimestamp()
  });
}
