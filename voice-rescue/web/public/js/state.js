// The brain: decides what happens next and when.
// OWNER: Varshith (team lead)
//
//   IDLE ──trigger──▶ ACTIVE ──"I am safe" / cancel──▶ DONE ──back──▶ IDLE
//
// While ACTIVE:
//   first 10 s  → False alarm window (button or cancel words)
//   always      → listen → understand → confirm serious facts → short first aid → follow-up
//   unclear     → retry other languages once → "Phir se boliye" → 4 big buttons
//   10 s quiet  → silent mode: "Help is coming…" every 15 s + "Tap if you can hear me"
//   every 30 s  → "Help is on the way"

import { speak, stopSpeaking, canSpeak } from "./speak.js";
import { startListening, stopListening, speechSupported } from "./speech.js";
import { understand } from "./keywords.js";
import { getLine, LANG_NAME } from "./lines.js";
import * as ui from "./ui.js";
import { getLocation } from "./location.js";
import { findHospitals } from "./hospitals.js";
import * as alerts from "./alerts.js";
import { recordVoiceNote, stopVoiceNote } from "./voicenote.js";

const TIMING = {
  CANCEL_WINDOW_S: 10,
  REASSURE_MS: 30000,
  SILENCE_MS: 10000,
  SILENT_REPEAT_MS: 15000,
  CONFIRM_MS: 6000,
  WAIT_FOR_GPS_MS: 3000, // alerts go out within 3 s even if GPS is slow; location follows
  VOICE_NOTE_MS: 10000,
};

// What to say for each situation, most urgent first.
// confirm = repeat the serious fact back before advising ("Aapko khoon aa raha hai, sahi?").
const TOPICS = {
  OTHER_NOT_BREATHING: { advice: "otherNotBreathing" },
  OTHER_DOWN: { advice: "otherPerson", question: "qOtherBreathing" }, // someone else is not responding
  BREATHING: { advice: "breathing", confirm: "confirmBreathing" },
  BLEEDING: { advice: "bleeding", confirm: "confirmBleeding" },
  CHEST: { advice: "chestPain", confirm: "confirmChest" },
  HEAD: { advice: "headInjury", confirm: "confirmHead" },
  NO_MOVE: { advice: "noMove", confirm: "confirmNoMove" },
  ARM: { advice: "armPain" },
  LEG: { advice: "legPain" },
  BURN: { advice: "burn" },
  STOMACH: { advice: "stomachPain" },
  EYE: { advice: "eyeInjury" },
  TRAPPED: { advice: "trapped" },
  VOMIT: { advice: "vomit" },
  DIZZY: { advice: "dizzy" },
  PAIN: { advice: "painStill" },
  FEAR: { advice: "calm" },
  COLD: { advice: "cold" },
  THIRST: { advice: "thirst" },
  WHERE: {}, // pain but we don't know where yet → ask "Where does it hurt?"
};
const TOPIC_ORDER = Object.keys(TOPICS);

// Follow-up questions. Each one is asked at most ONCE per emergency, so the assistant never repeats itself.
const QUESTIONS = {
  ask: { yes: () => askQuestion("askWhere"), no: () => askQuestion("askWhere", "okay") },
  askWhere: {}, // open question: the answer is a body part or symptom
  followUp: { yes: () => askQuestion("askWhere"), no: () => nextQuestion("good"), skip: () => !ctx.advised.size },
  qBleeding: { yes: () => addTopics(["BLEEDING"], false), no: () => nextQuestion("good"), skip: () => ctx.advised.has("BLEEDING") },
  qBreathing: { yes: () => nextQuestion("good"), no: () => addTopics(["BREATHING"], false), skip: () => ctx.advised.has("BREATHING") },
  qMove: { yes: () => nextQuestion("good"), no: () => addTopics(["NO_MOVE"], false), skip: () => ctx.advised.has("NO_MOVE") },
  qDizzy: { yes: () => addTopics(["DIZZY"], false), no: () => nextQuestion("good"), skip: () => ctx.advised.has("DIZZY") },
  qAlone: { yes: () => sayThenNext("withSomeone"), no: () => sayThenNext("alone") },
  qOtherBreathing: { yes: () => sayThenNext("otherBreathing"), no: () => addTopics(["OTHER_NOT_BREATHING"], false) },
};
const QUESTION_ORDER = ["followUp", "qBleeding", "qBreathing", "qMove", "qDizzy", "qAlone"];
const REASSURE = ["helpOnWay", "stayWithMe", "alone"];

