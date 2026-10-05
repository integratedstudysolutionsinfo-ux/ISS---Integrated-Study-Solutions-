import React, { useState } from 'react';
import { X, Star, Send, CheckCircle2, Loader2, MessageSquarePlus } from 'lucide-react';
import { submitStudentReview } from '../services/reviewService';

interface ReviewSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: () => void;
}

const POPULAR_PROGRAMS = [
  'MDCAT 2025/2026',
  'Cadet College Entry Prep',
  'Public Service Commission Preparation',
  'IELTS & TOEFL Mastery',
  'FSc Pre-Medical / Pre-Engineering',
  'Class 9th / 10th Matric Coaching',
  'KMUCAT & NUMS Prep',
  'Other Academy Course'
];

export default function ReviewSubmissionModal({ isOpen, onClose, onSubmitted }: ReviewSubmissionModalProps) {
  const [name, setName] = useState('');
  const [program, setProgram] = useState('MDCAT 2025/2026');
  const [customProgram, setCustomProgram] = useState('');
  const [review, setReview] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const finalProgram = program === 'Other Academy Course' ? customProgram : program;

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!finalProgram.trim()) {
      setErrorMsg('Please specify the program or course you studied.');
      return;
    }
    if (!review.trim() || review.trim().length < 10) {
      setErrorMsg('Please write a review with at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await submitStudentReview({
        name: name.trim(),
        program: finalProgram.trim(),
        review: review.trim()
      });

      setIsSuccess(true);
      if (onSubmitted) onSubmitted();

      // Reset form after short delay
      setTimeout(() => {
        setIsSuccess(false);
        setName('');
        setReview('');
        onClose();
      }, 2000);
    } catch (err) {
      console.error("Submit review error:", err);
      setErrorMsg('Failed to submit review. Please check your network connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 font-['Poppins',sans-serif]">
      <div 
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 sm:p-8 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="py-10 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">Thank You, {name}!</h3>
            <p className="text-sm text-slate-600 max-w-sm mx-auto">
              Your review has been submitted and published on ISS Academy’s home page.
            </p>
          </div>
        ) : (
          <div>
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100">
                <MessageSquarePlus className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Share Your Experience</h3>
                <p className="text-xs text-slate-500">
                  Write a review about your journey at ISS - Integrated Study Solutions.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl mb-4">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Name Input */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Your Full Name *
                </label>
                <input 
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ali Khan"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all"
                />
              </div>

              {/* Program Studied */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                  Program / Course Studied *
                </label>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all"
                >
                  {POPULAR_PROGRAMS.map((prog) => (
                    <option key={prog} value={prog}>{prog}</option>
                  ))}
                </select>

                {program === 'Other Academy Course' && (
                  <input 
                    type="text"
                    required
                    value={customProgram}
                    onChange={(e) => setCustomProgram(e.target.value)}
                    placeholder="Specify course name..."
                    className="mt-2 w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all"
                  />
                )}
              </div>

              {/* Review Text */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Your Review *
                  </label>
                  <span className={`text-[11px] ${review.length > 450 ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                    {review.length} / 500
                  </span>
                </div>
                <textarea 
                  required
                  maxLength={500}
                  rows={4}
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Tell us about the faculty guidance, test series, environment, or results..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:border-blue-900 focus:bg-white transition-all"
                />
              </div>

              {/* Submit CTA */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button 
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button 
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-md transition-all text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Review</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
