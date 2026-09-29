import React, { useState } from 'react';
import { createStudentWithSecondaryApp } from '../../services/secondaryAuth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';
import { X, Key, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';

interface CreateCredentialsModalProps {
  app: {
    id: string;
    fullName: string;
    email: string;
    programId: string;
    phone: string;
  };
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export default function CreateCredentialsModal({
  app,
  onClose,
  onSuccess
}: CreateCredentialsModalProps) {
  const [email, setEmail] = useState(app.email || '');
  const [password, setPassword] = useState('ISS@2026!');
  const [rollNo, setRollNo] = useState(`ISS-${Math.floor(1000 + Math.random() * 9000)}`);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      // 1. Create user in Firebase Auth using Secondary App
      const userCredential = await createStudentWithSecondaryApp(email, password);
      const uid = userCredential.uid;

      // 2. Create document in users collection with role: 'student'
      await setDoc(doc(db, 'users', uid), {
        uid,
        email,
        role: 'student',
        displayName: app.fullName,
        createdAt: serverTimestamp()
      });

      // 3. Create document in students collection
      await setDoc(doc(db, 'students', uid), {
        id: uid,
        uid,
        name: app.fullName,
        email,
        phone: app.phone,
        rollNo,
        programId: app.programId,
        admissionDate: new Date().toISOString(),
        isActive: true
      });

      // 4. Update admission_applications status to 'approved'
      await setDoc(doc(db, 'admission_applications', app.id), {
        status: 'approved',
        reviewedAt: serverTimestamp()
      }, { merge: true });

      onSuccess(`Student account created successfully. Credentials sent to ${email}. Roll No: ${rollNo}`);
    } catch (err: any) {
      console.error("Error creating student credentials:", err);
      setErrorMsg(err.message || 'Failed to create student credentials. Email may already be in use.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-100 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full">
              Approval Workflow
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-2">Create Student Credentials</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 font-bold cursor-pointer">✕</button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700 rounded-xl">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Student Email *</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Temporary Password *</label>
            <input type="text" required value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Assigned Roll Number *</label>
            <input type="text" required value={rollNo} onChange={e => setRollNo(e.target.value)} placeholder="e.g. ISS-2026-001" className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none" />
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-1.5">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : 'Approve & Create'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
