import { Mail, Phone, User } from 'lucide-react';

interface FacultyCardProps {
  faculty: {
    id?: string;
    fullName?: string;
    name?: string;
    department?: string;
    subject?: string;
    experienceYears?: number;
    experience?: string;
    email?: string;
    phone?: string;
    photoBase64?: string;
    photoUrl?: string;
  };
}

export default function FacultyCard({ faculty }: FacultyCardProps) {
  const finalName = faculty.fullName || faculty.name || 'Faculty Member';
  const finalSubject = faculty.department || faculty.subject || 'Instructor';
  
  // Format experience nicely
  let finalExperience = '';
  if (faculty.experienceYears !== undefined) {
    finalExperience = `${faculty.experienceYears}+ Years Experience`;
  } else if (faculty.experience) {
    finalExperience = faculty.experience;
  } else {
    finalExperience = 'Expert Mentorship';
  }

  const finalPhoto = faculty.photoBase64 || faculty.photoUrl || '';

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 p-6 flex flex-col items-center text-center group bg-gradient-to-b from-white to-slate-50/50">
      
      {/* Circular Profile Photo (128px) */}
      <div className="w-32 h-32 rounded-full border-4 border-white shadow-md overflow-hidden bg-slate-100 flex items-center justify-center mb-4 shrink-0 transition-transform duration-500 group-hover:scale-105">
        {finalPhoto ? (
          <img 
            src={finalPhoto} 
            alt={finalName}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <User className="w-14 h-14 text-slate-400" />
        )}
      </div>

      {/* Name (bold, dark navy) */}
      <h3 className="text-lg font-bold text-slate-900 leading-tight group-hover:text-blue-900 transition-colors">
        {finalName}
      </h3>

      {/* Subject (small, gold/amber accent) */}
      <span className="text-xs font-bold text-amber-500 uppercase tracking-widest mt-1.5 mb-1 block">
        {finalSubject}
      </span>

      {/* Experience (small, grey text) */}
      <p className="text-xs text-slate-500 font-medium">
        {finalExperience}
      </p>

      {/* Thin divider line */}
      <div className="w-full border-t border-slate-100 my-4"></div>

      {/* Contact Details (email & phone rows at the bottom with icons) */}
      <div className="w-full space-y-2 text-left text-xs text-slate-600">
        {faculty.email && (
          <div className="flex items-center gap-2.5 hover:text-blue-900 transition-colors truncate">
            <Mail className="w-4 h-4 text-slate-400 shrink-0" />
            <a href={`mailto:${faculty.email}`} className="truncate hover:underline">
              {faculty.email}
            </a>
          </div>
        )}

        {faculty.phone && (
          <div className="flex items-center gap-2.5 hover:text-blue-900 transition-colors">
            <Phone className="w-4 h-4 text-slate-400 shrink-0" />
            <a href={`tel:${faculty.phone}`} className="hover:underline">
              {faculty.phone}
            </a>
          </div>
        )}
      </div>

    </div>
  );
}
