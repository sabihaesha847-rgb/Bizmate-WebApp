import {useEffect, type ReactNode} from 'react';
import {X} from './Icons';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = 'max-w-[560px]',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-text/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bizmate-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} bg-card-bg border border-default-border rounded-xl shadow-xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-default-border flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="bizmate-modal-title"
              className="text-[18px] font-semibold text-primary-text"
            >
              {title}
            </h2>
            {description && (
              <p className="text-[13px] text-secondary-text mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-secondary-text hover:bg-secondary-bg hover:text-primary-text transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
