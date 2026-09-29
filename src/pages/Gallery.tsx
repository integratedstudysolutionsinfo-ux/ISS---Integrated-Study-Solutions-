import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { GalleryItem } from '../types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { Image as ImageIcon, X, ZoomIn, Sparkles } from 'lucide-react';

export default function Gallery() {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [activeImage, setActiveImage] = useState<GalleryItem | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'gallery'), 
      (snap) => {
        const list = snap.docs.map(d => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title || data.caption || 'Academy Photograph',
            caption: data.title || data.caption || 'Academy Photograph',
            category: data.category || 'Campus',
            imageUrl: data.imageUrl || data.url || 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800',
            url: data.imageUrl || data.url || 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=800',
            date: data.date || ''
          } as GalleryItem;
        });
        setGallery(list);
        setLoading(false);
      },
      (err) => {
        console.warn("Gallery listener notice:", err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const categories = ['All', ...Array.from(new Set(gallery.map(g => g.category || 'Campus')))];

  const filteredGallery = gallery.filter(item => {
    return selectedCategory === 'All' || item.category === selectedCategory;
  });

  return (
    <div className="space-y-16 pb-20 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <section className="bg-gradient-to-br from-blue-950 via-blue-900 to-slate-900 text-white py-16 sm:py-20 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>
        <div className="max-w-4xl mx-auto px-4 relative z-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest bg-blue-800/80 border border-blue-700/60 text-amber-400 px-3.5 py-1.5 rounded-full mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Campus Media</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4 font-serif">
            Academy Photo Gallery
          </h1>
          <p className="text-base text-blue-200 max-w-2xl mx-auto leading-relaxed">
            A visual overview of our modern smart classrooms, physical training grounds, and student award ceremonies.
          </p>
        </div>
      </section>

      {/* Category Tabs */}
      {gallery.length > 0 && categories.length > 2 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-blue-900 text-white shadow-md'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8">
        {loading ? (
          <LoadingSpinner message="Fetching academy photo albums..." />
        ) : filteredGallery.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="Gallery Albums Updating"
            description="Our media team is currently curating photographs for our campus albums."
            actionText="View Admissions"
            actionHref="/admissions"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredGallery.map(item => (
              <div 
                key={item.id} 
                onClick={() => setActiveImage(item)}
                className="group relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-white cursor-pointer hover:shadow-xl transition-all"
              >
                <div className="h-72 overflow-hidden bg-slate-100">
                  <img 
                    src={item.imageUrl || item.url} 
                    alt={item.title || item.caption} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6 text-white">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">{item.category}</span>
                  <p className="text-sm font-semibold">{item.title || item.caption}</p>
                  <div className="mt-3 flex items-center gap-1 text-xs text-blue-200">
                    <ZoomIn className="w-4 h-4" /> Click to expand
                  </div>
                </div>
                <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800 truncate max-w-[200px]">{item.title || item.caption}</span>
                  <span className="text-[11px] font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md uppercase">{item.category}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Lightbox Modal */}
      {activeImage && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <button 
            onClick={() => setActiveImage(null)}
            className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="max-w-4xl w-full space-y-4 text-center">
            <img 
              src={activeImage.imageUrl || activeImage.url} 
              alt={activeImage.title || activeImage.caption} 
              className="max-h-[75vh] mx-auto rounded-2xl shadow-2xl object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="text-white space-y-1">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">{activeImage.category}</span>
              <h3 className="text-lg font-semibold">{activeImage.title || activeImage.caption}</h3>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
