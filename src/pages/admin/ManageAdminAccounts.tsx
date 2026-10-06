import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  fetchAllAdminAccounts, 
  createOrUpdateSubAdmin, 
  deleteSubAdminAccount, 
  AdminAccount,
  AdminPermissions,
  DEFAULT_ALL_PERMISSIONS 
} from '../../services/adminManagementService';
import { 
  ShieldCheck, 
  ShieldAlert, 
  UserPlus, 
  UserCheck, 
  Trash2, 
  Edit2, 
  Lock, 
  Loader2, 
  X, 
  Check, 
  AlertCircle,
  CheckSquare,
  Square,
  Sparkles,
  BookOpen,
  Users,
  Award,
  CreditCard,
  Bell,
  Mail,
  HeartHandshake,
  Star,
  FileText,
  Building2,
  Copy
} from 'lucide-react';
import ToastNotification, { ToastMessage } from '../../components/admin/ToastNotification';
import ConfirmDeleteModal from '../../components/admin/ConfirmDeleteModal';
import { ADMIN_SIDEBAR_CATEGORIES, ADMIN_DEPARTMENTS, DYNAMIC_ALL_PERMISSIONS } from '../../services/adminNavigationConfig';

interface PermissionGroup {
  groupName: string;
  groupIcon: any;
  items: { key: keyof AdminPermissions; label: string; to: string }[];
}

const PERMISSION_GROUPS: PermissionGroup[] = ADMIN_SIDEBAR_CATEGORIES.map(cat => ({
  groupName: cat.title,
  groupIcon: cat.icon,
  items: cat.items.map(item => ({
    key: item.permKey as keyof AdminPermissions,
    label: item.label,
    to: item.to
  }))
}));