// Lines that do NOT expect an answer: they must not restart the 10 s silence timer,
// or silent mode would never start.
const NOT_PROMPTS = new Set(["helpOnWay", "nearestHospital", "silent", "okay", "good", "listening", "keepGoing", "stayWithMe", "alone", "otherBreathing", "otherNotBreathing", "withSomeone", "cancelled", "safe"]);
const LANGS = ["hi", "te", "en"];
const DEFAULT_LANG = "en"; // starting language when setup says "Auto" or nothing is saved

const ctx = {
  phase: "IDLE",      // IDLE | ACTIVE | DONE
  id: 0,              // changes on every start/stop, so old async work knows to stop
  lang: "en",         // language we reply in (the one the person used most recently)
  listenLang: "en",   // language the recognizer is set to
  inCancelWindow: false,
  silent: false,
  speaking: false,
  micOk: speechSupported,
  idleListening: false,
  pending: null,      // waiting for an answer: { kind: "medical" | "safe" | "question", topic, key, timer }
  queue: [],          // situations still to handle: [{ topic, confirm }]
  advised: new Set(), // situations already advised
  asked: new Set(),   // questions already asked (never asked twice)
  bystander: false,   // the speaker is helping someone else
  lastKey: null,      // last line queued, to avoid saying the same thing twice in a row
  reassureIdx: 0,
  retryLangs: [],
  retrying: false,
  notHeardSaid: false,
  location: null,
  hospital: null,
  callStarted: false, callHasLocation: false,
  familyStarted: false, familyHasLocation: false,
  timers: {},
  chain: Promise.resolve(),
  voiceNoted: new Set(),
  wakeLock: null,
};

// ---------------- small helpers ----------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isLive = (id) => ctx.phase === "ACTIVE" && id === ctx.id;

function setTimer(name, fn, ms, repeat = false) {
  clearTimer(name);
  ctx.timers[name] = repeat ? setInterval(fn, ms) : setTimeout(fn, ms);
}
function clearTimer(name) {
  clearTimeout(ctx.timers[name]);
  clearInterval(ctx.timers[name]);
  delete ctx.timers[name];
}
function clearAllTimers() {
  Object.keys(ctx.timers).forEach(clearTimer);
}
function savedLang() {
  const s = ui.loadSettings();
  return s?.lang && s.lang !== "auto" ? s.lang : null;
}
function settingsOrDefault() {
  return ui.loadSettings() || { name: "User", phone: "", contacts: [], lang: DEFAULT_LANG };
}

// ---------------- talking ----------------
// Lines are spoken one after another. The mic pauses while the phone talks so it doesn't hear itself.
function say(key, vars = {}) {
  const id = ctx.id;
  ctx.lastKey = key;
  ctx.chain = ctx.chain
    .then(async () => {
      if (!isLive(id)) return;
      const lang = ctx.lang;
      const text = getLine(key, lang, vars);
      let spokenText = text;
      let spokenLang = lang;
      if (!canSpeak(lang)) {
        spokenText = getLine(key, "en", vars);
        spokenLang = "en";
        if (!ctx.voiceNoted.has(lang)) {
          ctx.voiceNoted.add(lang);
          ui.addLog(`No ${LANG_NAME[lang]} voice installed on this device: speaking English, showing ${LANG_NAME[lang]} text.`, "voice");
        }
      }
      pauseListening();
      ui.showText(text, lang);
      ctx.speaking = true;
      try {
        await speak(spokenText, spokenLang);
      } finally {
        // whatever happens with audio, the assistant keeps listening
        ctx.speaking = false;
        if (isLive(id)) resumeListening(!NOT_PROMPTS.has(key));
      }
    })
    .catch((err) => console.error("[say]", err));
  return ctx.chain;
}

// ---------------- listening ----------------
function pauseListening() {
  if (ctx.micOk) stopListening();
  ui.setListening(false);
}

// afterPrompt: the line just spoken expects an answer, so (re)start the 10 s silence timer
function resumeListening(afterPrompt = false) {
  if (ctx.phase !== "ACTIVE") return;
  if (ctx.micOk) {
    const ok = startListening(onVoice, ctx.listenLang, onMicError);
    ui.setListening(ok && ctx.micOk);
  }
  if (afterPrompt && !ctx.silent && !blocking()) armSilence();
}

