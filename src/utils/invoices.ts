import type {
  Invoice,
  InvoiceDisplayStatus,
  InvoiceFilterTab,
  InvoiceStatus,
} from '../types/business';
import {getOverdueDays} from './formatters';

export type InvoiceBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface DerivedInvoiceInfo {
  balance: number;
  paidAmount: number;
  overdueDays: number;
  isPaid: boolean;
  isPartial: boolean;
  isOverdue: boolean;
  displayStatus: InvoiceDisplayStatus;
  /** Canonical status safe for persisted DB storage (matches Supabase CHECK constraint). */
  dbStatus: InvoiceStatus;
  tone: InvoiceBadgeTone;
}

/**
 * Single source of truth for invoice balance, dynamic overdue days, and payment status.
 *
 * Status rules:
 * - Fully paid (paid >= total)              -> "Paid"
 * - Partially paid & overdue (0 < paid < total, past due) -> "Overdue · Partial"
 * - Unpaid & overdue (paid === 0, past due) -> "Overdue"
 * - Partially paid & not overdue            -> "Partial"
 * - Fully unpaid & not overdue              -> "Pending"
 */
export function getInvoiceDetails(
  invoice: Pick<Invoice, 'due' | 'total' | 'paid'>,
  referenceDate: Date = new Date(),
): DerivedInvoiceInfo {
  const safeTotal = Math.max(0, Number(invoice.total) || 0);
  const safePaid = Math.min(safeTotal, Math.max(0, Number(invoice.paid) || 0));
  const balance = Math.max(0, safeTotal - safePaid);
  const isPaid = safeTotal > 0 ? balance === 0 : safePaid >= safeTotal;

  if (isPaid) {
    return {
      balance: 0,
      paidAmount: safePaid,
      overdueDays: 0,
      isPaid: true,
      isPartial: false,
      isOverdue: false,
      displayStatus: 'Paid',
      dbStatus: 'Paid',
      tone: 'success',
    };
  }

  const overdueDays = getOverdueDays(invoice.due, referenceDate);
  const isOverdue = overdueDays > 0;
  const isPartial = safePaid > 0 && balance > 0;

  if (isOverdue && isPartial) {
    return {
      balance,
      paidAmount: safePaid,
      overdueDays,
      isPaid: false,
      isPartial: true,
      isOverdue: true,
      displayStatus: 'Overdue · Partial',
      dbStatus: 'Overdue',
      tone: 'danger',
    };
  }

  if (isOverdue) {
    return {
      balance,
      paidAmount: safePaid,
      overdueDays,
      isPaid: false,
      isPartial: false,
      isOverdue: true,
      displayStatus: 'Overdue',
      dbStatus: 'Overdue',
      tone: 'danger',
    };
  }

  if (isPartial) {
    return {
      balance,
      paidAmount: safePaid,
      overdueDays: 0,
      isPaid: false,
      isPartial: true,
      isOverdue: false,
      displayStatus: 'Partial',
      dbStatus: 'Pending',
      tone: 'info',
    };
  }

  return {
    balance,
    paidAmount: safePaid,
    overdueDays: 0,
    isPaid: false,
    isPartial: false,
    isOverdue: false,
    displayStatus: 'Pending',
    dbStatus: 'Pending',
    tone: 'warning',
  };
}

export function matchesInvoiceFilter(
  invoice: Pick<Invoice, 'due' | 'total' | 'paid'>,
  filter: InvoiceFilterTab,
  referenceDate: Date = new Date(),
): boolean {
  if (filter === 'All') return true;
  const info = getInvoiceDetails(invoice, referenceDate);
  switch (filter) {
    case 'Overdue':
      return info.isOverdue;
    case 'Partial':
      return info.isPartial;
    case 'Pending':
      return info.displayStatus === 'Pending';
    case 'Paid':
      return info.isPaid;
    default:
      return true;
  }
}

export interface InvoiceSummary {
  totalCount: number;
  totalInvoiced: number;
  totalCollected: number;
  totalOutstanding: number;
  overdueAmount: number;
  overdueCount: number;
  overdueInvoices: Invoice[];
  partialOnlyCount: number;
  partialOnlyAmount: number;
  partialAnyCount: number;
  pendingCount: number;
  pendingAmount: number;
  paidCount: number;
  paidInvoicesTotal: number;
  openCount: number;
}

/**
 * Computes consistent, non-overlapping financial KPIs shared by Finance & Dashboard.
 * Note:
 * - overdueAmount ALWAYS sums remaining unpaid balance (total - paid) for overdue invoices.
 * - paidCount + partialOnlyCount + pendingCount + overdueCount === totalCount (no double counting).
 * - partialAnyCount includes both "Partial" and "Overdue · Partial" (for the Partial filter tab).
 */
export function summarizeInvoices(
  invoices: Invoice[],
  referenceDate: Date = new Date(),
): InvoiceSummary {
  let totalInvoiced = 0;
  let totalCollected = 0;
  let totalOutstanding = 0;
  let overdueAmount = 0;
  let overdueCount = 0;
  const overdueInvoices: Invoice[] = [];
  let partialOnlyCount = 0;
  let partialOnlyAmount = 0;
  let partialAnyCount = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  let paidCount = 0;
  let paidInvoicesTotal = 0;

  for (const inv of invoices) {
    const info = getInvoiceDetails(inv, referenceDate);
    totalInvoiced += Math.max(0, Number(inv.total) || 0);
    totalCollected += info.paidAmount;
    totalOutstanding += info.balance;

    if (info.isPartial) {
      partialAnyCount += 1;
    }

    if (info.isPaid) {
      paidCount += 1;
      paidInvoicesTotal += Math.max(0, Number(inv.total) || 0);
    } else if (info.isOverdue) {
      overdueCount += 1;
      overdueAmount += info.balance;
      overdueInvoices.push(inv);
    } else if (info.isPartial) {
      partialOnlyCount += 1;
      partialOnlyAmount += info.balance;
    } else {
      pendingCount += 1;
      pendingAmount += info.balance;
    }
  }

  return {
    totalCount: invoices.length,
    totalInvoiced,
    totalCollected,
    totalOutstanding,
    overdueAmount,
    overdueCount,
    overdueInvoices,
    partialOnlyCount,
    partialOnlyAmount,
    partialAnyCount,
    pendingCount,
    pendingAmount,
    paidCount,
    paidInvoicesTotal,
    openCount: pendingCount + partialOnlyCount + overdueCount,
  };
}
