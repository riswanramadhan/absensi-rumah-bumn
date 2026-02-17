import { format } from 'date-fns';
import { id } from 'date-fns/locale';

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
  const now = new Date();
  // WITA = UTC+8
  const wita = new Date(now.getTime() + (8 * 60 * 60 * 1000));
  return wita.toISOString().split('T')[0];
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
