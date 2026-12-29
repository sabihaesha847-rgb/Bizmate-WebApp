import {AlertTriangle, CheckCircle2, Clock, X} from './Icons';
import type {ToastMessage} from '../types/business';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({toasts, onDismiss}: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-[360px] w-[calc(100vw-2.5rem)] sm:w-auto"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'error'
            ? AlertTriangle
            : toast.variant === 'info'
            ? Clock
            : CheckCircle2;
        const iconColor =
          toast.variant === 'error'
            ? 'text-red-300'
            : toast.variant === 'info'
            ? 'text-sky-blue'
            : 'text-emerald-400';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-primary-text text-white shadow-lg text-[13px] font-medium"
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-muted-text hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
