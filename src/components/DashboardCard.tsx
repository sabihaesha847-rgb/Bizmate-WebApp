import type {ReactNode} from 'react';

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  badgeText?: string;
  badgeTone?: 'success' | 'info' | 'warning' | 'danger';
  icon: ReactNode;
  onClick?: () => void;
}

const BADGE_CLASSES: Record<NonNullable<DashboardCardProps['badgeTone']>, string> = {
  success: 'bg-success-surface text-on-success-surface',
  info: 'bg-info-surface text-on-info-surface',
  warning: 'bg-warning-surface text-on-warning-surface',
  danger: 'bg-danger-surface text-on-danger-surface',
};

export function DashboardCard({
  title,
  value,
  subtitle,
  badgeText,
  badgeTone = 'info',
  icon,
  onClick,
}: DashboardCardProps) {
  return (
    <article
      onClick={onClick}
      className={`h-full bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4 transition-colors ${
        onClick ? 'cursor-pointer hover:border-light-blue-border' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-light-blue-surface text-light-on-primary-container flex items-center justify-center shrink-0">
            {icon}
          </div>
          <h2 className="text-[14px] font-semibold text-secondary-text truncate">{title}</h2>
        </div>
        {badgeText && (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold whitespace-nowrap shrink-0 tabular-nums ${BADGE_CLASSES[badgeTone]}`}
          >
            {badgeText}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text tabular-nums">
          {value}
        </p>
        <p className="text-[13px] text-secondary-text truncate">{subtitle}</p>
      </div>
    </article>
  );
}
