import React, { useState } from 'react';
import { 
  X, CheckCircle2, XCircle, User, Phone, Mail, MapPin, 
  Calendar, BookOpen, Award, ShieldCheck, Heart, Home, 
  Building2, GraduationCap, AlertCircle, FileText 
} from 'lucide-react';

interface ReviewApplicationModalProps {
  app: any;
  onClose: () => void;
  onApprove: (app: any) => void;
  onReject: (appId: string, reason: string) => void;
}

export default function ReviewApplicationModal({
  app,
  onClose,
  onApprove,
  onReject
}: ReviewApplicationModalProps) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onReject(app.id, reason);
  };

  const obtained = Number(app.obtainedMarks) || Number(app.marksObtained) || 0;
  const total = Number(app.totalMarks) || 1100;
  const percentage = total > 0 ? ((obtained / total) * 100).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-10 shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto space-y-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">
                Admission Application Dossier
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                app.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                'bg-amber-100 text-amber-800'
              }`}>
                {app.status || 'Pending'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <h2 className="text-2xl font-extrabold text-slate-900">{app.fullName}</h2>
              <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-sky-700 bg-sky-50 border border-sky-300 px-3.5 py-1 rounded-xl shadow-xs">
                <span className="text-[10px] text-sky-600 uppercase font-sans font-bold tracking-wider">Candidate Roll No:</span>
                <span>{app.rollNo || 'Pending Assignment'}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Application Tracking ID: <strong className="text-slate-700">{app.id}</strong> 
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Photo & Key Status (4 cols) */}
          <div className="lg:col-span-4 space-y-5 text-center">
            <div className="w-40 h-48 rounded-2xl overflow-hidden border-4 border-slate-200 shadow-md mx-auto bg-slate-100 relative">
              {app.photoBase64 ? (
                <img src={app.photoBase64} alt={app.fullName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 p-4">
                  <User className="w-16 h-16 mb-2" />
                  <span className="text-[11px] font-medium">No photo provided</span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-left space-y-2.5 text-xs">
              <div className="bg-sky-50/80 p-2.5 rounded-xl border border-sky-200">
                <span className="text-sky-800 font-bold block uppercase tracking-wider text-[10px]">Pre-Assigned Roll Number</span>
                <span className="font-mono font-extrabold text-sky-700 text-sm">{app.rollNo || 'Not Assigned'}</span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Applied Program</span>
                <span className="font-bold text-blue-950 text-sm">{app.enrolledProgram || app.programId || 'Academic Coaching'}</span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Designated Batch</span>
                <span className="font-semibold text-slate-700">{app.academicBatch || app.batchId || 'General Batch'}</span>
              </div>
              <div>
                <span className="text-slate-400 font-semibold block uppercase tracking-wider text-[10px]">Submission Date</span>
                <span className="text-slate-600">{app.submittedAtStr || 'Recent'}</span>
              </div>
            </div>

            {app.status === 'rejected' && app.rejectionReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-left text-xs text-red-700">
                <strong>Rejection Reason:</strong> {app.rejectionReason}
              </div>
            )}
          </div>

          {/* Right Column: Comprehensive Application Records (8 cols) */}
          <div className="lg:col-span-8 space-y-6 text-sm">
            
            {/* Section A: Personal Information */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Section A: Personal Particulars</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div><span className="text-slate-500 block text-xs">Full Name</span> <strong className="text-slate-900">{app.fullName || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Father / Guardian Name</span> <strong className="text-slate-900">{app.fatherName || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Date of Birth</span> <strong className="text-slate-900">{app.dob || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Gender</span> <strong className="text-slate-900">{app.gender || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">CNIC / B-Form Number</span> <strong className="text-slate-900">{app.cnic || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Blood Group</span> <strong className="text-slate-900">{app.bloodGroup || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Nationality</span> <strong className="text-slate-900">{app.nationality || 'Pakistani'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Domicile (District)</span> <strong className="text-slate-900">{app.domicile || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Student Email</span> <strong className="text-slate-900">{app.email || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Student Phone (WhatsApp)</span> <strong className="text-slate-900">{app.phone || 'N/A'}</strong></div>
                <div className="sm:col-span-2"><span className="text-slate-500 block text-xs">Permanent Address</span> <strong className="text-slate-900">{app.permanentAddress || app.address || 'N/A'}</strong></div>
                <div className="sm:col-span-2">
                  <span className="text-slate-500 block text-xs">Current / Postal Address</span> 
                  <strong className="text-slate-900">{app.sameAddress ? (app.permanentAddress || app.address || 'Same as Permanent') : (app.currentAddress || app.permanentAddress || app.address || 'N/A')}</strong>
                </div>
              </div>
            </div>

            {/* Section B: Academic History */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Section B: Academic Record</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div><span className="text-slate-500 block text-xs">Previous School / College</span> <strong className="text-slate-900">{app.previousSchool || app.lastSchool || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Last Exam Passed</span> <strong className="text-slate-900">{app.lastExamPassed || app.lastExam || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Marks Obtained / Total</span> <strong className="text-slate-900">{obtained} / {total} ({percentage}%)</strong></div>
                <div><span className="text-slate-500 block text-xs">Year of Passing</span> <strong className="text-slate-900">{app.passingYear || app.yearOfPassing || 'N/A'}</strong></div>
                <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                  <div>
                    <span className="text-slate-500 block text-xs">Board / University</span> 
                    <strong className="text-slate-900">{app.boardUniversity || 'N/A'}</strong>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-slate-500 block text-xs">Application Roll Number</span>
                    <span className="font-mono font-bold text-sky-700 text-xs bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">{app.rollNo || 'Pending'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section C: Guardian & Emergency Contact */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Section C: Guardian &amp; Emergency Contact</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <div><span className="text-slate-500 block text-xs">Guardian Name</span> <strong className="text-slate-900">{app.guardianName || app.fatherName || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Relation to Student</span> <strong className="text-slate-900">{app.relationToStudent || 'Father'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Guardian Phone (WhatsApp)</span> <strong className="text-slate-900">{app.guardianPhone || app.phone || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Guardian CNIC</span> <strong className="text-slate-900">{app.guardianCnic || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Emergency Contact Person</span> <strong className="text-slate-900">{app.emergencyContactName || app.guardianName || 'N/A'}</strong></div>
                <div><span className="text-slate-500 block text-xs">Emergency Contact Phone</span> <strong className="text-slate-900">{app.emergencyContactPhone || app.guardianPhone || 'N/A'}</strong></div>
              </div>
            </div>

          </div>

        </div>

        {/* Rejection Form Drawer if rejecting */}
        {rejecting && (
          <form onSubmit={handleRejectSubmit} className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-bold text-red-900">Provide Reason for Rejection</h4>
            <textarea 
              rows={3} 
              required 
              value={reason} 
              onChange={e => setReason(e.target.value)} 
              placeholder="Specify reason for rejection (e.g. Incomplete documents, eligibility criteria not met)..." 
              className="w-full p-3 bg-white border border-red-300 rounded-xl text-xs focus:ring-2 focus:ring-red-600 focus:outline-hidden"
            />
            <div className="flex items-center gap-3">
              <button 
                type="button" 
                onClick={() => setRejecting(false)} 
                className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </form>
        )}

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
          >
            Close
          </button>

          {app.status !== 'approved' && !rejecting && (
            <div className="flex items-center gap-3">
              <button 
                type="button" 
                onClick={() => setRejecting(true)} 
                className="px-5 py-2.5 bg-red-50 text-red-700 hover:bg-red-100 font-bold text-xs rounded-xl cursor-pointer"
              >
                Reject Application
              </button>
              <button 
                type="button" 
                onClick={() => onApprove(app)} 
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve &amp; Create Credentials</span>
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
