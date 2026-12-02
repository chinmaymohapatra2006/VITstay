import { ArrowLeft, CalendarClock, Layers, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { Badge, Button, Card } from '../../components/ui';
import { getDashboardPathByRole } from '../../config/roles';
import { useAuth } from '../../hooks/useAuth';

interface ModulePlaceholderPageProps {
  title: string;
  subtitle: string;
  promptPhase: string;
  plannedCapabilities: string[];
  portalLabel: string;
}

export function ModulePlaceholderPage({
  title,
  subtitle,
  promptPhase,
  plannedCapabilities,
  portalLabel,
}: ModulePlaceholderPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const dashboardPath = user ? getDashboardPathByRole(user.role) : '/login';

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        breadcrumbs={[
          { label: portalLabel, to: dashboardPath },
          { label: title },
        ]}
        actions={
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate(dashboardPath)}
          >
            Back to Dashboard
          </Button>
        }
      />

      <Card padding="lg" className="border-slate-200">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo" dot>
                {promptPhase}
              </Badge>
              <Badge variant="slate">Foundation Ready</Badge>
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              {title} Module — Scheduled for {promptPhase}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              The navigation route, role-based access guard, and backend data foundation for{' '}
              <span className="font-medium text-slate-900">{title}</span> are already wired in Prompt
              1. Full interactive workflows will be activated in {promptPhase}.
            </p>

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                Planned Capabilities
              </p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {plannedCapabilities.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="shrink-0 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 md:w-64 space-y-2.5">
            <div className="flex items-center gap-2 text-indigo-700 font-semibold text-xs">
              <Layers className="h-4 w-4" />
              <span>Architecture Status</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Protected by backend RBAC middleware and scoped API endpoints.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
              <CalendarClock className="h-3.5 w-3.5 text-indigo-500" />
              <span>Ready for sequential rollout</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
