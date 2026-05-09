const WITA_OFFSET_MS = 8 * 60 * 60 * 1000;

export const ATTENDANCE_OPEN_MINUTES = 6 * 60;
export const ATTENDANCE_ON_TIME_LIMIT_MINUTES = 8 * 60;
export const ATTENDANCE_CLOSE_MINUTES = 21 * 60;

export interface AttendanceHoliday {
  date: string;
  note: string | null;
  active: boolean;
}

export function getWitaNow(baseDate = new Date()): Date {
  return new Date(baseDate.getTime() + WITA_OFFSET_MS);
}

export function getWitaDateString(baseDate = new Date()): string {
  return getWitaNow(baseDate).toISOString().split('T')[0];
}

export function getWitaClock(baseDate = new Date()): { hours: number; minutes: number; totalMinutes: number } {
  const witaNow = getWitaNow(baseDate);
  const hours = witaNow.getUTCHours();
  const minutes = witaNow.getUTCMinutes();

  return {
    hours,
    minutes,
    totalMinutes: hours * 60 + minutes,
  };
}

export function isWeekendDate(dateString: string): boolean {
  const [year, month, day] = dateString.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = utcDate.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

export function formatLateDuration(minutes: number): string {
  if (minutes <= 0) return '0 menit';

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours} jam ${remainingMinutes} menit`;
  }

  if (hours > 0) {
    return `${hours} jam`;
  }

  return `${remainingMinutes} menit`;
}

export function getAttendanceTiming(baseDate = new Date()) {
  const { totalMinutes } = getWitaClock(baseDate);
  const beforeOpen = totalMinutes < ATTENDANCE_OPEN_MINUTES;
  const afterClose = totalMinutes > ATTENDANCE_CLOSE_MINUTES;
  const isLate = totalMinutes > ATTENDANCE_ON_TIME_LIMIT_MINUTES;
  const lateMinutes = isLate ? totalMinutes - ATTENDANCE_ON_TIME_LIMIT_MINUTES : 0;

  return {
    totalMinutes,
    beforeOpen,
    afterClose,
    isOpen: !beforeOpen && !afterClose,
    isLate,
    lateMinutes,
    lateDurationText: formatLateDuration(lateMinutes),
  };
}

export function getAttendanceBlockReason(options: {
  date: string;
  holiday?: AttendanceHoliday | null;
  baseDate?: Date;
}): string | null {
  const { date, holiday, baseDate = new Date() } = options;

  if (isWeekendDate(date)) {
    return 'Absensi hanya aktif pada hari Senin sampai Jumat.';
  }

  if (holiday?.active) {
    return holiday.note
      ? `Hari ini ditetapkan sebagai libur: ${holiday.note}.`
      : 'Hari ini ditetapkan sebagai hari libur.';
  }

  const timing = getAttendanceTiming(baseDate);
  if (timing.beforeOpen) {
    return 'Absensi dibuka mulai pukul 06.00 WITA.';
  }

  if (timing.afterClose) {
    return 'Absensi ditutup pada pukul 21.00 WITA.';
  }

  return null;
}
