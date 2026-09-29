import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 sm:gap-3 md:gap-4 no-underline group py-1">
      <img 
        src="https://i.imgur.com/vnxgtkq.png" 
        alt="ISS - Integrated Study Solutions" 
        className="h-10 sm:h-12 md:h-14 lg:h-16 xl:h-20 w-auto object-contain group-hover:scale-105 transition-transform" 
        referrerPolicy="no-referrer"
      />
      <div className="flex flex-col justify-center">
        <span className="text-sm sm:text-base md:text-lg lg:text-xl xl:text-2xl font-extrabold text-blue-900 tracking-tight leading-snug uppercase font-['Bebas_Neue',sans-serif] whitespace-nowrap">
          Integrated Study Solutions
        </span>
        <span className="text-[10px] sm:text-xs md:text-xs lg:text-sm text-amber-600 tracking-wider font-['Berkshire_Swash',serif] whitespace-nowrap">
          Fides, Veritas, Ingenium
        </span>
      </div>
    </Link>
  );
}
