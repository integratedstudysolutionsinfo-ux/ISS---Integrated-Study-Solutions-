import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  imageClassName?: string;
  showTagline?: boolean;
}

export default function Logo({ className = '', imageClassName = '', showTagline = true }: LogoProps) {
  return (
    <Link to="/" className={`flex items-center gap-2.5 sm:gap-3.5 no-underline group py-1 shrink-0 ${className}`}>
      <img 
        src="https://i.imgur.com/uchKZQE.png" 
        alt="Integrated Study Solutions" 
        className={`h-11 sm:h-14 md:h-16 w-auto max-w-[180px] md:max-w-[240px] object-contain shrink-0 group-hover:scale-102 transition-transform duration-200 ${imageClassName}`} 
        crossOrigin="anonymous"
      />
      <div className="flex flex-col justify-center min-w-0">
        <span className="text-[15px] sm:text-[19px] md:text-[23px] lg:text-[26px] font-black text-[#1E3A8A] tracking-tight leading-tight uppercase font-serif whitespace-nowrap drop-shadow-xs">
          Integrated Study Solutions
        </span>
        {showTagline && (
          <span className="text-[9px] sm:text-[11px] md:text-xs text-amber-600 font-semibold tracking-wider font-serif italic whitespace-nowrap mt-0.5">
            Fides, Veritas, Ingenium
          </span>
        )}
      </div>
    </Link>
  );
}
