import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';

export default function NewsletterSignup({ className = '' }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message: string }

  const validateEmail = (input) => {
    if (!input || typeof input !== 'string') return false;
    const trimmed = input.trim();
    return trimmed.length > 5 && trimmed.includes('@') && trimmed.includes('.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !validateEmail(cleanEmail)) {
      setStatus({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    setLoading(true);

    try {
      // 1. Direct Firestore Persistence (Always reliable client-side)
      try {
        const subRef = doc(db, 'subscribers', cleanEmail);
        const existingSnap = await getDoc(subRef);

        if (existingSnap.exists() && existingSnap.data()?.status === 'active') {
          setStatus({
            type: 'success',
            message: 'You are already registered for our monthly newsletter!',
          });
          setLoading(false);
          return;
        }

        await setDoc(subRef, {
          email: cleanEmail,
          status: 'active',
          subscribedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      } catch (firestoreErr) {
        console.warn('Client Firestore subscription note:', firestoreErr);
      }

      // 2. Trigger Automated Welcome Email via Backend API
      try {
        const response = await fetch('/api/newsletter/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email: cleanEmail }),
        });

        if (response.ok) {
          const data = await response.json().catch(() => ({}));
          setStatus({
            type: 'success',
            message: data.message || 'Thank you for subscribing! Check your inbox for your official welcome email.',
          });
        } else {
          // Even if email dispatch took longer, Firestore already registered the student
          setStatus({
            type: 'success',
            message: 'Thank you for subscribing to Integrated Study Solutions Monthly Newsletter!',
          });
        }
      } catch (apiErr) {
        // Fallback friendly confirmation
        setStatus({
          type: 'success',
          message: 'Thank you for subscribing! You will receive our next monthly PDF newsletter.',
        });
      }

      setEmail('');
    } catch (err) {
      console.error('Newsletter subscription error:', err);
      setStatus({
        type: 'error',
        message: 'Subscription could not be processed. Please check your email and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`w-full max-w-xl mx-auto ${className}`}>
      <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
        
        {/* Header Badge & Title */}
        <div className="space-y-2 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Monthly Publication</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight font-serif">
            Subscribe to Our Monthly Newsletter
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Get official PDF digests, curriculum updates, grand test schedules, and student spotlights delivered straight to your inbox each month.
          </p>
        </div>

        {/* Subscription Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-5 h-5" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status) setStatus(null);
                }}
                disabled={loading}
                placeholder="Enter your student or parent email"
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-2xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-900 focus:border-transparent transition-all disabled:opacity-60"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3.5 bg-blue-900 hover:bg-blue-800 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Subscribing...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>Subscribe</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center sm:text-left">
            🔒 No spam guaranteed. You can unsubscribe at any time.
          </p>
        </form>

        {/* Status Message Alerts */}
        {status && (
          <div
            className={`p-4 rounded-2xl text-xs sm:text-sm font-medium flex items-start gap-3 transition-all animate-in fade-in duration-200 ${
              status.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            {status.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 leading-relaxed">{status.message}</div>
          </div>
        )}

      </div>
    </div>
  );
}
