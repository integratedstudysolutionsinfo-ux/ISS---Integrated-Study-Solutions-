import { useEffect, useState } from 'react';
import { fetchAnnouncements, fetchStudentProfile, Announcement, StudentProfile } from '../../services/studentService';
import { Bell, Calendar, Tag, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';

export default function StudentAnnouncements() {
  const { userData } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [calculatedBalance, setCalculatedBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubInvoices: (() => void) | undefined;

    async function load() {
      try {
        if (userData?.uid) {
          const p = await fetchStudentProfile(userData.uid);
          setProfile(p);
          const targetStudentId = p?.studentId || 'st-1';

          // Listener to check if balance is 0 to suppress exam block notices
          unsubInvoices = onSnapshot(collection(db, 'invoices'), (snapshot) => {
            const allInvoices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
            const myInvoices = allInvoices.filter(i => 
              i.studentId === targetStudentId || 
              i.studentId === userData.uid || 
              i.studentId === 'st-1' ||
              (p?.rollNo && (i.studentRollNo === p.rollNo || i.rollNo === p.rollNo))
            );
            const activeUnpaid = myInvoices.filter(i => i.status !== 'PAID' && i.status !== 'WAIVED');
            const totalBal = activeUnpaid.reduce((acc, i) => acc + (Number(i.balance) || 0), 0);
            setCalculatedBalance(totalBal);
          });
        }

        const a = await fetchAnnouncements();
        setAnnouncements(a);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();

    return () => {
      if (unsubInvoices) unsubInvoices();
    };
  }, [userData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
      </div>
    );
  }

  const studentName = profile?.fullName || userData?.displayName || 'Muhammad Yaseen Shahid';
  const rollNumber = profile?.rollNo || 'ISS-2026-418';
  const studentFormattedLabel = `${studentName} (${rollNumber})`;

  const formattedAnnouncements = announcements
    .filter(a => {
      // Exclude auto-generated payment/financial circulars from Campus Announcements feed
      if (a.category === 'Financial Circular' || a.title?.startsWith('Payment Received:') || a.title?.startsWith('New Fee Invoice') || a.title?.startsWith('Bulk Invoices')) {
        return false;
      }
      // Hide exam blockage notices if dues are cleared
      if (calculatedBalance === 0 && (
        a.title?.includes('Exam Sitting Blocked') || 
        a.content?.includes('restricted from examination modules')
      )) {
        return false;
      }
      return true;
    })
    .map(a => {
      let cleanContent = a.content || '';
      let cleanTitle = a.title || '';

      cleanContent = cleanContent
        .replace(/ISS-3726/g, rollNumber)
        .replace(/Student st-\d+/gi, studentFormattedLabel)
        .replace(/Student st-1/gi, studentFormattedLabel)
        .replace(/st-1/gi, rollNumber);

      cleanTitle = cleanTitle
        .replace(/ISS-3726/g, rollNumber)
        .replace(/Student st-\d+/gi, studentFormattedLabel)
        .replace(/Student st-1/gi, studentFormattedLabel)
        .replace(/st-1/gi, rollNumber);

      return {
        ...a,
        title: cleanTitle,
        content: cleanContent
      };
    });

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">Campus Announcements</h1>
        <p className="text-sm text-slate-500 mt-1">Official circulars, exam notifications, and campus events.</p>
      </div>

      <div className="space-y-4">
        {formattedAnnouncements.length > 0 ? (
          formattedAnnouncements.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-4 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-900 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    <Tag className="w-3.5 h-3.5" /> {item.category}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {item.date}
                </span>
              </div>

              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-amber-500 shrink-0" />
                  <span>{item.title}</span>
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.content}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500 py-8 text-center italic">No active campus announcements.</p>
        )}
      </div>
    </div>
  );
}
