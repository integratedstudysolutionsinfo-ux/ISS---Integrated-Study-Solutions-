import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import newsletterRouter from './newsletter.js';
import { adminAuth, adminDb } from './firebaseAdmin.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = parseInt(process.env.PORT || '3000', 10);

  app.use(express.json());

  // Mount API endpoints
  app.use('/api/newsletter', newsletterRouter);

  app.all('/api/admin/cleanup-stale-drafts', async (req, res) => {
    try {
      const header = req.headers.authorization || '';
      const match = header.match(/^Bearer\s+(.+)$/i);
      if (!match || !adminAuth) return res.status(401).json({ success: false, error: 'Authentication required.' });
      const decoded = await adminAuth.verifyIdToken(match[1], true);
      const profile = await adminDb?.collection('users').doc(decoded.uid).get();
      const owner = decoded.email_verified === true && ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com']
        .includes(String(decoded.email || '').toLowerCase());
      if (!owner && (decoded.admin !== true || !profile?.exists || profile.data()?.role !== 'admin' || profile.data()?.status === 'suspended')) return res.status(403).json({ success: false, error: 'Administrator access required.'});
      const { processStaleDrafts } = await import('./src/services/staleDraftCleanupService.js');
      const result = await processStaleDrafts();
      res.json({ success: true, ...result });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Mount Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[ISS Academy Server] Running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[Server Error]', err);
});
