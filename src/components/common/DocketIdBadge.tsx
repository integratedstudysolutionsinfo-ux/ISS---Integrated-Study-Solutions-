import React, { useState } from 'react';
import { Copy, Check, ShieldCheck } from 'lucide-react';
import { formatDocketId } from '../../utils/docketIdFormatter';
import { AdmissionApplication } from '../../types';

interface DocketIdBadgeProps {
  application?: Partial<AdmissionApplication> | string | null;
  docketNumber?: string;
  size?: 'sm' | 'md' | 'lg';
  showCopy?: boolean;
  showLabel?: boolean;
  className?: string;
}

export default function DocketIdBadge({
  application,
  docketNumber,
  size = 'md',
  showCopy = true,
  showLabel = false,
  className = ''
}: DocketIdBadgeProps) {
  const [copied, setCopied] = useState(false);

  const formattedId = docketNumber 
    ? (docketNumber.toUpperCase().startsWith('ISS-') ? docketNumber : formatDocketId(docketNumber))
    : formatDocketId(application);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(formattedId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm sm:text-base px-3.5 py-1.5 gap-2 font-black'
  };

  return (
    <div className={`inline-flex items-center ${showLabel ? 'gap-2' : ''} ${className}`}>
      {showLabel && (
        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Docket ID:
        </span>
      )}
      <span
        className={`inline-flex items-center font-mono font-extrabold rounded-lg border transition-all ${sizeClasses[size]} ${
          copied
            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 shadow-xs'
            : 'bg-blue-50/90 text-blue-950 border-blue-200/90 hover:bg-blue-100/80 hover:border-blue-300 shadow-2xs'
        }`}
        title={`Official Secretariat Docket Tracking ID: ${formattedId}`}
      >
        <span className="tracking-wider">{formattedId}</span>
        {showCopy && (
          <button
            type="button"
            onClick={handleCopy}
            className="p-0.5 text-blue-600 hover:text-blue-900 rounded cursor-pointer transition ml-0.5"
            title="Copy Docket ID to clipboard"
          >
            {copied ? (
              <Check className="w-3 h-3 text-emerald-600" />
            ) : (
              <Copy className="w-3 h-3 opacity-70 hover:opacity-100" />
            )}
          </button>
        )}
      </span>
    </div>
  );
}
