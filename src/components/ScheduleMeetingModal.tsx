import React, { useState } from 'react';
import { X, Calendar, Clock, Phone, User, MessageSquare, CheckCircle2 } from 'lucide-react';
import { submitParentMeetingRequest } from '../services/parentService';

interface ScheduleMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  guardianName: string;
  studentName: string;
  rollNo: string;
  onMeetingScheduled?: () => void;
}

export default function ScheduleMeetingModal({
  isOpen,
  onClose,
  guardianName,
  studentName,
  rollNo,
  onMeetingScheduled
}: ScheduleMeetingModalProps) {
  const [fullName, setFullName] = useState(guardianName || '');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(new Date().toISOString().split('T')[0]);
  const [preferredTime, setPreferredTime] = useState<'Morning' | 'Afternoon' | 'Evening'>('Morning');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      alert('Please provide a valid contact phone number.');
      return;
    }
    setSubmitting(true);
    try {
      await submitParentMeetingRequest({
        studentName,
        guardianName: fullName,
        rollNo,
        phone,
        preferredDate,
        preferredTime,
        reason
      });
      setSubmitted(true);
      if (onMeetingScheduled) {
        onMeetingScheduled();
      }
    } catch (err) {
      console.error('Failed to submit meeting request:', err);
      alert('Failed to submit meeting request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative overflow-hidden font-['Poppins',sans-serif]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">Meeting Request Submitted!</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              Your 1-on-1 meeting request with the Principal has been recorded. Our administrative office will contact you at <span className="font-bold text-slate-900">{phone}</span> shortly to confirm your slot.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="mt-4 px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
            >
              Close Window
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1 pr-6">
              <h3 className="text-xl font-extrabold text-slate-900">Schedule 1-on-1 Meeting</h3>
              <p className="text-xs text-slate-500">
                Connect directly with the Principal or Academic Director regarding <span className="font-bold text-slate-800">{studentName}</span> (Roll: {rollNo || 'N/A'}).
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">Guardian Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-500 font-medium bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">Contact Phone Number *</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  placeholder="e.g. 0300 1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-500 font-medium bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">Preferred Date</label>
                <div className="relative">
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 font-medium bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">Time Slot</label>
                <div className="relative">
                  <select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value as any)}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Morning">Morning (09:00 AM - 12:00 PM)</option>
                    <option value="Afternoon">Afternoon (12:00 PM - 03:00 PM)</option>
                    <option value="Evening">Evening (03:00 PM - 06:00 PM)</option>
                  </select>
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">Reason for Meeting</label>
              <div className="relative">
                <textarea
                  rows={3}
                  placeholder="e.g. Discussion on overall academic performance, guidance for cadet entry exams..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-500 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                ></textarea>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Submitting Request...' : 'Confirm & Schedule Meeting'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
