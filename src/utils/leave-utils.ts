export const LEAVE_WORK_START_MINUTES = 8 * 60;
export const LEAVE_WORK_END_MINUTES = 17 * 60;
export const TEMPORARY_LEAVE_THRESHOLD_MINUTES = 6 * 60;

export type LeaveRequestMode = 'date_range' | 'partial_day';

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(value: string | null | undefined): number | null {
  if (!value) return null;

  const normalized = value.slice(0, 5);
  const match = normalized.match(TIME_PATTERN);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour * 60 + minute;
}

export function formatTimeHHMM(value: string | null | undefined): string {
  if (!value) return '-';
  return value.slice(0, 5);
}

export function calculateDurationMinutes(startTime: string, endTime: string): number | null {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (startMinutes === null || endMinutes === null) {
    return null;
  }

  const duration = endMinutes - startMinutes;
  return duration > 0 ? duration : null;
}

export function shouldAffectAttendance(durationMinutes: number): boolean {
  return durationMinutes > TEMPORARY_LEAVE_THRESHOLD_MINUTES;
}

export function formatDurationMinutes(durationMinutes: number): string {
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  if (minutes === 0) {
    return `${hours} jam`;
  }

  return `${hours} jam ${minutes} menit`;
}

export function getTemporaryLeaveValidationError(startTime: string, endTime: string): string | null {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (startMinutes === null || endMinutes === null) {
    return 'Format jam tidak valid. Gunakan format 24 jam (HH:mm).';
  }

  if (startMinutes < LEAVE_WORK_START_MINUTES || endMinutes > LEAVE_WORK_END_MINUTES) {
    return 'Izin sementara hanya bisa diajukan antara jam 08:00 sampai 17:00.';
  }

  if (endMinutes <= startMinutes) {
    return 'Jam selesai harus lebih besar dari jam mulai.';
  }

  return null;
}
