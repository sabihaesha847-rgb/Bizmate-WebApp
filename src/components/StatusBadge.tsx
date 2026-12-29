interface StatusBadgeProps {
  label: string;
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}

const TONE_MAP: Record<StatusBadgeProps['tone'], string> = {
  success: 'bg-success-surface text-on-success-surface',
  warning: 'bg-warning-surface text-on-warning-surface',
  danger: 'bg-danger-surface text-on-danger-surface',
  info: 'bg-info-surface text-on-info-surface',
  neutral: 'bg-default-border/70 text-secondary-text',
};

export function StatusBadge({label, tone}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold whitespace-nowrap ${TONE_MAP[tone]}`}
    >
      {label}
    </span>
  );
}
