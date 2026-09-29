import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Announcement } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Bell, Calendar, Sparkles, ArrowRight } from 'lucide-react';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(d => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title,
            content: data.content,
            date: data.date || '',
            category: data.category || 'Exam',
            publishedAt: data.date || '',
            coverUrl: data.coverUrl || 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800'
          } as Announcement;
        });
        setAnnouncements(list);
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching announcements:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>News &amp; Notices</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Academy Announcements
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            Stay updated with fresh batch schedules, mock exam dates, and scholarship notifications.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        {loading ? (
          <LoadingSpinner message="Fetching latest circulars and announcements..." />
        ) : announcements.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No Active Announcements"
            description="There are currently no new campus circulars. Check back soon for test schedules and admissions updates."
            actionText="Explore Academic Programs"
            actionHref="/courses"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {announcements.map(ann => (
              <div key={ann.id} className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-xl transition-all overflow-hidden flex flex-col group">
                <div className="p-7 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                      <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-900 border border-blue-100 px-2.5 py-1 rounded-full">
                        <Calendar className="w-3 h-3 text-amber-500" />
                        <span>{ann.date}</span>
                      </span>
                      <span className="text-[11px] font-bold text-amber-700 uppercase bg-amber-50 px-2 py-0.5 rounded-md">
                        {ann.category}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-900 transition-colors leading-snug">
                      {ann.title}
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-4 leading-relaxed">
                      {ann.content}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">Official Circular</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-900 group-hover:text-amber-600 transition-colors">
                      Academy Verified
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}
