import {Link} from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  HelpCircle,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  SupportAgent,
  TrendingUp,
} from '../components/Icons';

const GUIDES = [
  {
    title: 'Business Overview',
    description: 'Review monthly collections in BDT, sales targets, overdue invoices, and low-stock priorities.',
    to: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    title: 'Finance & Invoices',
    description: 'Issue invoices, filter overdue balances, record partial settlements, and export CSV reports.',
    to: '/finance',
    icon: ReceiptText,
  },
  {
    title: 'Inventory Control',
    description: 'Track warehouse SKUs, act on reorder warnings, and restock low items with one click.',
    to: '/inventory',
    icon: Package,
  },
  {
    title: 'Pricing Calculator',
    description: 'Simulate target gross margin, break-even volume, ROI, and compare saved pricing models.',
    to: '/pricing',
    icon: Calculator,
  },
  {
    title: 'Sales Pipeline',
    description: 'Organize B2B leads from New to Converted and track follow-ups due today.',
    to: '/sales',
    icon: TrendingUp,
  },
  {
    title: 'Customer Support',
    description: 'Log customer issues, review urgency summaries, and prepare clear, professional replies.',
    to: '/support',
    icon: SupportAgent,
  },
];

const SHORTCUTS = [
  {keys: 'Ctrl / ⌘ + K', action: 'Focus global search in the top navigation bar'},
  {keys: 'Esc', action: 'Close open modals, menus, or global search results'},
];

export function HelpPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Help &amp; Quick Guides
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            Learn how each BizMate module fits into your daily retail or wholesale workflow.
          </p>
        </div>

        <Link
          to="/settings"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors"
        >
          <Settings className="w-4 h-4 text-secondary-text" />
          <span>Workspace Settings</span>
        </Link>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {GUIDES.map((guide) => {
          const Icon = guide.icon;
          return (
            <Link
              key={guide.to}
              to={guide.to}
              className="group bg-card-bg border border-default-border hover:border-light-blue-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-lg bg-light-blue-surface text-light-on-primary-container flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-primary-text">{guide.title}</h2>
                  <p className="text-[13px] text-secondary-text mt-1 leading-relaxed">
                    {guide.description}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-blue-dark group-hover:translate-x-0.5 transition-transform">
                <span>Open module</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          );
        })}
      </section>

      <section className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="w-5 h-5 text-brand-blue" />
          <h2 className="text-[16px] font-semibold text-primary-text">Keyboard Shortcuts</h2>
        </div>

        <div className="divide-y divide-default-border">
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-secondary-text">{s.action}</span>
              <kbd className="px-2.5 py-1 rounded-md bg-secondary-bg border border-default-border text-[12px] font-semibold text-primary-text font-mono">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
