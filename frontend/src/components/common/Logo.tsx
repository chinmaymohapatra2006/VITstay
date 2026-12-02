import { Building2 } from 'lucide-react';

interface LogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ variant = 'dark', showTagline = false, size = 'md' }: LogoProps) {
  const iconBoxSize =
    size === 'lg' ? 'h-11 w-11 rounded-xl' : size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const titleSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`flex shrink-0 items-center justify-center ${iconBoxSize} ${
          variant === 'light'
            ? 'bg-indigo-500 text-white shadow-sm'
            : 'bg-indigo-700 text-white shadow-sm'
        }`}
      >
        <Building2 className={iconSize} />
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-bold tracking-tight ${titleSize} ${
              variant === 'light' ? 'text-white' : 'text-slate-900'
            }`}
          >
            VIT<span className={variant === 'light' ? 'text-indigo-300' : 'text-indigo-700'}>Stay</span>
          </span>
        </div>
        {showTagline && (
          <p
            className={`text-[11px] font-medium ${
              variant === 'light' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Smart Hostel Management Agent
          </p>
        )}
      </div>
    </div>
  );
}
