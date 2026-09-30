import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import DataTable from '../../components/DataTable';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import { UserCheck, Plus, Trash2, Edit, Loader2 } from 'lucide-react';

export default function AdminFaculty() {
  const navigate = useNavigate();
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Delete & Toast states
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function loadData() {
    try {
      const snap = await getDocs(collection(db, 'faculty'));
      if (!snap.empty) {
        setFaculty(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } else {
        setFaculty([]);
      }
    } catch (err) {
      console.error("Error loading faculty:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenCreate = () => {
    navigate('/admin/faculty/add');
  };

  const handleOpenEdit = (id: string) => {
    navigate(`/admin/faculty/edit/${id}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      // Delete from faculty collection
      await deleteDoc(doc(db, 'faculty', deleteTarget.id));
      // Delete from users collection as well
      await deleteDoc(doc(db, 'users', deleteTarget.id));
      
      setFaculty(prev => prev.filter(f => f.id !== deleteTarget.id));
      setToast({ type: 'success', text: 'Faculty member deleted successfully.' });
    } catch (err) {
      console.error("Delete faculty error:", err);
      setToast({ type: 'error', text: 'Failed to delete faculty member.' });
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    { 
      header: 'Faculty Member', 
      accessor: (row: any) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 shadow-xs">
            {row.photoBase64 || row.photoUrl ? (
              <img src={row.photoBase64 || row.photoUrl} alt={row.fullName || row.name} className="w-full h-full object-cover" />
            ) : (
              <span className="font-bold text-slate-400 text-xs">FM</span>
            )}
          </div>
          <div>
            <div className="font-bold text-slate-900">{row.fullName || row.name || 'N/A'}</div>
            <div className="text-xs text-slate-500 truncate max-w-[180px]">{row.qualification || 'No qualification specified'}</div>
          </div>
        </div>
      ) 
    },
    { 
      header: 'Department', 
      accessor: (row: any) => (
        <span className="px-2.5 py-1 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-100 rounded-full">
          {row.department || row.subject || 'N/A'}
        </span>
      )
    },
    { 
      header: 'Designation', 
      accessor: (row: any) => (
        <span className="text-sm text-slate-600 font-medium">
          {row.designation || 'Lecturer'}
        </span>
      )
    },
    { 
      header: 'Experience', 
      accessor: (row: any) => (
        <span className="text-sm text-slate-600 font-medium">
          {row.experienceYears !== undefined ? `${row.experienceYears} Years` : row.experience || 'N/A'}
        </span>
      )
    },
    { 
      header: 'Status', 
      accessor: (row: any) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
          row.status === 'Active' 
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
            : row.status === 'On Leave'
            ? 'bg-amber-50 text-amber-700 border border-amber-200'
            : 'bg-slate-100 text-slate-600 border border-slate-200'
        }`}>
          {row.status || 'Active'}
        </span>
      )
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button 
            onClick={() => handleOpenEdit(row.id)} 
            className="p-1.5 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer" 
            title="Edit Faculty Member"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDeleteTarget({ id: row.id!, name: row.fullName || row.name })} 
            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
            title="Delete Faculty Member"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
      className: 'text-right'
    }
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 font-['Poppins',sans-serif]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-7 h-7 text-blue-900" />
            <span>Manage Faculty Directory</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">Add, edit, or remove faculty members displayed on the public website.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-5 h-5" />
          <span>Add Faculty Member</span>
        </button>
      </div>

      <DataTable
        data={faculty}
        columns={columns}
        searchKey="fullName"
        searchPlaceholder="Search faculty name..."
        pageSize={5}
      />

      {/* Confirm Delete Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        itemName={deleteTarget?.name || ''}
        itemType="faculty member"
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
