// Phone simulator (power button, Action button, mic switch), emergency buttons and the "Try it" panel.
// OWNER: Member 2
// A web page can't read real hardware keys or listen while closed, so we simulate them here.

import {
  startEmergency, handleUserInput, cancelEmergency, markSafe, iCanHear,
  setIdleListening, backToIdle, refreshLocation,
} from "./state.js";
import { setDemoLocation } from "./location.js";
import { setSimulatedOffline } from "./alerts.js";
import { addLog, showScreen, setupForm } from "./ui.js";
import { speechSupported } from "./speech.js";

const HOLD_MS = 2000;
const $ = (sel) => document.querySelector(sel);

function setupPowerButton() {
  const btn = $("#power-btn");
  let timer = null;
  let startedAt = 0;

  const start = (e) => {
    if (e.type === "keydown" && e.key !== " " && e.key !== "Enter") return;
    if (e.repeat || timer) return;
    e.preventDefault();
    startedAt = Date.now();
    btn.classList.add("holding");
    timer = setTimeout(() => {
      timer = null;
      btn.classList.remove("holding");
      btn.classList.add("fired");
      setTimeout(() => btn.classList.remove("fired"), 600);
      startEmergency("power button (held 2 s)");
    }, HOLD_MS);
  };
  const end = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    btn.classList.remove("holding");
    if (Date.now() - startedAt < HOLD_MS) addLog("Power: keep holding for 2 seconds to start", "state");
  };

  btn.addEventListener("pointerdown", start);
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, end));
  btn.addEventListener("keydown", start);
  btn.addEventListener("keyup", end);
  btn.addEventListener("contextmenu", (e) => e.preventDefault()); // long-press menu on phones
}

function setupActionButton() {
  $("#action-btn").addEventListener("click", () => startEmergency("Action button"));
}

function setupMicSwitch() {
  const sw = $("#mic-switch");
  if (!speechSupported) {
    sw.disabled = true;
    $("#mic-state").textContent = "Not supported in this browser. Use Chrome.";
    return;
  }
  sw.addEventListener("change", () => setIdleListening(sw.checked));
}

function setupEmergencyButtons() {
  $("#cancel-btn").addEventListener("click", cancelEmergency);
  $("#safe-btn").addEventListener("click", markSafe);
  $("#hear-btn").addEventListener("click", iCanHear);
  document.querySelectorAll("[data-say]").forEach((btn) =>
    btn.addEventListener("click", () => handleUserInput(btn.dataset.say, { source: "tap", confidence: 1 }))
  );
  $("#call-112").addEventListener("click", (e) => {
    // Demo mode: never call 112 by accident.
    const ok = window.confirm("Demo mode: this opens your phone's dialer with 112.\nOnly continue if this is a real emergency.");
    if (!ok) e.preventDefault();
  });
  $("#done-back").addEventListener("click", backToIdle);
  $("#edit-setup").addEventListener("click", () => {
    setIdleListening(false);
    showScreen("setup");
  });
}

function setupTryIt() {
  // free text: type exactly what a person might say
  $("#say-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#say-input");
    const text = input.value.trim();
    if (!text) return;
    handleUserInput(text, { source: "tryit", confidence: 1 });
    input.value = "";
    showPhone();
  });

  document.querySelectorAll(".phrase[data-phrase]").forEach((btn) =>
    btn.addEventListener("click", () => {
      flash(btn);
      handleUserInput(btn.dataset.phrase, { source: "tryit", confidence: 1 });
    })
  );
  $('.phrase[data-sim="noise"]').addEventListener("click", (e) => {
    flash(e.currentTarget);
    handleUserInput("", { source: "tryit", confidence: 0.2 });
  });
  $('.phrase[data-sim="silence"]').addEventListener("click", (e) => {
    flash(e.currentTarget);
    addLog("Staying silent… after 10 s with no voice the phone switches to silent mode", "state");
  });
  $("#demo-location").addEventListener("change", (e) => {
    setDemoLocation(e.target.checked);
    addLog(e.target.checked ? "Demo location on: NH44, Shamshabad, Hyderabad" : "Demo location off: using real GPS", "gps");
    if (e.target.checked) refreshLocation();
  });
  $("#sim-offline").addEventListener("change", (e) => setSimulatedOffline(e.target.checked));
}

function flash(el) {
  el.classList.remove("sent");
  void el.offsetWidth;
  el.classList.add("sent");
  showPhone();
}

// On narrow screens the phone isn't pinned, so bring it into view to see the reaction.
function showPhone() {
  if (!window.matchMedia("(max-width: 980px)").matches) return;
  const top = $("#device").getBoundingClientRect().top;
  if (top < -120 || top > window.innerHeight * 0.4) {
    setTimeout(() => $("#device").scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  }
}

export function setupButtons() {
  setupPowerButton();
  setupActionButton();
  setupMicSwitch();
  setupEmergencyButtons();
  setupTryIt();
  setupForm(() => {
    addLog("Setup saved on this phone", "state");
    showScreen("idle");
  });
}
