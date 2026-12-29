import type {ReactNode} from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({label, error, hint, className = '', children}: FormFieldProps) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-[13px] font-medium text-primary-text">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="text-[12px] font-medium text-danger">
          {error}
        </span>
      ) : hint ? (
        <span className="text-[12px] text-muted-text">{hint}</span>
      ) : null}
    </label>
  );
}

export const INPUT_CLASS =
  'h-10 px-3 rounded-lg bg-card-bg border border-default-border text-[14px] text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none transition-colors w-full';
