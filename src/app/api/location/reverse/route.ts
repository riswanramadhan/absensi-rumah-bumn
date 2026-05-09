import { NextRequest, NextResponse } from 'next/server';

const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/reverse';

function pickLocationLabel(address: Record<string, string | undefined>, displayName: string): string {
  const preferredParts = [
    address.road,
    address.pedestrian,
    address.footway,
    address.cycleway,
    address.neighbourhood,
    address.suburb,
    address.amenity,
    address.building,
    address.office,
    address.tourism,
    address.village,
    address.hamlet,
  ].filter(Boolean) as string[];

  if (preferredParts.length > 0) {
    return preferredParts.slice(0, 2).join(', ');
  }

  return displayName.split(',').slice(0, 2).join(', ').trim();
}

export async function GET(request: NextRequest) {
  const latitude = request.nextUrl.searchParams.get('lat');
  const longitude = request.nextUrl.searchParams.get('lon');

  if (!latitude || !longitude) {
    return NextResponse.json({ error: 'Koordinat wajib diisi' }, { status: 400 });
  }

  const url = new URL(NOMINATIM_ENDPOINT);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', latitude);
  url.searchParams.set('lon', longitude);
  url.searchParams.set('zoom', '18');
  url.searchParams.set('addressdetails', '1');

  const response = await fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'Accept-Language': 'id-ID,id,en',
      'User-Agent': 'absensi-rumah-bumn/1.0',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    return NextResponse.json({ error: 'Gagal mendapatkan nama lokasi' }, { status: 502 });
  }

  const data = await response.json() as {
    display_name?: string;
    address?: Record<string, string | undefined>;
  };

  if (!data.display_name) {
    return NextResponse.json({ error: 'Nama lokasi tidak ditemukan' }, { status: 404 });
  }

  return NextResponse.json({
    locationName: pickLocationLabel(data.address || {}, data.display_name),
  });
}
