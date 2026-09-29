import { Link } from 'react-router-dom';
import { GraduationCap, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-32 text-center space-y-6">
      <div className="w-20 h-20 bg-blue-100 text-blue-900 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
        <GraduationCap className="w-10 h-10 text-blue-900" />
      </div>
      <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900">404</h1>
      <h2 className="text-2xl font-bold text-slate-800">Page Not Found</h2>
      <p className="text-slate-600 max-w-md mx-auto text-sm">
        The page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      <div>
        <Link 
          to="/"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl shadow-md transition-all text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Homepage
        </Link>
      </div>
    </div>
  );
}
