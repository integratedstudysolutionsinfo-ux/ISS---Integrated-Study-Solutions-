import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  fetchAllBlogPostsAdmin, 
  deleteBlogPost, 
  fetchBlogCategories, 
  BlogPost, 
  BlogCategory 
} from '../../services/blogService';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { 
  BookOpen, 
  Plus, 
  Edit, 
  Trash2, 
  ExternalLink, 
  Eye, 
  Search, 
  Filter, 
  Loader2, 
  AlertTriangle, 
  Tag, 
  Clock, 
  Calendar,
  CheckCircle2
} from 'lucide-react';

export default function ManageBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTitle, setSearchTitle] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Deletion state
  const [deleteTarget, setDeleteTarget] = useState<BlogPost | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const navigate = useNavigate();

  const loadData = async () => {
    try {
      setLoading(true);
      const [allPosts, allCats] = await Promise.all([
        fetchAllBlogPostsAdmin(),
        fetchBlogCategories()
      ]);
      setPosts(allPosts);
      setCategories(allCats);
    } catch (err) {
      console.error("Error loading blog posts:", err);
      setToast({ type: 'error', text: 'Failed to load blog posts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      setIsDeleting(true);
      await deleteBlogPost(deleteTarget.id);
      setPosts(prev => prev.filter(p => p.id !== deleteTarget.id));
      setToast({ type: 'success', text: `Article "${deleteTarget.title}" deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Error deleting post:", err);
      setToast({ type: 'error', text: 'Failed to delete post.' });
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered post list
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const matchesSearch = !searchTitle.trim() || 
        post.title.toLowerCase().includes(searchTitle.toLowerCase().trim()) ||
        (post.tags && post.tags.some(t => t.toLowerCase().includes(searchTitle.toLowerCase().trim())));

      const matchesStatus = statusFilter === 'all' || 
        (statusFilter === 'published' && post.isPublished) ||
        (statusFilter === 'draft' && !post.isPublished);

      const matchesCategory = selectedCategory === 'all' || 
        post.category.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [posts, searchTitle, statusFilter, selectedCategory]);

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Unpublished';
    if (timestamp.toDate) return timestamp.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return 'Recent';
  };

  return (
    <div className="space-y-8 pb-16 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold uppercase tracking-wider mb-2">
            <BookOpen className="w-3.5 h-3.5 text-sky-600" />
            <span>Editorial Content</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-serif">
            Manage Blog Posts
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Author, publish, feature, and review magazine articles and study insights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/blog/categories"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Manage Categories
          </Link>
          <Link
            to="/admin/blog/create"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-sky-400" />
            <span>Create New Post</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-4">
        
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            value={searchTitle}
            onChange={e => setSearchTitle(e.target.value)}
            placeholder="Search article titles or tags..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
          />
        </div>

        {/* Category Dropdown Filter */}
        <div className="w-full md:w-52">
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c.id || c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-44 flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            onClick={() => setStatusFilter('all')}
            className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
              statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('published')}
            className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
              statusFilter === 'published' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Live
          </button>
          <button
            onClick={() => setStatusFilter('draft')}
            className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
              statusFilter === 'draft' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Draft
          </button>
        </div>

      </div>

      {/* Posts Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No blog posts found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">Create and publish insightful articles to inspire cadets and scholars.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 font-bold">
                  <th className="p-4 sm:p-5">Cover</th>
                  <th className="p-4 sm:p-5">Title &amp; Excerpt</th>
                  <th className="p-4 sm:p-5">Category</th>
                  <th className="p-4 sm:p-5">Author</th>
                  <th className="p-4 sm:p-5 text-center">Status</th>
                  <th className="p-4 sm:p-5 text-center">Views</th>
                  <th className="p-4 sm:p-5">Date</th>
                  <th className="p-4 sm:p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredPosts.map(post => (
                  <tr key={post.id || post.slug} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Cover Thumbnail */}
                    <td className="p-4 sm:p-5">
                      <div className="w-16 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                        {post.coverImageBase64 ? (
                          <img src={post.coverImageBase64} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-300">
                            <BookOpen className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Title */}
                    <td className="p-4 sm:p-5 font-bold text-slate-900 max-w-xs">
                      <div className="line-clamp-1 font-serif text-sm">{post.title}</div>
                      <div className="text-xs text-slate-500 font-normal line-clamp-1 mt-0.5">{post.excerpt}</div>
                      {post.isFeatured && (
                        <span className="inline-block px-2 py-0.5 mt-1 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-md border border-amber-200">
                          Featured on Home
                        </span>
                      )}
                    </td>

                    {/* Category */}
                    <td className="p-4 sm:p-5 text-xs">
                      <span className="inline-block px-2.5 py-0.5 rounded-full font-bold bg-sky-50 text-sky-800 border border-sky-200 text-[11px]">
                        {post.category}
                      </span>
                    </td>

                    {/* Author */}
                    <td className="p-4 sm:p-5 text-xs text-slate-600 font-medium whitespace-nowrap">
                      {post.authorName}
                    </td>

                    {/* Status */}
                    <td className="p-4 sm:p-5 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                        post.isPublished 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {post.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>

                    {/* Views */}
                    <td className="p-4 sm:p-5 text-center font-mono text-xs text-slate-600 font-semibold">
                      {post.views || 0}
                    </td>

                    {/* Date */}
                    <td className="p-4 sm:p-5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(post.publishedAt || post.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="p-4 sm:p-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {post.isPublished && (
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                            title="Preview Public Article"
                          >
                            <Eye className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => navigate(`/admin/blog/edit/${post.id}`)}
                          className="p-1.5 text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Article"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(post)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Article"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Delete Blog Post?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure? This cannot be undone. Article <strong>"{deleteTarget.title}"</strong> will be permanently removed.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

    </div>
  );
}
