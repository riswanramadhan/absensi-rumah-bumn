export async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('Koordinat tidak valid');
  }

  const url = new URL('/api/location/reverse', window.location.origin);
  url.searchParams.set('lat', latitude.toString());
  url.searchParams.set('lon', longitude.toString());

  const response = await fetch(url.toString(), { cache: 'no-store' });

  if (!response.ok) {
    throw new Error('Gagal mendapatkan nama lokasi');
  }

  const data = await response.json() as { locationName?: string };
  if (!data.locationName) {
    throw new Error('Nama lokasi tidak ditemukan');
  }

  return data.locationName;
}
