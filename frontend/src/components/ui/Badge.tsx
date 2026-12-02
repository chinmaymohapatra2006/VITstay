import React from 'react';
import { formatStatusLabel } from '../../utils/formatters';

export type BadgeVariant =
  | 'default'
  | 'indigo'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'slate';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

const variantMap: Record<BadgeVariant, string> = {
  default: 'bg-slate-100 text-slate-700 border-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

const dotMap: Record<BadgeVariant, string> = {
  default: 'bg-slate-500',
  indigo: 'bg-indigo-600',
  sky: 'bg-sky-600',
  emerald: 'bg-emerald-600',
  amber: 'bg-amber-500',
  rose: 'bg-rose-600',
  slate: 'bg-slate-500',
};

export function Badge({
  children,
  variant = 'default',
  dot = false,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantMap[variant]} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dotMap[variant]}`} />}
      {children}
    </span>
  );
}

const statusToVariant: Record<string, BadgeVariant> = {
  approved: 'emerald',
  resolved: 'emerald',
  paid: 'emerald',
  active: 'emerald',
  operational: 'emerald',
  available: 'emerald',
  published: 'emerald',
  checked_in: 'sky',
  in_progress: 'sky',
  partial: 'sky',
  assigned: 'indigo',
  acknowledged: 'indigo',
  under_review: 'indigo',
  resolution_submitted: 'sky',
  occupied: 'indigo',
  important: 'amber',
  pending: 'amber',
  submitted: 'amber',
  on_hold: 'amber',
  medium: 'amber',
  open: 'amber',
  on_leave: 'amber',
  maintenance: 'amber',
  draft: 'amber',
  urgent: 'rose',
  high: 'rose',
  rejected: 'rose',
  cancelled: 'slate',
  checked_out: 'slate',
  expired: 'slate',
  inactive: 'slate',
  closed: 'slate',
  normal: 'slate',
  low: 'slate',
};

export function StatusBadge({ status }: { status: string }) {
  const variant = statusToVariant[status.toLowerCase()] ?? 'default';
  return (
    <Badge variant={variant} dot>
      {formatStatusLabel(status)}
    </Badge>
  );
}
