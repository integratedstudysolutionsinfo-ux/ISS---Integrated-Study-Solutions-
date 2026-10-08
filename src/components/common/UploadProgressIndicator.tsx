import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';

interface UploadProgressIndicatorProps {
  label?: string;
  subtext?: string;
}

export function UploadProgressIndicator({
  label = 'Optimizing & Compressing Image...',
  subtext = 'Reducing file size for instant upload and compliance with Firestore limits (<300KB)'
}: UploadProgressIndicatorProps) {
  return (
    <div className="w-full bg-blue-50/90 border border-blue-200/80 rounded-2xl p-4 shadow-sm space-y-3 my-2 animate-fadeIn">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
          </div>
          <div>
            <h5 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
              <span>{label}</span>
              <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
            </h5>
            <p className="text-[11px] text-blue-800/80 mt-0.5">{subtext}</p>
          </div>
        </div>
        <span className="text-[10px] bg-blue-200/70 text-blue-950 font-bold px-2.5 py-1 rounded-full shrink-0">
          Auto-Compressing
        </span>
      </div>

      {/* Visual Progress Bar with Shimmer Animation */}
      <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden relative shadow-inner">
        <div className="h-full bg-gradient-to-r from-blue-600 via-sky-400 to-indigo-600 rounded-full w-2/3 animate-[pulse_1.5s_cubic-bezier(0.4,_0,_0.6,_1)_infinite] shadow-xs"></div>
      </div>
    </div>
  );
}
