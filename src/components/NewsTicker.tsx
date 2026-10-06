import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  subscribeToActiveNewsTicker, 
  NewsTickerItem, 
  DEFAULT_TICKER_ITEMS 
} from '../services/newsTickerService';
import { 
  Bell, 
  Megaphone, 
  Pause, 
  Play, 
  ChevronRight, 
  ArrowRight,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export default function NewsTicker() {
  const [items, setItems] = useState<NewsTickerItem[]>(DEFAULT_TICKER_ITEMS);
  const [isPaused, setIsPaused] = useState(false);
  const marqueeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeToActiveNewsTicker((newItems) => {
      if (newItems && newItems.length > 0) {
        setItems(newItems);
      }
    });
    return () => unsub();
  }, []);

  const getBadgeStyle = (color: NewsTickerItem['badgeColor']) => {
    switch (color) {
      case 'rose':
        return 'bg-rose-500/25 text-rose-300 border-rose-400/50 shadow-rose-900/30';
      case 'emerald':
        return 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50 shadow-emerald-900/30';
      case 'blue':
        return 'bg-sky-500/25 text-sky-300 border-sky-400/50 shadow-sky-900/30';
      case 'purple':
        return 'bg-purple-500/25 text-purple-300 border-purple-400/50 shadow-purple-900/30';
      case 'amber':
      default:
        return 'bg-amber-500/25 text-amber-300 border-amber-400/50 shadow-amber-900/30';
    }
  };

  if (!items || items.length === 0) return null;

  // Duplicate items array to ensure a seamless infinite scrolling stream
  const marqueeItems = [...items, ...items, ...items];

  return (
    <div className="w-full bg-gradient-to-r from-blue-950 via-[#06152d] to-blue-950 border-b border-amber-500/30 text-white font-['Poppins',sans-serif] shadow-md relative z-40 select-none">
      <style>{`
        @keyframes newsTickerMarquee {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-33.333%, 0, 0);
          }
        }
        .animate-news-marquee {
          display: flex;
          width: max-content;
          animation: newsTickerMarquee 65s linear infinite;
        }
        .animate-news-marquee:hover,
        .animate-news-marquee.marquee-paused {
          animation-play-state: paused !important;
        }
      `}</style>

      <div className="w-full flex items-center h-10 md:h-11 overflow-hidden px-2 md:px-4">
        
        {/* Left Lead Badge: High Visibility Official Tag */}
        <div className="flex items-center gap-2 pl-1 pr-3 md:pr-4 shrink-0 bg-blue-950/90 z-10 py-1 border-r border-blue-900/80">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-extrabold text-[10px] md:text-[11px] uppercase tracking-wider shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-950"></span>
            </span>
            <Megaphone className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
            <span className="whitespace-nowrap font-black">Updates</span>
          </div>
        </div>

        {/* Center Marquee Stream */}
        <div 
          ref={marqueeRef}
          className="flex-1 overflow-hidden relative cursor-pointer group"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div className={`animate-news-marquee items-center gap-8 ${isPaused ? 'marquee-paused' : ''}`}>
            {marqueeItems.map((item, idx) => (
              <div 
                key={`${item.id}-${idx}`} 
                className="inline-flex items-center gap-3 text-xs md:text-sm text-slate-200 shrink-0 hover:text-white transition-colors"
              >
                {/* Badge Category Tag */}
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border shadow-xs ${getBadgeStyle(item.badgeColor)}`}>
                  {item.badgeText || 'NOTICE'}
                </span>

                {/* Headline Text with optional link */}
                {item.linkUrl ? (
                  <Link 
                    to={item.linkUrl}
                    className="hover:text-amber-300 font-semibold transition-colors flex items-center gap-1.5 group-hover:underline underline-offset-4 decoration-amber-400"
                  >
                    <span>{item.headline}</span>
                    <ArrowRight className="w-3 h-3 text-amber-400 opacity-80 shrink-0" />
                  </Link>
                ) : (
                  <span className="font-semibold text-slate-100">
                    {item.headline}
                  </span>
                )}

                {/* Separator Ornament */}
                <span className="text-amber-400/80 text-xs px-2 select-none">✦</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Quick Controls (Compact container) */}
        <div className="hidden sm:flex items-center gap-1.5 pr-1 pl-2.5 shrink-0 bg-blue-950/90 z-10 py-0.5 border-l border-blue-900/80">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className="p-1 text-slate-400 hover:text-amber-300 rounded hover:bg-white/5 transition-colors cursor-pointer"
            title={isPaused ? 'Resume scrolling' : 'Pause scrolling'}
          >
            {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>

          <Link
            to="/announcements"
            className="text-[10px] font-bold text-slate-300 hover:text-amber-300 transition-colors flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-white/5 whitespace-nowrap"
          >
            <span>All Notices</span>
            <ChevronRight className="w-3 h-3 text-amber-400" />
          </Link>
        </div>

      </div>
    </div>
  );
}
