import { auth } from '../firebase';
import { CloudinaryAsset, uploadFileToCloudinary } from './cloudinaryUploadService';

async function postAnswerSheet(path: string, payload: Record<string, unknown>): Promise<any> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to continue.');
  const token = await user.getIdToken(true);
  const response = await fetch(path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'The answer-sheet service could not complete this request.');
  return data;
}

export async function uploadPaperAnswerSheet(
  attemptId: string,
  file: File,
  ownerUid: string,
  onProgress?: (percent: number) => void
): Promise<CloudinaryAsset> {
  const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('Upload a PDF, JPG, PNG or WEBP answer sheet.');
  const asset = await uploadFileToCloudinary(file, 'answer_sheet', ownerUid, onProgress, 15);
  try {
    await postAnswerSheet('/api/paper/attach-answer-sheet', { attemptId, asset });
  } catch (error) {
    // The Cloudinary object remains private and unreferenced if Firestore rejects attachment.
    throw error;
  }
  return asset;
}

export async function getPaperAnswerSheetUrl(attemptId: string, publicId: string): Promise<{ url: string; expiresAt: number }> {
  return postAnswerSheet('/api/paper/answer-sheet-url', { attemptId, publicId });
}
