// Listens through the microphone and turns speech into text (Web Speech API).
// OWNER: Varshith (team lead)
//
// Notes for Chrome on Android:
//  - recognition stops by itself after a few seconds of silence, so we restart it in onend
//  - "confidence" is often 0 there, so state.js accepts any text that matches a keyword
//  - it needs internet: offline it fails with a "network" error and we switch to tap-only

import { LANG_CODE } from "./lines.js";

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const speechSupported = Boolean(SR);

let rec = null;
let wanted = false;   // should we be listening right now?
let running = false;  // is the browser recognizer actually running?
let lang = "en";
let onTextFn = null;
let onErrorFn = null;
let restartTimer = null;
let failures = 0;

function create() {
  rec = new SR();
  rec.continuous = false;
  rec.interimResults = false;
  rec.maxAlternatives = 3;

  rec.onstart = () => {
    running = true;
  };

  rec.onresult = (event) => {
    failures = 0;
    const result = event.results[event.results.length - 1];
    let best = result[0];
    for (let i = 1; i < result.length; i++) {
      if ((result[i].confidence || 0) > (best.confidence || 0)) best = result[i];
    }
    const confidence = typeof best.confidence === "number" ? best.confidence : 0;
    onTextFn?.(best.transcript.trim(), confidence, lang);
  };

  rec.onerror = (event) => {
    const err = event.error;
    if (err === "not-allowed" || err === "service-not-allowed") {
      wanted = false;
      onErrorFn?.("denied");
    } else if (err === "network") {
      wanted = false;
      onErrorFn?.("network");
    } else if (err === "audio-capture") {
      // mic busy (e.g. the voice note is recording): onend will retry
      failures += 1;
      if (failures > 20) {
        wanted = false;
        onErrorFn?.("no-mic");
      }
    }
    // "no-speech" and "aborted" are normal: silence is handled by state.js timers
  };

  rec.onend = () => {
    running = false;
    if (wanted) {
      clearTimeout(restartTimer);
      restartTimer = setTimeout(safeStart, failures ? 800 : 250);
    }
  };
}

function safeStart() {
  if (!wanted || running) return;
  if (!rec) create();
  rec.lang = LANG_CODE[lang] || "en-IN";
  try {
    rec.start();
  } catch {
    /* already starting: ignore */
  }
}

// Start listening. onText(text, confidence, lang) is called for every phrase heard.
export function startListening(onText, language = lang, onError) {
  if (!SR) {
    onError?.("unsupported");
    return false;
  }
  onTextFn = onText;
  onErrorFn = onError || null;
  const changed = language !== lang;
  lang = language;
  wanted = true;
  if (running) {
    if (changed) rec.abort(); // onend restarts it with the new language
    return true;
  }
  safeStart();
  return true;
}

export function stopListening() {
  wanted = false;
  clearTimeout(restartTimer);
  try {
    rec?.abort();
  } catch {
    /* ignore */
  }
}

export function isListening() {
  return wanted;
}
