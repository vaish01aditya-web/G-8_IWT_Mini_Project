import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, Coffee } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedStaffRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF5EE] flex flex-col items-center justify-center p-6 text-[#2B1D14]">
        <div className="w-14 h-14 rounded-2xl bg-[#1A4331] text-[#FFBE0B] flex items-center justify-center mb-3 shadow-md">
          <Coffee className="w-7 h-7" />
        </div>
        <div className="flex items-center gap-2 text-sm font-bold text-[#1A4331]">
          <Loader2 className="w-4 h-4 animate-spin text-[#D96B27]" />
          <span>Verifying staff session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/staff/login" replace state={{ from: location }} />;
  }

  return children;
}
