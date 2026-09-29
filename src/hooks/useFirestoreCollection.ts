import { useState, useEffect } from 'react';
import { 
  collection, 
  doc,
  onSnapshot, 
  query, 
  QueryConstraint, 
  DocumentData 
} from 'firebase/firestore';
import { db } from '../firebase';

export interface UseFirestoreCollectionOptions {
  constraints?: QueryConstraint[];
  listen?: boolean;
}

export function useFirestoreCollection<T = DocumentData>(
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    setLoading(true);
    try {
      const colRef = collection(db, collectionName);
      const q = constraints.length > 0 ? query(colRef, ...constraints) : colRef;

      const unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          const items: T[] = [];
          snapshot.forEach((doc) => {
            items.push({ id: doc.id, ...doc.data() } as unknown as T);
          });
          setData(items);
          setLoading(false);
          setError(null);
        },
        (err) => {
          console.error(`Error in useFirestoreCollection(${collectionName}):`, err);
          setError(err);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err: any) {
      console.error(`Error initializing collection listener for ${collectionName}:`, err);
      setError(err);
      setLoading(false);
    }
  }, [collectionName, JSON.stringify(constraints.map(c => c.type || ''))]);

  return { data, loading, error };
}

export function useFirestoreDoc<T = DocumentData>(collectionName: string, docId: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!docId) {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const docRef = doc(db, collectionName, docId);

      const unsubscribe = onSnapshot(
        docRef,
        (snapshot: any) => {
          if (snapshot.exists()) {
            setData({ id: snapshot.id, ...snapshot.data() } as unknown as T);
          } else {
            setData(null);
          }
          setLoading(false);
          setError(null);
        },
        (err: any) => {
          console.error(`Error in useFirestoreDoc(${collectionName}/${docId}):`, err);
          setError(err);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    } catch (err: any) {
      console.error(`Error initializing doc listener for ${collectionName}/${docId}:`, err);
      setError(err);
      setLoading(false);
    }
  }, [collectionName, docId]);

  return { data, loading, error };
}
