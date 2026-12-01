import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import { Resend } from 'resend';
import fs from 'fs';
import dotenv from 'dotenv';
import { adminAuth, adminDb } from './firebaseAdmin.js';

dotenv.config();

function newsletterApiPlugin(): Plugin {
  return {
    name: 'newsletter-api-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/newsletter')) {
          return next();
        }

        const url = req.url;
        let body = '';
        req.on('data', (chunk) => { body += chunk; });
        req.on('end', async () => {
          let parsedBody: Record<string, any> = {};
          try {
            if (body) parsedBody = JSON.parse(body);
          } catch (e) {}

          const resendApiKey = process.env.RESEND_API_KEY;
          const resend = resendApiKey ? new Resend(resendApiKey) : null;

          // Only authenticated administrators may use newsletter publishing/preview APIs.
          if (url.startsWith('/api/newsletter/send') || url.startsWith('/api/newsletter/preview-pdf')) {
            try {
              const header = req.headers.authorization || '';
              const match = header.match(/^Bearer\s+(.+)$/i);
              if (!match || !adminAuth) throw new Error('Authentication required.');
              const decoded = await adminAuth.verifyIdToken(match[1], true);
              const profile = await adminDb?.collection('users').doc(decoded.uid).get();
              const owner = decoded.email_verified === true &&
                ['integratedstudysolutionsinfo@gmail.com', 'niaz.muhammad758@gmail.com']
                  .includes(String(decoded.email || '').toLowerCase());
              if (!owner && (decoded.admin !== true || !profile?.exists ||
                profile.data()?.role !== 'admin' || profile.data()?.status === 'suspended')) {
                res.statusCode = 403;
                res.end(JSON.stringify({ success: false, message: 'Administrator access required.' }));
                return;
              }
            } catch (authError) {
              res.statusCode = 401;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Valid administrator sign-in required.' }));
              return;
            }
          }
          const fromEmail = 'Integrated Study Solutions <onboarding@resend.dev>';
          const adminEmail = process.env.ADMIN_EMAIL || 'integratedstudysolutionsinfo@gmail.com';

          // POST /api/newsletter/subscribe
          if (url.startsWith('/api/newsletter/subscribe') && req.method === 'POST') {
            if (!resend) {
              res.statusCode = 503;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Newsletter email service is not configured.' }));
              return;
            }
            const { email } = parsedBody;
            if (!email || typeof email !== 'string' || !email.includes('@')) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Please provide a valid email.' }));
              return;
            }

            try {
              const normEmail = email.trim().toLowerCase();
              const sendEmail = (fromEmail.includes('onboarding@resend.dev') && normEmail !== adminEmail.toLowerCase()) ? adminEmail.toLowerCase() : normEmail;

              await resend.emails.send({
                from: fromEmail,
                to: [sendEmail],
                subject: '🎉 Welcome to Integrated Study Solutions Monthly Newsletter!',
                html: `
                  <div style="font-family: sans-serif; max-width: 580px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                    <div style="background: #0f1c3f; padding: 20px; text-align: center; color: #fff; border-bottom: 3px solid #f59e0b;">
                      <h2 style="margin: 0; font-size: 18px;">INTEGRATED STUDY SOLUTIONS (ISS)</h2>
                      <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 11px;">Fides, Veritas, Ingenium • Charsadda, KPK</p>
                    </div>
                    <div style="padding: 20px; color: #334155; line-height: 1.6; font-size: 13px;">
                      <p><strong>Welcome aboard! 🎉</strong></p>
                      <p>Thank you for subscribing to our official newsletter. You are now registered to receive our curated 4-page monthly PDF gazettes, exam alerts, and merit updates.</p>
                      <p>For inquiries, reach us at <strong>+92 300 5020980</strong> or visit our campus office at Yousaf Plaza, Mardan Road, Charsadda.</p>
                    </div>
                  </div>
                `
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, message: 'Thank you for subscribing! Check your inbox for your welcome email.' }));
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Failed to send welcome email.', error: err.message }));
            }
            return;
          }

          // POST /api/newsletter/send
          if (url.startsWith('/api/newsletter/send') && req.method === 'POST') {
            if (!resend) {
              res.statusCode = 503;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Newsletter email service is not configured.' }));
              return;
            }
            let tempPdfPath = '';
            try {
              const { generateMonthlyPDF } = await import('./newsletter.js');
              const { targetEmail } = parsedBody;
              tempPdfPath = await generateMonthlyPDF(parsedBody);
              const monthName = parsedBody.header?.editionMonth || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

              let recipient = [adminEmail.toLowerCase()];
              if (targetEmail && typeof targetEmail === 'string' && targetEmail.includes('@')) {
                const inputEmail = targetEmail.trim().toLowerCase();
                if (fromEmail.includes('onboarding@resend.dev') && inputEmail !== adminEmail.toLowerCase()) {
                  console.warn(`Resend test domain restriction: rerouting test email from ${inputEmail} to ${adminEmail}`);
                  recipient = [adminEmail.toLowerCase()];
                } else {
                  recipient = [inputEmail];
                }
              }

              let pdfBuffer = null;
              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                pdfBuffer = fs.readFileSync(tempPdfPath);
              }

              const attachments = pdfBuffer ? [
                {
                  filename: `Integrated_Study_Solutions_Gazette_${monthName.replace(/\s+/g, '_')}.pdf`,
                  content: pdfBuffer,
                }
              ] : [];

              const htmlContent = `
                <div style="font-family: sans-serif; max-width: 580px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                  <div style="background: #0f1c3f; padding: 20px; text-align: center; color: #fff; border-bottom: 3px solid #f59e0b;">
                    <h2 style="margin: 0; font-size: 18px;">INTEGRATED STUDY SOLUTIONS (ISS)</h2>
                    <p style="margin: 4px 0 0 0; color: #f59e0b; font-size: 11px;">Monthly Gazette • ${monthName}</p>
                  </div>
                  <div style="padding: 20px; color: #334155; line-height: 1.6; font-size: 13px;">
                    <p>Dear Student &amp; Parent,</p>
                    <p>Please find attached the official 4-page Integrated Study Solutions Monthly Gazette for ${monthName}.</p>
                    <p>Best regards,<br><strong>Academic Secretariat</strong><br>Integrated Study Solutions (ISS)<br>Charsadda, KPK • +92 300 5020980</p>
                  </div>
                </div>
              `;

              for (const r of recipient) {
                const emailResult = await resend.emails.send({
                  from: fromEmail,
                  to: [r],
                  subject: `📰 Integrated Study Solutions Monthly Gazette & Review – ${monthName}`,
                  html: htmlContent,
                  attachments,
                });

                if (emailResult.error) {
                  throw new Error(emailResult.error.message || 'Resend API error');
                }
              }

              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                try { fs.unlinkSync(tempPdfPath); } catch (e) {}
              }

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: true,
                message: `Professional 4-page PDF newsletter successfully dispatched via Resend to ${recipient.length} recipient(s)!`
              }));
            } catch (err: any) {
              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                try { fs.unlinkSync(tempPdfPath); } catch (e) {}
              }
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: false,
                message: 'Failed to dispatch newsletter via Resend.',
                error: err.message
              }));
            }
            return;
          }

          // POST /api/newsletter/preview-pdf
          if (url.startsWith('/api/newsletter/preview-pdf') && req.method === 'POST') {
            let tempPdfPath = '';
            try {
              const { generateMonthlyPDF } = await import('./newsletter.js');
              tempPdfPath = await generateMonthlyPDF(parsedBody);
              res.setHeader('Content-Type', 'application/json');
              res.setHeader('Content-Type', 'application/pdf');
              res.setHeader('Content-Disposition', 'inline; filename="Integrated_Study_Solutions_Preview.pdf"');
              const fileStream = fs.createReadStream(tempPdfPath);
              fileStream.pipe(res);
              fileStream.on('end', () => {
                if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                  try { fs.unlinkSync(tempPdfPath); } catch (e) {}
                }
              });
            } catch (err: any) {
              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                try { fs.unlinkSync(tempPdfPath); } catch (e) {}
              }
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
            return;
          }

          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Endpoint not found' }));
        });
      });
    }
  };
}

export default defineConfig(() => {
  return {
    base: process.env.VITE_GITHUB_PAGES === 'true' ? '/ISS---Integrated-Study-Solutions-/' : '/',
    plugins: [react(), tailwindcss(), newsletterApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
