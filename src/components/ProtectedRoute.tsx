import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: ('admin' | 'teacher' | 'student')[] | string[];
  requiredRole?: 'student' | 'teacher' | 'admin'; // backwards-compatibility alias
}

export default function ProtectedRoute({ 
  children, 
  allowedRoles, 
  requiredRole 
}: ProtectedRouteProps) {
  const { currentUser, userData, loading, signOut } = useAuth();

  // Normalize allowed roles
  const effectiveRoles = allowedRoles 
    ? allowedRoles 
    : (requiredRole ? [requiredRole] : ['admin', 'teacher', 'student']);

  // 1. Show spinner while verifying authentication state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <Loader2 className="w-10 h-10 text-amber-400 animate-spin mb-4" />
        <p className="text-slate-300 font-medium tracking-wide">Verifying Access Credentials...</p>
      </div>
    );
  }

  // 2. Unauthenticated users: redirect to /login
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // 3. If role is missing or invalid: log out and redirect to /login
  const userRole = userData?.role;
  if (!userRole || !['admin', 'teacher', 'student'].includes(userRole)) {
    signOut();
    return <Navigate to="/login" replace />;
  }

  // 4. If logged in but role is NOT in allowedRoles, redirect to their authorized dashboard
  if (!effectiveRoles.includes(userRole)) {
    if (userRole === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (userRole === 'teacher') {
      return <Navigate to="/teacher" replace />;
    }
    if (userRole === 'student') {
      return <Navigate to="/student" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  // 5. Authorized: render child components or router Outlet
  return children ? <>{children}</> : <Outlet />;
}
