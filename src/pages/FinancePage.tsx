import {useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {type ColumnDef} from '@tanstack/react-table';
import {z} from 'zod';
import {DashboardCard} from '../components/DashboardCard';
import {DataTable} from '../components/DataTable';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {
  AlertTriangle,
  Banknote,
  CalendarX2,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Wallet,
} from '../components/Icons';
import {Modal} from '../components/Modal';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import type {Invoice, InvoiceFilterTab, InvoiceStatus} from '../types/business';
import {
  downloadCSV,
  formatBDT,
  formatDisplayDate,
  getTodayISO,
} from '../utils/formatters';
import {
  getInvoiceDetails,
  matchesInvoiceFilter,
  summarizeInvoices,
} from '../utils/invoices';
import {invoiceSchema} from '../utils/validation';

type InvoiceFormValues = z.infer<typeof invoiceSchema>;

const PAYMENT_METHODS = ['bKash', 'Nagad', 'Bank Transfer', 'Cash', 'BEFTN'];
const STATUS_FILTERS: InvoiceFilterTab[] = ['All', 'Overdue', 'Partial', 'Pending', 'Paid'];

export function FinancePage() {
  const {activeBusiness, addInvoice, markInvoicePaid, recordInvoicePayment, deleteInvoice, addToast} =
    useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceFilterTab>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<Invoice | null>(null);
  const [partialAmount, setPartialAmount] = useState('');
  const [partialError, setPartialError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema) as never,
    defaultValues: {
      customer: '',
      phone: '',
      due: getTodayISO(),
      total: 0,
      paymentMethod: 'bKash',
    },
  });

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const customerParam = searchParams.get('customer') ?? '';
      const totalParam = Number(searchParams.get('total') ?? '');
      if (customerParam || (Number.isFinite(totalParam) && totalParam > 0)) {
        reset({
          customer: customerParam,
          phone: '',
          due: getTodayISO(),
          total: Number.isFinite(totalParam) && totalParam > 0 ? Math.round(totalParam) : 0,
          paymentMethod: 'bKash',
        });
      }
      setShowCreateModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      next.delete('customer');
      next.delete('total');
      setSearchParams(next, {replace: true});
    }
  }, [reset, searchParams, setSearchParams]);

  const summary = useMemo(
    () => summarizeInvoices(activeBusiness.invoices),
    [activeBusiness.invoices],
  );

  const filterCounts = useMemo<Record<InvoiceFilterTab, number>>(
    () => ({
      All: summary.totalCount,
      Overdue: summary.overdueCount,
      Partial: summary.partialAnyCount,
      Pending: summary.pendingCount,
      Paid: summary.paidCount,
    }),
    [summary],
  );

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeBusiness.invoices.filter((inv) => {
      if (!matchesInvoiceFilter(inv, statusFilter)) return false;
      if (!q) return true;
      const info = getInvoiceDetails(inv);
      return (
        inv.id.toLowerCase().includes(q) ||
        inv.customer.toLowerCase().includes(q) ||
        (inv.paymentMethod ?? '').toLowerCase().includes(q) ||
        (inv.phone ?? '').toLowerCase().includes(q) ||
        info.displayStatus.toLowerCase().includes(q)
      );
    });
  }, [activeBusiness.invoices, query, statusFilter]);

  const handleCreateInvoice = (values: InvoiceFormValues) => {
    const info = getInvoiceDetails({due: values.due, total: values.total, paid: 0});
    const status: InvoiceStatus = info.dbStatus;
    addInvoice({
      customer: values.customer,
      phone: values.phone || undefined,
      due: values.due,
      total: values.total,
      paymentMethod: values.paymentMethod,
      status,
    });
    reset({
      customer: '',
      phone: '',
      due: getTodayISO(),
      total: 0,
      paymentMethod: 'bKash',
    });
    setShowCreateModal(false);
  };

  const handlePartialPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTarget) return;
    const balance = Math.max(0, paymentTarget.total - paymentTarget.paid);
    const num = Number(partialAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setPartialError('Enter a valid amount greater than 0.');
      return;
    }
    if (num > balance) {
      setPartialError(`Amount cannot exceed the remaining balance of ${formatBDT(balance, activeBusiness.currencySymbol)}.`);
      return;
    }
    recordInvoicePayment(paymentTarget.id, Math.round(num));
    setPaymentTarget(null);
    setPartialAmount('');
    setPartialError('');
  };

  const handleExportCSV = () => {
    downloadCSV(
      `${activeBusiness.id}-invoices-${getTodayISO()}.csv`,
      filteredInvoices.map((inv) => {
        const info = getInvoiceDetails(inv);
        return {
          InvoiceID: inv.id,
          Customer: inv.customer,
          Phone: inv.phone ?? '',
          Issued: inv.issuedAt,
          DueDate: inv.due,
          OverdueDays: info.overdueDays,
          TotalBDT: inv.total,
          PaidBDT: info.paidAmount,
          BalanceBDT: info.balance,
          Status: info.displayStatus,
          PaymentMethod: inv.paymentMethod ?? '',
        };
      }),
    );
    addToast(`Exported ${filteredInvoices.length} invoices to CSV.`, 'info');
  };

  const columns = useMemo<ColumnDef<Invoice, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Invoice ID',
        cell: ({row}) => (
          <div className="flex flex-col">
            <span className="font-semibold text-primary-text tabular-nums">{row.original.id}</span>
            <span className="text-[11px] text-muted-text tabular-nums">
              Issued {formatDisplayDate(row.original.issuedAt)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'customer',
        header: 'Customer',
        cell: ({row}) => (
          <div className="flex flex-col">
            <span className="font-medium text-primary-text">{row.original.customer}</span>
            <span className="text-[11px] text-muted-text">
              {row.original.phone || row.original.paymentMethod || 'Direct B2B'}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'due',
        header: 'Due Date',
        cell: ({row}) => {
          const {overdueDays} = getInvoiceDetails(row.original);
          return (
            <div className="flex flex-col">
              <span className="text-primary-text tabular-nums">
                {formatDisplayDate(row.original.due)}
              </span>
              {overdueDays > 0 && (
                <span className="text-[11px] font-medium text-danger tabular-nums">
                  {overdueDays}d overdue
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'total',
        header: 'Total',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="font-semibold text-primary-text tabular-nums">
            {formatBDT(row.original.total, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        id: 'balance',
        header: 'Balance',
        accessorFn: (inv) => getInvoiceDetails(inv).balance,
        meta: {align: 'right'},
        cell: ({row}) => {
          const {balance, paidAmount, isPartial} = getInvoiceDetails(row.original);
          return (
            <div className="flex flex-col items-end">
              <span
                className={`font-semibold tabular-nums ${
                  balance > 0 ? 'text-primary-text' : 'text-success'
                }`}
              >
                {formatBDT(balance, activeBusiness.currencySymbol)}
              </span>
              {isPartial && (
                <span className="text-[11px] text-muted-text tabular-nums">
                  Paid {formatBDT(paidAmount, activeBusiness.currencySymbol)}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (inv) => getInvoiceDetails(inv).displayStatus,
        cell: ({row}) => {
          const {displayStatus, tone} = getInvoiceDetails(row.original);
          return <StatusBadge label={displayStatus} tone={tone} />;
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        meta: {align: 'right'},
        cell: ({row}) => {
          const inv = row.original;
          const balance = Math.max(0, inv.total - inv.paid);
          return (
            <div className="inline-flex items-center justify-end gap-1.5">
              {balance > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => markInvoicePaid(inv.id)}
                    className="h-7 px-2.5 rounded-md bg-light-blue-surface text-light-on-primary-container hover:bg-brand-blue hover:text-white text-[12px] font-medium transition-colors whitespace-nowrap"
                  >
                    Mark Paid
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentTarget(inv);
                      setPartialAmount(String(Math.round(balance / 2)));
                      setPartialError('');
                    }}
                    className="h-7 px-2.5 rounded-md border border-default-border bg-card-bg hover:bg-secondary-bg text-primary-text text-[12px] font-medium transition-colors whitespace-nowrap"
                  >
                    Pay Part
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label={`Delete ${inv.id}`}
                onClick={() => deleteInvoice(inv.id)}
                className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-text hover:text-danger hover:bg-danger-surface/60 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        },
      },
    ],
    [activeBusiness.currencySymbol, deleteInvoice, markInvoicePaid],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Finance &amp; Invoices
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            Track B2B invoices, overdue balances, and partial payments in BDT for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredInvoices.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-secondary-text" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors shadow-[0_1px_2px_rgba(14,165,233,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Invoice</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <DashboardCard
          title="Total Invoiced"
          value={formatBDT(summary.totalInvoiced, activeBusiness.currencySymbol)}
          subtitle={`${activeBusiness.invoices.length} invoices recorded`}
          icon={<ReceiptText className="w-5 h-5" />}
        />
        <DashboardCard
          title="Collected Amount"
          value={formatBDT(summary.totalCollected, activeBusiness.currencySymbol)}
          subtitle="Verified settlements"
          badgeText="Settled"
          badgeTone="success"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <DashboardCard
          title="Outstanding Balance"
          value={formatBDT(summary.totalOutstanding, activeBusiness.currencySymbol)}
          subtitle={`${summary.openCount} open invoice${summary.openCount === 1 ? '' : 's'}`}
          badgeTone="warning"
          icon={<Clock className="w-5 h-5" />}
        />
        <DashboardCard
          title="Overdue Dues"
          value={formatBDT(summary.overdueAmount, activeBusiness.currencySymbol)}
          subtitle={`${summary.overdueCount} overdue needing follow-up`}
          badgeText={summary.overdueCount > 0 ? `${summary.overdueCount} Due` : 'Clear'}
          badgeTone={summary.overdueCount > 0 ? 'danger' : 'success'}
          icon={<CalendarX2 className="w-5 h-5" />}
        />
      </section>

      {/* Overdue Alert Banner */}
      {summary.overdueCount > 0 && (
        <div className="bg-danger-surface/60 border border-danger/20 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-danger shrink-0" />
            <p className="text-[13px] text-primary-text">
              <span className="font-semibold">{summary.overdueCount} invoices are overdue</span>{' '}
              totaling{' '}
              <span className="font-semibold tabular-nums">
                {formatBDT(summary.overdueAmount, activeBusiness.currencySymbol)}
              </span>
              . Filter overdue accounts to record partial or full payments.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('Overdue')}
            className="text-[13px] font-semibold text-danger hover:underline"
          >
            View overdue only
          </button>
        </div>
      )}

      {/* Table Card */}
      <section className="bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 border-b border-default-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice ID, customer, phone..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-secondary-bg border border-default-border text-[13px] text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              const count = filterCounts[status];
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors tabular-nums ${
                    active
                      ? 'bg-brand-blue text-white'
                      : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
                  }`}
                >
                  {status} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <DataTable
          data={filteredInvoices}
          columns={columns}
          pageSize={7}
          emptyMessage="No invoices match your search or status filter."
        />
      </section>

      {/* Create Invoice Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Invoice"
        description="Issue a BDT invoice and add it to receivables immediately."
      >
        <form onSubmit={handleSubmit(handleCreateInvoice)} className="space-y-4">
          <FormField label="Customer / Company Name" error={errors.customer?.message}>
            <input
              type="text"
              placeholder="e.g., Karim Electronics"
              className={INPUT_CLASS}
              {...register('customer')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Phone Number (Optional)" error={errors.phone?.message}>
              <input
                type="text"
                placeholder="01711-XXXXXX"
                className={INPUT_CLASS}
                {...register('phone')}
              />
            </FormField>

            <FormField label="Due Date" error={errors.due?.message}>
              <input type="date" className={INPUT_CLASS} {...register('due')} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Total Amount (BDT ৳)" error={errors.total?.message}>
              <input
                type="number"
                min={1}
                step="1"
                placeholder="25000"
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('total')}
              />
            </FormField>

            <FormField label="Preferred Payment Method" error={errors.paymentMethod?.message}>
              <select className={INPUT_CLASS} {...register('paymentMethod')}>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold disabled:opacity-60"
            >
              <Banknote className="w-4 h-4" />
              <span>Create Invoice</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Partial Payment Modal */}
      <Modal
        open={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        title={`Record Payment · ${paymentTarget?.id ?? ''}`}
        description={
          paymentTarget
            ? `${paymentTarget.customer} · Remaining balance ${formatBDT(
                Math.max(0, paymentTarget.total - paymentTarget.paid),
                activeBusiness.currencySymbol,
              )}`
            : undefined
        }
        maxWidthClass="max-w-[440px]"
      >
        <form onSubmit={handlePartialPaymentSubmit} className="space-y-4">
          <FormField label="Payment Amount (BDT ৳)" error={partialError || undefined}>
            <input
              type="number"
              min={1}
              step="1"
              value={partialAmount}
              onChange={(e) => {
                setPartialAmount(e.target.value);
                setPartialError('');
              }}
              className={`${INPUT_CLASS} tabular-nums`}
              autoFocus
            />
          </FormField>

          <div className="flex items-center gap-2 text-[12px] text-secondary-text">
            <Wallet className="w-4 h-4 text-brand-blue shrink-0" />
            <span>
              Paying the full remaining balance automatically marks this invoice as Paid.
            </span>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentTarget(null)}
              className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold"
            >
              Save Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
