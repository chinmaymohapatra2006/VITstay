import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { Badge, Button, Card } from '../../components/ui';
import { getDashboardPathByRole, getRoleLabel } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';

export function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleGoHome = () => {
    if (user) {
      navigate(getDashboardPathByRole(user.role), { replace: true });
    } else {
      navigate('/login', { replace: true });
    }
  };

  const handleSwitchAccount = async () => {
    const targetLogin = user?.role === 'staff' ? '/staff/login' : '/login';
    await logout();
    navigate(targetLogin, { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8">
        <Logo size="lg" />
      </div>

      <Card padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <h1 className="mt-5 text-xl font-bold text-slate-900">Access Denied (403)</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Your account does not have permission to open this portal or route. VITStay enforces strict
          role-based boundaries between Student, Warden, Staff, and Admin workspaces.
        </p>

        {user && (
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>Signed in as {user.fullName}</span>
            <Badge variant="indigo">{getRoleLabel(user.role)}</Badge>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button
            variant="primary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={handleGoHome}
          >
            {user ? 'Return to My Portal' : 'Go to Login'}
          </Button>
          {user && (
            <Button
              variant="outline"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={handleSwitchAccount}
            >
              Switch Account
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