// waiting for a yes/no that has its own timer (confirm / safe)? Plain questions don't block silence.
function blocking() {
  return Boolean(ctx.pending && ctx.pending.kind !== "question");
}

function armSilence() {
  setTimer("silence", enterSilent, TIMING.SILENCE_MS);
}

function onVoice(text, confidence) {
  handleUserInput(text, { confidence, source: "voice" });
}

function onMicError(reason) {
  if (!ctx.micOk) return;
  ctx.micOk = false;
  stopListening();
  ui.setListening(false);
  const msg = {
    network: "Voice needs internet. Use the buttons below.",
    denied: "Microphone is blocked. Use the buttons below.",
    unsupported: "Voice isn't supported in this browser. Use the buttons below.",
    "no-mic": "Microphone isn't working. Use the buttons below.",
  }[reason] || "Microphone unavailable. Use the buttons below.";
  ui.addLog(`Microphone: ${reason}. Switching to tap-only.`, "state");
  if (ctx.phase === "ACTIVE") {
    ui.showBanner(msg, "mic");
    ui.setTapOnly(true);
  } else {
    ctx.idleListening = false;
    ui.setMicSwitch(false, msg.replace(" Use the buttons below.", ""));
  }
}

// ---------------- Step 1: the trigger acts immediately ----------------
export function startEmergency(source = "button", detectedLang = null) {
  if (ctx.phase === "ACTIVE") return;
  stopListening(); // stop lock-screen listening

  const id = ++ctx.id;
  Object.assign(ctx, {
    phase: "ACTIVE",
    inCancelWindow: true,
    silent: false,
    speaking: false,
    micOk: speechSupported,
    pending: null,
    queue: [],
    advised: new Set(),
    asked: new Set(),
    bystander: false,
    lastKey: null,
    reassureIdx: 0,
    retryLangs: [],
    retrying: false,
    notHeardSaid: false,
    location: null,
    hospital: null,
    callStarted: false, callHasLocation: false,
    familyStarted: false, familyHasLocation: false,
    chain: Promise.resolve(),
  });
  ctx.lang = detectedLang || savedLang() || DEFAULT_LANG;
  ctx.listenLang = ctx.lang;

  const settings = settingsOrDefault();
  const time = new Date();

  ui.resetEmergency();
  ui.showScreen("emergency");
  ui.startElapsed();
  ui.setTapOnly(!speechSupported);
  if (!speechSupported) ui.showBanner("Voice isn't supported in this browser. Use the buttons below.", "mic");
  ui.addLog(`Emergency triggered by ${source}`, "trigger");
  navigator.vibrate?.([300, 120, 300]);
  requestWakeLock();

  // Three things at the same moment: call 112, alert family, capture location.
  const locationPromise = getLocation()
    .then((loc) => {
      if (isLive(id)) onLocation(id, loc, time);
      return loc;
    })
    .catch((err) => {
      if (isLive(id)) onLocationFailed(err);
      return null;
    });
  ui.setRow("location", { state: "active", note: "Getting GPS…" });
  runCall(id, time, locationPromise);
  runFamily(id, settings, time, locationPromise);

  // Step 2: False alarm window (nothing waits for it)
  startCancelWindow(id);

  // Step 3: speak at once
  askQuestion("ask");

  // Step 4: reassurance every 30 s
  setTimer(
    "reassure",
    () => {
      if (isLive(id) && !ctx.silent && !blocking() && !ctx.speaking) reassure();
    },
    TIMING.REASSURE_MS,
    true
  );
}

async function runCall(id, time, locationPromise) {
  ui.setRow("call", { state: "active", note: "Dialing 112…" });
  const loc = await Promise.race([locationPromise, sleep(TIMING.WAIT_FOR_GPS_MS)]);
  if (!isLive(id)) return;
  ctx.callStarted = true;
  ctx.callHasLocation = Boolean(loc);
  await alerts.call112({ location: loc, time });
  if (!isLive(id)) return;
  ui.setRow("call", { state: "done", note: ctx.callHasLocation ? "Connected · dispatch packet sent" : "Connected · location to follow" });
}

