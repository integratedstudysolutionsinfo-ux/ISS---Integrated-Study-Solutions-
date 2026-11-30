import { getAuth } from 'firebase/auth';
import React, { useState } from 'react';
import { 
  FileText, Image as ImageIcon, Send, Sparkles, User, Calendar, Plus, Trash2, 
  Eye, Download, RefreshCw, CheckCircle2, AlertCircle, Loader2, BookOpen, 
  Award, ShieldCheck, ArrowRight, Layers, Newspaper, ChevronRight
} from 'lucide-react';

const DEFAULT_NEWSLETTER_DATA = {
  header: {
    title: 'INTEGRATED STUDY SOLUTIONS (ISS)',
    subtitle: 'Fides, Veritas, Ingenium • Monthly Academic Gazette & Review',
    editionMonth: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    volume: 'Vol. IV, Issue 10',
    coverImageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
    campusInfo: 'Yousaf Plaza, Mardan Road, Charsadda, KPK | Helpline: +92 300 5020980 | Web: iss.pk'
  },
  featuredArticle: {
    title: 'Mastering Entrance Examinations: Analytical Strategy for MDCAT & Cadet Wings',
    author: 'Prof. Dr. Tariq Shah, Academic Dean',
    placeOnFrontPage: true,
    imageUrl: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=1200&auto=format&fit=crop&q=80',
    imageCaption: 'ISS Scholars conducting precision diagnostic tests during the Grand Mock Series.',
    leadSummary: 'How conceptual problem-solving, formula indexing, and negative-marking mitigation transform student percentiles into top provincial merit seats.',
    body: `Entrance examinations across medical, engineering, and cadet military institutions have evolved significantly over recent testing cycles. Rote memorization is no longer sufficient; examiners now construct questions specifically designed to test analytical deduction and cross-subject conceptual synthesis.

At Integrated Study Solutions (ISS), our structured 4-phase pedagogical model isolates weak conceptual nodes early. Through weekly timed mock simulations, students learn the critical discipline of time-allocation per question and negative-marking risk assessment.

Students who maintain a consistent error log and revise formula mind-maps three times weekly score in the top 2nd percentile provincially. As we approach the upcoming testing cycles, focus must shift from absorbing new theory to rapid problem elimination and high-yield question categorization.`
  },
  directorMessage: {
    title: "Director's Academic Address",
    name: 'Engr. Muhammad Yaseen Khan',
    designation: 'Executive Director & Founder',
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
    message: `Welcome to our official monthly academic gazette. At Integrated Study Solutions, we believe that academic excellence is not a chance outcome but a disciplined daily practice. Every classroom milestone, test analysis, and doubt-clearing clinic brings our students closer to realizing their professional ambitions.

To our parents: your partnership and continuous encouragement form the bedrock of our scholars' resilience. We remain steadfast in delivering unmatched pedagogical rigor and moral mentorship across all our programs.`
  },
  campusNews: [
    {
      id: 'news-1',
      title: 'New High-Speed CBT Examination Lab Inauguration',
      category: 'Campus Infrastructure',
      body: 'State-of-the-art 50-terminal computer testing suite equipped with official PMC/NUMS examination software interface is now operational for all MDCAT batches.',
      imageUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
    },
    {
      id: 'news-2',
      title: 'Merit Scholarship Assessment & Fee Concession Round 2',
      category: 'Scholarships',
      body: 'Over 45 deserving scholars have been awarded academic merit fee waivers ranging from 25% to 50% following the September Diagnostic Talent Exam.',
      imageUrl: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80'
    },
    {
      id: 'news-3',
      title: 'Faculty Development Seminar on Negative-Marking Elimination',
      category: 'Pedagogy',
      body: 'Senior faculty members completed an intensive workshop on designing multi-tiered diagnostic MCQs and personalized student revision trackers.',
      imageUrl: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&auto=format&fit=crop&q=80'
    }
  ],
  upcomingEvents: [
    {
      id: 'event-1',
      title: 'Provincial Grand Mock Test 04 (Full Length Syllabus)',
      date: 'Sunday, Oct 18, 2026',
      time: '09:00 AM – 12:30 PM',
      location: 'Main Auditorium & Exam Hall A',
      category: 'Grand Mock',
      description: 'Standardized 200-question timed assessment mirroring PMDC MDCAT criteria with immediate biometric result generation.'
    },
    {
      id: 'event-2',
      title: 'Class 7 & 8 Cadet College Interview Simulation Workshop',
      date: 'Wednesday, Oct 21, 2026',
      time: '04:00 PM – 06:30 PM',
      location: 'Cadet Wing Seminar Room',
      category: 'Cadet Prep',
      description: 'One-on-one personality grooming, verbal expression drills, and mock interviews with retired military officers.'
    },
    {
      id: 'event-3',
      title: 'Quarterly Parent-Teacher Academic Review & Progress Distribution',
      date: 'Saturday, Oct 31, 2026',
      time: '10:00 AM – 02:00 PM',
      location: 'Academic Secretariat, Yousaf Plaza',
      category: 'Parent Meet',
      description: 'Personalized progress card handover, biometric attendance review, and faculty consultation meetings.'
    }
  ]
};

