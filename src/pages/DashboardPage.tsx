import {useMemo} from 'react';
import {useNavigate} from 'react-router-dom';
import {
  AlertTriangle,
  Banknote,
  Calendar,
  CalendarX2,
  ChevronDown,
  CircleCheck,
  Clock,
  FileText,
  Headset,
  MessageSquareWarning,
  Package,
  PackagePlus,
  PlusCircle,
  ReceiptText,
  UserPlus,
  Users,
  Wallet,
} from '../components/Icons';
import {DashboardCard} from '../components/DashboardCard';
import {Dropdown} from '../components/Dropdown';
import {StatusBadge} from '../components/StatusBadge';
import {PaymentDonutChart, RevenueAreaChart, SalesBarChart} from '../components/Charts';
import {useWorkspace} from '../hooks/useWorkspace';
import {formatBDT, formatLakhs, getTodayISO} from '../utils/formatters';
import {summarizeInvoices} from '../utils/invoices';
import type {ActivityType, DateRangeKey} from '../types/business';

const DATE_RANGE_OPTIONS: Array<{key: DateRangeKey; label: string; revenueScale: number; growth: string}> = [
  {key: '7d', label: 'Last 7 Days', revenueScale: 0.28, growth: '+6.4%'},
  {key: '30d', label: 'Last 30 Days', revenueScale: 1, growth: '+14.2%'},
  {key: '90d', label: 'Last 90 Days', revenueScale: 2.75, growth: '+19.8%'},
  {key: '1y', label: 'Full Year 2026', revenueScale: 9.6, growth: '+26.5%'},
];

const ACTIVITY_META: Record<ActivityType, {bg: string; text: string; icon: typeof FileText}> = {
  invoice: {bg: 'bg-light-blue-surface', text: 'text-light-on-primary-container', icon: FileText},
  payment: {bg: 'bg-success-surface', text: 'text-on-success-surface', icon: CircleCheck},
  inventory: {bg: 'bg-light-blue-surface', text: 'text-light-on-primary-container', icon: PackagePlus},
  lead: {bg: 'bg-light-blue-surface', text: 'text-light-on-primary-container', icon: UserPlus},
  support: {bg: 'bg-warning-surface', text: 'text-on-warning-surface', icon: MessageSquareWarning},
};

