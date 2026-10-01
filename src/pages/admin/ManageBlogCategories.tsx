import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  fetchBlogCategories, 
  saveBlogCategory, 
  deleteBlogCategory, 
  BlogCategory 
} from '../../services/blogService';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { 
  FolderTree, 
  Plus, 
  Edit, 
  Trash2, 
  ArrowLeft, 
  Loader2, 
  AlertTriangle, 
  Palette, 
  Save 
} from 'lucide-react';

export default function ManageBlogCategories() {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<BlogCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<'sky' | 'amber' | 'emerald' | 'rose' | 'violet' | string>('sky');
  const [modalSaving, setModalSaving] = useState(false);

  // Deletion State
  const [deleteTarget, setDeleteTarget] = useState<BlogCategory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchBlogCategories();
      setCategories(data);
    } catch (err) {
      console.error("Error loading categories:", err);
      setToast({ type: 'error', text: 'Failed to load blog categories.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingCat(null);
    setName('');
    setDescription('');
    setColor('sky');
    setModalOpen(true);
  };

  const openEditModal = (cat: BlogCategory) => {
    setEditingCat(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setColor(cat.color || 'sky');
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setModalSaving(true);
      await saveBlogCategory({
        name: name.trim(),
        description: description.trim(),
        color
      }, editingCat?.id);

      setToast({ 
        type: 'success', 
        text: `Category "${name.trim()}" ${editingCat ? 'updated' : 'created'} successfully.` 
      });
      setModalOpen(false);
      loadData();
    } catch (err) {
      console.error("Error saving category:", err);
      setToast({ type: 'error', text: 'Failed to save category.' });
    } finally {
      setModalSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;
    try {
      setIsDeleting(true);
      await deleteBlogCategory(deleteTarget.id);
      setCategories(prev => prev.filter(c => c.id !== deleteTarget.id));
      setToast({ type: 'success', text: `Category "${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      console.error("Error deleting category:", err);
      setToast({ type: 'error', text: 'Failed to delete category.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const getColorPill = (cName: string) => {
    switch (cName) {
      case 'amber':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'emerald':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'rose':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'violet':
        return 'bg-violet-100 text-violet-800 border-violet-300';
      case 'sky':
      default:
        return 'bg-sky-100 text-sky-800 border-sky-300';
    }
  };

  return (
    <div className="space-y-8 pb-16 font-['Poppins',sans-serif]">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link 
            to="/admin/blog" 
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Blog Posts</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
            Blog Categories
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize articles into thematic pillars (Study Tips, Exam Updates, Success Stories, etc.).
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-sky-400" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Categories Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader2 className="w-8 h-8 text-sky-600 animate-spin" />
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-16 px-4 space-y-3">
            <FolderTree className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No categories found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">Create a category to group your editorial content.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600 font-bold">
                  <th className="p-4 sm:p-5">Category Name</th>
                  <th className="p-4 sm:p-5">Slug</th>
                  <th className="p-4 sm:p-5">Color Theme</th>
                  <th className="p-4 sm:p-5">Description</th>
                  <th className="p-4 sm:p-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {categories.map(cat => (
                  <tr key={cat.id || cat.slug} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Name */}
                    <td className="p-4 sm:p-5 font-bold text-slate-900">
                      {cat.name}
                    </td>

                    {/* Slug */}
                    <td className="p-4 sm:p-5 font-mono text-xs text-slate-500">
                      /{cat.slug}
                    </td>

                    {/* Color Badge */}
                    <td className="p-4 sm:p-5">
                      <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${getColorPill(cat.color)}`}>
                        {cat.color}
                      </span>
                    </td>

                    {/* Description */}
                    <td className="p-4 sm:p-5 text-xs text-slate-600 max-w-xs truncate" title={cat.description}>
                      {cat.description || '—'}
                    </td>

                    {/* Actions */}
                    <td className="p-4 sm:p-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(cat)}
                          className="p-1.5 text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(cat)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Category"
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

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveModal} className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              {editingCat ? 'Edit Category' : 'Create New Category'}
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Category Name *
              </label>
              <input 
                type="text" 
                required 
                value={name} 
                onChange={e => setName(e.target.value)} 
                placeholder="e.g. Study Tips" 
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Theme Color *
              </label>
              <select
                value={color}
                onChange={e => setColor(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 focus:outline-hidden bg-white"
              >
                <option value="sky">Sky Blue</option>
                <option value="amber">Amber Gold</option>
                <option value="emerald">Emerald Green</option>
                <option value="rose">Rose Red</option>
                <option value="violet">Violet Purple</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Short Description
              </label>
              <textarea 
                rows={2} 
                value={description} 
                onChange={e => setDescription(e.target.value)} 
                placeholder="Brief summary of articles in this section..." 
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={modalSaving}
                className="px-5 py-2 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {modalSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" /> : <Save className="w-3.5 h-3.5 text-sky-400" />}
                <span>Save</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900">Delete Category?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to remove <strong>"{deleteTarget.name}"</strong>? Articles assigned to this category will not be deleted, but may need recategorization.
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