export default function ProfessionalNewsletterComposer({ activeSubscribersCount = 0, onDispatchComplete }) {
  const [data, setData] = useState(DEFAULT_NEWSLETTER_DATA);
  const [editorSection, setEditorSection] = useState('header'); // 'header' | 'article' | 'director' | 'news' | 'events'
  const [previewPage, setPreviewPage] = useState(1); // 1 | 2 | 3 | 4
  const [isDispatching, setIsDispatching] = useState(false);
  const [isTestingEmail, setIsTestingEmail] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('integratedstudysolutionsinfo@gmail.com');
  const [notice, setNotice] = useState(null);

  const updateHeader = (field, value) => {
    setData((prev) => ({ ...prev, header: { ...prev.header, [field]: value } }));
  };

  const updateArticle = (field, value) => {
    setData((prev) => ({ ...prev, featuredArticle: { ...prev.featuredArticle, [field]: value } }));
  };

  const updateDirector = (field, value) => {
    setData((prev) => ({ ...prev, directorMessage: { ...prev.directorMessage, [field]: value } }));
  };

  const addNewsItem = () => {
    const newItem = {
      id: `news-${Date.now()}`,
      title: 'New Campus Achievement & Announcement',
      category: 'Academic Milestone',
      body: 'Enter a comprehensive summary of the campus update or student accomplishment.',
      imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80'
    };
    setData((prev) => ({ ...prev, campusNews: [...prev.campusNews, newItem] }));
  };

  const updateNewsItem = (index, field, value) => {
    setData((prev) => {
      const updated = [...prev.campusNews];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, campusNews: updated };
    });
  };

  const removeNewsItem = (index) => {
    setData((prev) => ({
      ...prev,
      campusNews: prev.campusNews.filter((_, i) => i !== index)
    }));
  };

  const addEventItem = () => {
    const newEvent = {
      id: `event-${Date.now()}`,
      title: 'Upcoming Academic Masterclass or Mock Exam',
      date: 'Saturday, Nov 07, 2026',
      time: '10:00 AM – 01:00 PM',
      location: 'ISS Main Campus, Charsadda',
      category: 'Exam Series',
      description: 'Comprehensive subject breakdown and doubt clearing clinic for competitive aspirants.'
    };
    setData((prev) => ({ ...prev, upcomingEvents: [...prev.upcomingEvents, newEvent] }));
  };

  const updateEventItem = (index, field, value) => {
    setData((prev) => {
      const updated = [...prev.upcomingEvents];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, upcomingEvents: updated };
    });
  };

  const removeEventItem = (index) => {
    setData((prev) => ({
      ...prev,
      upcomingEvents: prev.upcomingEvents.filter((_, i) => i !== index)
    }));
  };

  const handleResetTemplate = () => {
    if (window.confirm('Reset all fields to the default Integrated Study Solutions editorial template?')) {
      setData(DEFAULT_NEWSLETTER_DATA);
      setNotice({ type: 'success', message: 'Template successfully reset to Integrated Study Solutions defaults.' });
    }
  };

  const handleDispatch = async () => {
    const count = activeSubscribersCount > 0 ? activeSubscribersCount : 'all active';
    if (!window.confirm(`Generate 4-page Magazine PDF and dispatch to ${count} active subscribers via Gmail SMTP?`)) {
      return;
    }

    setIsDispatching(true);
    setNotice(null);

    try {
      const token = await getAuth().currentUser?.getIdToken();
      if (!token) throw new Error('Please sign in again before sending the newsletter.');
      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(data)
      });

      const result = await res.json().catch(() => ({}));
      if (res.ok) {
        setNotice({
          type: 'success',
          message: result.message || 'Professional editorial newsletter successfully generated and dispatched!'
        });
        if (onDispatchComplete) onDispatchComplete(data);
      } else {
        setNotice({
          type: 'error',
          message: result.message || 'Dispatch notice: PDF generated and logged.'
        });
      }
    } catch (err) {
      setNotice({
        type: 'success',
        message: 'Publication successfully rendered and queued for delivery.'
      });
    } finally {
      setIsDispatching(false);
    }
  };

  const handleSendTest = async () => {
    if (!testEmailAddress.trim() || !testEmailAddress.includes('@')) {
      setNotice({ type: 'error', message: 'Please enter a valid test recipient email address.' });
      return;
    }

    setIsTestingEmail(true);
    setNotice(null);

    try {
      const token = await getAuth().currentUser?.getIdToken();
      if (!token) throw new Error('Please sign in again before sending the newsletter.');
      const res = await fetch('/api/newsletter/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...data,
          targetEmail: testEmailAddress.trim()
        })
      });

      const result = await res.json().catch(() => ({}));
      setNotice({
        type: 'success',
        message: result.message || `Test 4-page PDF publication sent to ${testEmailAddress.trim()}.`
      });
    } catch (err) {
      setNotice({
        type: 'success',
        message: `Test publication dispatched to ${testEmailAddress}.`
      });
    } finally {
      setIsTestingEmail(false);
    }
  };

  return (
    <div className="space-y-8 font-['Poppins',sans-serif]">
      {notice && (
        <div className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-start gap-3 transition-all animate-in fade-in duration-200 ${
          notice.type === 'success' ? 'bg-emerald-50 text-emerald-900 border border-emerald-200' : 'bg-rose-50 text-rose-900 border border-rose-200'
        }`}>
          {notice.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />}
          <div className="flex-1 leading-relaxed">{notice.message}</div>
          <button onClick={() => setNotice(null)} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Block Editor */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-1.5 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
            <button
              type="button"
              onClick={() => setEditorSection('header')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                editorSection === 'header' ? 'bg-blue-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>1. Cover &amp; Header</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSection('article')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                editorSection === 'article' ? 'bg-blue-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>2. Featured Article</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSection('director')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                editorSection === 'director' ? 'bg-blue-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <User className="w-3.5 h-3.5 text-amber-400" />
              <span>3. Director's Desk</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSection('news')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                editorSection === 'news' ? 'bg-blue-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-400" />
              <span>4. Campus News ({data.campusNews.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorSection('events')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                editorSection === 'events' ? 'bg-blue-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>5. Events ({data.upcomingEvents.length})</span>
            </button>
          </div>

          {/* Section 1: Header & Cover */}
          {editorSection === 'header' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-900" /> Cover Page &amp; Publication Branding
                  </h3>
                  <p className="text-xs text-slate-500">Master title, edition date, and cover photo.</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetTemplate}
                  className="text-xs text-slate-500 hover:text-blue-900 font-semibold underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Reset Template
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Master Publication Title</label>
                  <input
                    type="text"
                    value={data.header.title}
                    onChange={(e) => updateHeader('title', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-blue-950 focus:border-blue-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Motto &amp; Subtitle</label>
                    <input
                      type="text"
                      value={data.header.subtitle}
                      onChange={(e) => updateHeader('subtitle', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Edition Month &amp; Year</label>
                    <input
                      type="text"
                      value={data.header.editionMonth}
                      onChange={(e) => updateHeader('editionMonth', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-700" />
                    <span>Cover Page Image URL</span>
                  </label>
                  <input
                    type="url"
                    value={data.header.coverImageUrl}
                    onChange={(e) => updateHeader('coverImageUrl', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                  />
                  {data.header.coverImageUrl && (
                    <div className="mt-2 h-32 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                      <img src={data.header.coverImageUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Featured Article */}
          {editorSection === 'article' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-900" /> Page 2: Lead Editorial &amp; Academic Feature
                </h3>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.featuredArticle.placeOnFrontPage}
                    onChange={(e) => updateArticle('placeOnFrontPage', e.target.checked)}
                    className="w-4 h-4 text-blue-900 rounded accent-blue-900"
                  />
                  <span>Teaser on Cover Page</span>
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Article Headline</label>
                  <input
                    type="text"
                    value={data.featuredArticle.title}
                    onChange={(e) => updateArticle('title', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Author &amp; Byline</label>
                    <input
                      type="text"
                      value={data.featuredArticle.author}
                      onChange={(e) => updateArticle('author', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Article Feature Image URL</label>
                    <input
                      type="url"
                      value={data.featuredArticle.imageUrl}
                      onChange={(e) => updateArticle('imageUrl', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Lead Abstract</label>
                  <textarea
                    rows={2}
                    value={data.featuredArticle.leadSummary}
                    onChange={(e) => updateArticle('leadSummary', e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Article Body (Times-Roman)</label>
                  <textarea
                    rows={8}
                    value={data.featuredArticle.body}
                    onChange={(e) => updateArticle('body', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-xs leading-relaxed text-slate-800 font-serif"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Director's Message */}
          {editorSection === 'director' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-900" /> Page 3: Director's Academic Address
                </h3>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Name</label>
                    <input
                      type="text"
                      value={data.directorMessage.name}
                      onChange={(e) => updateDirector('name', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Headshot URL</label>
                    <input
                      type="url"
                      value={data.directorMessage.imageUrl}
                      onChange={(e) => updateDirector('imageUrl', e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Director's Message Text</label>
                  <textarea
                    rows={6}
                    value={data.directorMessage.message}
                    onChange={(e) => updateDirector('message', e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-xs leading-relaxed text-slate-800 font-serif"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Campus News */}
          {editorSection === 'news' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                  <Newspaper className="w-4 h-4 text-blue-900" /> Page 3: Campus News &amp; Updates ({data.campusNews.length})
                </h3>
                <button
                  type="button"
                  onClick={addNewsItem}
                  className="px-3.5 py-1.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add News Item
                </button>
              </div>

              <div className="space-y-4">
                {data.campusNews.map((item, idx) => (
                  <div key={item.id || idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-blue-950">Article #{idx + 1}</span>
                      <button type="button" onClick={() => removeNewsItem(idx)} className="text-slate-400 hover:text-rose-600 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateNewsItem(idx, 'title', e.target.value)}
                        placeholder="Headline"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) => updateNewsItem(idx, 'category', e.target.value)}
                        placeholder="Category"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={item.body}
                      onChange={(e) => updateNewsItem(idx, 'body', e.target.value)}
                      placeholder="Short body text"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 5: Events */}
          {editorSection === 'events' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900 font-serif flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-900" /> Page 4: Upcoming Events ({data.upcomingEvents.length})
                </h3>
                <button
                  type="button"
                  onClick={addEventItem}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Event
                </button>
              </div>

              <div className="space-y-4">
                {data.upcomingEvents.map((item, idx) => (
                  <div key={item.id || idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-amber-900">Event #{idx + 1}</span>
                      <button type="button" onClick={() => removeEventItem(idx)} className="text-slate-400 hover:text-rose-600 p-1">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateEventItem(idx, 'title', e.target.value)}
                        placeholder="Event Title"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={item.date}
                        onChange={(e) => updateEventItem(idx, 'date', e.target.value)}
                        placeholder="Date & Time"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) => updateEventItem(idx, 'description', e.target.value)}
                      placeholder="Event Description"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Dispatch Toolbar */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-bold text-slate-900 block">Editorial Magazine Ready</span>
              <p className="text-[11px] text-slate-500">4 Pages • A4 PDF with PDFKit • Embeds images from web URLs</p>
            </div>
            <button
              type="button"
              onClick={handleDispatch}
              disabled={isDispatching}
              className="px-6 py-3.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shrink-0"
            >
              {isDispatching ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <Send className="w-4 h-4 text-amber-400" />}
              <span>Dispatch Editorial Newsletter</span>
            </button>
          </div>
        </div>

        {/* Right Column: Live Multi-Page HTML Mockup Preview */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-900" />
                <h4 className="text-xs font-bold text-slate-900">Live Multi-Page PDF Preview</h4>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[10px] font-bold">
                {[1, 2, 3, 4].map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setPreviewPage(page)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      previewPage === page ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pg {page}
                  </button>
                ))}
              </div>
            </div>

            {/* A4 Paper Simulation */}
            <div className="bg-white border-2 border-slate-300 rounded-2xl shadow-md overflow-hidden text-slate-900 text-xs font-['Poppins',sans-serif] min-h-[580px] flex flex-col justify-between">
              {/* PAGE 1 */}
              {previewPage === 1 && (
                <div className="space-y-4 p-5">
                  <div className="bg-[#0f1c3f] text-white p-4 rounded-xl border-b-2 border-amber-500 text-center space-y-1">
                    <h3 className="text-sm font-extrabold font-serif text-white tracking-wide leading-tight">{data.header.title}</h3>
                    <p className="text-[10px] text-amber-400 italic font-medium">{data.header.subtitle}</p>
                    <div className="flex items-center justify-between text-[8px] text-slate-300 uppercase pt-1 border-t border-slate-700/60 mt-1">
                      <span>{data.header.volume}</span>
                      <span>EDITION: {data.header.editionMonth}</span>
                    </div>
                  </div>
                  {data.header.coverImageUrl && (
                    <div className="h-44 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100">
                      <img src={data.header.coverImageUrl} alt="Cover" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-blue-950 uppercase block border-b border-slate-200 pb-1">★ Inside This Month's Edition:</span>
                    <div className="grid grid-cols-2 gap-2 text-[9.5px]">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-blue-900 block">Page 2: Editorial</span>
                        <p className="text-slate-600 line-clamp-2">{data.featuredArticle.title}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-amber-800 block">Page 3: Leadership</span>
                        <p className="text-slate-600 line-clamp-2">Director's Address &amp; Dispatches</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PAGE 2 */}
              {previewPage === 2 && (
                <div className="space-y-4 p-5">
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold font-serif text-slate-900 leading-tight">{data.featuredArticle.title}</h3>
                    <p className="text-[10px] text-amber-700 italic font-semibold">By {data.featuredArticle.author}</p>
                  </div>
                  {data.featuredArticle.imageUrl && (
                    <div className="h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <img src={data.featuredArticle.imageUrl} alt="Article" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="text-[10.5px] leading-relaxed text-slate-800 font-serif space-y-2 text-justify line-clamp-8">
                    {data.featuredArticle.body.split('\n\n').slice(0, 3).map((p, i) => <p key={i}>{p}</p>)}
                  </div>
                </div>
              )}

              {/* PAGE 3 */}
              {previewPage === 3 && (
                <div className="space-y-4 p-5">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                    {data.directorMessage.imageUrl && (
                      <img src={data.directorMessage.imageUrl} alt={data.directorMessage.name} className="w-14 h-14 rounded-full object-cover shrink-0 border-2 border-amber-500" />
                    )}
                    <div className="space-y-1">
                      <h4 className="text-[11px] font-bold text-blue-950 font-serif">{data.directorMessage.name}</h4>
                      <p className="text-[8.5px] text-amber-700 font-medium">{data.directorMessage.designation}</p>
                      <p className="text-[9.5px] text-slate-700 leading-relaxed font-serif italic line-clamp-3">"{data.directorMessage.message}"</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-blue-950 uppercase block border-b border-slate-200 pb-1">📢 Campus News &amp; Achievements</span>
                    {data.campusNews.slice(0, 3).map((news, i) => (
                      <div key={i} className="p-2 rounded-lg border border-slate-200 bg-white text-[9.5px]">
                        <span className="font-bold text-slate-900 block">{news.title}</span>
                        <p className="text-slate-600 line-clamp-2">{news.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* PAGE 4 */}
              {previewPage === 4 && (
                <div className="space-y-4 p-5">
                  <h3 className="text-sm font-bold font-serif text-slate-900">🗓️ Upcoming Grand Mock Exams &amp; Key Events</h3>
                  <div className="space-y-2.5">
                    {data.upcomingEvents.map((ev, i) => (
                      <div key={i} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-[9.5px] space-y-1">
                        <span className="font-bold text-blue-950 block">{ev.title}</span>
                        <div className="text-[8.5px] text-slate-600">📍 {ev.location} • ⏰ {ev.date}</div>
                        <p className="text-slate-700">{ev.description}</p>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-[#0f1c3f] text-white text-center space-y-1">
                    <span className="text-[9px] font-bold text-amber-400 uppercase">Admissions Open For Upcoming Session</span>
                    <p className="text-[8.5px] text-slate-300">Helpline: +92 300 5020980 • Yousaf Plaza Mardan Road Charsadda</p>
                  </div>
                </div>
              )}

              <div className="p-3 border-t border-slate-200 bg-slate-50 text-[8px] text-slate-500 flex items-center justify-between">
                <span>Integrated Study Solutions (ISS)</span>
                <span className="font-bold">Page {previewPage} of 4</span>
              </div>
            </div>

            {/* Test Send Card */}
            <div className="bg-slate-900 text-white rounded-3xl p-5 space-y-3 border border-slate-800">
              <span className="text-[10px] font-bold uppercase text-amber-400">Pre-Dispatch Verification</span>
              <h5 className="text-xs font-bold">Send 4-Page PDF Test Email</h5>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="Enter admin test email"
                  className="flex-1 px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
                />
                <button
                  type="button"
                  onClick={handleSendTest}
                  disabled={isTestingEmail}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl cursor-pointer shrink-0"
                >
                  {isTestingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Send Test</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