async function runFamily(id, settings, time, locationPromise) {
  ui.setRow("family", { state: "active", note: "Sending…" });
  const loc = await Promise.race([locationPromise, sleep(TIMING.WAIT_FOR_GPS_MS)]);
  if (!isLive(id)) return;
  ctx.familyStarted = true;
  ctx.familyHasLocation = Boolean(loc);
  const res = alerts.sendFamilyAlert({ location: loc, time });
  if (!res.count) {
    ui.setRow("family", { state: "failed", note: "No contacts saved. Add them in setup." });
    return;
  }
  const who = `${res.count} contact${res.count > 1 ? "s" : ""}`;
  const base = res.queued ? `Queued for ${who} (offline)` : `SMS sent to ${who}`;
  ui.setRow("family", { state: res.queued ? "queued" : "done", note: `${base} · recording voice note` });

  // automatic 10-second voice note
  const blob = await recordVoiceNote(TIMING.VOICE_NOTE_MS);
  if (!isLive(id)) return;
  if (blob) {
    alerts.sendVoiceNote(blob);
    ui.setRow("family", { note: `${base} + 10 s voice note` });
  } else {
    ui.setRow("family", { note: `${base} · voice note unavailable` });
  }
}

function onLocation(id, loc, time) {
  ctx.location = loc;
  ui.setRow("location", {
    state: "done",
    note: loc.demo ? `Demo location · ${loc.label}` : `Accurate to about ${Math.round(loc.accuracy)} m`,
  });
  ui.addLog(`Location: ${loc.mapsLink}${loc.demo ? " (demo)" : ""}`, "gps");
  ui.showBanner(null, "gps");
  // if alerts already went out without a location, send it now
  if (ctx.callStarted && !ctx.callHasLocation) {
    ctx.callHasLocation = true;
    alerts.sendLocationTo112(loc);
  }
  if (ctx.familyStarted && !ctx.familyHasLocation) {
    ctx.familyHasLocation = true;
    alerts.sendFamilyLocation(loc);
  }
  runHospitals(id, loc, time);
}

function onLocationFailed(err) {
  ui.setRow("location", { state: "failed", note: `Unavailable: ${err.message}` });
  ui.setRow("hospital", { state: "failed", note: "Needs location · 112 will dispatch" });
  ui.showBanner("Location unavailable. Turn on GPS. (Judges: switch on “Use demo location” in Try it.)", "gps");
  ui.addLog(`GPS failed: ${err.message}`, "gps");
}

// Called when the demo location is switched on during an emergency without a location.
export function refreshLocation() {
  if (ctx.phase !== "ACTIVE" || ctx.location) return;
  const id = ctx.id;
  ui.setRow("location", { state: "active", note: "Getting GPS…" });
  ui.setRow("hospital", { state: "pending", note: "" });
  getLocation()
    .then((loc) => isLive(id) && onLocation(id, loc, new Date()))
    .catch((err) => isLive(id) && onLocationFailed(err));
}

// Step 5: nearest help
async function runHospitals(id, loc, time) {
  ui.setRow("hospital", { state: "active", note: "Searching OpenStreetMap…" });
  let list = [];
  try {
    list = await findHospitals(loc.lat, loc.lng);
  } catch (err) {
    ui.addLog(`Hospital search failed: ${err.message || err}`, "hospital");
  }
  if (!isLive(id)) return;
  if (!list.length) {
    ui.setRow("hospital", { state: "failed", note: alerts.isOnline() ? "None found nearby · 112 will dispatch" : "Offline · 112 will dispatch" });
    return;
  }
  ui.showHospitals(list);
  const nearest = list[0];
  ctx.hospital = nearest;
  const res = alerts.alertHospital({ hospital: nearest, location: loc, time });
  const note = `${nearest.name} · ${nearest.distanceKm} km${res === "no-phone" ? " · no phone listed" : ""}${nearest.cached ? " · saved list" : ""}`;
  ui.setRow("hospital", { state: res === "queued" ? "queued" : res === "no-phone" ? "failed" : "done", note });
  say("nearestHospital", { name: nearest.name, km: nearest.distanceKm });
}

// ---------------- Step 2: False alarm window ----------------
function startCancelWindow(id) {
  let left = TIMING.CANCEL_WINDOW_S;
  ui.showCountdown(left);
  setTimer(
    "cancel",
    () => {
      if (!isLive(id)) return clearTimer("cancel");
      left -= 1;
      if (left <= 0) {
        clearTimer("cancel");
        ctx.inCancelWindow = false;
        ui.showCountdown(null);
        ui.addLog("False alarm window closed", "state");
      } else {
        ui.showCountdown(left);
      }
    },
    1000,
    true
  );
}