export default function ManageAdminAccounts() {
  const { userData } = useAuth();

  const [admins, setAdmissions] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if current user is Super Admin A
  const isSuperAdmin = 
    userData?.isSuperAdmin || 
    userData?.canManageAdmins || 
    userData?.email === 'integratedstudysolutionsinfo@gmail.com' || 
    userData?.email === 'niaz.muhammad758@gmail.com';

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('General Operations');
  const [permissions, setPermissions] = useState<AdminPermissions>({ ...DEFAULT_ALL_PERMISSIONS });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Temporary Password Display State
  const [createdAdminInfo, setCreatedAdminInfo] = useState<{ displayName: string; email: string; tempPassword?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Delete State
  const [deleteTarget, setDeleteTarget] = useState<{ uid: string; name: string; email: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchAllAdminAccounts();
      setAdmissions(data);
    } catch (err) {
      console.error('Error loading admin accounts:', err);
      setToast({ type: 'error', text: 'Failed to load admin accounts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      loadData();
    }
  }, [isSuperAdmin]);

  const handleOpenCreateModal = () => {
    setEditingAdmin(null);
    setDisplayName('');
    setEmail('');
    setDepartment('General Operations');
    setPermissions({ ...DEFAULT_ALL_PERMISSIONS });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (admin: AdminAccount) => {
    setEditingAdmin(admin);
    setDisplayName(admin.displayName);
    setEmail(admin.email);
    setDepartment(admin.department || 'General Operations');
    setPermissions(admin.permissions ? { ...DEFAULT_ALL_PERMISSIONS, ...admin.permissions } : { ...DEFAULT_ALL_PERMISSIONS });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const toggleAllGroupPermissions = (items: { key: keyof AdminPermissions; label: string }[], enable: boolean) => {
    setPermissions(prev => {
      const next = { ...prev };
      items.forEach(item => {
        next[item.key] = enable;
      });
      return next;
    });
  };

  const setAllGlobalPermissions = (enable: boolean) => {
    setPermissions(prev => {
      const next = { ...prev };
      Object.keys(DEFAULT_ALL_PERMISSIONS).forEach(key => {
        (next as any)[key] = enable;
      });
      return next;
    });
  };

  const handleSaveSubAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !email.trim()) {
      setErrorMsg('Please enter both Full Name and Email.');
      return;
    }

    try {
      setSaving(true);
      setErrorMsg('');

      const result = await createOrUpdateSubAdmin({
        uid: editingAdmin?.uid,
        email: email.trim(),
        displayName: displayName.trim(),
        permissions,
        department
      }, userData?.email || 'Admin A');

      if (result.tempPassword) {
        setCreatedAdminInfo({
          displayName: displayName.trim(),
          email: email.trim(),
          tempPassword: result.tempPassword
        });
        setCopied(false);
      } else {
        setToast({ 
          type: 'success', 
          text: `Feature access rights updated for Sub-Admin ${displayName}.`
        });
      }

      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save sub-admin account.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteSubAdminAccount(deleteTarget.uid, deleteTarget.email);
      setToast({ type: 'success', text: `Sub-Admin account "${deleteTarget.name}" deleted successfully.` });
      setDeleteTarget(null);
      loadData();
    } catch (err: any) {
      console.error(err);
      setToast({ type: 'error', text: err.message || 'Failed to delete sub-admin.' });
    } finally {
      setDeleting(false);
    }
  };

  // If user is not Super Admin A, render Access Denied
  if (!isSuperAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center font-['Poppins',sans-serif]">
        <div className="w-20 h-20 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4 shadow-inner">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Restricted Primary Admin Authority</h2>
        <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
          Admin account provisioning and role delegation rights are exclusively reserved for <strong className="text-slate-800">Primary Super Admin A</strong>. Sub-admins cannot create or delete other admin accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-['Poppins',sans-serif]">
      {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}

      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        itemName={deleteTarget?.name || ''}
        itemType="sub-admin account"
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Feature Access & Sub-Admin Delegation</h1>
            <p className="text-xs text-slate-500 mt-0.5">Super Admin A dashboard to assign granular operational feature rights to secondary sub-admin accounts.</p>
          </div>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-950 hover:bg-blue-900 text-white rounded-2xl text-xs font-bold shadow-md transition-all cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4 text-amber-400" />
          <span>Provision New Sub-Admin</span>
        </button>
      </div>

      {/* Admin Accounts Table */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs font-bold">Fetching admin delegation registry...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-4 px-6">Admin User & Email</th>
                  <th className="py-4 px-6 text-center">Assigned Department</th>
                  <th className="py-4 px-6 text-center">Role Level</th>
                  <th className="py-4 px-6 text-center">Admin Rights Creation</th>
                  <th className="py-4 px-6">Granted Dashboard Modules</th>
                  <th className="py-4 px-6">Created By</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {admins.map((adm) => {
                  const isMaster = adm.isSuperAdmin || adm.canManageAdmins;
                  const activeModulesCount = Object.values(adm.permissions || {}).filter(Boolean).length;

                  return (
                    <tr key={adm.uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span>{adm.displayName}</span>
                          {isMaster && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase border border-amber-400 shadow-xs">
                              Admin A (Owner)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">{adm.email}</div>
                      </td>

                      <td className="py-4 px-6 text-center">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-bold">
                          {isMaster ? 'All Operations' : (adm.department || 'General Operations')}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-center">
                        {isMaster ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-amber-50 text-amber-800 border border-amber-300">
                            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Super Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-blue-50 text-blue-800 border border-blue-200">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" /> Secondary Sub-Admin
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-center">
                        {isMaster ? (
                          <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 text-[10px] uppercase">
                            ✓ Super Admin Rights
                          </span>
                        ) : (
                          <span className="text-slate-500 font-bold bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200 text-[10px] uppercase">
                            ✗ Cannot Create Admins
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6">
                        {isMaster ? (
                          <span className="text-amber-800 font-extrabold text-[11px] bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            100% Full Unrestricted Master Access
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
                              {activeModulesCount} / {Object.keys(DEFAULT_ALL_PERMISSIONS).length} Modules
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 font-medium text-slate-500 text-[11px]">
                        {adm.createdByAdminEmail || 'System Owner'}
                      </td>

                      <td className="py-4 px-6 text-right">
                        {!isMaster ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditModal(adm)}
                              className="p-2 text-slate-400 hover:text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                              title="Edit Sub-Admin Feature Rights"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget({ uid: adm.uid, name: adm.displayName, email: adm.email })}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                              title="Delete Sub-Admin Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-700 italic">Primary Account</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Provision / Edit Sub-Admin Feature Access Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-950 via-blue-900 to-slate-900 text-white px-6 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    {editingAdmin ? `Edit Feature Rights: ${editingAdmin.displayName}` : 'Provision Secondary Sub-Admin Account'}
                  </h3>
                  <p className="text-[11px] text-slate-300">Select which dashboard feature modules this sub-admin is authorized to manage.</p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubAdmin} className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Sub-Admin Full Name *</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="e.g. Sub-Admin Farhan"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-900 bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Sub-Admin Email Address *</label>
                  <input
                    type="email"
                    required
                    disabled={!!editingAdmin}
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="subadmin@iss.pk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-medium text-slate-900 focus:outline-none focus:border-blue-900 bg-slate-50/50 disabled:opacity-60"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Assigned Department *</label>
                  <select
                    value={department}
                    onChange={e => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-900 bg-slate-50/50 cursor-pointer"
                  >
                    {ADMIN_DEPARTMENTS.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Global Quick Select Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <span className="text-xs font-extrabold uppercase text-slate-800 tracking-wider">
                  Operational Dashboard Module Access Rights
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAllGlobalPermissions(true)}
                    className="px-3 py-1 bg-blue-50 text-blue-900 hover:bg-blue-100 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Select All Modules
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllGlobalPermissions(false)}
                    className="px-3 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {/* Categorized Permission Groups */}
              <div className="space-y-5">
                {PERMISSION_GROUPS.map((group) => {
                  const GroupIcon = group.groupIcon;
                  const allSelected = group.items.every(item => permissions[item.key]);

                  return (
                    <div key={group.groupName} className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                          <GroupIcon className="w-4 h-4 text-blue-900" />
                          <span>{group.groupName}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleAllGroupPermissions(group.items, !allSelected)}
                          className="text-[11px] font-bold text-blue-900 hover:underline cursor-pointer"
                        >
                          {allSelected ? 'Deselect Section' : 'Select Section'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {group.items.map((item, itemIdx) => {
                          const isChecked = !!permissions[item.key];
                          return (
                            <button
                              key={`${group.groupName}-${item.key}-${item.to}`}
                              type="button"
                              onClick={() => setPermissions(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                              className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                                isChecked 
                                  ? 'bg-white border-blue-300 text-blue-950 font-bold shadow-xs ring-1 ring-blue-200' 
                                  : 'bg-white/60 border-slate-200 text-slate-500 hover:bg-white'
                              }`}
                            >
                              <span className="text-xs truncate pr-1">{item.label}</span>
                              {isChecked ? (
                                <CheckSquare className="w-4 h-4 text-blue-900 shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Security Restriction Note */}
              <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Strict Governance Rule:</strong> Secondary Sub-Admins will only see the selected sidebar items in their dashboard. Sub-Admins are strictly barred from visiting the Admin Governance portal or creating/deleting other admin accounts.
                </p>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 bg-blue-950 hover:bg-blue-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Saving Access Rights...</span>
                    </>
                  ) : (
                    <span>{editingAdmin ? 'Save Permissions' : 'Provision Sub-Admin'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. One-Time Temporary Password Display Modal */}
      {createdAdminInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white px-6 py-5 text-center relative">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider">Sub-Admin Provisioned!</h3>
              <p className="text-[11px] text-slate-300 mt-1">One-time temporary credentials generated below</p>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">Full Name</label>
                  <div className="px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800">
                    {createdAdminInfo.displayName}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">Login Email Address</label>
                  <div className="px-3.5 py-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono font-medium text-slate-800 break-all">
                    {createdAdminInfo.email}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1">Temporary Password</label>
                  <div className="relative">
                    <div className="px-3.5 py-3 pr-12 bg-amber-50 rounded-xl border border-amber-200 text-sm font-mono font-black tracking-wide text-amber-950 select-all">
                      {createdAdminInfo.tempPassword}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (createdAdminInfo.tempPassword) {
                          try {
                            await navigator.clipboard.writeText(createdAdminInfo.tempPassword);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          } catch (err) {
                            console.error("Clipboard copy failed:", err);
                          }
                        }
                      }}
                      className="absolute right-2 top-2 p-1.5 rounded-lg bg-white border border-amber-200 hover:bg-amber-100 text-amber-900 transition-all cursor-pointer"
                      title="Copy Password"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Warning Notice */}
              <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex gap-2.5 items-start text-[11px] text-red-900 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <strong>CRITICAL WARNING:</strong> This temporary password will <strong>NEVER</strong> be displayed again. Please copy and share it securely with the sub-admin right now. They will be forced to change it upon first login.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (createdAdminInfo.tempPassword) {
                      try {
                        const credentialsText = `Sub-Admin Credentials\nName: ${createdAdminInfo.displayName}\nEmail: ${createdAdminInfo.email}\nTemporary Password: ${createdAdminInfo.tempPassword}`;
                        await navigator.clipboard.writeText(credentialsText);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch (err) {
                        console.error("Clipboard copy failed:", err);
                      }
                    }
                  }}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold rounded-xl border border-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copied Full Details!' : 'Copy All Details'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCreatedAdminInfo(null);
                    setToast({
                      type: 'success',
                      text: `Sub-Admin account initialized successfully.`
                    });
                  }}
                  className="flex-1 py-2.5 bg-blue-950 hover:bg-blue-900 text-white text-xs font-extrabold rounded-xl shadow-md border border-blue-950 hover:border-blue-900 transition-colors cursor-pointer text-center"
                >
                  Done & Close
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
