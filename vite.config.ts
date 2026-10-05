import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, Plugin } from 'vite';
import nodemailer from 'nodemailer';
import fs from 'fs';
import dotenv from 'dotenv';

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

          const emailUser = process.env.EMAIL_USER || 'integratedstudysolutionsinfo@gmail.com';
          const emailPass = (process.env.EMAIL_PASS || 'hogsvevznduituyn').replace(/\s+/g, '');

          // POST /api/newsletter/subscribe
          if (url.startsWith('/api/newsletter/subscribe') && req.method === 'POST') {
            const { email } = parsedBody;
            if (!email || typeof email !== 'string' || !email.includes('@')) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, message: 'Please provide a valid email.' }));
              return;
            }

            try {
              const transporter = nodemailer.createTransport({
                service: 'gmail',
                host: 'smtp.gmail.com',
                port: 465,
                secure: true,
                auth: { user: emailUser, pass: emailPass }
              });

              await transporter.sendMail({
                from: `"Integrated Study Solutions (ISS)" <${emailUser}>`,
                to: email.trim().toLowerCase(),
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
            let tempPdfPath = '';
            try {
              const { generateMonthlyPDF } = await import('./newsletter.js');
              const { targetEmail } = parsedBody;
              tempPdfPath = await generateMonthlyPDF(parsedBody);
              const monthName = parsedBody.header?.editionMonth || new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

              const transporter = nodemailer.createTransport({
                service: 'gmail',
                host: 'smtp.gmail.com',
                port: 465,
                secure: true,
                auth: { user: emailUser, pass: emailPass }
              });

              const recipient = targetEmail ? [targetEmail] : [emailUser];

              await transporter.sendMail({
                from: `"Integrated Study Solutions (ISS)" <${emailUser}>`,
                to: recipient,
                subject: `📰 Integrated Study Solutions Monthly Gazette & Review – ${monthName}`,
                text: `Dear Student & Parent,\n\nPlease find attached the official 4-page Integrated Study Solutions Monthly Academic Gazette for ${monthName}.\n\nBest regards,\nAcademic Secretariat\nCharsadda, KPK\n+92 300 5020980`,
                attachments: [
                  {
                    filename: `Integrated_Study_Solutions_Gazette_${monthName.replace(/\s+/g, '_')}.pdf`,
                    path: tempPdfPath,
                    contentType: 'application/pdf',
                  },
                ],
              });

              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                try { fs.unlinkSync(tempPdfPath); } catch (e) {}
              }

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: true,
                message: `Professional 4-page PDF newsletter successfully dispatched via Gmail SMTP to ${recipient.length} recipient(s)!`
              }));
            } catch (err: any) {
              if (tempPdfPath && fs.existsSync(tempPdfPath)) {
                try { fs.unlinkSync(tempPdfPath); } catch (e) {}
              }
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({
                success: false,
                message: 'Failed to dispatch newsletter via Gmail SMTP.',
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
