// Everything the person sees: screens, rows, big text, hospitals, demo log.
// OWNER: Member 2
// This file never decides anything. state.js tells it what to show.

const $ = (sel) => document.querySelector(sel);

// ---------------- Settings (saved once in setup) ----------------
const SETTINGS_KEY = "vr.settings";

export function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return s && s.name ? s : null;
  } catch {
    return null;
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* private mode: settings live only for this visit */
  }
}

// ---------------- Screens ----------------
const VIEWS = ["setup", "idle", "emergency", "done"];
let tapOnly = false;

// name: "setup" | "idle" | "emergency" | "done"
export function showScreen(name) {
  VIEWS.forEach((v) => {
    const el = $(`#view-${v}`);
    if (el) el.hidden = v !== name;
  });
  $("#screen").dataset.view = name;
  if (name === "setup") fillForm(loadSettings());
}

// name: "noisy" | "silent" | null
export function showPanel(name) {
  $("#panel-noisy").hidden = !(name === "noisy" || tapOnly);
  $("#panel-silent").hidden = name !== "silent";
  if (name) $(`#panel-${name}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// No mic / no internet: the four big buttons stay on screen
export function setTapOnly(on) {
  tapOnly = on;
  if (on) $("#panel-noisy").hidden = false;
}

// Big text of what the assistant is saying
export function showText(text, lang = "en") {
  const el = $("#caption");
  el.textContent = text;
  el.lang = lang;
  el.classList.remove("fresh");
  void el.offsetWidth; // restart the animation
  el.classList.add("fresh");
}

export function setListening(on) {
  $("#listening").hidden = !on;
}

// Large clear messages (no mic, no GPS). Each problem has its own key so one never wipes another.
const banners = new Map();
export function showBanner(text, key = "general") {
  if (text) banners.set(key, text);
  else banners.delete(key);
  const el = $("#banner");
  el.hidden = !banners.size;
  el.replaceChildren(
    ...[...banners.values()].map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    })
  );
}
function clearBanners() {
  banners.clear();
  showBanner(null);
}

// ---------------- The four rows ----------------
const ROW_STATUS = { pending: "Wait", active: "…", done: "Done", queued: "Queued", failed: "—" };

// row: "call" | "family" | "location" | "hospital"; state: pending | active | done | queued | failed
export function setRow(row, { state, note } = {}) {
  const el = $(`#row-${row}`);
  if (!el) return;
  if (state) {
    el.dataset.state = state;
    el.querySelector(".em-status").textContent = ROW_STATUS[state] || "";
  }
  if (note !== undefined) el.querySelector(".em-note").textContent = note;
}

export function tickRow(row, note) {
  setRow(row, { state: "done", note });
}

// Fresh emergency screen
export function resetEmergency() {
  ["call", "family", "location", "hospital"].forEach((r) => setRow(r, { state: "pending", note: "" }));
  showText("", "en");
  clearBanners();
  showPanel(null);
  setListening(false);
  showHospitals([]);
  $("#em-scroll").scrollTop = 0;
}

// The 10-second False alarm button. null hides it.
export function showCountdown(secondsLeft) {
  const btn = $("#cancel-btn");
  btn.hidden = secondsLeft === null;
  if (secondsLeft !== null) $("#cancel-count").textContent = secondsLeft;
}

// ---------------- Elapsed timer ----------------
let elapsedTimer = null;
export function startElapsed() {
  const start = Date.now();
  stopElapsed();
  const tick = () => {
    const s = Math.floor((Date.now() - start) / 1000);
    $("#em-elapsed").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  tick();
  elapsedTimer = setInterval(tick, 1000);
}
export function stopElapsed() {
  clearInterval(elapsedTimer);
}

// ---------------- Hospitals ----------------
// list: [{ name, distanceKm, link, phone, type }]
export function showHospitals(list) {
  const wrap = $("#em-hospitals");
  const ol = $("#hospital-list");
  ol.innerHTML = "";
  wrap.hidden = !list.length;
  list.forEach((h, i) => {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.className = "h-name";
    name.textContent = h.name;
    const dist = document.createElement("span");
    dist.className = "h-dist";
    dist.textContent = `${h.distanceKm} km`;
    const meta = document.createElement("span");
    meta.className = "h-meta";
    if (i === 0) {
      const tag = document.createElement("span");
      tag.className = "h-tag";
      tag.textContent = "Alerted";
      meta.append(tag);
    }
    const map = document.createElement("a");
    map.href = h.link;
    map.target = "_blank";
    map.rel = "noopener";
    map.textContent = "Open map ↗";
    meta.append(map);
    if (h.phone) {
      const tel = document.createElement("span");
      tel.textContent = h.phone;
      meta.append(tel);
    }
    li.append(name, dist, meta);
    ol.append(li);
  });
}

// ---------------- Done screen ----------------
export function showDone({ eyebrow, title, body }) {
  $("#done-eyebrow").textContent = eyebrow;
  $("#done-title").textContent = title;
  $("#done-body").textContent = body;
  showScreen("done");
}

// ---------------- Lock screen mic switch ----------------
export function setMicSwitch(on, text) {
  const input = $("#mic-switch");
  input.checked = on;
  input.closest(".mic-switch").classList.toggle("on", on);
  $("#mic-state").textContent = text || (on ? "On · listening for trigger words" : "Off");
}

// ---------------- Demo log ----------------
function logItem(kind) {
  const list = $("#log-list");
  list.querySelector(".log-empty")?.remove();
  const li = document.createElement("li");
  li.className = "log-item";
  li.dataset.kind = kind;
  const time = document.createElement("span");
  time.className = "log-time";
  time.textContent = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const k = document.createElement("span");
  k.className = "log-kind";
  k.textContent = kind;
  const text = document.createElement("span");
  text.className = "log-text";
  li.append(time, k, text);
  list.prepend(li);
  return text;
}

// kind: "state" | "trigger" | "heard" | "112" | "sms" | "hospital" | "voice" | "gps" | "net" | "queue"
export function addLog(text, kind = "state") {
  logItem(kind).textContent = text;
}

export function addLogAudio(blob, label) {
  const text = logItem("voice");
  text.textContent = label;
  const audio = document.createElement("audio");
  audio.controls = true;
  audio.src = URL.createObjectURL(blob);
  text.append(audio);
}

function clearLog() {
  $("#log-list").innerHTML = '<li class="log-empty">Nothing yet. Press a phrase in Try it, or hold the power button.</li>';
}

// ---------------- Setup form ----------------
function fillForm(s) {
  const form = $("#setup-form");
  if (!s) return;
  form.name.value = s.name || "";
  form.phone.value = s.phone || "";
  [0, 1, 2].forEach((i) => {
    form[`c${i + 1}name`].value = s.contacts?.[i]?.name || "";
    form[`c${i + 1}phone`].value = s.contacts?.[i]?.phone || "";
  });
  const radio = form.querySelector(`input[name="lang"][value="${s.lang || "en"}"]`);
  if (radio) radio.checked = true;
}

const validPhone = (p) => /^\+?[0-9\s-]{7,15}$/.test(p.trim());

export function setupForm(onSaved) {
  const form = $("#setup-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $("#setup-error");
    const name = form.name.value.trim();
    const phone = form.phone.value.trim();
    const contacts = [1, 2, 3]
      .map((i) => ({ name: form[`c${i}name`].value.trim(), phone: form[`c${i}phone`].value.trim() }))
      .filter((c) => c.name || c.phone);
    if (!name) return (err.textContent = "Please add your name.");
    if (phone && !validPhone(phone)) return (err.textContent = "Your phone number looks wrong.");
    if (!contacts.length) return (err.textContent = "Add at least one emergency contact.");
    const bad = contacts.find((c) => !c.name || !validPhone(c.phone));
    if (bad) return (err.textContent = "Each contact needs a name and a valid phone number.");
    err.textContent = "";
    const settings = { name, phone, contacts, lang: form.querySelector('input[name="lang"]:checked')?.value || "en" };
    saveSettings(settings);
    onSaved?.(settings);
  });
}

// ---------------- Page chrome: theme, clock ----------------
function setupTheme() {
  const root = document.documentElement;
  const btn = $("#theme-toggle");
  let saved = null;
  try {
    saved = localStorage.getItem("vr.theme");
  } catch {
    /* ignore */
  }
  const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const apply = (theme) => {
    root.dataset.theme = theme;
    btn.textContent = theme === "dark" ? "Light" : "Dark";
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#000000" : "#ffffff";
  };
  apply(saved || (prefersDark ? "dark" : "light"));
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try {
      localStorage.setItem("vr.theme", next);
    } catch {
      /* ignore */
    }
  });
}

function updateClock() {
  const now = new Date();
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
  $("#sb-time").textContent = time;
  $("#lock-time").textContent = time;
  $("#lock-date").textContent = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
}

export function initUI() {
  setupTheme();
  updateClock();
  setInterval(updateClock, 15000);
  clearLog();
  $("#log-clear").addEventListener("click", clearLog);
  showCountdown(null);
}
