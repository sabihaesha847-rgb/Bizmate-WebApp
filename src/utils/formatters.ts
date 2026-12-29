import {differenceInCalendarDays, format, isValid, parseISO, startOfDay} from 'date-fns';

export function getTodayISO(referenceDate: Date = new Date()): string {
  return format(referenceDate, 'yyyy-MM-dd');
}

export const TODAY_ISO = getTodayISO();

export function formatBDT(amount: number, symbol = '৳'): string {
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toLocaleString('en-IN');
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatLakhs(amount: number, symbol = '৳'): string {
  const lakhs = amount / 100000;
  return `${symbol}${lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2)}L`;
}

export function formatDisplayDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'dd MMM yyyy');
  } catch {
    return isoDate;
  }
}

export function getOverdueDays(dueIso: string, referenceDate: Date = new Date()): number {
  try {
    const due = parseISO(dueIso);
    if (!isValid(due) || !isValid(referenceDate)) return 0;
    const diff = differenceInCalendarDays(startOfDay(referenceDate), startOfDay(due));
    return diff > 0 ? diff : 0;
  } catch {
    return 0;
  }
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BP';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function downloadCSV(filename: string, rows: Array<Record<string, string | number>>): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ].join('\n');

  const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
