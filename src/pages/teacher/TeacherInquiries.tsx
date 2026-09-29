import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  teacherFetchInquiries, 
  teacherReplyInquiry 
} from '../../services/teacherService';
import { Inquiry } from '../../services/studentService';
import DataTable from '../../components/DataTable';
import { HelpCircle, Send, CheckCircle2, Loader2, MessageSquare } from 'lucide-react';

export default function TeacherInquiries() {
  const { userData } = useAuth();

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState('');

  const assignedIds = (userData as any)?.assignedCourseIds || ['c1', 'c2'];

  async function loadData() {
    try {
      const allInquiries = await teacherFetchInquiries(assignedIds);
      setInquiries(allInquiries);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [userData]);

  const handleOpenDetail = (inquiry: Inquiry) => {
    setSelectedInquiry(inquiry);
    setReplyText(inquiry.response || '');
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry || !replyText.trim()) return;

    setIsSubmitting(true);
    try {
      await teacherReplyInquiry(selectedInquiry.id!, replyText);
      setNotification('Reply sent and inquiry marked as Resolved!');
      setTimeout(() => setNotification(''), 3000);
      setSelectedInquiry(null);
      await loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { 
      header: 'Student Name', 
      accessor: (row: Inquiry) => (
        <div>
          <div className="font-bold text-slate-900">{row.studentName || 'Academy Student'}</div>
          <div className="text-xs text-sky-700 font-medium">{row.courseTitle || 'Assigned Course'}</div>
        </div>
      ) 
    },
    { header: 'Subject', accessor: 'subject' as keyof Inquiry, className: 'font-semibold text-slate-800' },
    { header: 'Date Submitted', accessor: 'createdAt' as keyof Inquiry },
    { 
      header: 'Status', 
      accessor: (row: Inquiry) => row.status === 'Resolved' ? (
        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-semibold">
          Resolved
        </span>
      ) : (
        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full text-xs font-semibold">
          Pending Reply
        </span>
      ) 
    },
    {
      header: 'Actions',
      accessor: (row: Inquiry) => (
        <div className="flex items-center justify-end">
          <button
            onClick={() => handleOpenDetail(row)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold rounded-lg text-xs transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{row.status === 'Resolved' ? 'View Dialogue' : 'Reply & Resolve'}</span>
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
          <HelpCircle className="w-7 h-7 text-sky-700" />
          <span>Student Inquiries & Academic Helpdesk</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review academic questions submitted by enrolled students in your batches and send faculty responses.
        </p>
      </div>

      {notification && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-r-xl flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-800 font-medium leading-relaxed">{notification}</p>
        </div>
      )}

      <DataTable
        data={inquiries}
        columns={columns}
        searchKey="subject"
        searchPlaceholder="Search questions..."
        pageSize={5}
      />

      {/* Inquiry Detail & Reply Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Faculty Assistance</span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedInquiry.subject}</h3>
                <p className="text-xs text-slate-500 mt-0.5">From: {selectedInquiry.studentName || 'Student'} ({selectedInquiry.createdAt})</p>
              </div>
              <button 
                onClick={() => setSelectedInquiry(null)} 
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Student Inquiry Message */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Student Question:</span>
              <p className="text-sm text-slate-800 leading-relaxed">{selectedInquiry.message}</p>
            </div>

            {/* Teacher Reply Form */}
            <form onSubmit={handleReplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Faculty Response
                </label>
                <textarea
                  rows={4}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Provide guidance or explanation..."
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-600 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedInquiry(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 flex justify-center items-center gap-2 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl text-sm transition-colors shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Send & Resolve</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
