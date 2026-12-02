import { Loader2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { getDashboardPathByRole } from '../config/roles';
import { useAuth } from '../hooks/useAuth';

export function RoleRedirect() {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getDashboardPathByRole(user.role)} replace />;
}
