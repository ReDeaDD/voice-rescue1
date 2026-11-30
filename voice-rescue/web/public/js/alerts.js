// 112 call, family messages, hospital alert and the offline queue.
// OWNER: Member 3
//
// DEMO MODE: nothing is ever really sent. Every message is written to the demo log instead.
// The production app would place the call with ACTION_CALL and send SMS from the phone itself.

import { addLog, addLogAudio, loadSettings } from "./ui.js";

export const DEMO_MODE = true;
const QUEUE_KEY = "vr.queue";
let simulatedOffline = false;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtTime = (d) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function settings() {
  return loadSettings() || { name: "User", phone: "", contacts: [], lang: "en" };
}

export function isOnline() {
  return navigator.onLine && !simulatedOffline;
}

export function setSimulatedOffline(on) {
  simulatedOffline = on;
  addLog(on ? "Phone is offline (simulated). New family alerts will wait in a queue." : "Phone is back online.", "net");
  if (!on) flushQueue();
}

// ---------- queue (for when the phone is offline) ----------
function readQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY)) || [];
  } catch {
    return [];
  }
}
function writeQueue(q) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
  } catch {
    /* ignore */
  }
}

// type: "accident" | "location" | "hospital" | "falseAlarm" | "safe"
function deliver({ to, text, type }) {
  if (type === "hospital") addLog(`Alert → ${to}: “${text}”`, "hospital");
  else addLog(`SMS → ${to}: “${text}”`, "sms");
}

function sendOrQueue(message) {
  if (isOnline()) {
    deliver(message);
    return "sent";
  }
  writeQueue([...readQueue(), { ...message, queuedAt: Date.now() }]);
  addLog(`Queued until online → ${message.to}`, "queue");
  return "queued";
}

export function flushQueue() {
  if (!isOnline()) return;
  const q = readQueue();
  if (!q.length) return;
  writeQueue([]);
  addLog(`Back online: sending ${q.length} queued message${q.length > 1 ? "s" : ""}`, "net");
  q.forEach(deliver);
}

function toContacts(text, type) {
  const { contacts = [] } = settings();
  const results = contacts.map((c) => sendOrQueue({ to: `${c.name} (${c.phone})`, text, type }));
  return { count: contacts.length, queued: results.includes("queued") };
}

// If the accident alert is still waiting offline, a false alarm just removes it:
// family never gets a scary message followed by "ignore that".
function dropQueuedAccident() {
  const q = readQueue();
  const keep = q.filter((m) => !["accident", "location", "hospital"].includes(m.type));
  if (keep.length === q.length) return false;
  writeQueue(keep);
  addLog(`Removed ${q.length - keep.length} queued alert${q.length - keep.length > 1 ? "s" : ""} that were never sent`, "queue");
  return true;
}

// ---------- 112 ----------
// Starts the (simulated) emergency call and sends the dispatch packet.
export async function call112({ location, time }) {
  const s = settings();
  addLog("Calling 112 · simulated, no real call is placed in demo mode", "112");
  const packet = {
    name: s.name,
    phone: s.phone || "not set",
    location: location ? { lat: +location.lat.toFixed(6), lng: +location.lng.toFixed(6), accuracyM: Math.round(location.accuracy) } : "locating…",
    map: location?.mapsLink || null,
    time: time.toISOString(),
  };
  addLog(`Dispatch packet → 112: ${JSON.stringify(packet)}`, "112");
  await sleep(1200); // pretend to connect
  return "connected";
}

export function sendLocationTo112(location) {
  addLog(`Location update → 112: ${location.mapsLink}`, "112");
}

export function endCall112(reason) {
  addLog(`112 call ended (${reason})`, "112");
}

// ---------- family ----------
export function sendFamilyAlert({ location, time }) {
  const s = settings();
  const where = location ? location.mapsLink : "being captured, link will follow";
  return toContacts(`Accident reported by ${s.name}. Location: ${where}. Time: ${fmtTime(time)}`, "accident");
}

export function sendFamilyLocation(location) {
  const s = settings();
  return toContacts(`Location of ${s.name}: ${location.mapsLink}`, "location");
}

export function sendVoiceNote(blob) {
  const { contacts = [] } = settings();
  addLogAudio(blob, `Voice note (10 s) → ${contacts.length} contact${contacts.length === 1 ? "" : "s"}${isOnline() ? "" : " · queued"}. Play it:`);
}

// ---------- nearest hospital ----------
export function alertHospital({ hospital, location, time }) {
  const s = settings();
  const text = `Road accident reported near you. Patient: ${s.name}${s.phone ? ", " + s.phone : ""}. Location: ${location.mapsLink}. Time: ${fmtTime(time)}. Please send an ambulance.`;
  if (!hospital.phone) {
    addLog(`${hospital.name}: no phone number listed in OpenStreetMap. 112 dispatch covers it.`, "hospital");
    return "no-phone";
  }
  return sendOrQueue({ to: `${hospital.name} (${hospital.phone})`, text, type: "hospital" });
}

// ---------- endings ----------
export function sendFalseAlarm({ hospital } = {}) {
  if (dropQueuedAccident()) return; // nothing had gone out yet
  toContacts("False alarm, please ignore.", "falseAlarm");
  if (hospital?.phone) sendOrQueue({ to: `${hospital.name} (${hospital.phone})`, text: "False alarm, please ignore.", type: "hospital" });
}

export function sendSafe({ hospital } = {}) {
  const s = settings();
  toContacts(`${s.name} has marked themselves safe.`, "safe");
  if (hospital?.phone) sendOrQueue({ to: `${hospital.name} (${hospital.phone})`, text: "Update: the patient reports they are safe.", type: "hospital" });
}

window.addEventListener("online", flushQueue);
