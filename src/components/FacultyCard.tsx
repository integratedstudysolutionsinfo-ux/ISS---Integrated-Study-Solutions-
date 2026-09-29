import { useState } from 'react';
import { FacultyMember } from '../types';
import { Award, BookOpen, X, GraduationCap } from 'lucide-react';

interface FacultyCardProps {
  faculty: FacultyMember;
}

export default function FacultyCard({ faculty }: FacultyCardProps) {
  const [showBioModal, setShowBioModal] = useState(false);

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col group">
        
        {/* Photo Container */}
        <div className="relative h-64 overflow-hidden bg-slate-100">
          <img 
            src={faculty.photoUrl} 
            alt={faculty.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent"></div>
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <span className="text-[11px] font-semibold bg-amber-500 text-slate-900 px-2 py-0.5 rounded uppercase tracking-wider mb-1 inline-block">
              {faculty.subject}
            </span>
            <h3 className="text-xl font-bold tracking-tight">{faculty.name}</h3>
          </div>
        </div>

        {/* Details */}
        <div className="p-6 flex-1 flex flex-col justify-between">
          <div className="space-y-3 text-sm text-slate-600 mb-6">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-900 shrink-0" />
              <span>{faculty.qualification}</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{faculty.experience}</span>
            </div>
            <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed mt-2">
              {faculty.bio}
            </p>
          </div>

          <button 
            onClick={() => setShowBioModal(true)}
            className="w-full py-2.5 bg-slate-100 hover:bg-blue-900 hover:text-white text-slate-800 text-xs font-semibold rounded-xl transition-colors"
          >
            View Full Biography
          </button>
        </div>

      </div>

      {/* Bio Modal */}
      {showBioModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <button 
              onClick={() => setShowBioModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <img 
                src={faculty.photoUrl} 
                alt={faculty.name} 
                className="w-20 h-20 rounded-2xl object-cover shadow-md"
                referrerPolicy="no-referrer"
              />
              <div>
                <span className="text-xs font-bold text-amber-600 uppercase">{faculty.subject}</span>
                <h3 className="text-2xl font-bold text-slate-900">{faculty.name}</h3>
                <p className="text-xs text-slate-500">{faculty.qualification}</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-4">
              <div>
                <strong className="text-slate-900 block mb-1">Professional Experience:</strong>
                <span>{faculty.experience}</span>
              </div>
              <div>
                <strong className="text-slate-900 block mb-1">Biography & Mentorship Philosophy:</strong>
                <p className="text-slate-600">{faculty.bio}</p>
              </div>
            </div>

            <button 
              onClick={() => setShowBioModal(false)}
              className="mt-8 w-full py-3 bg-blue-900 text-white font-semibold rounded-xl hover:bg-blue-800 transition-colors"
            >
              Close Profile
            </button>
          </div>
        </div>
      )}
    </>
  );
}
