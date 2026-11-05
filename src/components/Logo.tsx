import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  imageClassName?: string;
  showTagline?: boolean;
  textColor?: string;
  taglineColor?: string;
}

export default function Logo({ 
  className = '', 
  imageClassName = '', 
  showTagline = true,
  textColor = 'text-white',
  taglineColor = 'text-amber-400'
}: LogoProps) {
  return (
    <Link to="/" className={`flex items-center gap-2 sm:gap-3 md:gap-4 no-underline group py-1 shrink-0 min-w-0 ${className}`}>
      <img 
        src="/isslogo.jpg" 
        alt="Integrated Study Solutions" 
        className={`h-10 sm:h-12 md:h-16 w-auto max-w-[180px] sm:max-w-[240px] md:max-w-[320px] object-contain shrink-0 group-hover:scale-102 transition-transform duration-200 rounded-md ${imageClassName}`} 
      />
      <div className="flex flex-col justify-center min-w-0 hidden xs:flex sm:flex">
        <span className={`text-xs sm:text-sm md:text-base lg:text-lg font-bold ${textColor} tracking-tight leading-tight uppercase font-serif truncate`}>
          Integrated Study Solutions
        </span>
        {showTagline && (
          <span className={`text-[10px] sm:text-xs md:text-sm ${taglineColor} font-semibold tracking-wider font-serif italic truncate mt-0.5 hidden sm:inline-block`}>
            Fides, Veritas, Ingenium
          </span>
        )}
      </div>
    </Link>
  );
}
