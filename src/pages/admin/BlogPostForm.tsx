import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  saveBlogPost, 
  fetchBlogCategories, 
  generateSlug, 
  saveBlogCategory, 
  BlogPost, 
  BlogCategory 
} from '../../services/blogService';
import { useAuth } from '../../context/AuthContext';
import RichTextEditor from '../../components/admin/RichTextEditor';
import imageCompression from 'browser-image-compression';
import { 
  ArrowLeft, 
  Save, 
  Loader2, 
  Upload, 
  Trash2, 
  Image as ImageIcon, 
  Tag, 
  X, 
  Plus, 
  Globe, 
  Eye, 
  ChevronDown, 
  ChevronUp, 
  Sparkles 
} from 'lucide-react';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function BlogPostForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { userData } = useAuth();

  // Left Column State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');

  // Right Column State
  const [coverImageBase64, setCoverImageBase64] = useState('');
  const [category, setCategory] = useState('Study Tips');
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [authorName, setAuthorName] = useState(userData?.displayName || 'Dr. Muhammad Yaseen Shahid');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  // SEO Fields (Collapsible)
  const [seoOpen, setSeoOpen] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // Inline Category Creation Modal
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('sky');

  // Loading & Feedback
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [saving, setSaving] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Load Categories on mount
  useEffect(() => {
    async function loadCategories() {
      try {
        const cats = await fetchBlogCategories();
        setCategories(cats);
        if (cats.length > 0 && !category) {
          setCategory(cats[0].name);
        }
      } catch (err) {
        console.error("Error loading categories:", err);
      }
    }
    loadCategories();
  }, []);

  // Load existing post if in edit mode
  useEffect(() => {
    if (isEdit && id) {
      async function loadPost() {
        try {
          setLoadingInitial(true);
          const snap = await getDoc(doc(db, 'blog_posts', id!));
          if (snap.exists()) {
            const data = snap.data() as BlogPost;
            setTitle(data.title || '');
            setSlug(data.slug || '');
            setIsSlugManuallyEdited(true);
            setExcerpt(data.excerpt || '');
            setContent(data.content || '');
            setCoverImageBase64(data.coverImageBase64 || '');
            setCategory(data.category || 'Study Tips');
            setTags(data.tags || []);
            setAuthorName(data.authorName || 'Dr. Muhammad Yaseen Shahid');
            setIsFeatured(Boolean(data.isFeatured));
            setIsPublished(Boolean(data.isPublished));
            setSeoTitle(data.seoTitle || '');
            setSeoDescription(data.seoDescription || '');
          } else {
            setToast({ type: 'error', text: 'Article not found.' });
          }
        } catch (err) {
          console.error("Error loading post:", err);
          setToast({ type: 'error', text: 'Failed to load post data.' });
        } finally {
          setLoadingInitial(false);
        }
      }
      loadPost();
    }
  }, [id, isEdit]);

  // Auto-generate slug from title unless manually edited
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isSlugManuallyEdited) {
      setSlug(generateSlug(val));
    }
  };

  // Add tag on Enter or comma
  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const clean = tagInput.trim().replace(/^#/, '');
      if (clean && !tags.includes(clean)) {
        setTags([...tags, clean]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  // Cover image upload with compression
  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setToast({ type: 'error', text: 'Please upload a valid image file.' });
      return;
    }

    try {
      setCompressing(true);
      const options = {
        maxSizeMB: 0.28,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
        fileType: 'image/jpeg'
      };
      const compressedBlob = await imageCompression(file, options);
      const reader = new FileReader();
      reader.readAsDataURL(compressedBlob);
      reader.onloadend = () => {
        setCoverImageBase64(reader.result as string);
        setCompressing(false);
      };
    } catch (err) {
      console.error("Cover compression failed:", err);
      setToast({ type: 'error', text: 'Failed to compress image. Please choose another file.' });
      setCompressing(false);
    }
  };

  // Inline Category Save
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await saveBlogCategory({
        name: newCatName.trim(),
        color: newCatColor
      });
      const updated = await fetchBlogCategories();
      setCategories(updated);
      setCategory(newCatName.trim());
      setShowAddCatModal(false);
      setNewCatName('');
      setToast({ type: 'success', text: `Category "${newCatName.trim()}" created.` });
    } catch (err) {
      console.error("Error creating category:", err);
      setToast({ type: 'error', text: 'Failed to create category.' });
    }
  };

  // Save handler (accepts publish flag override)
  const handleSubmit = async (publishState: boolean) => {
    if (!title.trim()) {
      setToast({ type: 'error', text: 'Please provide an article title.' });
      return;
    }
    if (!content.trim()) {
      setToast({ type: 'error', text: 'Please add content to your article.' });
      return;
    }

    try {
      setSaving(true);
      const finalSlug = slug.trim() ? generateSlug(slug) : generateSlug(title);

      await saveBlogPost({
        title: title.trim(),
        slug: finalSlug,
        excerpt: excerpt.trim() || title.trim(),
        content,
        coverImageBase64,
        category,
        tags,
        authorId: userData?.uid || 'admin',
        authorName: authorName.trim() || 'Dr. Muhammad Yaseen Shahid',
        isPublished: publishState,
        isFeatured,
        seoTitle: seoTitle.trim() || title.trim(),
        seoDescription: seoDescription.trim() || excerpt.trim()
      }, id);

      setToast({ 
        type: 'success', 
        text: publishState ? 'Article published successfully!' : 'Article saved as draft.' 
      });

      setTimeout(() => navigate('/admin/blog'), 1200);
    } catch (err: any) {
      console.error("Error saving post:", err);
      setToast({ type: 'error', text: err.message || 'Failed to save article.' });
    } finally {
      setSaving(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-24 font-['Poppins',sans-serif]">
      
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link 
          to="/admin/blog" 
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Blog Manager</span>
        </Link>

        {/* Action Buttons Top Bar */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(false)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit(true)}
            className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin text-sky-400" /> : <Save className="w-4 h-4 text-sky-400" />}
            <span>Publish Article</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column (8 cols): Main Content */}
        <div className="lg:col-span-8 space-y-6">
          
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Article Title *
              </label>
              <input 
                type="text" 
                required 
                value={title} 
                onChange={e => handleTitleChange(e.target.value)} 
                placeholder="e.g. How to Master Spaced Repetition for MDCAT & Cadet Prep" 
                className="w-full px-4 py-3 border border-slate-300 rounded-2xl text-lg sm:text-xl font-serif font-bold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>

            {/* Slug */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  URL Slug (Auto-generated)
                </label>
                <span className="text-[11px] text-slate-400">/blog/{slug || 'url-slug'}</span>
              </div>
              <input 
                type="text" 
                value={slug} 
                onChange={e => {
                  setSlug(generateSlug(e.target.value));
                  setIsSlugManuallyEdited(true);
                }} 
                className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-slate-50"
              />
            </div>

            {/* Excerpt */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Summary / Excerpt (Max 200 characters)
                </label>
                <span className={`text-[11px] font-mono ${excerpt.length > 200 ? 'text-red-600 font-bold' : 'text-slate-400'}`}>
                  {excerpt.length} / 200
                </span>
              </div>
              <textarea 
                rows={2} 
                maxLength={200}
                value={excerpt} 
                onChange={e => setExcerpt(e.target.value)} 
                placeholder="A compelling 1-2 sentence hook displayed on magazine cards and search engines..." 
                className="w-full p-3.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-hidden leading-relaxed font-serif italic text-slate-700"
              />
            </div>

            {/* Rich Text Editor for Content */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Article Body &amp; Formatting *
              </label>
              <RichTextEditor 
                value={content} 
                onChange={setContent} 
                placeholder="Write your in-depth scholastic article, headings, quotes, and insights here..."
              />
            </div>

          </div>

        </div>

        {/* Right Column (4 cols): Metadata & Publishing Controls */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Cover Image Upload Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-sky-600" />
              <span>Cover Image (16:9)</span>
            </h3>

            <div className="aspect-video rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 overflow-hidden relative flex items-center justify-center">
              {coverImageBase64 ? (
                <img src={coverImageBase64} alt="Cover preview" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-4 space-y-1 text-slate-400">
                  <ImageIcon className="w-8 h-8 mx-auto" />
                  <span className="text-[11px] block">No cover uploaded</span>
                </div>
              )}
              {compressing && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="flex-1 py-2 px-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl text-center cursor-pointer shadow-xs transition-colors">
                <span>{coverImageBase64 ? 'Change Cover' : 'Upload Cover'}</span>
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
              {coverImageBase64 && (
                <button
                  type="button"
                  onClick={() => setCoverImageBase64('')}
                  className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-colors cursor-pointer"
                  title="Remove Cover"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Publishing & Category Options */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            
            {/* Category Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700">Category *</label>
                <button 
                  type="button" 
                  onClick={() => setShowAddCatModal(true)}
                  className="text-[11px] text-sky-600 hover:underline font-bold inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> New
                </button>
              </div>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
              >
                {categories.map(c => (
                  <option key={c.id || c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            {/* Author */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Author Display Name
              </label>
              <input 
                type="text" 
                value={authorName} 
                onChange={e => setAuthorName(e.target.value)} 
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>

            {/* Tags Input */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Tags (Press Enter to add)
              </label>
              <div className="flex flex-wrap items-center gap-1.5 p-2 border border-slate-300 rounded-xl bg-slate-50 min-h-[44px]">
                {tags.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2 py-0.5 rounded-lg text-xs font-medium text-slate-700 shadow-2xs">
                    <span>#{t}</span>
                    <button type="button" onClick={() => handleRemoveTag(t)} className="hover:text-red-600 cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input 
                  type="text" 
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder={tags.length === 0 ? "Type tag and press Enter..." : ""}
                  className="flex-1 bg-transparent border-none text-xs focus:outline-hidden min-w-[100px]"
                />
              </div>
            </div>

            {/* Toggles */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isPublished} 
                  onChange={e => setIsPublished(e.target.checked)} 
                  className="w-4 h-4 text-sky-600 rounded-sm focus:ring-sky-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-800">Publish Immediately on Blog</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isFeatured} 
                  onChange={e => setIsFeatured(e.target.checked)} 
                  className="w-4 h-4 text-amber-500 rounded-sm focus:ring-amber-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-800">Feature on Blog Hero Card</span>
              </label>
            </div>

          </div>

          {/* Collapsible SEO Settings */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <button 
              type="button" 
              onClick={() => setSeoOpen(!seoOpen)}
              className="w-full p-5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer text-left"
            >
              <span className="flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-sky-600" />
                <span>SEO &amp; OpenGraph Settings</span>
              </span>
              {seoOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {seoOpen && (
              <div className="p-6 pt-0 space-y-4 border-t border-slate-100 mt-2 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">SEO Title</label>
                  <input 
                    type="text" 
                    value={seoTitle} 
                    onChange={e => setSeoTitle(e.target.value)} 
                    placeholder={title || "Defaults to article title"} 
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">SEO Meta Description</label>
                  <textarea 
                    rows={3} 
                    value={seoDescription} 
                    onChange={e => setSeoDescription(e.target.value)} 
                    placeholder={excerpt || "Defaults to excerpt"} 
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:outline-hidden leading-relaxed"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Actions */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(false)}
              className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(true)}
              className="flex-1 py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin text-sky-400" /> : <Save className="w-4 h-4 text-sky-400" />}
              <span>{isPublished ? 'Update & Publish' : 'Publish Now'}</span>
            </button>
          </div>

        </div>

      </div>

      {/* Inline Create Category Modal */}
      {showAddCatModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCreateCategory} className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95">
            <h4 className="text-sm font-bold text-slate-900">Create Blog Category</h4>
            
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Category Name *</label>
              <input 
                type="text" 
                required 
                value={newCatName} 
                onChange={e => setNewCatName(e.target.value)} 
                placeholder="e.g. Medical Entrance" 
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Color Theme</label>
              <select
                value={newCatColor}
                onChange={e => setNewCatColor(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
              >
                <option value="sky">Sky Blue</option>
                <option value="amber">Amber Gold</option>
                <option value="emerald">Emerald Green</option>
                <option value="rose">Rose Red</option>
                <option value="violet">Violet Purple</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button 
                type="button" 
                onClick={() => setShowAddCatModal(false)} 
                className="px-3 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Toast Notification */}
      <ToastNotification toast={toast} onClose={() => setToast(null)} />

    </div>
  );
}
