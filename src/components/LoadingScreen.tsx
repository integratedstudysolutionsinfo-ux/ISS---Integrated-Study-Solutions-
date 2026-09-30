import React from 'react';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#0a0e1a] z-50 select-none">
      {/* Academy Logo */}
      <img 
        src="https://i.ibb.co/xKbs2prR/AF69-F32-E-8-B2-F-441-A-8-A15-56-EF053819-AE.png" 
        alt="ISS Academy"
        className="h-16 md:h-20 w-auto mb-6 animate-pulse"
        referrerPolicy="no-referrer"
      />
      
      {/* Philosophical Tagline */}
      <div className="font-serif italic text-amber-400 text-lg md:text-xl tracking-widest mb-8">
        Fides, Veritas, Ingenium
      </div>
      
      {/* Animated Gold Progress Line */}
      <div className="w-32 md:w-40 h-[2px] bg-slate-700 rounded-full overflow-hidden">
        <div className="h-full w-1/2 bg-amber-400 rounded-full animate-[loading_1.5s_ease-in-out_infinite]"></div>
      </div>
      
      {/* Subtitle text */}
      <p className="text-slate-400 text-[10px] md:text-xs tracking-widest uppercase mt-4">
        Opening your portal...
      </p>
    </div>
  );
}
