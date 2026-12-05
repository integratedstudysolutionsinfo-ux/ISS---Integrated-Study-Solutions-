import type { IncomingMessage, ServerResponse } from 'node:http';
import cbtQuestions from '../_api/cbt/questions.js';
import cbtSubmit from '../_api/cbt/submit.js';
import cloudinaryAccess from '../_api/cloudinary/access.js';
import cloudinarySign from '../_api/cloudinary/sign.js';
import paperAnswerSheetUrl from '../_api/paper/answer-sheet-url.js';
import paperApprove from '../_api/paper/approve.js';
import paperAttachAnswerSheet from '../_api/paper/attach-answer-sheet.js';
import paperMark from '../_api/paper/mark.js';
import paperQuestionImageUrl from '../_api/paper/question-image-url.js';
import paperQuestions from '../_api/paper/questions.js';
import paperSave from '../_api/paper/save.js';
import paperStart from '../_api/paper/start.js';
import paperSubmit from '../_api/paper/submit.js';

type ApiRequest = IncomingMessage & { method?: string; headers: IncomingMessage['headers']; body?: unknown };
type ApiResponse = ServerResponse & { status: (code: number) => ApiResponse; json: (value: unknown) => void };

const routes: Record<string, (req: any, res: any) => Promise<unknown>> = {
  'cbt/questions': cbtQuestions,
  'cbt/submit': cbtSubmit,
  'cloudinary/access': cloudinaryAccess,
  'cloudinary/sign': cloudinarySign,
  'paper/answer-sheet-url': paperAnswerSheetUrl,
  'paper/approve': paperApprove,
  'paper/attach-answer-sheet': paperAttachAnswerSheet,
  'paper/mark': paperMark,
  'paper/question-image-url': paperQuestionImageUrl,
  'paper/questions': paperQuestions,
  'paper/save': paperSave,
  'paper/start': paperStart,
  'paper/submit': paperSubmit,
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const pathname = new URL(req.url || '/', 'https://iss.invalid').pathname;
  const segments = pathname.split('/').filter(Boolean);
  const route = (segments[0] === 'api' ? segments.slice(1) : segments).join('/');
  const target = routes[route];
  if (!target) return res.status(404).json({ success: false, error: 'API endpoint not found.' });
  return target(req, res);
}
