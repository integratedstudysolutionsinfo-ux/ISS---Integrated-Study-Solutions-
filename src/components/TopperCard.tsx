import { TopperResult } from '../types';
import { Award, Trophy, Star } from 'lucide-react';

interface TopperCardProps {
  topper: TopperResult;
}

export default function TopperCard({ topper }: TopperCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group">
      
      {/* Top Banner with Year and Rank */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 text-white px-6 py-4 flex items-center justify-between">
        <span className="text-xs font-bold bg-amber-500 text-slate-900 px-2.5 py-1 rounded">
          Year {topper.year}
        </span>
        <span className="text-xs font-semibold text-amber-300 flex items-center gap-1">
          <Trophy className="w-3.5 h-3.5" /> {topper.rank}
        </span>
      </div>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col items-center text-center">
        <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-md mb-4 group-hover:scale-105 transition-transform">
          <img 
            src={topper.photoUrl} 
            alt={topper.studentName} 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        <h3 className="text-xl font-bold text-slate-900 mb-1">{topper.studentName}</h3>
        <p className="text-xs font-semibold text-blue-800 uppercase tracking-wider mb-2">{topper.exam}</p>
        <div className="text-sm font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full mb-4 inline-block">
          {topper.marks}
        </div>

        <p className="text-xs text-slate-600 leading-relaxed italic bg-slate-50 p-4 rounded-xl w-full border border-slate-100">
          "{topper.successStory}"
        </p>
      </div>

    </div>
  );
}
