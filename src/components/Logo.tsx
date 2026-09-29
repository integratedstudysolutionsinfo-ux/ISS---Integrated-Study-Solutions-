import { Link } from 'react-router-dom';

export default function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3 sm:gap-4 no-underline group py-1">
      <img 
        src="https://i.imgur.com/vnxgtkq.png" 
        alt="ISS - Integrated Study Solutions" 
        className="h-20 sm:h-22 md:h-26 w-auto object-contain group-hover:scale-105 transition-transform" 
        referrerPolicy="no-referrer"
      />
      <div className="flex flex-col justify-center">
        <span className="text-[clamp(1.1rem,2.2vw,1.6rem)] font-extrabold text-blue-900 tracking-tight leading-snug uppercase font-['Bebas_Neue',sans-serif] whitespace-nowrap">
          Integrated Study Solutions
        </span>
        <span className="text-[clamp(0.8rem,1.5vw,1.05rem)] text-amber-600 tracking-wider font-['Berkshire_Swash',serif] whitespace-nowrap">
          Fides, Veritas, Ingenium
        </span>
      </div>
    </Link>
  );
}
