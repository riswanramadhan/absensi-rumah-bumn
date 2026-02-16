/**
 * Centralized application constants
 * Testing mode bypasses strict GPS validation
 */

// Testing mode: when true, GPS validation is soft (warns but allows)
export const TESTING_MODE = process.env.NEXT_PUBLIC_TESTING_MODE === 'true';

// Office location configuration
export const OFFICE_CONFIG = {
  latitude: parseFloat(process.env.NEXT_PUBLIC_OFFICE_LATITUDE || '-4.54307486456466'),
  longitude: parseFloat(process.env.NEXT_PUBLIC_OFFICE_LONGITUDE || '120.29894752293002'),
  // In testing mode, use a massive radius (500km) so any location passes
  radius: TESTING_MODE
    ? 500_000
    : parseInt(process.env.NEXT_PUBLIC_OFFICE_RADIUS || '200'),
  name: 'Rumah BUMN Makassar',
} as const;
