import React, { useState } from 'react';
import { X, CheckCircle, XCircle, User, Phone, Mail, MapPin, Calendar, BookOpen, Award } from 'lucide-react';

interface Application {
  id: string;
  fullName: string;
  fatherName: string;
  cnic: string;
  dob: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  lastSchool: string;
  lastExam: string;
  obtainedMarks: number;
  totalMarks: number;
  passingYear: string;
  programId: string;
  batchId: string;
  photoBase64: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  submittedAt?: any;
}

interface ReviewApplicationModalProps {
  app: Application;
  onClose: () => void;
  onApprove: (app: Application) => void;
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

  const percentage = app.totalMarks ? ((app.obtainedMarks / app.totalMarks) * 100).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-10 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto space-y-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-blue-900 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">
              Admission Review
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-2">{app.fullName}</h2>
            <p className="text-xs text-slate-500">Application ID: <strong className="text-slate-700">{app.id}</strong></p>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left: Photo & Status */}
          <div className="space-y-4 text-center">
            <div className="w-36 h-44 rounded-2xl overflow-hidden border-4 border-slate-200 shadow-md mx-auto bg-slate-100">
              {app.photoBase64 ? (
                <img src={app.photoBase64} alt={app.fullName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <User className="w-12 h-12" />
                </div>
              )}
            </div>

            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                app.status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                'bg-amber-100 text-amber-800'
              }`}>
                Status: {app.status}
              </span>
            </div>

            {app.status === 'rejected' && app.rejectionReason && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-left text-xs text-red-700">
                <strong>Reason:</strong> {app.rejectionReason}
              </div>
            )}
          </div>

          {/* Right: Detailed Info */}
          <div className="md:col-span-2 space-y-6 text-sm">
            
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Personal Particulars</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div><span className="text-slate-500 block text-xs">Father's Name</span> <strong className="text-slate-800">{app.fatherName}</strong></div>
                <div><span className="text-slate-500 block text-xs">CNIC / B-Form</span> <strong className="text-slate-800">{app.cnic}</strong></div>
                <div><span className="text-slate-500 block text-xs">Date of Birth</span> <strong className="text-slate-800">{app.dob}</strong></div>
                <div><span className="text-slate-500 block text-xs">Gender</span> <strong className="text-slate-800">{app.gender}</strong></div>
                <div><span className="text-slate-500 block text-xs">Phone (WhatsApp)</span> <strong className="text-slate-800">{app.phone}</strong></div>
                <div><span className="text-slate-500 block text-xs">Email</span> <strong className="text-slate-800">{app.email}</strong></div>
                <div className="sm:col-span-2"><span className="text-slate-500 block text-xs">Address</span> <strong className="text-slate-800">{app.address}</strong></div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Academic Background</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div><span className="text-slate-500 block text-xs">Last Institution</span> <strong className="text-slate-800">{app.lastSchool}</strong></div>
                <div><span className="text-slate-500 block text-xs">Last Exam</span> <strong className="text-slate-800">{app.lastExam} ({app.passingYear})</strong></div>
                <div><span className="text-slate-500 block text-xs">Marks Obtained</span> <strong className="text-slate-800">{app.obtainedMarks} / {app.totalMarks} ({percentage}%)</strong></div>
                <div><span className="text-slate-500 block text-xs">Program & Batch</span> <strong className="text-blue-900">{app.programId}</strong></div>
              </div>
            </div>

          </div>

        </div>

        {/* Rejection Form Drawer if rejecting */}
        {rejecting && (
          <form onSubmit={handleRejectSubmit} className="bg-red-50 border border-red-200 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-bold text-red-900">Provide Rejection Reason</h4>
            <textarea 
              rows={3} 
              required 
              value={reason} 
              onChange={e => setReason(e.target.value)} 
              placeholder="Specify reason for rejection (e.g. Incomplete documents, eligibility criteria not met)..." 
              className="w-full px-4 py-3 border border-red-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500" 
            />
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setRejecting(false)} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer">Confirm Rejection</button>
            </div>
          </form>
        )}

        {/* Actions Footer */}
        {!rejecting && app.status === 'pending' && (
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-4">
            <button 
              onClick={() => setRejecting(true)} 
              className="px-6 py-3 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-xl transition-colors cursor-pointer inline-flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" /> Reject Application
            </button>
            <button 
              onClick={() => onApprove(app)} 
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <CheckCircle className="w-4 h-4" /> Approve & Create Credentials
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
