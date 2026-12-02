import { ArrowLeft, Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../../components/common/Logo';
import { Button, Card } from '../../components/ui';
import { getDashboardPathByRole } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';

export function NotFoundPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const targetPath = user ? getDashboardPathByRole(user.role) : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8">
        <Logo size="lg" />
      </div>
      <Card padding="lg" className="w-full max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 border border-indigo-100">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-indigo-600">
          404 • Page Not Found
        </p>
        <h1 className="mt-1.5 text-xl font-bold text-slate-900">Route does not exist</h1>
        <p className="mt-2 text-sm text-slate-600">
          The VITStay page you requested could not be found or has moved.
        </p>
        <div className="mt-6">
          <Button
            variant="primary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(targetPath, { replace: true })}
          >
            {user ? 'Back to Dashboard' : 'Back to Login'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
