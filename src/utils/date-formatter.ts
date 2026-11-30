import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { getWitaDateString, getWitaNow } from '@/utils/attendance-rules';

/**
 * Format date to Indonesian locale string
 * e.g., "Senin, 15 Februari 2026"
 */
export function formatDateIndonesian(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, "EEEE, dd MMMM yyyy", { locale: id });
}

/**
 * Format time to WIB string
 * e.g., "08:30:15 WIB"
 */
export function formatTimeWIB(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, "HH:mm:ss") + ' WIB';
}

/**
 * Format date to short format
 * e.g., "15 Feb 2026"
 */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, "dd MMM yyyy", { locale: id });
}

/**
 * Format date for display in table
 * e.g., "15/02/2026"
 */
export function formatDateTable(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, "dd/MM/yyyy");
}

/**
 * Format time only
 * e.g., "08:30"
 */
export function formatTimeShort(date: Date | string | null): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, "HH:mm");
}

/**
 * Get current date in YYYY-MM-DD format (for database)
 * Uses WITA timezone (UTC+8) for consistency
 */
export function getTodayDateString(): string {
  return getWitaDateString();
}

/**
 * Get the current year and month (0-11) in WITA (UTC+8)
 */
export function getWitaYearMonth(baseDate = new Date()): { year: number; month: number } {
  const wita = getWitaNow(baseDate);
  return { year: wita.getUTCFullYear(), month: wita.getUTCMonth() };
}

/**
 * Get the first and last day of a month as YYYY-MM-DD strings.
 * `month` is 0-11 (same as Date#getMonth). Built from the numbers directly,
 * so the result does not depend on the browser timezone.
 */
export function getMonthDateRange(year: number, month: number): { start: string; end: string } {
  const normalized = new Date(Date.UTC(year, month, 1));
  const y = normalized.getUTCFullYear();
  const m = normalized.getUTCMonth();
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const mm = String(m + 1).padStart(2, '0');
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Get month name in Indonesian
 */
export function getMonthName(month: number): string {
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return months[month];
}