// ---------------- Step 4: understanding what the person says ----------------
// source: "voice" | "tryit" | "tap"
export function handleUserInput(rawText = "", { confidence = 1, source = "tryit" } = {}) {
  const text = String(rawText || "").trim();
  const u = understand(text, ctx.lang);
  const I = u.intents;
  const spokenLang = text && source !== "tap" ? u.lang : null;
  const tag = describe(u);

  // ----- phone is locked: only trigger words matter -----
  if (ctx.phase !== "ACTIVE") {
    if (ctx.phase === "DONE") return;
    if (text) ui.addLog(`Heard (${source}): “${text}”${tag}`, "heard");
    if (I.has("TRIGGER")) startEmergency(source === "voice" ? "voice phrase" : "Try it phrase", spokenLang);
    return;
  }

  const detail = source === "voice" ? `, ${ctx.listenLang}-IN, confidence ${confidence.toFixed(2)}` : "";
  ui.addLog(`Heard (${source}${detail}): “${text || "…"}”${tag}`, "heard");

  // any response ends silent mode
  if (ctx.silent && (text || source === "tap")) exitSilent();

  // cancel words only work inside the 10 s window
  if (I.has("CANCEL")) {
    if (ctx.inCancelWindow) return cancelEmergency();
    ui.addLog("Cancel word ignored: the 10 s window has closed. Use “I am safe”.", "state");
  }

  // a deliberate tap on "I am okay" ends it; a spoken "I am okay" is confirmed first
  if (source === "tap" && I.has("SAFE")) return markSafe();

  const topics = topicsFrom(u);
  const yes = I.has("YES");
  const no = I.has("NO");
  const safe = I.has("SAFE");
  const understood = topics.length || yes || no || safe || I.has("TRIGGER") || I.has("CANCEL") || pendingAnswer(u) !== null;

  if (!understood) {
    const poorAudio = !text || (confidence > 0 && confidence < 0.5);
    if (poorAudio) return notHeard(source);
    return unclearButHeard();
  }

  // understood: reset noise handling and reply in the language they just used
  ctx.retrying = false;
  ctx.retryLangs = [];
  if (spokenLang) ctx.lang = spokenLang;
  ctx.listenLang = ctx.lang;
  if (!ctx.silent) ui.showPanel(null);

  let remaining = topics;
  const p = ctx.pending;
  if (p?.kind === "safe") {
    if (yes) return resolvePending(true);
    resolvePending(false, { quiet: topics.length > 0 });
  } else if (p?.kind === "medical") {
    if (safe && !yes) {
      resolvePending(false, { quiet: true }); // "I am okay" while asked about a symptom
    } else if (yes || no || topics.length) {
      // a symptom said without yes/no counts as yes (safest)
      const answer = yes || topics.includes(p.topic) || !no;
      remaining = topics.filter((t) => t !== p.topic);
      resolvePending(answer, { quiet: remaining.length > 0 });
    }
  } else if (p?.kind === "question") {
    const answer = pendingAnswer(u);
    if (p.key === "qOtherBreathing" && answer !== null) return resolvePending(answer);
    if (topics.length) ctx.pending = null; // they answered with information: act on it below
    else if (answer !== null) return resolvePending(answer);
  } else if (!topics.length && !safe) {
    // "haan", "help!" with nothing pending: keep them company, ask the next useful thing
    return nextQuestion(REASSURE.includes(ctx.lastKey) ? null : pickReassure());
  }

  if (safe) return askSafe();
  if (remaining.length) addTopics(remaining, !u.other); // repeat the first serious fact back (misheard input)
  if (!ctx.speaking && !blocking() && !ctx.silent) armSilence();
}

