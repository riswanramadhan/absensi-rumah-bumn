import { OFFICE_CONFIG, TESTING_MODE } from '@/lib/constants';

export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

export type GPSRequestPurpose = 'attendance' | 'leave' | 'general';

interface GetCurrentPositionOptions {
  purpose?: GPSRequestPurpose;
}

interface GeolocationValidationConfig {
  maxAccuracyMeters: number;
  maxPositionAgeMs: number;
}

const IOS_FALLBACK_ACCURACY_METERS = 500;
const ATTENDANCE_ACCURACY_METERS = 250;
const LEAVE_ACCURACY_METERS = 1000;
const GENERAL_ACCURACY_METERS = 500;

const ATTENDANCE_MAX_AGE_MS = 60_000;
const LEAVE_MAX_AGE_MS = 5 * 60_000;
const GENERAL_MAX_AGE_MS = 2 * 60_000;

function isIOSSafari(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }

  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|Chrome|Chromium/i.test(ua);
  return isIOS && isSafari;
}

function mapGeolocationError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Akses lokasi ditolak. Silakan izinkan akses lokasi di pengaturan browser Anda.';
    case error.POSITION_UNAVAILABLE:
      return 'Lokasi tidak tersedia. Pastikan GPS pada perangkat Anda aktif.';
    case error.TIMEOUT:
      return 'Timeout mendapatkan lokasi. Pastikan GPS aktif dan coba lagi.';
    default:
      return 'Terjadi error saat mendapatkan lokasi.';
  }
}

function getValidationConfig(purpose: GPSRequestPurpose, iosSafari: boolean): GeolocationValidationConfig {
  const fallbackAccuracy = iosSafari ? IOS_FALLBACK_ACCURACY_METERS : 0;

  if (purpose === 'leave') {
    return {
      maxAccuracyMeters: Math.max(LEAVE_ACCURACY_METERS, fallbackAccuracy),
      maxPositionAgeMs: LEAVE_MAX_AGE_MS,
    };
  }

  if (purpose === 'attendance') {
    return {
      maxAccuracyMeters: Math.max(ATTENDANCE_ACCURACY_METERS, fallbackAccuracy),
      maxPositionAgeMs: ATTENDANCE_MAX_AGE_MS,
    };
  }

  return {
    maxAccuracyMeters: Math.max(GENERAL_ACCURACY_METERS, fallbackAccuracy),
    maxPositionAgeMs: GENERAL_MAX_AGE_MS,
  };
}

function getAttemptOptions(purpose: GPSRequestPurpose, iosSafari: boolean): PositionOptions[] {
  const baseTimeout = TESTING_MODE ? 30_000 : purpose === 'attendance' ? 12_000 : 15_000;
  const secondTimeout = TESTING_MODE ? 35_000 : purpose === 'attendance' ? 18_000 : 20_000;
  const thirdTimeout = TESTING_MODE ? 40_000 : purpose === 'attendance' ? 22_000 : 24_000;

  return [
    {
      enableHighAccuracy: true,
      timeout: baseTimeout,
      maximumAge: 0,
    },
    {
      enableHighAccuracy: true,
      timeout: secondTimeout,
      maximumAge: iosSafari ? 20_000 : 5_000,
    },
    {
      enableHighAccuracy: false,
      timeout: thirdTimeout,
      maximumAge: iosSafari ? 60_000 : 15_000,
    },
  ];
}

function requestPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function validatePosition(
  position: GeolocationPosition,
  config: GeolocationValidationConfig,
): { valid: boolean; error: string | null } {
  if (TESTING_MODE) {
    return { valid: true, error: null };
  }

  const timeDiff = Date.now() - position.timestamp;
  if (timeDiff > config.maxPositionAgeMs) {
    return {
      valid: false,
      error: 'Data GPS terlalu lama. Silakan periksa koneksi GPS lalu coba lagi.',
    };
  }

  if (position.coords.accuracy > config.maxAccuracyMeters) {
    return {
      valid: false,
      error: `Akurasi GPS terlalu rendah (${Math.round(position.coords.accuracy)}m). Pastikan GPS aktif dan sinyal bagus.`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Get current GPS position with anti-fake GPS measures
 * In testing mode, accuracy and timestamp checks are relaxed
 */
export async function getCurrentPosition(options: GetCurrentPositionOptions = {}): Promise<GPSPosition> {
  if (!navigator.geolocation) {
    throw new Error('Geolocation tidak didukung oleh browser ini.');
  }

  if (typeof window !== 'undefined' && !window.isSecureContext) {
    throw new Error('Akses lokasi membutuhkan koneksi aman (HTTPS).');
  }

  const purpose = options.purpose || 'general';
  const iosSafari = isIOSSafari();
  const validationConfig = getValidationConfig(purpose, iosSafari);
  const attempts = getAttemptOptions(purpose, iosSafari);

  let lastValidationError: string | null = null;
  let lastBrowserError: string | null = null;

  for (const attemptOptions of attempts) {
    try {
      const position = await requestPosition(attemptOptions);
      const validation = validatePosition(position, validationConfig);

      if (!validation.valid) {
        lastValidationError = validation.error;
        continue;
      }

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp,
      };
    } catch (error) {
      if (error instanceof GeolocationPositionError) {
        lastBrowserError = mapGeolocationError(error);
      } else if (error instanceof Error) {
        lastBrowserError = error.message;
      }
    }
  }

  if (lastValidationError) {
    const safariHint = iosSafari
      ? ' Pada iOS Safari, pastikan mode lokasi aktif, lalu coba ulang setelah bergerak ke area sinyal lebih terbuka.'
      : '';
    throw new Error(`${lastValidationError}${safariHint}`);
  }

  if (lastBrowserError) {
    throw new Error(lastBrowserError);
  }

  throw new Error('Gagal mendapatkan lokasi. Silakan coba lagi.');
}

/**
 * Calculate distance between two points using Haversine formula
 * @returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Check if user is within allowed radius from office
 * In testing mode, always returns valid: true
 */
export function isWithinRadius(
  userLat: number,
  userLon: number,
  officeLat: number,
  officeLon: number,
  radius: number
): { valid: boolean; distance: number } {
  const distance = calculateDistance(userLat, userLon, officeLat, officeLon);
  return {
    valid: TESTING_MODE ? true : distance <= radius,
    distance: Math.round(distance),
  };
}

/**
 * Office location configuration (re-exported from constants)
 */
export const OFFICE_LOCATION = OFFICE_CONFIG;
