import React, { useEffect, useState } from 'react';
import { Quote, Star, MessageSquarePlus, User } from 'lucide-react';
import { subscribeApprovedReviews } from '../services/reviewService';
import { StudentReview } from '../types';
import ReviewSubmissionModal from './ReviewSubmissionModal';

export default function TestimonialsCarousel() {
  const [reviews, setReviews] = useState<StudentReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const unsub = subscribeApprovedReviews((list) => {
      setReviews(list);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // Hide entire section if no approved reviews exist
  if (!loading && reviews.length === 0) {
    return (
      <>
        {/* Render only trigger button or null if section should be hidden when empty */}
        <ReviewSubmissionModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
        />
      </>
    );
  }

  // Duplicate items if list is small to ensure smooth continuous infinite scroll
  const displayReviews = [...reviews, ...reviews, ...reviews];

  // Helper to extract student initials
  const getInitials = (name: string) => {
    if (!name) return 'S';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  return (
    <section className="py-16 bg-slate-900 text-white overflow-hidden relative font-['Poppins',sans-serif]">
      {/* Background Decorative Accents */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mb-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6 relative z-10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1.5 rounded-full mb-3">
            <Quote className="w-3.5 h-3.5" />
            <span>Student Testimonials</span>
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            What Our Students Say
          </h2>
          <p className="text-sm text-slate-400 mt-2 max-w-xl">
            Real experiences and success stories from scholars, officers, and top position holders at ISS Academy.
          </p>
        </div>

        {/* Write a Review Trigger */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center gap-2 text-xs sm:text-sm cursor-pointer shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>Write a Review</span>
        </button>
      </div>

      {/* Infinite Auto-Scrolling Carousel Track */}
      <div className="relative w-full overflow-hidden py-4 group">
        
        {/* Subtle Fade Gradients on edges */}
        <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-24 bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-24 bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none"></div>

        <div className="flex gap-6 w-max animate-marquee group-hover:[animation-play-state:paused]">
          {displayReviews.map((rev, idx) => (
            <div 
              key={`${rev.id || idx}-${idx}`}
              className="w-80 sm:w-96 bg-slate-800/80 border border-slate-700/80 hover:border-amber-500/50 rounded-3xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between transition-all shrink-0"
            >
              <div>
                {/* Header Rating & Quote Icon */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <Quote className="w-6 h-6 text-slate-600" />
                </div>

                {/* Review Text */}
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed italic mb-6 line-clamp-4">
                  "{rev.review}"
                </p>
              </div>

              {/* Student Details */}
              <div className="flex items-center gap-3 pt-4 border-t border-slate-700/60">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-blue-900 text-amber-400 font-extrabold text-xs flex items-center justify-center shrink-0 border border-blue-400/30 shadow-xs">
                  {getInitials(rev.name)}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{rev.name}</h4>
                  <span className="text-[11px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md inline-block">
                    {rev.program}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review Submission Modal */}
      <ReviewSubmissionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </section>
  );
}