// Turns understanding into situations to handle, e.g. "pain" + "hand" → ARM.
function topicsFrom(u) {
  const I = u.intents;
  const B = u.body;
  const neg = u.negated;
  const pain = (I.has("PAIN") && !neg.has("PAIN")) || I.has("FRACTURE");
  const bleed = I.has("BLEEDING") && !neg.has("BLEEDING");
  const t = new Set();

  if (u.other && (I.has("UNCONSCIOUS") || (I.has("BREATHING") && neg.has("BREATHING")))) {
    t.add(I.has("BREATHING") && neg.has("BREATHING") ? "OTHER_NOT_BREATHING" : "OTHER_DOWN");
  }
  if (I.has("BREATHING") && !u.other) t.add("BREATHING");
  if (bleed) t.add("BLEEDING");
  if (B.has("CHEST") && (pain || I.has("BREATHING"))) t.add("CHEST");
  if (I.has("HEAD_HIT") || ((pain || bleed) && B.has("HEAD"))) t.add("HEAD");
  if (I.has("NO_MOVE") || (pain && B.has("BACK"))) t.add("NO_MOVE");
  if (pain && B.has("ARM")) t.add("ARM");
  if (pain && B.has("LEG")) t.add("LEG");
  if (I.has("BURN")) t.add("BURN");
  if (pain && B.has("STOMACH")) t.add("STOMACH");
  if ((pain || bleed) && B.has("EYE")) t.add("EYE");
  if (pain && B.has("FACE")) t.add("PAIN");
  if (I.has("TRAPPED")) t.add("TRAPPED");
  if (I.has("VOMIT")) t.add("VOMIT");
  if ((I.has("DIZZY") && !neg.has("DIZZY")) || (I.has("UNCONSCIOUS") && !u.other)) t.add("DIZZY");
  if (I.has("FEAR")) t.add("FEAR");
  if (I.has("COLD")) t.add("COLD");
  if (I.has("THIRST")) t.add("THIRST");

  // a body part on its own ("my leg", answering "where does it hurt?") means it's hurt there
  if (!t.size && B.size && !neg.has("PAIN") && !I.has("YES") && !I.has("NO")) {
    return topicsFrom({ ...u, intents: new Set([...I, "PAIN"]) });
  }
  if (pain && !t.size) t.add(ctx.asked.has("askWhere") ? "PAIN" : "WHERE");
  return TOPIC_ORDER.filter((k) => t.has(k));
}

// yes / no / null (not an answer) for the question being asked
function pendingAnswer(u) {
  const p = ctx.pending;
  if (!p) return null;
  const I = u.intents;
  if (p.key === "qOtherBreathing") {
    if (I.has("YES") || (I.has("BREATHING") && !u.negated.has("BREATHING") && !I.has("NO"))) return true;
    if (I.has("NO") || u.negated.has("BREATHING")) return false;
    return null;
  }
  if (I.has("YES")) return true;
  if (I.has("NO")) return false;
  return null;
}

function describe(u) {
  const parts = [...u.intents];
  if (u.body.size) parts.push(`body: ${[...u.body].join("+")}`);
  if (u.negated.size) parts.push(`not: ${[...u.negated].join("+")}`);
  if (u.other) parts.push("someone else");
  return parts.length ? ` → ${parts.join(", ")}` : "";
}

// Queue situations; only the first serious one is repeated back for confirmation.
function addTopics(topics, confirmFirst = true) {
  let confirmUsed = !confirmFirst;
  for (const topic of topics) {
    if (ctx.queue.some((q) => q.topic === topic) || ctx.pending?.topic === topic) continue;
    const confirm = !confirmUsed && Boolean(TOPICS[topic]?.confirm) && !ctx.advised.has(topic);
    if (confirm) confirmUsed = true;
    ctx.queue.push({ topic, confirm });
  }
  nextTopic();
}

function nextTopic() {
  if (ctx.phase !== "ACTIVE" || ctx.pending) return;
  if (!ctx.queue.length) return nextQuestion();
  const { topic, confirm } = ctx.queue.shift();
  if (topic === "WHERE") {
    if (!ctx.asked.has("askWhere")) return askQuestion("askWhere");
    return nextTopic();
  }
  if (confirm) {
    ctx.pending = { kind: "medical", topic, timer: null };
    const id = ctx.id;
    say(TOPICS[topic].confirm).then(() => {
      if (!isLive(id) || ctx.pending?.topic !== topic) return;
      ctx.pending.timer = setTimeout(() => {
        if (ctx.pending?.topic === topic) {
          ui.addLog("No answer: assuming yes and giving the safest advice", "state");
          resolvePending(true);
        }
      }, TIMING.CONFIRM_MS);
    });
    return;
  }
  giveAdvice(topic);
}

