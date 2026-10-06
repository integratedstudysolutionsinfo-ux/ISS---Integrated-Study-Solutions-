import React, { useEffect, useState } from 'react';
import { fetchUpcomingOneDayCalendarAlerts, AcademicCalendarItem } from '../../services/calendarEventService';
import { Calendar, Clock, AlertTriangle, ChevronRight, X, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AcademicCalendarAlertBanner() {
  const [alerts, setAlerts] = useState<AcademicCalendarItem[]>([]);
  const [dismissed, setDismissed] = useState(false);
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 23,
    minutes: 59,
    seconds: 59
  });

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await fetchUpcomingOneDayCalendarAlerts();
      setAlerts(data);
    } catch (err) {
      console.warn('Error loading calendar alerts:', err);
    }
  };

  // Live Countdown Timer to Midnight
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const diff = endOfDay.getTime() - now.getTime();
      if (diff > 0) {
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ hours, minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (dismissed || alerts.length === 0) {
    return null;
  }

  const activeItem = alerts[0];

  return (
    <div className="bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-slate-950 p-3.5 sm:p-4 rounded-2xl shadow-lg border border-amber-300/80 mb-6 font-['Poppins',sans-serif] animate-in fade-in slide-in-from-top-3 duration-300 relative overflow-hidden">
      
      {/* Background Decorative Pattern */}
      <div className="absolute -right-10 -bottom-10 w-36 h-36 bg-amber-400/30 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 relative z-10">
        
        {/* Left Info */}
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center shrink-0 shadow-md">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>

          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider bg-slate-950 text-amber-400 px-2.5 py-0.5 rounded-full">
                1-DAY ADVANCE CALENDAR NOTICE
              </span>
              <span className="text-xs font-extrabold text-slate-900 bg-amber-200/80 px-2 py-0.5 rounded-md border border-amber-300">
                {activeItem.category}
              </span>
            </div>

            <h4 className="text-sm sm:text-base font-bold text-slate-950 leading-tight">
              {activeItem.title}
            </h4>

            <p className="text-xs text-slate-900/90 font-medium line-clamp-1">
              {activeItem.description || `Marked day on official Academic Calendar (${activeItem.date}).`}
            </p>
          </div>
        </div>

        {/* Right Countdown & Action */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-400/50">
          
          {/* Live Countdown Timer */}
          <div className="bg-slate-950 text-white px-3 py-1.5 rounded-xl border border-slate-800 flex items-center gap-2 text-xs font-mono shadow-xs">
            <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            <span className="font-bold text-amber-300">
              {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
            </span>
            <span className="text-[10px] text-slate-400 uppercase font-sans">Remaining</span>
          </div>

          {/* Action Link */}
          <Link
            to="/academic-calendar"
            className="px-3.5 py-2 bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <span>View Calendar</span>
            <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
          </Link>

          {/* Dismiss Button */}
          <button
            onClick={() => setDismissed(true)}
            className="text-slate-900/70 hover:text-slate-950 p-1 rounded-lg transition-colors cursor-pointer"
            title="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
}
