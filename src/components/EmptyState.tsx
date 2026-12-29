import type {ReactNode} from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({icon, title, description, action}: EmptyStateProps) {
  return (
    <div className="py-12 px-6 flex flex-col items-center justify-center text-center gap-2.5">
      <div className="w-11 h-11 rounded-full bg-secondary-bg text-secondary-text flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-primary-text">{title}</h3>
      <p className="text-[13px] text-secondary-text max-w-[42ch]">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
