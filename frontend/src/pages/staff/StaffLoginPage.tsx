import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Input } from '../../components/ui';
import { resolvePostLoginPath } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { StaffDemoAccountHint } from '../../types/auth';

export function StaffLoginPage() {
  const { user, isAuthenticated, loginStaff } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<StaffDemoAccountHint[]>([]);

  useEffect(() => {
    let active = true;
    authService
      .getStaffDemoAccounts()
      .then((res) => {
        if (active) setDemoAccounts(res.accounts);
      })
      .catch(() => {
        // Ignore if backend is unavailable at load
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated && user) {
    return <Navigate to={resolvePostLoginPath(user.role, location.state)} replace />;
  }

  const handleApplyDemo = (acc: StaffDemoAccountHint) => {
    setIdentifier(acc.email);
    setPassword(acc.password);
    setFieldErrors({});
    setAuthError(null);
  };

  const validate = (): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      errors.identifier = 'Please enter your staff email or staff ID (e.g., STF-101).';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (password.length < 4) {
      errors.password = 'Password must be at least 4 characters.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const loggedInUser = await loginStaff({
        identifier: identifier.trim(),
        password,
      });
      showToast({
        variant: 'success',
        title: `Welcome, ${loggedInUser.fullName}`,
        description: 'Signed in to VITStay Operations & Maintenance Portal.',
      });
      navigate(resolvePostLoginPath(loggedInUser.role, location.state), { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to authenticate staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <Card padding="lg" className="shadow-lg border-slate-200/80">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <Badge variant="emerald" dot>
              Operations &amp; Maintenance
            </Badge>
            <h2 className="mt-2 text-xl font-bold text-slate-900">Staff Portal Sign In</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in with your assigned VITStay technician credentials to manage work orders.
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Wrench className="h-5 w-5" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {authError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <Input
            label="Staff Email or Staff ID"
            placeholder="e.g., murugan.s@vitstay.edu or STF-101"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              setFieldErrors((p) => ({ ...p, identifier: undefined }));
            }}
            error={fieldErrors.identifier}
            leftAddon={<Mail className="h-4 w-4" />}
            autoComplete="username"
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((p) => ({ ...p, password: undefined }));
            }}
            error={fieldErrors.password}
            leftAddon={<Lock className="h-4 w-4" />}
            rightAddon={
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            autoComplete="current-password"
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitting}
            className="w-full bg-emerald-700 hover:bg-emerald-800 border-emerald-700"
          >
            Sign In to Staff Portal
          </Button>
        </form>

        {demoAccounts.length > 0 && (
          <div className="mt-5 border-t border-slate-200 pt-4 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Demo Technician Accounts
            </p>
            <div className="space-y-2">
              {demoAccounts.map((acc) => (
                <div
                  key={acc.staffCode}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {acc.fullName} ({acc.staffCode}) • {acc.specialty}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {acc.email} • {acc.scopeSummary}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleApplyDemo(acc)}
                  >
                    Use
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Student / Warden / Admin Login
          </Link>
        </div>
      </Card>
    </AuthLayout>
  );
}
