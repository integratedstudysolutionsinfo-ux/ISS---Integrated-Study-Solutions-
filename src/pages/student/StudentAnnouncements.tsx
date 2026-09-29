import { useEffect, useState } from 'react';
import { fetchAnnouncements, Announcement } from '../../services/studentService';
import { Bell, Calendar, Tag, Loader2 } from 'lucide-react';

export default function StudentAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const a = await fetchAnnouncements();
        setAnnouncements(a);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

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
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">Campus Announcements</h1>
        <p className="text-sm text-slate-500 mt-1">Official circulars, exam notifications, and campus events.</p>
      </div>

      <div className="space-y-4">
        {announcements.map((item) => (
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
        ))}
      </div>
    </div>
  );
}
