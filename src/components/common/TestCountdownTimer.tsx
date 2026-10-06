import React, { useEffect, useState, useRef } from 'react';
import { Clock, Timer, Sparkles, AlertCircle, CheckCircle2, Lock, Zap } from 'lucide-react';

interface TestCountdownTimerProps {
  targetDateTime: string | Date;
  endDateTime?: string | Date;
  onZero?: () => void;
  compact?: boolean;
  className?: string;
  showBadgeHeader?: boolean;
}

export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isStarted: boolean;
  isEnded: boolean;
}

export function calculateTimeLeft(
  targetDateTime: string | Date,
  endDateTime?: string | Date
): TimeLeft {
  const now = new Date().getTime();
  const target = new Date(targetDateTime).getTime();
  const end = endDateTime ? new Date(endDateTime).getTime() : null;

  const diffToStart = target - now;
  const isStarted = diffToStart <= 0;
  const isEnded = end ? now >= end : false;

  const totalMs = Math.max(0, diffToStart);
  const seconds = Math.floor((totalMs / 1000) % 60);
  const minutes = Math.floor((totalMs / 1000 / 60) % 60);
  const hours = Math.floor((totalMs / (1000 * 60 * 60)) % 24);
  const days = Math.floor(totalMs / (1000 * 60 * 60 * 24));

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs,
    isStarted,
    isEnded
  };
}

export default function TestCountdownTimer({
  targetDateTime,
  endDateTime,
  onZero,
  compact = false,
  className = '',
  showBadgeHeader = true
}: TestCountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateTimeLeft(targetDateTime, endDateTime)
  );

  const hasFiredOnZero = useRef(false);

  useEffect(() => {
    // Reset fired flag if target changes
    hasFiredOnZero.current = false;

    const tick = () => {
      const current = calculateTimeLeft(targetDateTime, endDateTime);
      setTimeLeft(current);

      if (current.isStarted && !hasFiredOnZero.current) {
        hasFiredOnZero.current = true;
        if (onZero) {
          onZero();
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [targetDateTime, endDateTime, onZero]);

  if (timeLeft.isEnded) {
    return (
      <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold ${className}`}>
        <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
        <span>Examination Concluded</span>
      </div>
    );
  }

  if (timeLeft.isStarted) {
    return (
      <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 text-xs font-bold shadow-xs animate-pulse ${className}`}>
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
        </span>
        <Zap className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span className="font-extrabold tracking-wide uppercase">Live Exam in Progress • Unlocked</span>
      </div>
    );
  }

  // Compact layout for card badges
  if (compact) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-amber-400/10 to-amber-500/15 border border-amber-400/40 text-amber-900 shadow-xs ${className}`}>
        <Timer className="w-3.5 h-3.5 text-amber-600 shrink-0 animate-spin" style={{ animationDuration: '4s' }} />
        <div className="flex items-center gap-1 font-mono font-black text-xs tracking-wider">
          {timeLeft.days > 0 && <span>{String(timeLeft.days).padStart(2, '0')}d :</span>}
          <span>{String(timeLeft.hours).padStart(2, '0')}h :</span>
          <span>{String(timeLeft.minutes).padStart(2, '0')}m :</span>
          <span className="text-amber-700">{String(timeLeft.seconds).padStart(2, '0')}s</span>
        </div>
      </div>
    );
  }

  // Full detailed display
  return (
    <div className={`p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-amber-50/90 via-amber-100/40 to-blue-50/50 border border-amber-300/70 shadow-sm space-y-2 ${className}`}>
      {showBadgeHeader && (
        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-amber-700" />
            <span>Test Unlocks In</span>
          </span>
          <span className="text-amber-700/80 font-mono text-[10px]">
            Live Countdown
          </span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
        {/* Days */}
        <div className="bg-white/90 rounded-xl p-1.5 sm:p-2 border border-amber-200/80 shadow-xs">
          <div className="font-mono font-black text-base sm:text-lg text-slate-900 leading-none">
            {String(timeLeft.days).padStart(2, '0')}
          </div>
          <div className="text-[9px] font-extrabold uppercase text-slate-400 mt-1">
            Days
          </div>
        </div>

        {/* Hours */}
        <div className="bg-white/90 rounded-xl p-1.5 sm:p-2 border border-amber-200/80 shadow-xs">
          <div className="font-mono font-black text-base sm:text-lg text-slate-900 leading-none">
            {String(timeLeft.hours).padStart(2, '0')}
          </div>
          <div className="text-[9px] font-extrabold uppercase text-slate-400 mt-1">
            Hours
          </div>
        </div>

        {/* Minutes */}
        <div className="bg-white/90 rounded-xl p-1.5 sm:p-2 border border-amber-200/80 shadow-xs">
          <div className="font-mono font-black text-base sm:text-lg text-slate-900 leading-none">
            {String(timeLeft.minutes).padStart(2, '0')}
          </div>
          <div className="text-[9px] font-extrabold uppercase text-slate-400 mt-1">
            Mins
          </div>
        </div>

        {/* Seconds */}
        <div className="bg-amber-500 text-slate-950 rounded-xl p-1.5 sm:p-2 border border-amber-400 shadow-xs animate-pulse">
          <div className="font-mono font-black text-base sm:text-lg leading-none">
            {String(timeLeft.seconds).padStart(2, '0')}
          </div>
          <div className="text-[9px] font-black uppercase text-slate-950 mt-1 opacity-90">
            Secs
          </div>
        </div>
      </div>
    </div>
  );
}
