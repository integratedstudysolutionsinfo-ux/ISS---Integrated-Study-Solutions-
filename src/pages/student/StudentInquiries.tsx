import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchStudentProfile, fetchStudentInquiries, createStudentInquiry, Inquiry, StudentProfile } from '../../services/studentService';
import { HelpCircle, Send, CheckCircle2, Clock, Loader2, AlertCircle } from 'lucide-react';

export default function StudentInquiries() {
  const { userData } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadData() {
    if (!userData) return;
    try {
      const p = await fetchStudentProfile(userData.uid);
      setProfile(p);
      if (p) {
        const list = await fetchStudentInquiries(p.studentId);
        setInquiries(list);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [userData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !subject.trim() || !message.trim()) return;
    setIsSubmitting(true);
    setSuccessMsg('');
    try {
      await createStudentInquiry({
        studentId: profile.studentId,
        studentName: profile.fullName,
        courseTitle: profile.courseTitle || '',
        courseId: profile.courseIds?.[0] || '',
        subject,
        message
      });
      setSubject('');
      setMessage('');
      setSuccessMsg('Inquiry submitted successfully! ISS administration will review and respond shortly.');
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">Inquiries & Support Inbox</h1>
        <p className="text-sm text-slate-500 mt-1">Submit academic queries, doubt assistance requests, or administrative support tickets.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Submit Inquiry Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-900" />
            <span>New Inquiry / Ticket</span>
          </h3>

          {successMsg && (
            <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-800 font-medium leading-relaxed">{successMsg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Doubt in Physics Chapter 4"
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Message / Details</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your inquiry clearly..."
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-slate-900 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center items-center gap-2 py-3 bg-blue-900 hover:bg-blue-800 text-white font-semibold rounded-xl text-sm transition-colors shadow-md cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Submit Inquiry
                </>
              )}
            </button>
          </form>
        </div>

        {/* Previous Inquiries List */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Your Submitted Inquiries</h3>

            <div className="space-y-4">
              {inquiries.length > 0 ? (
                inquiries.map((inq) => (
                  <div key={inq.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-base">{inq.subject}</span>
                      {inq.status === 'Resolved' ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
                          <Clock className="w-3.5 h-3.5" /> Pending Review
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{inq.message}</p>
                    {inq.response && (
                      <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-900 space-y-1">
                        <span className="font-bold uppercase tracking-wider block">Faculty Response:</span>
                        <p>{inq.response}</p>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No inquiries submitted yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
