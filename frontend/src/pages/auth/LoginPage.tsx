import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
import {
  PRIMARY_LOGIN_ROLES,
  resolvePostLoginPath,
} from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { AuthLayout } from '../../layouts/AuthLayout';
import { authService } from '../../services/authService';
import { DemoAccountHint, PrimaryLoginRole } from '../../types/auth';

const roleIcons: Record<PrimaryLoginRole, React.ReactNode> = {
  student: <GraduationCap className="h-4 w-4" />,
  warden: <Building2 className="h-4 w-4" />,
  admin: <ShieldCheck className="h-4 w-4" />,
};

export function LoginPage() {
  const { user, isAuthenticated, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedRole, setSelectedRole] = useState<PrimaryLoginRole>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountHint[]>([]);
  const [showDemoHelper, setShowDemoHelper] = useState(true);

  useEffect(() => {
    let active = true;
    authService
      .getDemoAccounts()
      .then((res) => {
        if (active) setDemoAccounts(res.accounts);
      })
      .catch(() => {
        // Ignore if backend is starting up; user can still type credentials
      });
    return () => {
      active = false;
    };
  }, []);

  if (isAuthenticated && user) {
    return <Navigate to={resolvePostLoginPath(user.role, location.state)} replace />;
  }

  const handleSelectRole = (role: PrimaryLoginRole) => {
    setSelectedRole(role);
    setAuthError(null);
  };

  const handleApplyDemo = (account: DemoAccountHint) => {
    setSelectedRole(account.role);
    setIdentifier(account.email);
    setPassword(account.password);
    setFieldErrors({});
    setAuthError(null);
  };

  const validate = (): boolean => {
    const errors: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      errors.identifier = 'Please enter your email address or username.';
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
      const loggedInUser = await login({
        identifier: identifier.trim(),
        password,
        role: selectedRole,
      });
      showToast({
        variant: 'success',
        title: `Welcome back, ${loggedInUser.fullName}`,
        description: `Signed in to VITStay ${selectedRole.toUpperCase()} portal.`,
      });
      navigate(resolvePostLoginPath(loggedInUser.role, location.state), { replace: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.';
      setAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDemo = demoAccounts.find((a) => a.role === selectedRole);

  return (
    <AuthLayout>
      <Card padding="lg" className="shadow-card-hover border-slate-200/90">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Sign in to VITStay</h2>
          <p className="mt-1 text-sm text-slate-500">
            Select your portal role and enter your campus credentials.
          </p>
        </div>

        {/* Three Primary Role Selector */}
        <div className="mb-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
            Portal Role
          </label>
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1" role="tablist">
            {PRIMARY_LOGIN_ROLES.map((item) => {
              const active = selectedRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectRole(item.role)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {roleIcons[item.role]}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {PRIMARY_LOGIN_ROLES.find((r) => r.role === selectedRole)?.description}
          </p>
        </div>

        {authError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email or Username"
            type="text"
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: undefined }));
            }}
            placeholder={
              selectedRole === 'student'
                ? 'aarav.sharma@vitstay.edu or 23BCE1042'
                : selectedRole === 'warden'
                ? 'rajesh.nair@vitstay.edu or warden.mh1'
                : 'vikram.rao@vitstay.edu or admin'
            }
            leftAddon={<Mail className="h-4 w-4" />}
            error={fieldErrors.identifier}
            autoComplete="username"
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
            }}
            placeholder="Enter your password"
            leftAddon={<Lock className="h-4 w-4" />}
            rightAddon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            error={fieldErrors.password}
            autoComplete="current-password"
          />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={submitting}
          >
            Sign In as {PRIMARY_LOGIN_ROLES.find((r) => r.role === selectedRole)?.label}
          </Button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
              <span>Hackathon Demo Credentials</span>
            </div>
            <button
              type="button"
              onClick={() => setShowDemoHelper((prev) => !prev)}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              {showDemoHelper ? 'Hide' : 'Show'}
            </button>
          </div>

          {showDemoHelper && (
            <div className="mt-3 space-y-2.5">
              {selectedDemo ? (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {selectedDemo.fullName} ({selectedDemo.label})
                      </p>
                      <p className="text-[11px] text-slate-500">{selectedDemo.scopeSummary}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Sparkles className="h-3 w-3 text-indigo-600" />}
                      onClick={() => handleApplyDemo(selectedDemo)}
                    >
                      Use Demo
                    </Button>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-slate-600 font-mono bg-white/80 rounded-lg px-2.5 py-1.5 border border-indigo-100/80">
                    <div>
                      ID: <span className="text-slate-900">{selectedDemo.email}</span> (or{' '}
                      <span className="text-slate-900">{selectedDemo.username}</span>)
                    </div>
                    <div>
                      Pass: <span className="text-slate-900">{selectedDemo.password}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">Default Demo Password: Password123!</p>
                  <p>Student: aarav.sharma@vitstay.edu (23BCE1042)</p>
                  <p>Warden: rajesh.nair@vitstay.edu (warden.mh1)</p>
                  <p>Admin: vikram.rao@vitstay.edu (admin)</p>
                </div>
              )}

              {demoAccounts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.role}
                      type="button"
                      onClick={() => handleApplyDemo(acc)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        selectedRole === acc.role
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Fill {acc.role}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Maintenance &amp; Operations Staff?</span>
            <Link
              to="/staff/login"
              className="font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              Staff Portal Sign In →
            </Link>
          </div>
        </div>
      </Card>
    </AuthLayout>
  );
}
