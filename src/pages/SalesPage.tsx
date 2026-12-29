import {useEffect, useMemo, useState} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {type ColumnDef} from '@tanstack/react-table';
import {z} from 'zod';
import {DashboardCard} from '../components/DashboardCard';
import {DataTable} from '../components/DataTable';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {
  Calendar,
  CheckCircle2,
  Download,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from '../components/Icons';
import {Modal} from '../components/Modal';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import type {Lead, LeadStage} from '../types/business';
import {downloadCSV, formatBDT, formatDisplayDate, TODAY_ISO} from '../utils/formatters';
import {leadSchema} from '../utils/validation';

type LeadFormValues = z.infer<typeof leadSchema>;

const STAGES: LeadStage[] = ['New', 'Interested', 'Negotiation', 'Converted'];
const STAGE_FILTERS: Array<'All' | LeadStage> = ['All', ...STAGES];
const SOURCES = ['Facebook Ads', 'Referral', 'Website Form', 'Walk-in', 'LinkedIn', 'Phone Inquiry'];

export function SalesPage() {
  const navigate = useNavigate();
  const {activeBusiness, addLead, updateLeadStage, deleteLead, addToast} = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setShowAddModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, {replace: true});
    }
  }, [searchParams, setSearchParams]);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema) as never,
    defaultValues: {
      name: '',
      contact: '',
      source: 'Facebook Ads',
      value: 0,
      followup: TODAY_ISO,
      notes: '',
    },
  });

  const stats = useMemo(() => {
    let pipelineValue = 0;
    let convertedValue = 0;
    let convertedCount = 0;
    let dueTodayCount = 0;

    for (const l of activeBusiness.leads) {
      if (l.stage === 'Converted') {
        convertedValue += l.value;
        convertedCount += 1;
      } else {
        pipelineValue += l.value;
        if (l.followup <= TODAY_ISO) dueTodayCount += 1;
      }
    }

    const conversionRate =
      activeBusiness.leads.length > 0
        ? Math.round((convertedCount / activeBusiness.leads.length) * 100)
        : 0;

    return {pipelineValue, convertedValue, convertedCount, dueTodayCount, conversionRate};
  }, [activeBusiness.leads]);

  const followUpsDue = useMemo(
    () => activeBusiness.leads.filter((l) => l.stage !== 'Converted' && l.followup <= TODAY_ISO),
    [activeBusiness.leads],
  );

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeBusiness.leads.filter((l) => {
      if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q) ||
        (l.contact ?? '').toLowerCase().includes(q) ||
        (l.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [activeBusiness.leads, query, stageFilter]);

  const handleAddLead = (values: LeadFormValues) => {
    addLead({
      name: values.name,
      contact: values.contact || undefined,
      source: values.source,
      value: values.value,
      stage: 'New',
      followup: values.followup,
      notes: values.notes || undefined,
    });
    reset({
      name: '',
      contact: '',
      source: 'Facebook Ads',
      value: 0,
      followup: TODAY_ISO,
      notes: '',
    });
    setShowAddModal(false);
  };

  const handleExportCSV = () => {
    downloadCSV(
      `${activeBusiness.id}-leads-${TODAY_ISO}.csv`,
      filteredLeads.map((l) => ({
        Name: l.name,
        Contact: l.contact ?? '',
        Source: l.source,
        ValueBDT: l.value,
        Stage: l.stage,
        FollowUpDate: l.followup,
        Notes: l.notes ?? '',
      })),
    );
    addToast(`Exported ${filteredLeads.length} leads to CSV.`, 'info');
  };

  const columns = useMemo<ColumnDef<Lead, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Lead / Business',
        cell: ({row}) => (
          <div className="flex flex-col">
            <span className="font-medium text-primary-text">{row.original.name}</span>
            <span className="text-[11px] text-muted-text">
              {row.original.contact || row.original.notes || 'Direct inquiry'}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'source',
        header: 'Source',
        cell: ({row}) => <span className="text-secondary-text">{row.original.source}</span>,
      },
      {
        accessorKey: 'value',
        header: 'Deal Value',
        meta: {align: 'right'},
        cell: ({row}) => (
          <span className="font-semibold text-primary-text tabular-nums">
            {formatBDT(row.original.value, activeBusiness.currencySymbol)}
          </span>
        ),
      },
      {
        accessorKey: 'followup',
        header: 'Follow-Up',
        cell: ({row}) => {
          const isDue =
            row.original.stage !== 'Converted' && row.original.followup <= TODAY_ISO;
          return (
            <div className="flex items-center gap-2">
              <span className="text-primary-text tabular-nums">
                {formatDisplayDate(row.original.followup)}
              </span>
              {isDue && <StatusBadge label="Due" tone="warning" />}
            </div>
          );
        },
      },
      {
        accessorKey: 'stage',
        header: 'Stage',
        cell: ({row}) => (
          <select
            aria-label={`Stage for ${row.original.name}`}
            value={row.original.stage}
            onChange={(e) => updateLeadStage(row.original.id, e.target.value as LeadStage)}
            className="h-8 px-2.5 rounded-lg border border-default-border bg-card-bg text-[12px] font-semibold text-primary-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
          >
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        meta: {align: 'right'},
        cell: ({row}) => (
          <div className="inline-flex items-center justify-end gap-1.5">
            {row.original.stage !== 'Converted' ? (
              <button
                type="button"
                onClick={() => updateLeadStage(row.original.id, 'Converted')}
                className="h-7 px-2.5 rounded-md bg-success-surface text-on-success-surface hover:bg-success hover:text-white text-[12px] font-medium transition-colors whitespace-nowrap"
              >
                Mark Converted
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/finance?new=1&customer=${encodeURIComponent(row.original.name)}&total=${Math.round(
                      row.original.value,
                    )}`,
                  )
                }
                className="h-7 px-2.5 rounded-md bg-light-blue-surface text-light-on-primary-container hover:bg-brand-blue hover:text-white text-[12px] font-medium transition-colors whitespace-nowrap"
              >
                Create Invoice
              </button>
            )}
            <button
              type="button"
              aria-label={`Delete ${row.original.name}`}
              onClick={() => deleteLead(row.original.id)}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-text hover:text-danger hover:bg-danger-surface/60 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ],
    [activeBusiness.currencySymbol, deleteLead, navigate, updateLeadStage],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Sales &amp; Lead Pipeline
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            Track B2B prospects, follow-up deadlines, and conversion value for {activeBusiness.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-secondary-text" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors shadow-[0_1px_2px_rgba(14,165,233,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <DashboardCard
          title="Open Pipeline"
          value={formatBDT(stats.pipelineValue, activeBusiness.currencySymbol)}
          subtitle={`${activeBusiness.leads.length - stats.convertedCount} active opportunities`}
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <DashboardCard
          title="Converted Deals"
          value={formatBDT(stats.convertedValue, activeBusiness.currencySymbol)}
          subtitle={`${stats.convertedCount} won accounts`}
          badgeText="Closed"
          badgeTone="success"
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
        <DashboardCard
          title="Conversion Rate"
          value={`${stats.conversionRate}%`}
          subtitle={`Out of ${activeBusiness.leads.length} total leads`}
          badgeTone="info"
          icon={<Users className="w-5 h-5" />}
        />
        <DashboardCard
          title="Follow-Ups Due"
          value={stats.dueTodayCount}
          subtitle="Due today or overdue"
          badgeText={stats.dueTodayCount > 0 ? 'Action' : 'Clear'}
          badgeTone={stats.dueTodayCount > 0 ? 'warning' : 'success'}
          icon={<Calendar className="w-5 h-5" />}
        />
      </section>

      {/* Follow-up Reminders */}
      {followUpsDue.length > 0 && (
        <section className="bg-light-blue-surface border border-light-blue-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="w-4 h-4 text-brand-blue-dark" />
            <h2 className="text-[15px] font-semibold text-primary-text">
              Follow-Up Reminders ({followUpsDue.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {followUpsDue.map((lead) => (
              <div
                key={lead.id}
                className="bg-card-bg border border-default-border rounded-lg p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-primary-text truncate">
                    {lead.name}
                  </p>
                  <p className="text-[12px] text-secondary-text tabular-nums">
                    {formatBDT(lead.value, activeBusiness.currencySymbol)} ·{' '}
                    {formatDisplayDate(lead.followup)} · {lead.stage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateLeadStage(lead.id, 'Converted')}
                  className="shrink-0 h-8 px-3 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[12px] font-semibold transition-colors"
                >
                  Convert
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Table */}
      <section className="bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 border-b border-default-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lead name, contact, source..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-secondary-bg border border-default-border text-[13px] text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STAGE_FILTERS.map((stage) => {
              const active = stageFilter === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-brand-blue text-white'
                      : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
                  }`}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        </div>

        <DataTable
          data={filteredLeads}
          columns={columns}
          pageSize={7}
          emptyMessage="No leads match your search or stage filter."
        />
      </section>

      {/* Add Lead Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add New Sales Lead"
        description="Log a prospective customer or wholesale buyer into your pipeline."
      >
        <form onSubmit={handleSubmit(handleAddLead)} className="space-y-4">
          <FormField label="Lead / Business Name" error={errors.name?.message}>
            <input
              type="text"
              placeholder="e.g., Padma Tech Retail"
              className={INPUT_CLASS}
              {...register('name')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Phone / Email (Optional)" error={errors.contact?.message}>
              <input
                type="text"
                placeholder="01819-XXXXXX"
                className={INPUT_CLASS}
                {...register('contact')}
              />
            </FormField>
            <FormField label="Lead Source" error={errors.source?.message}>
              <select className={INPUT_CLASS} {...register('source')}>
                {SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Estimated Deal Value (৳)" error={errors.value?.message}>
              <input
                type="number"
                min={1}
                placeholder="85000"
                className={`${INPUT_CLASS} tabular-nums`}
                {...register('value')}
              />
            </FormField>
            <FormField label="Next Follow-Up Date" error={errors.followup?.message}>
              <input type="date" className={INPUT_CLASS} {...register('followup')} />
            </FormField>
          </div>

          <FormField label="Notes (Optional)" error={errors.notes?.message}>
            <textarea
              rows={2}
              placeholder="Key requirements or preferred products..."
              className={`${INPUT_CLASS} h-auto py-2`}
              {...register('notes')}
            />
          </FormField>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="h-10 px-4 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>Save Lead</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