function giveAdvice(topic) {
  const def = TOPICS[topic];
  if (ctx.advised.has(topic)) {
    if (ctx.lastKey !== "keepGoing") say("keepGoing"); // already told them: don't repeat the whole line
  } else {
    ctx.advised.add(topic);
    say(def.advice);
  }
  if (topic === "OTHER_DOWN" || topic === "OTHER_NOT_BREATHING") ctx.bystander = true;
  if (def.question && !ctx.asked.has(def.question)) {
    // the advice line already ends with this question ("…Are they breathing?")
    ctx.asked.add(def.question);
    ctx.pending = { kind: "question", key: def.question };
    return;
  }
  nextTopic(); // next situation, or one follow-up question
}

function resolvePending(answer, { quiet = false } = {}) {
  const p = ctx.pending;
  if (!p) return;
  clearTimeout(p.timer);
  ctx.pending = null;
  if (p.kind === "safe") {
    if (answer) return markSafe();
    if (!quiet) say(pickReassure());
    return nextTopic();
  }
  if (p.kind === "medical") {
    if (answer) return giveAdvice(p.topic);
    if (!quiet) say("okay");
    return nextTopic();
  }
  const q = QUESTIONS[p.key] || {};
  if (answer === true && q.yes) return q.yes();
  if (answer === false && q.no) return q.no();
  return nextTopic();
}

// Ask a question once. `before` is an optional short line first ("Okay.").
function askQuestion(key, before = null) {
  if (before) say(before);
  ctx.asked.add(key);
  ctx.pending = { kind: "question", key };
  say(key);
}

// One follow-up: the next useful question not asked yet. When all are asked, just reassure.
function nextQuestion(before = null) {
  if (before) say(before);
  if (ctx.phase !== "ACTIVE" || ctx.pending || ctx.queue.length) return;
  if (ctx.bystander) {
    if (!before) reassure(); // helping someone else: no questions about themselves
    return;
  }
  // nothing known yet → ask where it hurts before anything else
  if (!ctx.advised.size && !ctx.asked.has("askWhere")) return askQuestion("askWhere");
  const key = QUESTION_ORDER.find((k) => !ctx.asked.has(k) && !QUESTIONS[k].skip?.());
  if (key) return askQuestion(key);
  if (!before) reassure();
}

function sayThenNext(key) {
  say(key);
  nextQuestion();
}

function pickReassure() {
  let key = REASSURE[ctx.reassureIdx++ % REASSURE.length];
  if (key === ctx.lastKey) key = REASSURE[ctx.reassureIdx++ % REASSURE.length];
  return key;
}

function reassure() {
  say(pickReassure());
}

function askSafe() {
  if (ctx.pending) clearTimeout(ctx.pending.timer);
  ctx.pending = { kind: "safe", timer: null };
  const id = ctx.id;
  say("confirmSafe").then(() => {
    if (!isLive(id) || ctx.pending?.kind !== "safe") return;
    ctx.pending.timer = setTimeout(() => {
      if (ctx.pending?.kind === "safe") {
        ui.addLog("No answer: staying with the person", "state");
        resolvePending(false);
      }
    }, TIMING.CONFIRM_MS);
  });
}

// Clear speech we don't understand: never repeat the same question, just keep the conversation going.
function unclearButHeard() {
  ctx.retrying = false;
  ctx.retryLangs = [];
  if (ctx.pending?.kind === "question") ctx.pending = null; // treat it as unanswered, move on
  // a short acknowledgement, never the same one twice in a row
  ctx.ackIdx = (ctx.ackIdx || 0) + 1;
  say(ctx.ackIdx % 2 ? "listening" : "okay");
  if (!blocking()) nextQuestion();
  if (!ctx.speaking && !blocking() && !ctx.silent) armSilence();
}

// Bad audio (noise, low confidence): retry the recognizer in the other two languages once,
// then say "Phir se boliye" ONCE and show the big buttons as a backup.
function notHeard(source) {
  if (source === "voice" && ctx.micOk) {
    if (!ctx.retrying) {
      ctx.retrying = true;
      ctx.retryLangs = LANGS.filter((l) => l !== ctx.listenLang);
    }
    if (ctx.retryLangs.length) {
      ctx.listenLang = ctx.retryLangs.shift();
      ui.addLog(`Unclear audio: trying recognition in ${ctx.listenLang}-IN`, "state");
      if (!ctx.speaking) {
        startListening(onVoice, ctx.listenLang, onMicError);
        armSilence();
      }
      return;
    }
  }
  ctx.retrying = false;
  ctx.retryLangs = [];
  ctx.listenLang = ctx.lang;
  if (!ctx.notHeardSaid) {
    ctx.notHeardSaid = true;
    say("notHeard");
  }
  ui.showPanel("noisy"); // bad audio never stops the alerts
  if (!ctx.speaking && !blocking() && !ctx.silent) armSilence(); // they made a sound: not silent
}

