import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Edit3, 
  Users, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowLeft,
  UserCheck
} from 'lucide-react';
import { CoachingProgram, ProgramBatch } from '../../types';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { 
  getBatchesByProgram, 
  createBatch, 
  updateBatch, 
  getBatchEnrolledStudents 
} from '../../services/programService';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from './ToastNotification';

interface ManageBatchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: CoachingProgram;
  onBatchUpdated?: () => void;
}

export default function ManageBatchesModal({
  isOpen,
  onClose,
  program,
  onBatchUpdated
}: ManageBatchesModalProps) {
  const [batches, setBatches] = useState<ProgramBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBatch, setEditingBatch] = useState<ProgramBatch | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [schedule, setSchedule] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [isActive, setIsActive] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Enrolled Students Viewer State
  const [viewingBatchStudents, setViewingBatchStudents] = useState<ProgramBatch | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<ProgramBatch | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (isOpen && program) {
      loadBatches();
    }
  }, [isOpen, program]);

  const loadBatches = async () => {
    setLoading(true);
    try {
      const data = await getBatchesByProgram(program.id);
      setBatches(data);
    } catch (err) {
      console.error("Failed to load batches:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingBatch(null);
    setName('');
    setSchedule('');
    setCapacity(30);
    setIsActive(true);
    setShowAddForm(true);
  };

  const handleOpenEdit = (batch: ProgramBatch) => {
    setEditingBatch(batch);
    setName(batch.name);
    setSchedule(batch.schedule);
    setCapacity(batch.capacity || 30);
    setIsActive(batch.isActive);
    setShowAddForm(true);
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !schedule.trim()) return;

    setFormSubmitting(true);
    try {
      if (editingBatch) {
        await updateBatch(editingBatch.id, {
          name: name.trim(),
          schedule: schedule.trim(),
          capacity: Number(capacity),
          isActive
        });
      } else {
        await createBatch({
          programId: program.id,
          programTitle: program.title,
          name: name.trim(),
          schedule: schedule.trim(),
          capacity: Number(capacity),
          enrolledStudentIds: [],
          isActive
        });
      }

      setShowAddForm(false);
      setEditingBatch(null);
      await loadBatches();
      if (onBatchUpdated) onBatchUpdated();
    } catch (err) {
      console.error("Error saving batch:", err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(db, 'batches', deleteTarget.id));
      setBatches(prev => prev.filter(b => b.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Item deleted successfully.' });
      if (onBatchUpdated) onBatchUpdated();
    } catch (err) {
      console.error("Error deleting batch:", err);
      setToast({ type: 'error', text: 'Failed to delete item. Check permissions.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleViewStudents = async (batch: ProgramBatch) => {
    setViewingBatchStudents(batch);
    setStudentsLoading(true);
    try {
      const students = await getBatchEnrolledStudents(batch.enrolledStudentIds || []);
      setEnrolledStudents(students);
    } catch (err) {
      console.error("Error loading enrolled students:", err);
      setEnrolledStudents([]);
    } finally {
      setStudentsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs font-['Poppins',sans-serif] animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full">
                Batch Management
              </span>
              <span className="text-xs text-slate-400">· {batches.length} Batches Configured</span>
            </div>
            <h2 className="text-xl font-bold truncate max-w-xl">{program.title}</h2>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* Subview: Enrolled Students Roster */}
          {viewingBatchStudents ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <button
                  onClick={() => setViewingBatchStudents(null)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-900 hover:text-blue-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to All Batches
                </button>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Viewing Roster</span>
                  <h4 className="text-base font-bold text-slate-900">{viewingBatchStudents.name}</h4>
                </div>
              </div>

              {studentsLoading ? (
                <div className="py-12 flex justify-center items-center">
                  <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-600 font-semibold">No students enrolled yet in this batch.</p>
                  <p className="text-xs text-slate-400 mt-1">Students can be assigned via the Manage Students portal or during admission approval.</p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Student Name</th>
                        <th className="py-3 px-4">Roll Number</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {enrolledStudents.map((std, idx) => (
                        <tr key={std.id || idx} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                              {std.fullName?.charAt(0) || 'S'}
                            </div>
                            <div>
                              <div>{std.fullName}</div>
                              <div className="text-xs text-slate-400">{std.email}</div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">{std.rollNumber || 'PENDING'}</td>
                          <td className="py-3 px-4 text-slate-600 text-xs">{std.contactNumber || 'N/A'}</td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Enrolled
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : showAddForm ? (
            /* Add / Edit Form */
            <form onSubmit={handleSaveBatch} className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  {editingBatch ? 'Edit Batch Configuration' : 'Create New Batch'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batch Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Morning Alpha Batch (Mon-Thu)"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Schedule & Days *</label>
                  <input
                    type="text"
                    required
                    value={schedule}
                    onChange={e => setSchedule(e.target.value)}
                    placeholder="e.g. Mon, Wed, Fri · 04:30 PM - 07:30 PM"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Maximum Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={capacity}
                    onChange={e => setCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Batch Status</label>
                  <select
                    value={isActive ? 'true' : 'false'}
                    onChange={e => setIsActive(e.target.value === 'true')}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 bg-white"
                  >
                    <option value="true">Active (Accepting Enrolments)</option>
                    <option value="false">Inactive / Completed</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {formSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingBatch ? 'Update Batch' : 'Save Batch'}</span>
                </button>
              </div>
            </form>
          ) : (
            /* Batches List */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 font-medium">
                  Active schedules for student enrollments and mock testing allocation.
                </p>
                <button
                  onClick={handleOpenAdd}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Batch</span>
                </button>
              </div>

              {loading ? (
                <div className="py-12 flex justify-center items-center">
                  <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
                </div>
              ) : batches.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No batches created for this coaching program yet.</p>
                  <p className="text-xs text-slate-500">Click &quot;Create Batch&quot; above to add morning, evening, or weekend groups.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {batches.map(batch => {
                    const enrolledCount = batch.enrolledStudentIds?.length || 0;
                    const percent = Math.min(Math.round((enrolledCount / (batch.capacity || 1)) * 100), 100);

                    return (
                      <div 
                        key={batch.id} 
                        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 hover:border-blue-400 transition-all shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{batch.name}</h4>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              batch.isActive 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}>
                              {batch.isActive ? 'Active' : 'Archived'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="w-3.5 h-3.5 text-blue-600" />
                              {batch.schedule}
                            </span>
                            <span className="flex items-center gap-1 font-medium text-slate-700">
                              <Users className="w-3.5 h-3.5 text-slate-400" />
                              {enrolledCount} / {batch.capacity} Students ({percent}%)
                            </span>
                          </div>

                          {/* Enrollment Progress Bar */}
                          <div className="w-full max-w-xs bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                            <div 
                              className={`h-full rounded-full ${percent >= 90 ? 'bg-rose-500' : percent >= 60 ? 'bg-amber-500' : 'bg-blue-600'}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>

                        {/* Batch Action Buttons */}
                        <div className="flex items-center gap-2 self-end md:self-center">
                          <button
                            onClick={() => handleViewStudents(batch)}
                            className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-blue-50 hover:text-blue-900 hover:border-blue-300 text-slate-700 transition-colors cursor-pointer"
                            title="View Enrolled Students"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Enrolled ({enrolledCount})</span>
                          </button>

                          <button
                            onClick={() => handleOpenEdit(batch)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Edit Batch"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setDeleteTarget(batch)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Delete Batch"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.name || ''}
        itemType="batch schedule"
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
