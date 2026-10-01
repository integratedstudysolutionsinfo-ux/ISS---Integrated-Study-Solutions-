import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  fetchBlogPostBySlug, 
  fetchRelatedBlogPosts, 
  incrementPostViews, 
  BlogPost as IBlogPost 
} from '../services/blogService';
import { 
  ArrowLeft, 
  Clock, 
  Calendar, 
  User, 
  Share2, 
  Check, 
  Copy, 
  Loader2, 
  ChevronRight,
  Eye,
  Tag
} from 'lucide-react';

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [post, setPost] = useState<IBlogPost | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<IBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadPost() {
      if (!slug) return;
      try {
        setLoading(true);
        const data = await fetchBlogPostBySlug(slug);
        if (data) {
          setPost(data);
          
          // Increment views
          if (data.id) {
            incrementPostViews(data.id);
          }

          // Fetch related posts in same category
          const related = await fetchRelatedBlogPosts(data.category, data.id, 3);
          setRelatedPosts(related);

          // Dynamic SEO Title & Description
          const pageTitle = data.seoTitle || `${data.title} | The Atlas Academy`;
          document.title = pageTitle;
          const metaDesc = document.querySelector('meta[name="description"]');
          if (metaDesc) {
            metaDesc.setAttribute('content', data.seoDescription || data.excerpt);
          }
        } else {
          setPost(null);
        }
      } catch (err) {
        console.error("Error loading blog post:", err);
      } finally {
        setLoading(false);
      }
    }
    loadPost();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = (platform: 'whatsapp' | 'facebook' | 'twitter') => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(post?.title || '');
    let shareUrl = '';

    if (platform === 'whatsapp') {
      shareUrl = `https://api.whatsapp.com/send?text=${title}%20${url}`;
    } else if (platform === 'facebook') {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
    } else if (platform === 'twitter') {
      shareUrl = `https://twitter.com/intent/tweet?text=${title}&url=${url}`;
    }

    if (shareUrl) {
      window.open(shareUrl, '_blank', 'noopener,noreferrer,width=600,height=450');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Recent';
    if (timestamp.toDate) return timestamp.toDate().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    return 'Recent';
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#faf8f5]">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <h2 className="font-serif text-3xl font-bold text-slate-800">Article Not Found</h2>
        <p className="text-sm text-slate-500">The requested article could not be located or may have been unlisted.</p>
        <Link 
          to="/blog" 
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-950 text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Blog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900 font-['Poppins',sans-serif] pb-24">
      
      {/* 4.1 Post Header */}
      <header className="pt-12 md:pt-16 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          
          {/* Back link */}
          <Link 
            to="/blog" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-sky-600 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Blog</span>
          </Link>

          {/* Category Badge & Meta */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-100 text-sky-800 border border-sky-200">
              {post.category}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {post.readingTimeMinutes || 3} min read
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {formatDate(post.publishedAt)}
            </span>
            {post.views !== undefined && post.views > 0 && (
              <>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  {post.views} views
                </span>
              </>
            )}
          </div>

          {/* Title */}
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {post.title}
          </h1>

          {/* Excerpt */}
          <p className="font-serif italic text-base sm:text-lg text-slate-600 leading-relaxed border-l-2 border-sky-400 pl-4 py-1">
            "{post.excerpt}"
          </p>

          {/* Author Row & Social Share */}
          <div className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center flex-shrink-0">
                {post.authorPhotoBase64 ? (
                  <img src={post.authorPhotoBase64} alt={post.authorName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 leading-tight">{post.authorName}</p>
                <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200 inline-block mt-0.5">
                  Author &amp; Faculty
                </span>
              </div>
            </div>

            {/* 4.3 Share Buttons */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
                <Share2 className="w-3.5 h-3.5" /> Share:
              </span>
              <button 
                onClick={() => handleShare('whatsapp')}
                className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors cursor-pointer"
                title="Share on WhatsApp"
              >
                <span className="text-xs font-bold">WA</span>
              </button>
              <button 
                onClick={() => handleShare('facebook')}
                className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors cursor-pointer"
                title="Share on Facebook"
              >
                <span className="text-xs font-bold">FB</span>
              </button>
              <button 
                onClick={() => handleShare('twitter')}
                className="w-8 h-8 rounded-full bg-sky-50 text-sky-600 hover:bg-sky-100 flex items-center justify-center transition-colors cursor-pointer"
                title="Share on X / Twitter"
              >
                <span className="text-xs font-bold">X</span>
              </button>
              <button 
                onClick={handleCopyLink}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                title="Copy Link"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

          </div>

          {/* Cover Image */}
          {post.coverImageBase64 && (
            <div className="w-full rounded-3xl overflow-hidden shadow-md border border-slate-200 mt-6 aspect-video bg-slate-100">
              <img 
                src={post.coverImageBase64} 
                alt={post.title} 
                className="w-full h-full object-cover" 
              />
            </div>
          )}

        </div>
      </header>

      {/* 4.2 Post Content (Prose Typography with Styled Headings & Blockquotes) */}
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <article 
          className="prose prose-base sm:prose-lg prose-slate max-w-none 
            prose-headings:font-serif prose-headings:font-bold prose-headings:text-slate-900 
            prose-h2:border-b-2 prose-h2:border-sky-300 prose-h2:pb-2 prose-h2:mt-10 
            prose-h3:text-sky-900 prose-h3:mt-8 
            prose-blockquote:border-l-4 prose-blockquote:border-amber-400 prose-blockquote:bg-amber-50/50 prose-blockquote:py-2 prose-blockquote:px-4 prose-blockquote:rounded-r-xl prose-blockquote:italic
            prose-p:leading-relaxed prose-p:text-slate-700
            prose-ul:list-disc prose-ol:list-decimal prose-li:my-1
            prose-img:rounded-2xl prose-img:shadow-md"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Tags Row */}
        {post.tags && post.tags.length > 0 && (
          <div className="pt-10 mt-10 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
              <Tag className="w-3.5 h-3.5" /> Topics:
            </span>
            {post.tags.map(tag => (
              <span 
                key={tag} 
                className="px-3 py-1 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </main>

      {/* 4.4 Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 border-t border-slate-200/60 mt-12">
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-slate-900">
                Related Articles in {post.category}
              </h2>
              <Link 
                to="/blog" 
                className="text-xs font-bold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedPosts.map(rel => (
                <Link 
                  key={rel.id || rel.slug} 
                  to={`/blog/${rel.slug}`}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="aspect-video bg-slate-100 overflow-hidden relative">
                    <img 
                      src={rel.coverImageBase64 || "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=600&q=80"} 
                      alt={rel.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                        {rel.category}
                      </span>
                      <h3 className="font-serif text-sm font-bold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-2 mt-1">
                        {rel.title}
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium pt-2 block border-t border-slate-100">
                      {rel.readingTimeMinutes || 3} min read
                    </span>
                  </div>
                </Link>
              ))}
            </div>

          </div>
        </section>
      )}

    </div>
  );
}