// ---------------- Silence ----------------
function enterSilent() {
  if (ctx.phase !== "ACTIVE" || ctx.silent) return;
  // still talking or waiting for a yes/no: check again shortly
  if (ctx.speaking || blocking()) return setTimer("silence", enterSilent, 2000);
  if (ctx.pending?.kind === "question") ctx.pending = null;
  ctx.silent = true;
  ui.addLog("10 s without a voice: assuming the person cannot speak", "state");
  ui.showPanel("silent");
  say("silent");
  setTimer(
    "silentRepeat",
    () => {
      if (ctx.silent && !ctx.speaking) say("silent");
    },
    TIMING.SILENT_REPEAT_MS,
    true
  );
}

function exitSilent() {
  ctx.silent = false;
  clearTimer("silentRepeat");
  ui.showPanel(null);
  ui.addLog("Person responded: leaving silent mode", "state");
}

// "Tap if you can hear me"
export function iCanHear() {
  if (ctx.phase !== "ACTIVE") return;
  ui.addLog("Heard (tap): can hear the assistant", "heard");
  if (ctx.silent) exitSilent();
  say("hearYou");
  if (!ctx.asked.has("askWhere")) askQuestion("askWhere");
  else nextQuestion();
}

// ---------------- Endings ----------------
export function cancelEmergency() {
  if (ctx.phase !== "ACTIVE" || !ctx.inCancelWindow) return;
  finish("cancelled");
}

// Step 6
export function markSafe() {
  if (ctx.phase !== "ACTIVE") return;
  finish("safe");
}

function finish(kind) {
  const lang = ctx.lang;
  const hospital = ctx.hospital;
  ctx.phase = "DONE";
  ctx.id += 1; // every pending async step sees this and stops
  clearAllTimers();
  if (ctx.pending) clearTimeout(ctx.pending.timer);
  ctx.pending = null;
  ctx.queue = [];
  ctx.chain = Promise.resolve();
  stopListening();
  stopSpeaking();
  stopVoiceNote();
  releaseWakeLock();
  ui.setListening(false);
  ui.stopElapsed();
  ui.showCountdown(null);

  if (kind === "cancelled") {
    alerts.endCall112("false alarm");
    alerts.sendFalseAlarm({ hospital });
    ui.addLog("Emergency cancelled as a false alarm", "trigger");
    ui.showDone({
      eyebrow: "Alert cancelled",
      title: "False alarm",
      body: "The 112 call was ended and your contacts were told: “False alarm, please ignore.”",
    });
  } else {
    alerts.sendSafe({ hospital });
    ui.addLog("Person marked safe. Assistant stopped.", "trigger");
    ui.showDone({
      eyebrow: "Emergency closed",
      title: "You are safe",
      body: "Your family has been told. The assistant has stopped.",
    });
  }
  const key = kind === "cancelled" ? "cancelled" : "safe";
  const useLang = canSpeak(lang) ? lang : "en";
  speak(getLine(key, useLang), useLang);
}

export function backToIdle() {
  ctx.phase = "IDLE";
  ui.showScreen("idle");
  if (ctx.idleListening) setIdleListening(true);
}

// ---------------- Lock screen: always-listening mic ----------------
export function setIdleListening(on) {
  ctx.idleListening = on;
  if (ctx.phase !== "IDLE") return;
  if (!on) {
    stopListening();
    ui.setMicSwitch(false);
    return;
  }
  ctx.micOk = speechSupported;
  const ok = startListening((text, confidence) => handleUserInput(text, { confidence, source: "voice" }), savedLang() || DEFAULT_LANG, onMicError);
  if (ok) ui.setMicSwitch(true);
}

// ---------------- Keep the screen awake during an emergency ----------------
async function requestWakeLock() {
  try {
    ctx.wakeLock = await navigator.wakeLock?.request("screen");
  } catch {
    /* not supported or not allowed */
  }
}
function releaseWakeLock() {
  try {
    ctx.wakeLock?.release();
  } catch {
    /* ignore */
  }
  ctx.wakeLock = null;
}
