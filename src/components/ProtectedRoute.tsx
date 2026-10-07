import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: ('admin' | 'teacher' | 'student')[] | string[];
  requiredRole?: 'student' | 'teacher' | 'admin';
}

export default function ProtectedRoute({ 
  children, 
  allowedRoles, 
  requiredRole 
}: ProtectedRouteProps) {
  const { currentUser, userData, loading, signOut } = useAuth();

  const effectiveRoles = allowedRoles 
    ? allowedRoles 
    : (requiredRole ? [requiredRole] : ['admin', 'teacher', 'student']);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white font-['Poppins',sans-serif]">
        <Loader2 className="w-10 h-10 text-amber-400 animate-spin mb-4" />
        <p className="text-slate-300 font-medium tracking-wide">Verifying Access Credentials...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const userRole = userData?.role;
  if (!userRole || !['admin', 'teacher', 'student', 'applicant'].includes(userRole)) {
    signOut();
    return <Navigate to="/login" replace />;
  }

  // Strictly route to authorized portal based on userRole from Firestore users/{uid}
  if (!effectiveRoles.includes(userRole)) {
    if (userRole === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (userRole === 'teacher') {
      return <Navigate to="/teacher" replace />;
    }
    if (userRole === 'applicant') {
      return <Navigate to="/applicant" replace />;
    }
    if (userRole === 'student') {
      return <Navigate to="/student" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
