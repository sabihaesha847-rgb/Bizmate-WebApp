import {useMemo, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {
  ArrowRight,
  Calculator,
  Check,
  Headset,
  Menu,
  Package,
  ReceiptText,
  TrendingUp,
  X,
} from '../components/Icons';
import {BrandLogo} from '../components/BrandLogo';
import {RevenueAreaChart} from '../components/Charts';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {ProductThumbnail} from '../components/ProductThumbnail';
import {useWorkspace} from '../hooks/useWorkspace';
import {formatBDT, TODAY_ISO} from '../utils/formatters';
import {walkthroughSchema} from '../utils/validation';

type PreviewTab = 'overview' | 'finance' | 'inventory' | 'pricing' | 'support';
type WalkthroughForm = z.infer<typeof walkthroughSchema>;

const HERO_IMAGE = '/src/assets/images/bizmate_hero_retail_1798046611064.jpg';
const INVENTORY_IMAGE = '/src/assets/images/bizmate_inventory_ops_1798046610635.jpg';
const SUPPORT_IMAGE = '/src/assets/images/bizmate_customer_support_1798046611588.jpg';

export function LandingPage() {
  const navigate = useNavigate();
  const {activeBusiness, addToast} = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('overview');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors},
  } = useForm<WalkthroughForm>({
    resolver: zodResolver(walkthroughSchema),
  });

  const stats = useMemo(() => {
    const overdue = activeBusiness.invoices.filter((i) => i.status === 'Overdue');
    const overdueAmt = overdue.reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);
    const lowStock = activeBusiness.products.filter((p) => p.qty <= p.min);
    const openTickets = activeBusiness.complaints.filter((c) => c.status !== 'Resolved');
    const onTimeRate = Math.round(
      (activeBusiness.baseMonthlyCollected /
        Math.max(1, activeBusiness.baseMonthlyCollected + overdueAmt)) *
        100,
    );
    return {
      overdueCount: overdue.length,
      overdueAmt,
      lowStockCount: lowStock.length,
      openTicketsCount: openTickets.length,
      dueLeadsCount: activeBusiness.leads.filter(
        (l) => l.stage !== 'Converted' && l.followup <= TODAY_ISO,
      ).length,
      onTimeRate,
    };
  }, [activeBusiness]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const onSubmitWalkthrough = (data: WalkthroughForm) => {
    setSubmittedEmail(data.email);
    addToast('Walkthrough request received.');
    reset();
  };

  const plans = [
    {
      name: 'Starter',
      audience: 'For single shops',
      monthly: 1490,
      annual: 1190,
      highlight: false,
      cta: 'Get Started',
      limits: [
        '1 business workspace',
        'Up to 100 active SKUs',
        '250 invoices per month',
        'Pricing & break-even calculator',
        'Standard ticket tracking',
      ],
    },
    {
      name: 'Growth',
      audience: 'For multi-branch retail',
      monthly: 3290,
      annual: 2650,
      highlight: true,
      cta: 'Open Live Workspace',
      limits: [
        'Up to 3 business workspaces',
        'Unlimited catalog SKUs',
        'Partial bKash / bank payments',
        'Low-stock reorder warnings',
        'Automated complaint review & reply drafts',
      ],
    },
    {
      name: 'Wholesale',
      audience: 'For regional distributors',
      monthly: 6490,
      annual: 5190,
      highlight: false,
      cta: 'Request Walkthrough',
      limits: [
        'Unlimited workspaces & branches',
        'Bulk CSV exports & reporting',
        'Dedicated B2B lead pipeline',
        'Priority support escalation alerts',
        'Cloud-ready multi-branch data sync',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-main-bg text-primary-text flex flex-col">
      {/* Top Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-16 bg-card-bg/95 backdrop-blur-sm border-b border-default-border">
        <div className="max-w-[1200px] mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-[20px] font-bold tracking-tight text-primary-text whitespace-nowrap shrink-0"
          >
            <BrandLogo size="sm" />
            <span>BizMate</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[14px] font-medium text-secondary-text"
          >
            <button type="button" onClick={() => scrollTo('features')} className="hover:text-primary-text whitespace-nowrap shrink-0">
              Features
            </button>
            <button type="button" onClick={() => scrollTo('modules')} className="hover:text-primary-text whitespace-nowrap shrink-0">
              Modules
            </button>
            <button type="button" onClick={() => scrollTo('pricing')} className="hover:text-primary-text whitespace-nowrap shrink-0">
              Pricing
            </button>
            <Link to="/login" className="hover:text-primary-text whitespace-nowrap shrink-0">
              Sign in
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="hidden sm:inline-flex items-center justify-center h-9 px-4 rounded-lg bg-light-primary text-white hover:bg-secondary-blue transition-colors text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              Open Dashboard
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-default-border text-secondary-text"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-card-bg border-b border-default-border px-5 py-4 flex flex-col gap-3">
            <button type="button" onClick={() => scrollTo('features')} className="text-left text-[15px] font-medium py-1">
              Features
            </button>
            <button type="button" onClick={() => scrollTo('modules')} className="text-left text-[15px] font-medium py-1">
              Modules
            </button>
            <button type="button" onClick={() => scrollTo('pricing')} className="text-left text-[15px] font-medium py-1">
              Pricing
            </button>
            <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="text-[15px] font-medium py-1">
              Sign in
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/dashboard');
              }}
              className="mt-1 h-11 rounded-lg bg-light-primary text-white text-[14px] font-semibold"
            >
              Open Dashboard
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-12 pb-10 lg:pt-16 lg:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center gap-6">
              <p className="text-[13px] font-medium text-light-on-primary-container">
                Operations software for retail and wholesale teams in Bangladesh
              </p>

              <h1
                className="font-bold tracking-tight text-primary-text leading-[1.12] text-balance"
                style={{fontSize: 'clamp(2.25rem, 4.2vw, 3.5rem)'}}
              >
                Run invoices, stock, and support from one clear desk.
              </h1>

              <p className="text-[16px] leading-[1.65] text-secondary-text max-w-[54ch]">
                BizMate replaces scattered spreadsheets with one dependable workspace for tracking BDT cash flow, monitoring low-stock SKUs, calculating true break-even prices, and resolving buyer complaints quickly.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg bg-light-primary text-white hover:bg-secondary-blue transition-colors text-[14px] font-semibold whitespace-nowrap"
                >
                  <span>Open Live Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/register"
                  className="text-[14px] font-semibold text-light-on-primary-container hover:underline whitespace-nowrap"
                >
                  Create free account
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl overflow-hidden border border-default-border bg-secondary-bg min-h-[280px] lg:min-h-[380px]">
                {!imgErrors.hero ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Retail operations desk displaying BizMate analytics"
                    referrerPolicy="no-referrer"
                    onError={() => setImgErrors((p) => ({...p, hero: true}))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-light-blue-surface via-secondary-bg to-card-bg">
                    <span className="text-[22px] font-bold text-primary-text">BizMate Workspace</span>
                    <span className="text-[14px] text-secondary-text mt-1">
                      Revenue · Inventory · Leads · Support
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-default-border grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-[28px] font-bold text-primary-text tabular-nums">
                {formatBDT(activeBusiness.baseMonthlyCollected, activeBusiness.currencySymbol)}
              </p>
              <p className="text-[13px] text-secondary-text mt-0.5">
                Collected revenue tracked monthly
              </p>
            </div>
            <div>
              <p className="text-[28px] font-bold text-primary-text tabular-nums">
                {activeBusiness.baseCatalogSkus}
              </p>
              <p className="text-[13px] text-secondary-text mt-0.5">
                Active catalog SKUs monitored
              </p>
            </div>
            <div>
              <p className="text-[28px] font-bold text-primary-text tabular-nums">
                {stats.onTimeRate}%
              </p>
              <p className="text-[13px] text-secondary-text mt-0.5">
                Paid invoice collection ratio
              </p>
            </div>
            <div>
              <p className="text-[28px] font-bold text-primary-text tabular-nums">2.4 hrs</p>
              <p className="text-[13px] text-secondary-text mt-0.5">
                Median first support reply time
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities Bento Grid */}
        <section id="features" className="border-t border-default-border bg-card-bg py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="max-w-[680px] flex flex-col gap-2">
              <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-primary-text text-balance">
                Five connected modules sharing one live ledger.
              </h2>
              <p className="text-[15px] text-secondary-text leading-relaxed">
                When an invoice is marked paid, a SKU is restocked, or a ticket closes, your overview metrics and priority alerts update immediately.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
              <article className="md:col-span-4 rounded-xl border border-default-border bg-main-bg p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-light-on-primary-container">01. Finance &amp; Invoices</span>
                    <ReceiptText className="w-4 h-4 text-secondary-text" />
                  </div>
                  <h3 className="text-[22px] font-semibold text-primary-text">
                    Spot overdue balances before cash flow stalls
                  </h3>
                  <p className="text-[14px] leading-relaxed text-secondary-text max-w-[58ch]">
                    Issue BDT invoices, sort and filter receivables effortlessly, record partial bKash or bank settlements, and export clean CSV reports anytime.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/finance')}
                  className="w-fit inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                >
                  <span>Explore Finance &amp; Invoices</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>

              <article className="md:col-span-2 rounded-xl border border-default-border bg-main-bg p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-light-on-primary-container">02. Pricing &amp; Break-even</span>
                    <Calculator className="w-4 h-4 text-secondary-text" />
                  </div>
                  <h3 className="text-[20px] font-semibold text-primary-text">
                    Price with real margin clarity
                  </h3>
                  <p className="text-[14px] leading-relaxed text-secondary-text">
                    Calculate recommended selling price and break-even quantity on an interactive revenue vs. cost curve.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/pricing')}
                  className="w-fit inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                >
                  <span>Open Calculator</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>

              <article className="md:col-span-2 rounded-xl border border-default-border bg-main-bg p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-light-on-primary-container">03. Inventory</span>
                    <Package className="w-4 h-4 text-secondary-text" />
                  </div>
                  <h3 className="text-[20px] font-semibold text-primary-text">
                    Restock before shelves hit zero
                  </h3>
                  <p className="text-[14px] leading-relaxed text-secondary-text">
                    Automatic reorder suggestions surface SKUs below minimum stock with one-click restock actions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/inventory')}
                  className="w-fit inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                >
                  <span>Manage Inventory</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>

              <article className="md:col-span-2 rounded-xl border border-default-border bg-main-bg p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-light-on-primary-container">04. Sales &amp; Leads</span>
                    <TrendingUp className="w-4 h-4 text-secondary-text" />
                  </div>
                  <h3 className="text-[20px] font-semibold text-primary-text">
                    Never miss a buyer follow-up
                  </h3>
                  <p className="text-[14px] leading-relaxed text-secondary-text">
                    Track B2B leads from Facebook Ads, WhatsApp, and referrals with due-today call reminders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/sales')}
                  className="w-fit inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                >
                  <span>View Pipeline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>

              <article className="md:col-span-2 rounded-xl border border-default-border bg-main-bg p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-semibold text-light-on-primary-container">05. Customer Support</span>
                    <Headset className="w-4 h-4 text-secondary-text" />
                  </div>
                  <h3 className="text-[20px] font-semibold text-primary-text">
                    Resolve complaints faster
                  </h3>
                  <p className="text-[14px] leading-relaxed text-secondary-text">
                    Review customer urgency and issue context automatically, then prepare clear, editable replies in seconds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/support')}
                  className="w-fit inline-flex items-center gap-1.5 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                >
                  <span>Open Support Desk</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            </div>
          </div>
        </section>

        {/* Live Module Preview */}
        <section id="modules" className="py-16 lg:py-20 bg-main-bg">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-[580px] flex flex-col gap-2">
                <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-primary-text">
                  Preview the live workspace.
                </h2>
                <p className="text-[15px] text-secondary-text">
                  Interactive snapshots pulled from {activeBusiness.name}.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-secondary-bg border border-default-border rounded-lg w-fit">
                {(
                  [
                    ['overview', 'Overview'],
                    ['finance', 'Invoices'],
                    ['inventory', 'Inventory'],
                    ['pricing', 'Pricing'],
                    ['support', 'Support'],
                  ] as Array<[PreviewTab, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPreviewTab(key)}
                    className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                      previewTab === key
                        ? 'bg-card-bg text-primary-text shadow-xs'
                        : 'text-secondary-text hover:text-primary-text'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-card-bg border border-default-border rounded-xl p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              {previewTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-5 flex flex-col gap-4">
                    <h3 className="text-[22px] font-semibold text-primary-text">
                      Collected revenue trend (Jul – Dec 2026)
                    </h3>
                    <p className="text-[14px] text-secondary-text leading-relaxed">
                      Monitor monthly cash flow, overdue invoice alerts, and low-stock SKUs from one screen.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard')}
                      className="w-fit inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-light-primary text-white hover:bg-secondary-blue text-[13px] font-semibold"
                    >
                      <span>Open Overview</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="lg:col-span-7">
                    <RevenueAreaChart
                      data={activeBusiness.monthlyRevenue}
                      currencySymbol={activeBusiness.currencySymbol}
                      heightClass="h-[240px]"
                    />
                  </div>
                </div>
              )}

              {previewTab === 'finance' && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-[20px] font-semibold text-primary-text">
                      Recent Invoice Ledger
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate('/finance')}
                      className="inline-flex items-center gap-1 text-[13px] font-semibold text-light-on-primary-container hover:underline"
                    >
                      <span>Open full table</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead className="bg-secondary-bg border-b border-default-border">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold text-secondary-text">Invoice</th>
                          <th className="py-2.5 px-4 font-semibold text-secondary-text">Customer</th>
                          <th className="py-2.5 px-4 font-semibold text-secondary-text text-right">Total</th>
                          <th className="py-2.5 px-4 font-semibold text-secondary-text">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-default-border">
                        {activeBusiness.invoices.slice(0, 4).map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-3 px-4 tabular-nums font-medium">{inv.id}</td>
                            <td className="py-3 px-4">{inv.customer}</td>
                            <td className="py-3 px-4 text-right tabular-nums font-medium">
                              {formatBDT(inv.total, activeBusiness.currencySymbol)}
                            </td>
                            <td className="py-3 px-4 text-secondary-text">{inv.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {previewTab === 'inventory' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <h3 className="text-[22px] font-semibold text-primary-text">
                      Catch low-stock SKUs before orders bounce
                    </h3>
                    <div className="divide-y divide-default-border text-[13px]">
                      {activeBusiness.products.slice(0, 4).map((p) => (
                        <div key={p.sku} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <ProductThumbnail src={p.imageUrl} alt={p.name} size="sm" />
                            <span className="font-medium text-primary-text truncate">{p.name}</span>
                          </div>
                          <span className="tabular-nums text-secondary-text whitespace-nowrap shrink-0">
                            {p.qty} / min {p.min}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/inventory')}
                      className="w-fit inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-light-primary text-white hover:bg-secondary-blue text-[13px] font-semibold"
                    >
                      <span>Open Inventory</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="lg:col-span-6 rounded-xl overflow-hidden border border-default-border aspect-[4/3]">
                    {!imgErrors.inv && (
                      <img
                        src={INVENTORY_IMAGE}
                        alt="Organized electronics stockroom"
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((p) => ({...p, inv: true}))}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              )}

              {previewTab === 'pricing' && (
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="max-w-[520px] flex flex-col gap-3">
                    <h3 className="text-[22px] font-semibold text-primary-text">
                      Model selling price and break-even quantity live
                    </h3>
                    <p className="text-[14px] text-secondary-text leading-relaxed">
                      Validate costs, margins, and unit profit in BDT before launching seasonal discounts or wholesale bundles.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/pricing')}
                      className="w-fit inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-light-primary text-white hover:bg-secondary-blue text-[13px] font-semibold"
                    >
                      <span>Try Calculator</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 shrink-0">
                    <div className="p-4 rounded-lg bg-secondary-bg border border-light-blue-border">
                      <p className="text-[12px] text-secondary-text">Sample price</p>
                      <p className="text-[24px] font-bold text-light-primary tabular-nums mt-1">৳2,071</p>
                    </div>
                    <div className="p-4 rounded-lg bg-secondary-bg border border-default-border">
                      <p className="text-[12px] text-secondary-text">Break-even</p>
                      <p className="text-[24px] font-bold text-primary-text tabular-nums mt-1">73 units</p>
                    </div>
                  </div>
                </div>
              )}

              {previewTab === 'support' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <h3 className="text-[22px] font-semibold text-primary-text">
                      Review complaint urgency and compose clear replies
                    </h3>
                    <p className="text-[14px] text-secondary-text leading-relaxed">
                      Automatic ticket reviews highlight customer mood, urgency, and recommended next steps — helping your team send consistent, professional responses.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/support')}
                      className="w-fit inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-light-primary text-white hover:bg-secondary-blue text-[13px] font-semibold"
                    >
                      <span>Open Support Desk</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="lg:col-span-6 rounded-xl overflow-hidden border border-default-border aspect-[4/3]">
                    {!imgErrors.sup && (
                      <img
                        src={SUPPORT_IMAGE}
                        alt="Operations manager handling support tickets"
                        referrerPolicy="no-referrer"
                        onError={() => setImgErrors((p) => ({...p, sup: true}))}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="border-t border-default-border bg-card-bg py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col gap-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-primary-text">
                  Straightforward pricing in BDT.
                </h2>
                <p className="text-[15px] text-secondary-text mt-1">
                  Start with a full interactive workspace — upgrade anytime as your team grows.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-secondary-bg border border-default-border rounded-lg w-fit">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium ${
                    billingCycle === 'monthly' ? 'bg-card-bg text-primary-text shadow-xs' : 'text-secondary-text'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium whitespace-nowrap ${
                    billingCycle === 'annual' ? 'bg-card-bg text-primary-text shadow-xs' : 'text-secondary-text'
                  }`}
                >
                  Annual (save 20%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {plans.map((plan) => (
                <article
                  key={plan.name}
                  className={`rounded-xl bg-main-bg p-7 flex flex-col justify-between gap-7 border ${
                    plan.highlight ? 'border-brand-blue' : 'border-default-border'
                  }`}
                >
                  <div className="flex flex-col gap-5">
                    <div>
                      <p className="text-[13px] font-medium text-secondary-text">{plan.audience}</p>
                      <h3 className="text-[22px] font-bold text-primary-text mt-1">{plan.name}</h3>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[34px] font-bold text-primary-text tabular-nums">
                        {formatBDT(billingCycle === 'monthly' ? plan.monthly : plan.annual)}
                      </span>
                      <span className="text-[13px] text-secondary-text">/ month</span>
                    </div>
                    <ul className="flex flex-col gap-2.5 text-[14px] text-secondary-text pt-3 border-t border-default-border">
                      {plan.limits.map((lim) => (
                        <li key={lim} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => (plan.name === 'Wholesale' ? scrollTo('contact') : navigate('/dashboard'))}
                    className={`h-11 px-5 rounded-lg text-[14px] font-semibold transition-colors ${
                      plan.highlight
                        ? 'bg-light-primary text-white hover:bg-secondary-blue'
                        : 'bg-card-bg border border-default-border text-primary-text hover:bg-secondary-bg'
                    }`}
                  >
                    {plan.cta}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="border-t border-default-border bg-main-bg py-16 lg:py-20">
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-primary-text">
                Request a walkthrough.
              </h2>
              <p className="text-[15px] text-secondary-text leading-relaxed">
                Share your outlet count or invoicing workflow and we will send a tailored setup checklist.
              </p>
            </div>

            <div className="lg:col-span-7">
              {submittedEmail ? (
                <div className="rounded-xl border border-success-surface bg-success-surface/35 p-6 flex flex-col gap-3">
                  <h3 className="text-[18px] font-semibold text-on-success-surface">
                    Walkthrough request submitted
                  </h3>
                  <p className="text-[14px] text-primary-text">
                    Confirmation details were prepared for {submittedEmail}. You can explore the dashboard right now while you wait.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard')}
                      className="h-10 px-5 rounded-lg bg-light-primary text-white text-[13px] font-semibold"
                    >
                      Open Live Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubmittedEmail(null)}
                      className="h-10 px-4 rounded-lg border border-default-border bg-card-bg text-[13px] font-medium"
                    >
                      Send another message
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit(onSubmitWalkthrough)}
                  noValidate
                  className="rounded-xl border border-default-border bg-card-bg p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  <FormField label="Full Name" error={errors.fullName?.message}>
                    <input type="text" placeholder="Rafiqul Hasan" className={INPUT_CLASS} {...register('fullName')} />
                  </FormField>
                  <FormField label="Business Email" error={errors.email?.message}>
                    <input type="email" placeholder="name@company.com" className={INPUT_CLASS} {...register('email')} />
                  </FormField>
                  <FormField label="Business Name (optional)" className="sm:col-span-2">
                    <input type="text" placeholder="Sylhet Digital Hub" className={INPUT_CLASS} {...register('company')} />
                  </FormField>
                  <FormField label="Message (optional)" className="sm:col-span-2">
                    <textarea
                      rows={3}
                      placeholder="Branches, SKU count, or billing workflow..."
                      className="p-3 rounded-lg bg-card-bg border border-default-border text-[14px] focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none w-full"
                      {...register('message')}
                    />
                  </FormField>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      className="h-11 px-6 rounded-lg bg-light-primary text-white hover:bg-secondary-blue text-[14px] font-semibold"
                    >
                      Request Walkthrough
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-default-border bg-card-bg py-10">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-[13px] text-secondary-text">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <span className="text-[17px] font-bold text-primary-text block leading-tight">BizMate</span>
              <p className="mt-0.5">Business control for retail and wholesale teams.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/login" className="hover:text-primary-text">Sign in</Link>
            <Link to="/register" className="hover:text-primary-text">Register</Link>
            <Link to="/dashboard" className="font-semibold text-light-on-primary-container hover:underline">
              Open Dashboard
            </Link>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 mt-6 pt-6 border-t border-default-border text-[12px] text-muted-text">
          © 2026 BizMate. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
