import React from 'react';
import { Card } from './Card';

export type StatTone = 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'slate';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  tone?: StatTone;
  trend?: string;
  onClick?: () => void;
}

const toneClasses: Record<StatTone, string> = {
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  sky: 'bg-sky-50 text-sky-700 border-sky-100',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  rose: 'bg-rose-50 text-rose-700 border-rose-100',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  tone = 'indigo',
  trend,
  onClick,
}: StatCardProps) {
  return (
    <Card
      hoverable={Boolean(onClick)}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : ''}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
          {trend && (
            <p className="mt-1.5 text-xs font-medium text-indigo-600">{trend}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${toneClasses[tone]}`}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
