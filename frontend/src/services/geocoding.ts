// Service helper untuk reverse geocoding via OpenStreetMap Nominatim
// Mengubah koordinat (lat, lng) menjadi deskripsi alamat jalan nyata secara instan

export interface GeocodeAddress {
  displayName: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  state?: string;
  postcode?: string;
}

export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeAddress> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=id`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'UrbanPulse-GIS-Platform/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`Nominatim error: ${response.status}`);
    }

    const data = await response.json();
    const addr = data.address || {};

    // Bangun nama jalan & wilayah ringkas (Kelurahan + Kecamatan/Kota) yang akurat
    const road = addr.road || addr.pedestrian || addr.footway || addr.path;
    const kelurahan = addr.suburb || addr.village || addr.neighbourhood || addr.quarter;
    const kecamatan = addr.city_district || addr.subdistrict;
    const city = addr.city || addr.county || addr.state_district;

    const areaLabel =
      kelurahan && kecamatan && kelurahan !== kecamatan
        ? `Kel. ${kelurahan}, Kec. ${kecamatan}`
        : kelurahan || kecamatan;

    let concise = [road, areaLabel, city].filter(Boolean).join(', ');
    if (!concise) {
      concise = data.display_name?.split(',').slice(0, 3).join(',') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    }

    return {
      displayName: concise,
      road: addr.road,
      neighbourhood: addr.neighbourhood,
      suburb: areaLabel || addr.suburb,
      city: addr.city || addr.county,
      state: addr.state,
      postcode: addr.postcode,
    };
  } catch (error) {
    console.warn('Reverse geocode fallback:', error);
    return {
      displayName: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    };
  }
}
