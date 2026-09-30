import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Calendar, 
  Clock, 
  Phone, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Search, 
  RefreshCw, 
  MessageSquare, 
  Edit 
} from 'lucide-react';
import { 
  fetchParentMeetingRequests, 
  updateParentMeetingRequestStatus, 
  ParentMeetingRequest 
} from '../../services/parentService';

export default function AdminParentMeetings() {
  const [requests, setRequests] = useState<ParentMeetingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Edit Modal State
  const [selectedReq, setSelectedTarget] = useState<ParentMeetingRequest | null>(null);
  const [editStatus, setEditStatus] = useState<'pending' | 'confirmed' | 'completed' | 'cancelled'>('pending');
  const [adminRemark, setAdminRemark] = useState('');
  const [saving, setSaving] = useState(false);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await fetchParentMeetingRequests();
      setRequests(data);
    } catch (err) {
      console.error('Error loading parent meeting requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter(r => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const q = search.toLowerCase().trim();
      const matchesQuery = !q || 
        (r.guardianName || '').toLowerCase().includes(q) ||
        (r.studentName || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.rollNo || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q);
      
      return matchesStatus && matchesQuery;
    });
  }, [requests, search, statusFilter]);

  const handleUpdateStatus = async () => {
    if (!selectedReq?.id) return;
    setSaving(true);
    try {
      await updateParentMeetingRequestStatus(selectedReq.id, editStatus, adminRemark);
      setSelectedTarget(null);
      loadRequests();
    } catch (err) {
      console.error('Failed to update meeting status:', err);
      alert('Error updating meeting status.');
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Confirmed</span>;
      case 'completed':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Completed</span>;
      case 'cancelled':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300"><XCircle className="w-3.5 h-3.5 text-rose-600" /> Cancelled</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300"><AlertCircle className="w-3.5 h-3.5 text-amber-600" /> Pending</span>;
    }
  };

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-slate-900 to-blue-950 text-white rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 bg-amber-500/30 border border-amber-400/40 px-3 py-1 rounded-full text-xs font-semibold text-amber-300">
            <Users className="w-3.5 h-3.5" />
            <span>Parent-Principal Counseling Requests</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">Parent Meeting Requests</h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Review, confirm, and manage 1-on-1 counseling meeting requests submitted by parents through the Parent's Hall portal.
          </p>
        </div>
      </div>

      {/* Filter & Controls */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search guardian, student, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-slate-50"
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <button
            onClick={loadRequests}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
            title="Refresh list"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Requests Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Guardian Name</th>
                <th className="py-3 px-4">Student &amp; Roll No</th>
                <th className="py-3 px-4">Contact Phone</th>
                <th className="py-3 px-4">Preferred Slot</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredRequests.map(req => (
                <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">{req.guardianName}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{req.studentName}</span>
                    <span className="text-[11px] text-slate-500 font-mono">Roll: {req.rollNo || 'N/A'}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-blue-700 flex items-center gap-1.5 mt-2">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{req.phone}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="block font-bold text-slate-800">{req.preferredDate}</span>
                    <span className="text-[11px] text-slate-500">{req.preferredTime}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{req.reason || 'General counseling'}</td>
                  <td className="py-3 px-4">{getStatusBadge(req.status)}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedTarget(req);
                        setEditStatus(req.status);
                        setAdminRemark(req.adminRemark || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold transition-colors cursor-pointer text-xs flex items-center gap-1 ml-auto"
                    >
                      <Edit className="w-3 h-3" />
                      <span>Manage</span>
                    </button>
                  </td>
                </tr>
              ))}
              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No meeting requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Status Modal */}
      {selectedReq && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-2xl max-w-md w-full space-y-4 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Manage Parent Meeting Request</h3>
            <p className="text-xs text-slate-500">
              Meeting for <span className="font-bold text-slate-900">{selectedReq.guardianName}</span> regarding student <span className="font-bold">{selectedReq.studentName}</span>.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Update Status</label>
              <div className="grid grid-cols-2 gap-2">
                {(['pending', 'confirmed', 'completed', 'cancelled'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEditStatus(st)}
                    className={`py-2 px-3 rounded-xl border font-bold text-xs capitalize cursor-pointer ${
                      editStatus === st ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs' : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Office Remark / Confirmation Note</label>
              <textarea
                rows={3}
                placeholder="e.g. Confirmed slot for 10:30 AM at Principal office. Guardian informed via phone."
                value={adminRemark}
                onChange={(e) => setAdminRemark(e.target.value)}
                className="w-full p-2.5 border rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              ></textarea>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateStatus}
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
