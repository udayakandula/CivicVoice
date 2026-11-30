import { Loader2, LogIn, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/common/States.jsx';
import { ADMIN_ROLES, useAuth } from '../context/AuthContext.jsx';

export function LoginPage({ adminMode = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from || (adminMode ? '/admin' : '/dashboard');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      if (adminMode && !ADMIN_ROLES.includes(user.role)) {
        setError('This account is a citizen account and does not have admin portal privileges.');
        return;
      }
      navigate(ADMIN_ROLES.includes(user.role) && adminMode ? '/admin' : from, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="civic-card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
            {adminMode ? <Shield className="h-6 w-6" /> : <LogIn className="h-6 w-6" />}
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            {adminMode ? 'Admin Operations Sign In' : 'Citizen Sign In'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {adminMode
              ? 'Authorized civic staff and department administrators only.'
              : 'Sign in to report issues, receive updates, and track complaints.'}
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorState message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-navy-800">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="civic-input mt-1"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-navy-800">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="civic-input mt-1"
              placeholder="Enter your password"
            />
          </div>

          <button type="submit" disabled={loading} className="civic-btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Signing in…' : 'Sign In'}</span>
          </button>
        </form>

        {/* Clearly labelled local demo credentials helper */}
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
          <p className="font-bold uppercase tracking-wide">Local Demo Seed Accounts</p>
          <p className="mt-1 text-amber-900">
            Demo accounts operate solely on clearly tagged demo data (`isDemo: true`).
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {!adminMode ? (
              <button
                type="button"
                onClick={() => fillDemo('citizen.demo@civicvoice.local', 'CitizenDemo@2026')}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold hover:bg-amber-100"
              >
                Fill Demo Citizen
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fillDemo('admin.demo@civicvoice.local', 'AdminDemo@2026')}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold hover:bg-amber-100"
                >
                  Fill Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('roads.admin@civicvoice.local', 'DeptDemo@2026')}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold hover:bg-amber-100"
                >
                  Fill Dept Admin
                </button>
              </>
            )}
          </div>
        </div>

        {!adminMode && (
          <p className="mt-5 text-center text-sm text-slate-600">
            New to CivicVoice?{' '}
            <Link to="/register" className="font-bold text-civic-teal hover:underline">
              Create a Citizen Account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
