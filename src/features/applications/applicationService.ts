import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../../firebase';
import imageCompression from 'browser-image-compression';
import { uploadFileToCloudinary, serializeCloudinaryAsset } from '../../services/cloudinaryUploadService';
import type { ApplicationKind } from './applicationTypes';

export interface ApplicantApplicationRecord {
  id: string;
  applicantUid: string;
  applicantEmail?: string;
  applicantDisplayName?: string;
  applicationKind: ApplicationKind;
  title: string;
  fields: Record<string, unknown>;
  documents: Record<string, string>;
  status: 'draft' | 'submitted' | 'under_review' | 'documents_requested' | 'approved' | 'rejected';
  createdAt?: any;
  updatedAt?: any;
  submittedAt?: any;
  adminRemarks?: string;
}

const APPLICATIONS = 'applications';

function requireApplicantUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in before saving an application.');
  return uid;
}

export function subscribeToApplications(
  applicantUid: string,
  callback: (records: ApplicantApplicationRecord[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const q = query(collection(db, APPLICATIONS), where('applicantUid', '==', applicantUid));
  return onSnapshot(q, snapshot => {
    const records = snapshot.docs.map(item => ({ id: item.id, ...item.data() } as ApplicantApplicationRecord));
    records.sort((a, b) => {
      const aTime = a.updatedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
      const bTime = b.updatedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });
    callback(records);
  }, error => onError?.(error));
}

export async function saveApplicantApplication(input: {
  id?: string;
  applicationKind: ApplicationKind;
  title: string;
  fields: Record<string, unknown>;
  documents: Record<string, string>;
  submit?: boolean;
}): Promise<string> {
  const applicantUid = requireApplicantUid();
  const payload = {
    applicantUid,
    applicantEmail: auth.currentUser?.email || '',
    applicantDisplayName: auth.currentUser?.displayName || '',
    applicationKind: input.applicationKind,
    title: input.title,
    fields: input.fields,
    documents: input.documents,
    status: input.submit ? 'submitted' : 'draft',
    ...(input.submit ? { submittedAt: serverTimestamp() } : {}),
    updatedAt: serverTimestamp(),
    ...(!input.id ? { createdAt: serverTimestamp() } : {}),
  };
  if (input.id) {
    await updateDoc(doc(db, APPLICATIONS, input.id), payload);
    return input.id;
  }
  const result = await addDoc(collection(db, APPLICATIONS), payload);
  return result.id;
}

export async function uploadApplicationDocument(file: File, applicationKind: ApplicationKind): Promise<string> {
  const uid = requireApplicantUid();
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowed.includes(file.type)) throw new Error('Upload a JPG, PNG, WEBP or PDF file.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Each document must be 10 MB or smaller.');
  const category = applicationKind === 'scholarship' ? 'scholarship' : 'admission';
  const uploadFile = file.type.startsWith('image/') ? await imageCompression(file, { maxSizeMB: 0.22, maxWidthOrHeight: 1600, useWebWorker: false }) : file;
  const asset = await uploadFileToCloudinary(uploadFile, category, uid, undefined, 10);
  return serializeCloudinaryAsset(asset);
}

export async function deleteApplicantDraft(id: string): Promise<void> {
  const uid = requireApplicantUid();
  const { getDoc } = await import('firebase/firestore');
  const ref = doc(db, APPLICATIONS, id);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists() || snapshot.data().applicantUid !== uid || snapshot.data().status !== 'draft') {
    throw new Error('Only your own saved draft can be deleted.');
  }
  await deleteDoc(ref);
}
