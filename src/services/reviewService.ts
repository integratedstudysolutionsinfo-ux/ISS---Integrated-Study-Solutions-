import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase';
import { StudentReview } from '../types';

const INITIAL_SAMPLE_REVIEWS: Omit<StudentReview, 'id'>[] = [
  {
    name: 'Muhammad Ali Khattak',
    program: 'MDCAT 2025',
    review: 'ISS Academy completely transformed my medical test preparation! The daily practice sheets, mock test simulations, and personal mentoring by senior professors helped me secure top rank.',
    isApproved: true
  },
  {
    name: 'Hamza Afridi',
    program: 'Cadet College Hassan Abdal Prep',
    review: 'The guidance at ISS is second to none. The teachers focus on conceptual clarity, English essay writing, and interview confidence. Got selected on my first attempt!',
    isApproved: true
  },
  {
    name: 'Zainab Bibi',
    program: 'IELTS Band 8.5',
    review: 'Studying for IELTS at ISS Academy gave me the exact speaking and writing techniques required for Band 8+. The mock interviews with veteran instructors made all the difference.',
    isApproved: true
  },
  {
    name: 'Usman Jan',
    program: 'ISSB Officer Guidance',
    review: 'Unmatched GTO obstacle practice and psychological screening guidance. The retired military officers here provide genuine insight into officer qualities.',
    isApproved: true
  }
];

let hasSeeded = false;

/**
 * Real-time listener for approved student reviews
 */
export function subscribeApprovedReviews(callback: (reviews: StudentReview[]) => void) {
  const reviewsRef = collection(db, 'reviews');
  const q = query(reviewsRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    async (snapshot) => {
      if (snapshot.empty && !hasSeeded) {
        hasSeeded = true;
        // Auto-seed initial sample reviews into Firestore
        try {
          for (const sample of INITIAL_SAMPLE_REVIEWS) {
            await addDoc(reviewsRef, {
              ...sample,
              createdAt: serverTimestamp()
            });
          }
        } catch (err) {
          console.warn("Could not seed initial reviews:", err);
        }
        callback(INITIAL_SAMPLE_REVIEWS.map((r, i) => ({ ...r, id: `sample-${i}` })));
        return;
      }

      const list: StudentReview[] = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        } as StudentReview))
        .filter(r => r.isApproved !== false);
      
      callback(list.length > 0 ? list : INITIAL_SAMPLE_REVIEWS.map((r, i) => ({ ...r, id: `sample-${i}` })));
    },
    (error) => {
      console.warn("Reviews snapshot notice:", error);
      onSnapshot(reviewsRef, (fallbackSnap) => {
        if (fallbackSnap.empty) {
          callback(INITIAL_SAMPLE_REVIEWS.map((r, i) => ({ ...r, id: `sample-${i}` })));
          return;
        }
        const fallbackList: StudentReview[] = fallbackSnap.docs
          .map(doc => ({
            id: doc.id,
            ...doc.data()
          } as StudentReview))
          .filter(r => r.isApproved !== false);
        callback(fallbackList);
      });
    }
  );
}

/**
 * Submit a new student review
 */
export async function submitStudentReview(data: {
  name: string;
  program: string;
  review: string;
}): Promise<string> {
  const reviewsRef = collection(db, 'reviews');
  const docRef = await addDoc(reviewsRef, {
    name: data.name.trim(),
    program: data.program.trim(),
    review: data.review.trim(),
    isApproved: true, // Default to true so it appears immediately
    createdAt: serverTimestamp()
  });
  return docRef.id;
}
