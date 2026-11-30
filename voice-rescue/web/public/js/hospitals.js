// Finds the 3 nearest hospitals or clinics from OpenStreetMap (Overpass API: free, no key).
// OWNER: Member 3

const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const CACHE_KEY = "vr.hospitals";
const TIMEOUT_MS = 12000;

// Straight-line distance between two GPS points, in km.
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function buildQuery(lat, lng, radiusM) {
  return `[out:json][timeout:20];
nwr["amenity"~"^(hospital|clinic)$"](around:${radiusM},${lat},${lng});
out center tags 40;`;
}

async function overpass(query) {
  let lastError = new Error("no endpoint");
  for (const url of ENDPOINTS) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "data=" + encodeURIComponent(query),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(t);
    }
  }
  throw lastError;
}

function toList(elements, lat, lng) {
  const seen = new Set();
  return elements
    .map((el) => {
      const hLat = el.lat ?? el.center?.lat;
      const hLng = el.lon ?? el.center?.lon;
      if (typeof hLat !== "number" || typeof hLng !== "number") return null;
      const tags = el.tags || {};
      const type = tags.amenity === "hospital" ? "hospital" : "clinic";
      return {
        name: tags.name || tags["name:en"] || (type === "hospital" ? "Unnamed hospital" : "Unnamed clinic"),
        type,
        phone: tags.phone || tags["contact:phone"] || tags["emergency:phone"] || "",
        lat: hLat,
        lng: hLng,
        distanceKm: Math.round(haversineKm(lat, lng, hLat, hLng) * 10) / 10,
        link: `https://maps.google.com/?q=${hLat},${hLng}`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .filter((h) => {
      const key = h.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

// Returns up to 3 hospitals: [{ name, type, phone, distanceKm, link }]
export async function findHospitals(lat, lng) {
  try {
    let { elements = [] } = await overpass(buildQuery(lat, lng, 10000));
    if (elements.length < 3) ({ elements = [] } = await overpass(buildQuery(lat, lng, 30000)));
    const list = toList(elements, lat, lng);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ lat, lng, list, time: Date.now() }));
    } catch {
      /* ignore */
    }
    return list;
  } catch (err) {
    // offline or Overpass busy: use the last list if it was for a nearby place
    const cached = readCache();
    if (cached?.list?.length && haversineKm(lat, lng, cached.lat, cached.lng) < 25) {
      return cached.list.map((h) => ({ ...h, distanceKm: Math.round(haversineKm(lat, lng, h.lat, h.lng) * 10) / 10, cached: true }));
    }
    throw err;
  }
}
