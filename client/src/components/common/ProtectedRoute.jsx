import { Navigate, useLocation } from 'react-router-dom';
import { LoadingState } from './States.jsx';
import { ADMIN_ROLES, useAuth } from '../../context/AuthContext.jsx';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-8">
        <LoadingState message="Verifying session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={requireAdmin ? '/admin/login' : '/login'}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (requireAdmin && !ADMIN_ROLES.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="civic-card space-y-3 p-8">
          <h1 className="text-2xl font-extrabold text-rose-800">403 — Access Denied</h1>
          <p className="text-sm text-slate-600">
            This admin portal is restricted to authorized civic staff and department administrators.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
