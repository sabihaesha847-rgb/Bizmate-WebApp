import {useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {type ColumnDef} from '@tanstack/react-table';
import {z} from 'zod';
import {DataTable} from '../components/DataTable';
import {EmptyState} from '../components/EmptyState';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  MessageSquareWarning,
  Plus,
  Search,
  ShieldCheck,
  SupportAgent,
} from '../components/Icons';
import {Modal} from '../components/Modal';
import {StatusBadge} from '../components/StatusBadge';
import {useWorkspace} from '../hooks/useWorkspace';
import {analyzeCustomerComplaint, generateSupportReply} from '../services/apiService';
import type {Complaint, ReplyTone, TicketPriority} from '../types/business';
import {formatDisplayDate} from '../utils/formatters';
import {complaintSchema} from '../utils/validation';

type ComplaintFormValues = z.infer<typeof complaintSchema>;

const PRIORITY_FILTERS: Array<'All' | TicketPriority> = ['All', 'Urgent', 'Medium', 'Low'];
const CATEGORIES = ['Billing', 'Delivery', 'Product Quality', 'Warranty', 'General'];
const TONES: ReplyTone[] = ['Empathetic', 'Concise', 'Formal'];

export function SupportPage() {
  const {activeBusiness, addComplaint, resolveComplaint, attachComplaintAnalysis, addToast} =
    useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TicketPriority>('All');
  const [selectedId, setSelectedId] = useState<string | null>(
    () => activeBusiness.complaints[0]?.id ?? null,
  );
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [tone, setTone] = useState<ReplyTone>('Empathetic');
  const [draftReply, setDraftReply] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [copied, setCopied] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  useEffect(() => {
    const newParam = searchParams.get('new');
    const ticketParam = searchParams.get('ticket');
    if (newParam === '1') {
      setShowCreateModal(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, {replace: true});
    } else if (ticketParam) {
      const exists = activeBusiness.complaints.some((c) => c.id === ticketParam);
      if (exists) setSelectedId(ticketParam);
    }
  }, [activeBusiness.complaints, searchParams, setSearchParams]);

  useEffect(() => {
    if (!selectedId && activeBusiness.complaints.length > 0) {
      setSelectedId(activeBusiness.complaints[0].id);
    } else if (
      selectedId &&
      !activeBusiness.complaints.some((c) => c.id === selectedId)
    ) {
      setSelectedId(activeBusiness.complaints[0]?.id ?? null);
    }
  }, [activeBusiness.complaints, selectedId]);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema) as never,
    defaultValues: {
      customer: '',
      subject: '',
      category: 'Delivery',
      priority: 'Medium',
      message: '',
    },
  });

  const filteredComplaints = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeBusiness.complaints.filter((c) => {
      if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.customer.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [activeBusiness.complaints, priorityFilter, query]);

  const selectedTicket = useMemo(
    () => activeBusiness.complaints.find((c) => c.id === selectedId) ?? null,
    [activeBusiness.complaints, selectedId],
  );

  const handleSelectTicket = (ticket: Complaint) => {
    setSelectedId(ticket.id);
    setDraftReply('');
    setReplyError('');
    setAnalysisError('');
    setCopied(false);
  };

  const handleCreateComplaint = (values: ComplaintFormValues) => {
    const newId = addComplaint({
      customer: values.customer,
      subject: values.subject,
      category: values.category,
      priority: values.priority,
      message: values.message,
    });
    setSelectedId(newId);
    setDraftReply('');
    setReplyError('');
    setAnalysisError('');
    reset({
      customer: '',
      subject: '',
      category: 'Delivery',
      priority: 'Medium',
      message: '',
    });
    setShowCreateModal(false);
  };

  const handleAnalyze = async () => {
    if (!selectedTicket) return;
    setIsAnalyzing(true);
    setAnalysisError('');
    try {
      const analysis = await analyzeCustomerComplaint({
        ticket: selectedTicket,
        businessName: activeBusiness.name,
      });
      attachComplaintAnalysis(selectedTicket.id, analysis);
      addToast(`Analyzed ticket ${selectedTicket.id}.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to analyze this complaint right now.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateReply = async () => {
    if (!selectedTicket) return;
    setIsGenerating(true);
    setReplyError('');
    setCopied(false);
    try {
      const reply = await generateSupportReply({
        ticket: selectedTicket,
        tone,
        businessName: activeBusiness.name,
      });
      setDraftReply(reply);
      addToast(`Drafted ${tone.toLowerCase()} reply for ${selectedTicket.id}.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate a reply right now.';
      setReplyError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyReply = async () => {
    if (!draftReply.trim()) return;
    try {
      await navigator.clipboard.writeText(draftReply);
      setCopied(true);
      addToast('Reply copied to clipboard.', 'info');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('Could not copy automatically. Please select and copy the text.', 'error');
    }
  };

  const columns = useMemo<ColumnDef<Complaint, unknown>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'Ticket',
        cell: ({row}) => (
          <div className="flex flex-col">
            <span className="font-semibold text-primary-text tabular-nums">{row.original.id}</span>
            <span className="text-[11px] text-muted-text">
              {formatDisplayDate(row.original.createdAt)}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'subject',
        header: 'Customer & Subject',
        cell: ({row}) => (
          <div className="flex flex-col max-w-[240px]">
            <span className="font-medium text-primary-text truncate">{row.original.subject}</span>
            <span className="text-[12px] text-secondary-text truncate">
              {row.original.customer} · {row.original.category}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({row}) => {
          const p = row.original.priority;
          const tone = p === 'Urgent' ? 'danger' : p === 'Medium' ? 'warning' : 'neutral';
          return <StatusBadge label={p} tone={tone} />;
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({row}) => {
          const s = row.original.status;
          const tone = s === 'Resolved' ? 'success' : s === 'In Progress' ? 'info' : 'warning';
          return <StatusBadge label={s} tone={tone} />;
        },
      },
    ],
    [],
  );

  const openCount = activeBusiness.complaints.filter((c) => c.status !== 'Resolved').length;
  const urgentCount = activeBusiness.complaints.filter(
    (c) => c.priority === 'Urgent' && c.status !== 'Resolved',
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-primary-text">
            Customer Support &amp; Complaints
          </h1>
          <p className="text-[14px] text-secondary-text mt-1">
            {openCount} open tickets · {urgentCount} urgent. Review customer issues and prepare clear, professional responses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors shadow-[0_1px_2px_rgba(14,165,233,0.3)]"
        >
          <Plus className="w-4 h-4" />
          <span>Log Complaint</span>
        </button>
      </div>

      {/* Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Ticket List */}
        <section className="xl:col-span-6 bg-card-bg border border-default-border rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-4 border-b border-default-border flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-text absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ticket ID, customer, subject..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-secondary-bg border border-default-border text-[13px] text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PRIORITY_FILTERS.map((filter) => {
                const active = priorityFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setPriorityFilter(filter)}
                    className={`h-8 px-3 rounded-lg text-[12px] font-semibold transition-colors ${
                      active
                        ? 'bg-brand-blue text-white'
                        : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
                    }`}
                  >
                    {filter}
                  </button>
                );
              })}
            </div>
          </div>

          <DataTable
            data={filteredComplaints}
            columns={columns}
            pageSize={6}
            onRowClick={handleSelectTicket}
            selectedRowPredicate={(row) => row.id === selectedId}
            emptyMessage="No support tickets match your current filters."
          />
        </section>

        {/* Right Detail, Analysis & Reply Panel */}
        <section className="xl:col-span-6 bg-card-bg border border-default-border rounded-xl p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-5">
          {!selectedTicket ? (
            <EmptyState
              icon={<SupportAgent className="w-5 h-5" />}
              title="Select a ticket"
              description="Choose a customer complaint from the table to analyze sentiment, view priority details, and generate a tailored reply."
            />
          ) : (
            <>
              {/* Ticket Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-default-border">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[12px] font-semibold text-brand-blue-dark tabular-nums">
                      {selectedTicket.id}
                    </span>
                    <StatusBadge
                      label={selectedTicket.priority}
                      tone={
                        selectedTicket.priority === 'Urgent'
                          ? 'danger'
                          : selectedTicket.priority === 'Medium'
                          ? 'warning'
                          : 'neutral'
                      }
                    />
                    <StatusBadge
                      label={selectedTicket.status}
                      tone={
                        selectedTicket.status === 'Resolved'
                          ? 'success'
                          : selectedTicket.status === 'In Progress'
                          ? 'info'
                          : 'warning'
                      }
                    />
                  </div>
                  <h2 className="text-[18px] font-semibold text-primary-text">
                    {selectedTicket.subject}
                  </h2>
                  <p className="text-[13px] text-secondary-text mt-0.5">
                    {selectedTicket.customer} · {selectedTicket.category} ·{' '}
                    {formatDisplayDate(selectedTicket.createdAt)}
                  </p>
                </div>

                {selectedTicket.status !== 'Resolved' && (
                  <button
                    type="button"
                    onClick={() => resolveComplaint(selectedTicket.id)}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-success-surface text-on-success-surface hover:bg-success hover:text-white text-[13px] font-semibold transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Mark Resolved</span>
                  </button>
                )}
              </div>

              {/* Customer Message */}
              <div className="rounded-lg bg-secondary-bg border border-default-border p-4">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-secondary-text mb-1.5">
                  <MessageSquareWarning className="w-4 h-4 text-brand-blue" />
                  <span>Customer Message</span>
                </div>
                <p className="text-[14px] leading-relaxed text-primary-text">
                  {selectedTicket.message}
                </p>
              </div>

              {/* Ticket Review & Summary */}
              <div className="rounded-lg border border-default-border bg-secondary-bg/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-brand-blue-dark" />
                    <h3 className="text-[14px] font-semibold text-primary-text">
                      Ticket Review &amp; Summary
                    </h3>
                  </div>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={handleAnalyze}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-card-bg border border-default-border hover:border-brand-blue text-[12px] font-semibold text-primary-text transition-colors disabled:opacity-60"
                  >
                    <FileText className="w-3.5 h-3.5 text-brand-blue-dark" />
                    <span>
                      {isAnalyzing
                        ? 'Reviewing...'
                        : selectedTicket.analysis
                        ? 'Refresh Review'
                        : 'Review Ticket'}
                    </span>
                  </button>
                </div>

                {analysisError && (
                  <div
                    role="alert"
                    className="rounded-lg bg-danger-surface text-on-danger-surface p-3 text-[12px] flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{analysisError}</span>
                  </div>
                )}

                {selectedTicket.analysis ? (
                  <div className="space-y-2.5 text-[13px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        label={`Sentiment: ${selectedTicket.analysis.sentiment}`}
                        tone={
                          selectedTicket.analysis.sentiment === 'Frustrated'
                            ? 'danger'
                            : selectedTicket.analysis.sentiment === 'Concerned'
                            ? 'warning'
                            : selectedTicket.analysis.sentiment === 'Positive'
                            ? 'success'
                            : 'info'
                        }
                      />
                      <StatusBadge
                        label={`Urgency: ${selectedTicket.analysis.urgencyLevel}`}
                        tone={
                          selectedTicket.analysis.urgencyLevel === 'Critical'
                            ? 'danger'
                            : selectedTicket.analysis.urgencyLevel === 'High'
                            ? 'warning'
                            : 'info'
                        }
                      />
                      <StatusBadge
                        label={`Category: ${selectedTicket.analysis.suggestedCategory}`}
                        tone="neutral"
                      />
                    </div>
                    <p className="text-primary-text">
                      <span className="font-semibold">Summary:</span>{' '}
                      {selectedTicket.analysis.summary}
                    </p>
                    <p className="text-primary-text">
                      <span className="font-semibold">Recommended Next Step:</span>{' '}
                      {selectedTicket.analysis.recommendedAction}
                    </p>
                  </div>
                ) : (
                  !analysisError && (
                    <p className="text-[12px] text-secondary-text">
                      Generate a concise summary of customer sentiment, urgency level, category, and recommended next action.
                    </p>
                  )
                )}
              </div>

              {/* Response Composer */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-primary-text">
                    Response Composer
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {TONES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTone(t)}
                        className={`h-7 px-2.5 rounded-md text-[12px] font-semibold transition-colors ${
                          tone === t
                            ? 'bg-brand-blue text-white'
                            : 'bg-secondary-bg text-secondary-text hover:text-primary-text'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {replyError && (
                  <div
                    role="alert"
                    className="rounded-lg bg-danger-surface text-on-danger-surface p-3 text-[12px] flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{replyError}</span>
                  </div>
                )}

                <textarea
                  rows={6}
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  placeholder="Click Draft Response to prepare a reply, or write your own message here..."
                  className="w-full rounded-lg bg-card-bg border border-default-border p-3 text-[13px] leading-relaxed text-primary-text placeholder:text-muted-text focus:border-brand-blue focus:ring-2 focus:ring-light-blue-surface focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={handleGenerateReply}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold transition-colors disabled:opacity-60"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{isGenerating ? 'Drafting...' : 'Draft Response'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!draftReply.trim()}
                    onClick={handleCopyReply}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-default-border bg-card-bg hover:bg-secondary-bg text-[13px] font-medium text-primary-text transition-colors disabled:opacity-50"
                  >
                    {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Reply'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Create Complaint Modal */}
      <Modal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Log Customer Complaint"
        description="Record a support issue to track priority, analyze urgency, and prepare a response."
      >
        <form onSubmit={handleSubmit(handleCreateComplaint)} className="space-y-4">
          <FormField label="Customer Name" error={errors.customer?.message}>
            <input
              type="text"
              placeholder="e.g., Rafiq Hardware"
              className={INPUT_CLASS}
              {...register('customer')}
            />
          </FormField>

          <FormField label="Subject" error={errors.subject?.message}>
            <input
              type="text"
              placeholder="e.g., Delayed courier delivery for INV-2026-084"
              className={INPUT_CLASS}
              {...register('subject')}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Category" error={errors.category?.message}>
              <select className={INPUT_CLASS} {...register('category')}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Priority" error={errors.priority?.message}>
              <select className={INPUT_CLASS} {...register('priority')}>
                <option value="Urgent">Urgent</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </FormField>
          </div>

          <FormField label="Complaint Details" error={errors.message?.message}>
            <textarea
              rows={4}
              placeholder="Describe the customer's issue clearly..."
              className={`${INPUT_CLASS} h-auto py-2.5`}
              {...register('message')}
            />
          </FormField>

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
              className="h-10 px-4 rounded-lg bg-brand-blue hover:bg-brand-blue-dark text-white text-[13px] font-semibold disabled:opacity-60"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
