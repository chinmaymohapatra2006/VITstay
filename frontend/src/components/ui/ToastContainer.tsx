import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { ToastVariant } from '../../context/ToastContext';
import { useToast } from '../../hooks/useToast';

const variantStyles: Record<ToastVariant, { wrapper: string; icon: JSX.Element }> = {
  success: {
    wrapper: 'border-emerald-200 bg-white text-slate-900',
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
  },
  error: {
    wrapper: 'border-rose-200 bg-white text-slate-900',
    icon: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
  },
  warning: {
    wrapper: 'border-amber-200 bg-white text-slate-900',
    icon: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />,
  },
  info: {
    wrapper: 'border-indigo-200 bg-white text-slate-900',
    icon: <Info className="h-5 w-5 text-indigo-600 shrink-0" />,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      {toasts.map((toast) => {
        const style = variantStyles[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${style.wrapper}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-500">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
