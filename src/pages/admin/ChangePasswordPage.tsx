import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { Loader2, Lock, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ChangePasswordPage() {
  const { userData, currentUser } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !userData?.pending_password) return;

    try {
      setLoading(true);
      setErrorMsg('');

      // Reauthenticate with temporary password
      const credential = EmailAuthProvider.credential(currentUser.email!, userData.pending_password);
      await reauthenticateWithCredential(currentUser, credential);

      // Update password
      await updatePassword(currentUser, newPassword);

      // Update user document
      await updateDoc(doc(db, 'users', userData.uid), {
        forcePasswordChange: false,
        pending_password: null
      });

      navigate('/admin');
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Failed to change password: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="bg-white p-8 rounded-3xl shadow-xl border border-slate-200 w-full max-w-md">
        <div className="w-16 h-16 bg-blue-50 text-blue-900 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 text-center mb-2">Update Temporary Password</h2>
        <p className="text-xs text-slate-500 text-center mb-6">
          Welcome! You are required to update your temporary password to a permanent one before accessing the dashboard.
        </p>
        
        {errorMsg && (
          <div className="p-3.5 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <input
            type="password"
            required
            placeholder="Enter New Permanent Password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-blue-900"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-950 hover:bg-blue-900 text-white font-bold text-sm rounded-xl transition shadow-md disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Set New Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
