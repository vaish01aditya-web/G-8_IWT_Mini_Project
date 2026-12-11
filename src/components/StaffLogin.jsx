import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Coffee,
  Lock,
  User,
  LogIn,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Cook', user: 'cook', pass: 'cook123', label: 'Kitchen Staff' },
  { role: 'Receptionist', user: 'reception', pass: 'reception123', label: 'Front Desk' },
  { role: 'Admin', user: 'admin', pass: 'admin123', label: 'Café Manager' },
];

export default function StaffLogin() {
  const { login, isAuthenticated, authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!authLoading && isAuthenticated) {
    const dest = location.state?.from?.pathname || '/staff/dashboard';
    return <Navigate to={dest} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
      const dest = location.state?.from?.pathname || '/staff/dashboard';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A4331] via-[#112D20] to-[#2B1D14] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FAF5EE] rounded-3xl shadow-2xl border-2 border-[#C8963E]/50 overflow-hidden">
        {/* Header */}
        <div className="bg-[#1A4331] text-[#FAF5EE] px-6 py-5 border-b-4 border-[#D96B27] flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FAF5EE] text-[#1A4331] flex items-center justify-center border-2 border-[#C8963E] shrink-0">
            <Coffee className="w-6 h-6 text-[#D96B27]" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold tracking-wide">
              CENTRAL PERK STAFF
            </h1>
            <p className="text-xs text-[#F3E8D8]/80">
              Authorized Kitchen, Reception &amp; Admin Portal
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1A4331] bg-[#ECF7F0] border border-[#1B7A3D]/25 rounded-xl px-3 py-2">
            <ShieldCheck className="w-4 h-4 text-[#1B7A3D] shrink-0" />
            <span>Protected POS &amp; Kitchen Order Queue</span>
          </div>

          <div>
            <label
              htmlFor="staff-username"
              className="block text-xs font-bold uppercase tracking-wider text-[#5C4536] mb-1.5"
            >
              Staff Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#8B6F5C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="staff-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username (e.g., cook)"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#DECBB3] text-sm text-[#2B1D14] focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block text-xs font-bold uppercase tracking-wider text-[#5C4536] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8B6F5C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter staff password"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#DECBB3] text-sm text-[#2B1D14] focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9E3B33] bg-[#9E3B33]/10 border border-[#9E3B33]/25 px-3 py-2.5 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Sign In to Dashboard</span>
              </>
            )}
          </button>

          {/* Quick Demo Credentials */}
          <div className="pt-3 border-t border-[#E6D7C3]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C6250] mb-2">
              Quick Demo Credentials (Click to Fill)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.user}
                  type="button"
                  onClick={() => {
                    setUsername(acc.user);
                    setPassword(acc.pass);
                    setError('');
                  }}
                  className="p-2 rounded-xl bg-white border border-[#DECBB3] hover:border-[#D96B27] text-left transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-[#1A4331]">
                    {acc.role}
                  </div>
                  <div className="text-[10px] font-mono text-[#6E5340]">
                    {acc.user} / {acc.pass}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-1 text-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E5340] hover:text-[#1A4331]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Welcome Page</span>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
