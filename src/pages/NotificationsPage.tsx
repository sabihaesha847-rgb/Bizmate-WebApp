import {useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {EmptyState} from '../components/EmptyState';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Clock,
} from '../components/Icons';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import type {NotificationItem} from '../types/business';

export function NotificationsPage() {
  const {activeBusiness, unreadCount, markNotificationRead, markAllNotificationsRead} =
    useWorkspace();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const items = useMemo(
    () =>
      tab === 'unread'
        ? activeBusiness.notifications.filter((n) => !n.read)
        : activeBusiness.notifications,
    [activeBusiness.notifications, tab],
  );

  const renderSeverityIcon = (severity: NotificationItem['severity']) => {
    switch (severity) {
      case 'danger':
        return (
          <div className="w-9 h-9 rounded-lg bg-danger-surface text-on-danger-surface flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        );
      case 'warning':
        return (
          <div className="w-9 h-9 rounded-lg bg-warning-surface text-on-warning-surface flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        );
      case 'success':
        return (
          <div className="w-9 h-9 rounded-lg bg-success-surface text-on-success-surface flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        );
      default:
        return (
          <div className="w-9 h-9 rounded-lg bg-info-surface text-on-info-surface flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Notification Center
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            Stay ahead of overdue payments, low-stock alerts, urgent complaints, and sales reminders.
          </p>
        </div>

        <button
          type="button"
          disabled={unreadCount === 0}
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors disabled:opacity-50"
        >
          <Check className="w-4 h-4 text-brand-blue" />
          <span>Mark all read</span>
        </button>
      </div>

      <section className="bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-default-border flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`h-8 px-3 rounded-lg text-[13px] font-semibold transition-colors ${
              tab === 'all'
                ? 'bg-brand-blue text-white'
                : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
            }`}
          >
            All ({activeBusiness.notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('unread')}
            className={`h-8 px-3 rounded-lg text-[13px] font-semibold transition-colors ${
              tab === 'unread'
                ? 'bg-brand-blue text-white'
                : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-5 h-5" />}
            title={tab === 'unread' ? 'All caught up' : 'No notifications yet'}
            description={
              tab === 'unread'
                ? 'You have reviewed every alert across finance, inventory, sales, and support.'
                : 'Operational updates and alerts will appear here as activity happens.'
            }
          />
        ) : (
          <ul className="divide-y divide-default-border">
            {items.map((item) => (
              <li
                key={item.id}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  item.read ? 'bg-card-bg' : 'bg-light-blue-surface/40'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {renderSeverityIcon(item.severity)}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[14px] font-semibold text-primary-text">
                        {item.title}
                      </h2>
                      {!item.read && <StatusBadge label="Unread" tone="info" />}
                    </div>
                    <p className="text-[13px] text-secondary-text mt-0.5">{item.description}</p>
                    <p className="text-[11px] text-muted-text mt-1">{item.time}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className="h-8 px-3 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[12px] font-medium text-primary-text transition-colors"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.read) markNotificationRead(item.id);
                      navigate(`/${item.target}`);
                    }}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-light-blue-surface text-light-on-primary-container hover:bg-brand-blue hover:text-white text-[12px] font-semibold transition-colors"
                  >
                    <span className="capitalize">Open {item.target}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
