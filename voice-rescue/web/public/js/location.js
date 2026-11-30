// Gets the GPS location and builds the Google Maps link.
// OWNER: Member 3

// Used when GPS is off or blocked (e.g. a judge testing on a laptop): toggle in "Try it".
export const DEMO_LOCATION = { lat: 17.2403, lng: 78.4294, label: "NH44, Shamshabad, Hyderabad" };

let useDemo = false;

export function setDemoLocation(on) {
  useDemo = on;
}

export function mapsLink(lat, lng) {
  return `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

const REASONS = { 1: "permission denied", 2: "position unavailable", 3: "timed out" };

// Returns { lat, lng, accuracy, mapsLink, demo }. Rejects with a readable reason.
export function getLocation({ timeoutMs = 10000 } = {}) {
  if (useDemo) {
    const { lat, lng, label } = DEMO_LOCATION;
    return new Promise((resolve) =>
      setTimeout(() => resolve({ lat, lng, accuracy: 25, mapsLink: mapsLink(lat, lng), demo: true, label }), 500)
    );
  }
  if (!("geolocation" in navigator)) return Promise.reject(new Error("GPS not supported"));
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        resolve({ lat, lng, accuracy, mapsLink: mapsLink(lat, lng), demo: false });
      },
      (err) => reject(new Error(REASONS[err.code] || err.message || "unknown error")),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 15000 }
    );
  });
}
