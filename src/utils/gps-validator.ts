export interface GPSPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
}

/**
 * Get current GPS position with anti-fake GPS measures
 * - High accuracy mode
 * - No cache (maximumAge: 0)
 * - Timestamp validation
 * - Accuracy validation
 */
export async function getCurrentPosition(): Promise<GPSPosition> {
  if (!navigator.geolocation) {
    throw new Error('Geolocation tidak didukung oleh browser ini.');
  }

  return new Promise((resolve, reject) => {
    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0, // No cache - prevents fake GPS injection
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Validate timestamp - reject if older than 5 seconds (stale/cached)
        const timeDiff = Date.now() - position.timestamp;
        if (timeDiff > 5000) {
          reject(new Error('Data GPS terlalu lama, kemungkinan menggunakan fake GPS. Silakan coba lagi.'));
          return;
        }

        // Validate accuracy - reject if accuracy is worse than 200 meters
        if (position.coords.accuracy > 200) {
          reject(new Error('Akurasi GPS terlalu rendah (' + Math.round(position.coords.accuracy) + 'm). Pastikan GPS aktif dan sinyal bagus.'));
          return;
        }

        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Akses lokasi ditolak. Silakan izinkan akses lokasi di pengaturan browser Anda.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Lokasi tidak tersedia. Pastikan GPS pada perangkat Anda aktif.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Timeout mendapatkan lokasi. Pastikan GPS aktif dan coba lagi.'));
            break;
          default:
            reject(new Error('Terjadi error saat mendapatkan lokasi.'));
        }
      },
      options
    );
  });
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
    valid: distance <= radius,
    distance: Math.round(distance),
  };
}

/**
 * Office location configuration
 */
export const OFFICE_LOCATION = {
  latitude: parseFloat(process.env.NEXT_PUBLIC_OFFICE_LATITUDE || '-5.135399'),
  longitude: parseFloat(process.env.NEXT_PUBLIC_OFFICE_LONGITUDE || '119.423790'),
  radius: parseInt(process.env.NEXT_PUBLIC_OFFICE_RADIUS || '50'),
};
