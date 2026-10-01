import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  fetchPublishedBlogPosts, 
  fetchBlogCategories, 
  BlogPost, 
  BlogCategory 
} from '../services/blogService';
import { 
  BookOpen, 
  Search, 
  Clock, 
  Calendar, 
  User, 
  ArrowRight, 
  Sparkles, 
  Tag, 
  Loader2,
  ChevronRight
} from 'lucide-react';

export default function BlogList() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleCount, setVisibleCount] = useState<number>(9);

  useEffect(() => {
    async function loadBlogData() {
      try {
        setLoading(true);
        const [postsData, catsData] = await Promise.all([
          fetchPublishedBlogPosts(),
          fetchBlogCategories()
        ]);
        setPosts(postsData);
        setCategories(catsData);
      } catch (err) {
        console.error("Error loading blog data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadBlogData();
  }, []);

  // Filter posts based on Category and Search Query
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const matchesCategory = selectedCategory === 'All' || post.category.toLowerCase() === selectedCategory.toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        post.title.toLowerCase().includes(q) || 
        post.excerpt.toLowerCase().includes(q) ||
        (post.tags && post.tags.some(t => t.toLowerCase().includes(q)));
      return matchesCategory && matchesSearch;
    });
  }, [posts, selectedCategory, searchQuery]);

  // Featured Hero Post: the most recent post marked isFeatured, or the first post
  const featuredPost = useMemo(() => {
    if (posts.length === 0) return null;
    return posts.find(p => p.isFeatured) || posts[0];
  }, [posts]);

  // Remaining posts for grid (excluding featured post if on 'All' category and no search)
  const gridPosts = useMemo(() => {
    if (selectedCategory === 'All' && !searchQuery.trim() && featuredPost) {
      return filteredPosts.filter(p => p.id !== featuredPost.id);
    }
    return filteredPosts;
  }, [filteredPosts, selectedCategory, searchQuery, featuredPost]);

  const displayedGridPosts = gridPosts.slice(0, visibleCount);
  const hasMore = visibleCount < gridPosts.length;

  const getCategoryColor = (catName: string) => {
    const match = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
    const color = match?.color || 'sky';
    switch (color) {
      case 'amber':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'emerald':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'rose':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'violet':
        return 'bg-violet-100 text-violet-800 border-violet-200';
      case 'sky':
      default:
        return 'bg-sky-100 text-sky-800 border-sky-200';
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Recent';
    if (timestamp.toDate) return timestamp.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return 'Recent';
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-slate-900 font-['Poppins',sans-serif] pb-24">
      
      {/* 3.1 Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-24 md:pb-20 bg-gradient-to-b from-[#f7f4ee] via-[#faf8f5] to-white border-b border-slate-200/60">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-sky-400/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold uppercase tracking-widest shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-sky-600" />
            <span>Insights &amp; Updates</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight">
            From The Atlas Academy
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-serif italic">
            Study strategies, exam updates, and stories from our scholar and cadet community.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        
        {/* 3.2 Featured Post (Hero Card) - shown when viewing All and no search query */}
        {!searchQuery && selectedCategory === 'All' && featuredPost && !loading && (
          <div className="group rounded-3xl overflow-hidden shadow-xl bg-white border border-slate-200 hover:shadow-2xl transition-all duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              
              {/* Image Column */}
              <div className="lg:col-span-7 relative h-72 sm:h-96 lg:h-full min-h-[340px] overflow-hidden bg-slate-100">
                <img 
                  src={featuredPost.coverImageBase64 || "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80"} 
                  alt={featuredPost.title} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" 
                />
                <div className="absolute top-4 left-4">
                  <span className={`px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm border ${getCategoryColor(featuredPost.category)}`}>
                    Featured • {featuredPost.category}
                  </span>
                </div>
              </div>

              {/* Content Column */}
              <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-xs text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {featuredPost.readingTimeMinutes || 3} min read
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {formatDate(featuredPost.publishedAt)}
                    </span>
                  </div>

                  <Link to={`/blog/${featuredPost.slug}`}>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 group-hover:text-sky-600 transition-colors leading-tight">
                      {featuredPost.title}
                    </h2>
                  </Link>

                  <p className="text-sm text-slate-600 leading-relaxed font-normal line-clamp-3">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 overflow-hidden border border-slate-200 flex items-center justify-center">
                      {featuredPost.authorPhotoBase64 ? (
                        <img src={featuredPost.authorPhotoBase64} alt={featuredPost.authorName} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 leading-tight">{featuredPost.authorName}</p>
                      <p className="text-[10px] text-slate-400 font-medium">Editorial Faculty</p>
                    </div>
                  </div>

                  <Link 
                    to={`/blog/${featuredPost.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700 transition-colors group/cta"
                  >
                    <span>Read Article</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover/cta:translate-x-0.5 transition-transform" />
                  </Link>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* 3.3 Category Filter Bar & 3.4 Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4">
          
          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none [mask-image:linear-gradient(to_right,black_90%,transparent)]">
            <button
              onClick={() => { setSelectedCategory('All'); setVisibleCount(9); }}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
              }`}
            >
              All Articles
            </button>
            {categories.map(cat => (
              <button
                key={cat.id || cat.name}
                onClick={() => { setSelectedCategory(cat.name); setVisibleCount(9); }}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory.toLowerCase() === cat.name.toLowerCase()
                    ? 'bg-sky-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72 flex-shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setVisibleCount(9); }}
              placeholder="Search articles or tags..."
              className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-full text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
            />
          </div>

        </div>

        {/* 3.5 Post Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs animate-pulse">
                <div className="h-48 bg-slate-100" />
                <div className="p-6 space-y-3">
                  <div className="w-1/3 h-4 bg-slate-100 rounded-md" />
                  <div className="w-full h-6 bg-slate-100 rounded-md" />
                  <div className="w-4/5 h-4 bg-slate-100 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedGridPosts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs max-w-md mx-auto space-y-3">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-slate-800">No articles yet. Check back soon.</h3>
            <p className="text-xs text-slate-500">We regularly publish academic breakthroughs, study tactics, and cohort news.</p>
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="mt-2 text-xs font-bold text-sky-600 hover:underline cursor-pointer"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayedGridPosts.map(post => (
              <article 
                key={post.id || post.slug}
                className="group bg-white rounded-2xl border border-slate-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Cover Image (16:9 Aspect Ratio) */}
                  <div className="relative aspect-video overflow-hidden bg-slate-100">
                    <img 
                      src={post.coverImageBase64 || "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80"} 
                      alt={post.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    <div className="absolute top-3 left-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-xs border ${getCategoryColor(post.category)}`}>
                        {post.category}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-medium">
                      <span>{post.readingTimeMinutes || 3} min read</span>
                      <span>•</span>
                      <span>{formatDate(post.publishedAt)}</span>
                    </div>

                    <Link to={`/blog/${post.slug}`}>
                      <h3 className="font-serif text-lg md:text-xl font-bold text-slate-900 group-hover:text-sky-600 transition-colors line-clamp-2 leading-snug">
                        {post.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                {/* Footer Row */}
                <div className="p-6 pt-0 border-t border-slate-100 flex items-center justify-between mt-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-slate-100 overflow-hidden border border-slate-200 flex items-center justify-center flex-shrink-0">
                      {post.authorPhotoBase64 ? (
                        <img src={post.authorPhotoBase64} alt={post.authorName} className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-700 truncate max-w-[140px]">{post.authorName}</span>
                  </div>

                  <Link 
                    to={`/blog/${post.slug}`} 
                    className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700"
                  >
                    <span>Read</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </article>
            ))}
          </div>
        )}

        {/* 3.7 Pagination: Load More */}
        {hasMore && !loading && (
          <div className="text-center pt-8">
            <button
              onClick={() => setVisibleCount(prev => prev + 9)}
              className="px-8 py-3 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md cursor-pointer"
            >
              Load More Articles
            </button>
          </div>
        )}

      </div>

    </div>
  );
}