export function DashboardPage() {
  const navigate = useNavigate();
  const {state, activeBusiness, dateRange, setDateRange} = useWorkspace();
  const ownerFirstName = state.preferences.ownerName.trim().split(/\s+/)[0] || 'there';

  const rangeMeta =
    DATE_RANGE_OPTIONS.find((opt) => opt.key === dateRange) ?? DATE_RANGE_OPTIONS[1];

  const metrics = useMemo(() => {
    const todayIso = getTodayISO();
    const invoiceSummary = summarizeInvoices(activeBusiness.invoices);

    const inventoryValue =
      activeBusiness.products.reduce((sum, p) => sum + p.qty * p.cost, 0) +
      780000 * (activeBusiness.id === 'dhaka-tech' ? 1 : 0.8);
    const totalUnits = activeBusiness.products.reduce((sum, p) => sum + p.qty, 0);
    const lowStockProducts = activeBusiness.products.filter((p) => p.qty > 0 && p.qty <= p.min);
    const outOfStockProducts = activeBusiness.products.filter((p) => p.qty === 0);

    const activeLeads = activeBusiness.leads.filter((l) => l.stage !== 'Converted');
    const pipelineValue = activeLeads.reduce((sum, l) => sum + l.value, 0);
    const dueLeads = activeLeads.filter((l) => l.followup <= todayIso);

    const openComplaints = activeBusiness.complaints.filter((c) => c.status !== 'Resolved');
    const urgentComplaints = openComplaints.filter((c) => c.priority === 'Urgent');

    const totalRevenue = invoiceSummary.totalCollected;
    const invOutstanding = invoiceSummary.totalOutstanding;
    const overdueInvoices = invoiceSummary.overdueInvoices;
    const overdueAmount = invoiceSummary.overdueAmount;

    const paidCount = invoiceSummary.paidCount;
    const partialOnlyCount = invoiceSummary.partialOnlyCount;
    const partialOnlyAmount = invoiceSummary.partialOnlyAmount;
    const pendingCount = invoiceSummary.pendingCount;
    const pendingAmount = invoiceSummary.pendingAmount;
    const overdueCount = invoiceSummary.overdueCount;
    const openCount = invoiceSummary.openCount;
    const totalInvoiceCount = invoiceSummary.totalCount;

    const catalogTotal = Math.max(
      activeBusiness.products.length,
      activeBusiness.baseCatalogSkus + (activeBusiness.products.length - 10),
    );
    const criticalSkus = outOfStockProducts.length;
    const warningSkus = lowStockProducts.length;
    const healthySkus = Math.max(0, catalogTotal - criticalSkus - warningSkus);

    return {
      totalRevenue,
      invOutstanding,
      overdueInvoices,
      overdueAmount,
      paidCount,
      paidInvoicesTotal: invoiceSummary.paidInvoicesTotal,
      partialOnlyCount,
      partialOnlyAmount,
      pendingCount,
      pendingAmount,
      overdueCount,
      openCount,
      totalInvoiceCount,
      totalIssuedAll: invoiceSummary.totalInvoiced,
      inventoryValue,
      totalUnits,
      lowStockProducts,
      outOfStockProducts,
      catalogTotal,
      healthySkus,
      warningSkus,
      criticalSkus,
      activeLeads,
      pipelineValue,
      dueLeads,
      openComplaints,
      urgentComplaints,
    };
  }, [activeBusiness]);

  const revenueSeries = useMemo(() => {
    const scale =
      rangeMeta.key === '7d' ? 0.28 : rangeMeta.key === '90d' ? 1.15 : rangeMeta.key === '1y' ? 1.32 : 1;
    return activeBusiness.monthlyRevenue.map((pt) => ({
      month: pt.month,
      collected: Math.round(pt.collected * scale),
    }));
  }, [activeBusiness.monthlyRevenue, rangeMeta.key]);

  const salesSeries = useMemo(() => {
    const scale =
      rangeMeta.key === '7d' ? 0.3 : rangeMeta.key === '90d' ? 1.2 : rangeMeta.key === '1y' ? 1.4 : 1;
    return activeBusiness.salesPerformance.map((pt) => ({
      ...pt,
      actual: Math.round(pt.actual * scale),
      target: Math.round(pt.target * scale),
    }));
  }, [activeBusiness.salesPerformance, rangeMeta.key]);

  const peakRevenue = Math.max(...revenueSeries.map((r) => r.collected));

  const donutData = useMemo(() => {
    const sum = Math.max(1, metrics.totalInvoiceCount);
    const paidPct = Math.round((metrics.paidCount / sum) * 100);
    const partialPct = Math.round((metrics.partialOnlyCount / sum) * 100);
    const pendingPct = Math.round((metrics.pendingCount / sum) * 100);
    const overduePct = Math.max(0, 100 - paidPct - partialPct - pendingPct);
    return [
      {
        name: `Paid (${metrics.paidCount})`,
        value: metrics.paidCount,
        pct: paidPct,
        amount: metrics.paidInvoicesTotal,
        color: '#16A34A',
      },
      {
        name: `Partial (${metrics.partialOnlyCount})`,
        value: metrics.partialOnlyCount,
        pct: partialPct,
        amount: metrics.partialOnlyAmount,
        color: '#0284C7',
      },
      {
        name: `Pending (${metrics.pendingCount})`,
        value: metrics.pendingCount,
        pct: pendingPct,
        amount: metrics.pendingAmount,
        color: '#F59E0B',
      },
      {
        name: `Overdue (${metrics.overdueCount})`,
        value: metrics.overdueCount,
        pct: overduePct,
        amount: metrics.overdueAmount,
        color: '#DC2626',
      },
    ];
  }, [metrics]);

  const alerts = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      tag: string;
      detail: string;
      path: string;
      tone: 'danger' | 'warning' | 'info';
      icon: typeof ReceiptText;
    }> = [];

    if (metrics.overdueInvoices.length > 0) {
      const more = metrics.overdueInvoices.length - 1;
      list.push({
        id: 'overdue',
        title: `${metrics.overdueInvoices.length} invoice${metrics.overdueInvoices.length === 1 ? ' is' : 's are'} overdue`,
        tag: 'Overdue',
        detail: `${formatBDT(metrics.overdueAmount, activeBusiness.currencySymbol)} unpaid past due from ${metrics.overdueInvoices[0].customer}${more > 0 ? ` and ${more} other${more === 1 ? '' : 's'}` : ''}.`,
        path: '/finance',
        tone: 'danger',
        icon: ReceiptText,
      });
    }

    const needRestock = metrics.lowStockProducts.length + metrics.outOfStockProducts.length;
    if (needRestock > 0) {
      const first = metrics.outOfStockProducts[0] || metrics.lowStockProducts[0];
      list.push({
        id: 'stock',
        title: `${needRestock} product${needRestock === 1 ? ' needs' : 's need'} restocking`,
        tag: 'Low Stock',
        detail: `${first.name}${needRestock > 1 ? ` and ${needRestock - 1} other SKU${needRestock - 1 === 1 ? '' : 's'}` : ''} fell below minimum stock.`,
        path: '/inventory',
        tone: 'warning',
        icon: Package,
      });
    }

    if (metrics.dueLeads.length > 0) {
      list.push({
        id: 'leads',
        title: `${metrics.dueLeads.length} lead${metrics.dueLeads.length === 1 ? ' requires' : 's require'} follow-up`,
        tag: 'Due Today',
        detail: `Scheduled calls with ${metrics.dueLeads[0].name}${metrics.dueLeads.length > 1 ? ` and ${metrics.dueLeads.length - 1} more` : ''}.`,
        path: '/sales',
        tone: 'info',
        icon: Clock,
      });
    }

    if (metrics.openComplaints.length > 0) {
      list.push({
        id: 'support',
        title: `${metrics.urgentComplaints.length || metrics.openComplaints.length} customer complaint${(metrics.urgentComplaints.length || metrics.openComplaints.length) === 1 ? ' is' : 's are'} unresolved`,
        tag: metrics.urgentComplaints.length > 0 ? 'Urgent' : 'Open',
        detail: `${metrics.openComplaints[0].subject} awaiting review.`,
        path: '/support',
        tone: metrics.urgentComplaints.length > 0 ? 'danger' : 'warning',
        icon: AlertTriangle,
      });
    }
    return list;
  }, [activeBusiness.currencySymbol, metrics]);

  const healthyPct = (metrics.healthySkus / Math.max(1, metrics.catalogTotal)) * 100;
  const lowPct = (metrics.warningSkus / Math.max(1, metrics.catalogTotal)) * 100;
  const outPct = (metrics.criticalSkus / Math.max(1, metrics.catalogTotal)) * 100;

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* Greeting & Controls */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-tight text-primary-text">
            Good morning, {ownerFirstName}
          </h1>
          <p className="text-[14px] text-secondary-text">
            Daily overview for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Dropdown
            menuWidthClass="w-[180px]"
            trigger={(open, toggle) => (
              <button
                type="button"
                aria-expanded={open}
                onClick={toggle}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-card-bg border border-default-border text-[13px] font-medium text-primary-text hover:bg-secondary-bg hover:border-light-blue-border transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-secondary-text" />
                <span>{rangeMeta.label}</span>
                <ChevronDown className="w-4 h-4 text-secondary-text" />
              </button>
            )}
          >
            {(close) =>
              DATE_RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    setDateRange(opt.key);
                    close();
                  }}
                  className={`w-full px-3.5 py-2 text-left text-[13px] transition-colors ${
                    opt.key === dateRange
                      ? 'bg-secondary-bg text-light-on-primary-container font-semibold'
                      : 'text-primary-text hover:bg-secondary-bg'
                  }`}
                >
                  {opt.label}
                </button>
              ))
            }
          </Dropdown>

          <button
            type="button"
            onClick={() => navigate('/finance?new=1')}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-light-primary text-white hover:bg-secondary-blue transition-colors text-[13px] font-semibold whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Invoice</span>
          </button>
        </div>
      </section>

      {/* 6 KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
        <DashboardCard
          title="Total Revenue"
          value={formatBDT(metrics.totalRevenue, activeBusiness.currencySymbol)}
          subtitle={`Collected from ${metrics.totalInvoiceCount} tracked invoices (${metrics.paidCount} paid)`}
          badgeText={rangeMeta.growth}
          badgeTone="success"
          icon={<Banknote className="w-5 h-5" />}
          onClick={() => navigate('/finance')}
        />
        <DashboardCard
          title="Outstanding Payments"
          value={formatBDT(metrics.invOutstanding, activeBusiness.currencySymbol)}
          subtitle={`Includes ${formatBDT(metrics.overdueAmount, activeBusiness.currencySymbol)} overdue`}
          badgeText={`${metrics.openCount} Open`}
          badgeTone="info"
          icon={<Wallet className="w-5 h-5" />}
          onClick={() => navigate('/finance')}
        />
        <DashboardCard
          title="Overdue Invoices"
          value={formatBDT(metrics.overdueAmount, activeBusiness.currencySymbol)}
          subtitle={
            metrics.overdueInvoices.length > 0
              ? `${metrics.overdueInvoices[0].customer}${metrics.overdueInvoices.length > 1 ? ' & others' : ''} past due`
              : 'All invoices are within due date'
          }
          badgeText={`${metrics.overdueCount} Overdue`}
          badgeTone="danger"
          icon={<CalendarX2 className="w-5 h-5" />}
          onClick={() => navigate('/finance')}
        />
        <DashboardCard
          title="Total Inventory Value"
          value={formatBDT(metrics.inventoryValue, activeBusiness.currencySymbol)}
          subtitle={`${metrics.totalUnits.toLocaleString('en-IN')} units across ${metrics.catalogTotal} SKUs`}
          badgeText={`${metrics.warningSkus + metrics.criticalSkus} Low Stock`}
          badgeTone="warning"
          icon={<Package className="w-5 h-5" />}
          onClick={() => navigate('/inventory')}
        />
        <DashboardCard
          title="Active Leads"
          value={metrics.activeLeads.length}
          subtitle={`Pipeline value: ${formatBDT(metrics.pipelineValue, activeBusiness.currencySymbol)}`}
          badgeText={`${metrics.dueLeads.length} Due Today`}
          badgeTone="success"
          icon={<Users className="w-5 h-5" />}
          onClick={() => navigate('/sales')}
        />
        <DashboardCard
          title="Open Complaints"
          value={metrics.openComplaints.length}
          subtitle="Avg. first response time: 2.4 hours"
          badgeText={`${metrics.urgentComplaints.length} Urgent`}
          badgeTone="danger"
          icon={<Headset className="w-5 h-5" />}
          onClick={() => navigate('/support')}
        />
      </section>

      {/* 2x2 Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <article className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-primary-text">Monthly Revenue</h2>
              <p className="text-[13px] text-secondary-text">
                Jul – Dec 2026 collected cash flow ({activeBusiness.currencySymbol})
              </p>
            </div>
            <span className="text-[12px] font-semibold text-light-on-primary-container bg-light-blue-surface px-2.5 py-1 rounded-full tabular-nums whitespace-nowrap">
              Peak: {formatLakhs(peakRevenue, activeBusiness.currencySymbol)}
            </span>
          </div>
          <RevenueAreaChart data={revenueSeries} currencySymbol={activeBusiness.currencySymbol} />
        </article>

        <article className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-primary-text">Sales Performance</h2>
              <p className="text-[13px] text-secondary-text">
                Weekly invoiced vs. target ({activeBusiness.currencySymbol})
              </p>
            </div>
            <div className="flex items-center gap-3 text-[12px] text-secondary-text shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-brand-blue" aria-hidden="true" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-light-blue-border" aria-hidden="true" /> Target
              </span>
            </div>
          </div>
          <SalesBarChart data={salesSeries} currencySymbol={activeBusiness.currencySymbol} />
        </article>

        <article className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-primary-text">Payment Status</h2>
              <p className="text-[13px] text-secondary-text tabular-nums">
                Breakdown of {metrics.totalInvoiceCount} issued invoices ({formatBDT(metrics.totalIssuedAll, activeBusiness.currencySymbol)})
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/finance')}
              className="text-[13px] font-semibold text-light-on-primary-container hover:underline whitespace-nowrap"
            >
              View Invoices
            </button>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
            <PaymentDonutChart data={donutData} totalCount={metrics.totalInvoiceCount} />
            <div className="flex-1 w-full flex flex-col gap-3.5">
              {donutData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3 text-[13px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{backgroundColor: item.color}}
                      aria-hidden="true"
                    />
                    <span className="text-primary-text truncate">{item.name}</span>
                  </div>
                  <span className="font-medium text-primary-text tabular-nums whitespace-nowrap shrink-0">
                    {item.pct}% · {formatBDT(item.amount, activeBusiness.currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-primary-text">
                Inventory Stock Distribution
              </h2>
              <p className="text-[13px] text-secondary-text tabular-nums">
                Health across {metrics.catalogTotal} catalog SKUs
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/inventory')}
              className="text-[13px] font-semibold text-light-on-primary-container hover:underline whitespace-nowrap"
            >
              Manage Stock
            </button>
          </div>
          <div className="flex flex-col gap-5 py-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span>In Stock (Healthy)</span>
                <span className="tabular-nums">{metrics.healthySkus} SKUs ({healthyPct.toFixed(1)}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-secondary-bg overflow-hidden">
                <div className="h-full bg-success rounded-full" style={{width: `${healthyPct}%`}} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span>Low Stock (Below Minimum)</span>
                <span className="tabular-nums">{metrics.warningSkus} SKUs ({lowPct.toFixed(1)}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-secondary-bg overflow-hidden">
                <div
                  className="h-full bg-warning-bar rounded-full"
                  style={{width: `${metrics.warningSkus > 0 ? Math.max(3, lowPct) : 0}%`}}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px] font-medium">
                <span>Out of Stock (Critical)</span>
                <span className="tabular-nums">{metrics.criticalSkus} SKUs ({outPct.toFixed(1)}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-secondary-bg overflow-hidden">
                <div
                  className="h-full bg-danger rounded-full"
                  style={{width: `${metrics.criticalSkus > 0 ? Math.max(2, outPct) : 0}%`}}
                />
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Alerts & Timeline */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <article className="xl:col-span-7 bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-semibold text-primary-text">Needs Your Attention</h2>
              <p className="text-[13px] text-secondary-text">
                Priority actions across finance, stock, sales, and support
              </p>
            </div>
            <StatusBadge label={`${alerts.length} Alerts`} tone={alerts.length > 0 ? 'danger' : 'success'} />
          </div>

          <div className="flex flex-col gap-3">
            {alerts.map((alert) => {
              const Icon = alert.icon;
              const surface =
                alert.tone === 'danger'
                  ? 'bg-danger-surface/35 border-danger-surface'
                  : alert.tone === 'warning'
                  ? 'bg-warning-surface/35 border-warning-surface'
                  : 'bg-secondary-bg border-light-blue-border';
              const iconCls =
                alert.tone === 'danger'
                  ? 'bg-danger-surface text-on-danger-surface'
                  : alert.tone === 'warning'
                  ? 'bg-warning-surface text-on-warning-surface'
                  : 'bg-info-surface text-on-info-surface';

              return (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${surface}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-semibold text-primary-text">{alert.title}</h3>
                        <StatusBadge label={alert.tag} tone={alert.tone} />
                      </div>
                      <p className="text-[13px] text-secondary-text">{alert.detail}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(alert.path)}
                    className="h-9 px-3.5 rounded-lg bg-card-bg border border-light-blue-border text-light-on-primary-container hover:bg-light-primary-container text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors"
                  >
                    View Details
                  </button>
                </div>
              );
            })}
          </div>
        </article>

        <article className="xl:col-span-5 bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-primary-text">Recent Activities</h2>
            <p className="text-[13px] text-secondary-text">Latest updates across your workspace</p>
          </div>
          <ol className="relative flex flex-col gap-5 before:absolute before:left-[15px] before:top-4 before:bottom-4 before:w-px before:bg-default-border">
            {activeBusiness.activities.slice(0, 6).map((act) => {
              const meta = ACTIVITY_META[act.type];
              const Icon = meta.icon;
              return (
                <li key={act.id} className="relative flex items-start gap-3">
                  <div
                    className={`relative z-10 w-8 h-8 rounded-full ring-4 ring-card-bg flex items-center justify-center shrink-0 mt-0.5 ${meta.bg} ${meta.text}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13px] font-semibold text-primary-text truncate">
                        {act.title}
                      </p>
                      <span className="text-[12px] text-secondary-text tabular-nums shrink-0">
                        {act.timestamp}
                      </span>
                    </div>
                    <p className="text-[13px] text-secondary-text mt-0.5">{act.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </article>
      </section>
    </div>
  );
}
