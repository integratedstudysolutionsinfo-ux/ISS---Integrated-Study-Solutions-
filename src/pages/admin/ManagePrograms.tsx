import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  Users, 
  Calendar, 
  Clock, 
  DollarSign, 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Layers,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CoachingProgram, ProgramCategory, FacultyMember } from '../../types';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  getCoachingPrograms, 
  getProgramCategories, 
  createCoachingProgram, 
  updateCoachingProgram, 
  getAllBatches
} from '../../services/programService';
import { getFaculty } from '../../services/db';
import ManageBatchesModal from '../../components/admin/ManageBatchesModal';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';

export default function ManagePrograms() {
  const [programs, setPrograms] = useState<CoachingProgram[]>([]);
  const [categories, setCategories] = useState<ProgramCategory[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyMember[]>([]);
  const [batchCountMap, setBatchCountMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Delete & Toast State
  const [deleteTarget, setDeleteTarget] = useState<CoachingProgram | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<CoachingProgram | null>(null);
  const [selectedProgramForBatches, setSelectedProgramForBatches] = useState<CoachingProgram | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState('');
  const [totalFee, setTotalFee] = useState<number>(35000);
  const [syllabus, setSyllabus] = useState('');
  const [assignedFacultyIds, setAssignedFacultyIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [progs, cats, facs, batches] = await Promise.all([
        getCoachingPrograms(),
        getProgramCategories(),
        getFaculty(),
        getAllBatches()
      ]);

      setPrograms(progs);
      setCategories(cats);
      setFacultyList(facs);

      // Build batch count map
      const map: Record<string, number> = {};
      batches.forEach(b => {
        map[b.programId] = (map[b.programId] || 0) + 1;
      });
      setBatchCountMap(map);

      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
    } catch (err) {
      console.error("Failed to load coaching programs:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingProgram(null);
    setTitle('');
    setCategoryId(categories[0]?.id || 'cat-test-prep');
    setDescription('');
    setDuration('4 to 6 Months');
    setTotalFee(35000);
    setSyllabus('');
    setAssignedFacultyIds([]);
    setIsActive(true);
    setIsFormModalOpen(true);
  };

  const handleOpenEditModal = (prog: CoachingProgram) => {
    setEditingProgram(prog);
    setTitle(prog.title || '');
    setCategoryId(prog.categoryId || categories[0]?.id || 'cat-test-prep');
    setDescription(prog.description || '');
    setDuration(prog.duration || '');
    setTotalFee(prog.totalFee ?? 0);
    setSyllabus(prog.syllabus || '');
    setAssignedFacultyIds(prog.facultyIds || []);
    setIsActive(prog.isActive ?? true);
    setIsFormModalOpen(true);
  };

  const handleToggleFaculty = (facId: string) => {
    setAssignedFacultyIds(prev => 
      prev.includes(facId) ? prev.filter(id => id !== facId) : [...prev, facId]
    );
  };

  const generateSlug = (text: string) => {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !categoryId) return;

    setSaving(true);
    try {
      const catObj = categories.find(c => c.id === categoryId);
      const catName = catObj?.name || 'Test Preparation';
      const facultyNames = facultyList
        .filter(f => assignedFacultyIds.includes(f.id))
        .map(f => f.name);

      const slug = editingProgram?.slug || generateSlug(title);

      if (editingProgram) {
        await updateCoachingProgram(editingProgram.id, {
          title: title.trim(),
          slug,
          categoryId,
          categoryName: catName,
          description: description.trim(),
          duration: duration.trim(),
          totalFee: Number(totalFee),
          syllabus: syllabus.trim(),
          facultyIds: assignedFacultyIds,
          facultyNames,
          isActive
        });
      } else {
        await createCoachingProgram({
          title: title.trim(),
          slug,
          categoryId,
          categoryName: catName,
          description: description.trim(),
          duration: duration.trim(),
          totalFee: Number(totalFee),
          syllabus: syllabus.trim(),
          facultyIds: assignedFacultyIds,
          facultyNames,
          isActive
        });
      }

      setIsFormModalOpen(false);
      setEditingProgram(null);
      await loadData();
    } catch (err) {
      console.error("Error saving coaching program:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (prog: CoachingProgram) => {
    const count = batchCountMap[prog.id] || 0;
    if (count > 0) {
      setDeleteWarning(`Cannot delete this program because it has ${count} active ${count === 1 ? 'batch' : 'batches'}/students. Please reassign or remove them first.`);
    } else {
      setDeleteWarning(null);
    }
    setDeleteTarget(prog);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteWarning) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'programs', deleteTarget.id));
      setPrograms(prev => prev.filter(p => p.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
    } catch (err) {
      console.error("Error deleting coaching program:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
      setDeleteWarning(null);
    }
  };

  // Filtered Programs
  const filteredPrograms = programs.filter(prog => {
    const matchesCat = selectedCategory === 'all' || prog.categoryId === selectedCategory;
    const matchesStatus = selectedStatus === 'all' || 
      (selectedStatus === 'active' ? prog.isActive : !prog.isActive);
    const matchesSearch = prog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prog.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-8 font-['Poppins',sans-serif] pb-16">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-900 px-3 py-1 rounded-full">
              Academics & Batches
            </span>
            <Link 
              to="/admin/program-categories" 
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline ml-2"
            >
              <Layers className="w-3.5 h-3.5" /> Manage Categories →
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Coaching Programs & Batches</h1>
          <p className="text-slate-500 text-sm mt-1">
            Differentiate academic subjects from full coaching programs (MDCAT, Cadet College, ISSB, FSc).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/program-categories"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-2xl text-xs transition-colors flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4 text-slate-500" />
            <span>Categories</span>
          </Link>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 bg-blue-900 hover:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-2xl transition-all shadow-sm hover:shadow text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Program</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search programs..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-slate-50"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="text-xs font-semibold px-3 py-2 bg-slate-50 rounded-xl border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={e => setSelectedStatus(e.target.value as any)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 rounded-xl border border-slate-300 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Programs Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center items-center">
            <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
          </div>
        ) : filteredPrograms.length === 0 ? (
          <div className="text-center py-20 px-4 space-y-3">
            <GraduationCap className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-700">No Coaching Programs Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Create a new coaching program or adjust your filters to view active academy courses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Program Title</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Duration</th>
                  <th className="py-4 px-6">Total Fee</th>
                  <th className="py-4 px-6">Assigned Faculty</th>
                  <th className="py-4 px-6">Batches</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPrograms.map(prog => {
                  const batchCount = batchCountMap[prog.id] || 0;

                  return (
                    <tr key={prog.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Program Title */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 hover:text-blue-900 cursor-pointer" onClick={() => setSelectedProgramForBatches(prog)}>
                          {prog.title}
                        </div>
                        <div className="text-xs text-slate-400 font-mono mt-0.5">/{prog.slug}</div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                          {prog.categoryName || 'Test Preparation'}
                        </span>
                      </td>

                      {/* Duration */}
                      <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{prog.duration}</span>
                        </div>
                      </td>

                      {/* Fee */}
                      <td className="py-4 px-6 font-bold text-slate-900 text-xs">
                        PKR {prog.totalFee.toLocaleString()}
                      </td>

                      {/* Assigned Faculty */}
                      <td className="py-4 px-6">
                        {prog.facultyNames && prog.facultyNames.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {prog.facultyNames.map((name, i) => (
                              <span key={i} className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                                {name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">No faculty assigned</span>
                        )}
                      </td>

                      {/* Batches count */}
                      <td className="py-4 px-6">
                        <button
                          onClick={() => setSelectedProgramForBatches(prog)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          <Calendar className="w-3.5 h-3.5 text-amber-600" />
                          <span>{batchCount} {batchCount === 1 ? 'Batch' : 'Batches'}</span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {prog.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                            <XCircle className="w-3 h-3" /> Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedProgramForBatches(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Manage Batches"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Edit Program"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleDeleteClick(prog)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Program"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Program Create / Edit Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs font-['Poppins',sans-serif] animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <h3 className="text-lg font-bold">
                {editingProgram ? 'Edit Coaching Program' : 'Create Coaching Program'}
              </h3>
              <button 
                onClick={() => setIsFormModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveProgram} className="p-6 overflow-y-auto space-y-4 flex-1">
              
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Program Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. MDCAT 2026 Comprehensive Preparation"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={e => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Duration *</label>
                  <input
                    type="text"
                    required
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    placeholder="e.g. 6 Months Intensive"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Total Fee (PKR) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={totalFee}
                    onChange={e => setTotalFee(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                  <select
                    value={isActive ? 'true' : 'false'}
                    onChange={e => setIsActive(e.target.value === 'true')}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  >
                    <option value="true">Active (Published on Website)</option>
                    <option value="false">Inactive / Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Brief overview of curriculum and learning outcomes..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Syllabus Outline (One topic per line) *</label>
                <textarea
                  rows={4}
                  required
                  value={syllabus}
                  onChange={e => setSyllabus(e.target.value)}
                  placeholder="Biology: Physiology, Genetics, Evolution&#10;Chemistry: Organic, Physical, Inorganic&#10;Physics: Electromagnetism, Modern Physics"
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                />
              </div>

              {/* Assign Faculty Multi-Select Checkboxes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Assign Teaching Faculty</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50">
                  {facultyList.map(fac => {
                    const isChecked = assignedFacultyIds.includes(fac.id);
                    return (
                      <label 
                        key={fac.id}
                        className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                          isChecked ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleFaculty(fac.id)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="truncate">{fac.name}</span>
                        <span className="text-[10px] text-slate-400">({fac.subject})</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProgram ? 'Update Program' : 'Publish Program'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batches Management Modal */}
      {selectedProgramForBatches && (
        <ManageBatchesModal
          isOpen={!!selectedProgramForBatches}
          onClose={() => setSelectedProgramForBatches(null)}
          program={selectedProgramForBatches}
          onBatchUpdated={loadData}
        />
      )}

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteWarning(null);
        }}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.title || ''}
        itemType="coaching program"
        warningMessage={deleteWarning}
        isDeleting={isDeleting}
      />

      {/* Toast Notification */}
      <ToastNotification
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
