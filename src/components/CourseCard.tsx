import React from 'react';
import { Link } from 'react-router-dom';
import { Course, CoachingProgram, getPaymentFrequencyMeta } from '../types';
import { Clock, ArrowRight, UserCheck, Calendar } from 'lucide-react';

interface CourseCardProps {
  course?: Course | CoachingProgram;
  program?: CoachingProgram;
}

export default function CourseCard({ course, program }: CourseCardProps) {
  const item = program || course;
  if (!item) return null;

  const isProgram = Boolean(program || ('categoryId' in (course || {})));
  const prog = (program || (isProgram ? (course as CoachingProgram) : null));
  const legacy = !isProgram ? (course as Course) : null;

  const name = prog ? prog.title : (legacy?.name || legacy?.title || 'Coaching Program');
  const category = prog ? (prog.categoryName || 'Coaching Program') : (legacy?.category || 'Coaching Program');
  const duration = prog ? prog.duration : (legacy?.duration || 'Flexible Duration');
  const paymentFrequency = prog?.paymentFrequency || (legacy as any)?.paymentFrequency || 'total-course';
  const freqMeta = getPaymentFrequencyMeta(paymentFrequency);

  const fee = prog 
    ? `PKR ${Number(prog.totalFee).toLocaleString()}` 
    : (legacy?.fee ? (typeof legacy.fee === 'number' ? `PKR ${legacy.fee.toLocaleString()}` : legacy.fee) : 'Investment on Request');
  
  const facultyNames: string[] = (prog?.facultyNames && Array.isArray(prog.facultyNames))
    ? prog.facultyNames
    : (legacy?.instructor ? [legacy.instructor] : []);

  const slug = prog?.slug || legacy?.slug || item.id;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group font-['Poppins',sans-serif]">
      
      {/* Top Category Badge & Payment Plan Badge */}
      <div className="p-6 pb-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-3 gap-2">
          <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 truncate">
            {category}
          </span>
          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
            {freqMeta.badge}
          </span>
        </div>

        <Link to={`/courses/${slug}`}>
          <h3 className="text-xl font-bold text-slate-900 group-hover:text-blue-900 transition-colors line-clamp-2 mb-2">
            {name}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed flex-1">
          {item.description}
        </p>

        <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-500 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Duration: <strong className="text-slate-700">{duration}</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Payment Schedule: <strong className="text-slate-800 font-semibold">{freqMeta.periodText}</strong></span>
          </div>
          {facultyNames && facultyNames.length > 0 && (
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Faculty: <strong className="text-slate-700">{facultyNames.join(', ')}</strong></span>
            </div>
          )}
        </div>
      </div>

      {/* Footer / Fee & CTA */}
      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">Investment</span>
            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${freqMeta.pillBg} ${freqMeta.pillText} ${freqMeta.pillBorder}`}>
              {freqMeta.label}
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-base sm:text-lg font-extrabold text-blue-950">{fee}</span>
            <span className="text-xs font-bold text-slate-500">
              {freqMeta.key !== 'total-course' ? freqMeta.suffix : ''}
            </span>
          </div>
        </div>
        <Link 
          to={`/courses/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold bg-blue-900 text-white px-4 py-2.5 rounded-xl hover:bg-blue-800 transition-colors group-hover:bg-amber-500 group-hover:text-slate-900 cursor-pointer shadow-xs"
        >
          Details <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

    </div>
  );
}
