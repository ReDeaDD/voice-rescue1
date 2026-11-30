// Speaks a line aloud in a calm, slow voice (browser speech synthesis).
// OWNER: Varshith (team lead)

import { LANG_CODE } from "./lines.js";

const RATE = 0.85; // calm and slow
export const ttsSupported = "speechSynthesis" in window;
let voices = [];

function loadVoices() {
  voices = ttsSupported ? window.speechSynthesis.getVoices() : [];
}

function findVoice(lang) {
  const code = LANG_CODE[lang];
  const norm = (v) => v.lang.replace("_", "-").toLowerCase();
  return (
    voices.find((v) => norm(v) === code.toLowerCase()) ||
    voices.find((v) => norm(v).startsWith(lang + "-")) ||
    null
  );
}

// Can this device speak this language? (If the voice list is empty, Chrome may still
// use the system voice for that language, so we let it try.)
export function canSpeak(lang) {
  if (!ttsSupported) return false;
  if (!voices.length) return true;
  return Boolean(findVoice(lang));
}

// Speaks and resolves when finished. Never rejects, so the emergency flow never gets stuck.
export function speak(text, lang = "en") {
  const readingMs = Math.max(1600, text.length * 80); // time to read the caption if audio fails
  return new Promise((resolve) => {
    if (!ttsSupported || !text) {
      setTimeout(resolve, readingMs);
      return;
    }
    let done = false;
    let guard = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(guard);
      resolve();
    };
    guard = setTimeout(finish, readingMs * 2 + 3000); // Chrome sometimes never fires onend
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = LANG_CODE[lang] || "en-IN";
      const voice = findVoice(lang);
      if (voice) {
        try {
          u.voice = voice;
        } catch {
          /* some browsers reject a voice: the lang code is enough */
        }
      }
      u.rate = RATE;
      u.pitch = 1;
      u.onend = finish;
      u.onerror = () => setTimeout(finish, readingMs); // keep the caption on screen long enough to read
      window.speechSynthesis.resume(); // un-stick Chrome if it was paused
      window.speechSynthesis.speak(u);
    } catch {
      setTimeout(finish, readingMs);
    }
  });
}

export function stopSpeaking() {
  try {
    if (ttsSupported) window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

export function initSpeak() {
  if (!ttsSupported) return;
  loadVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
}
