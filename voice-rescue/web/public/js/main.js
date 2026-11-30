// Starts the app.
// OWNER: Varshith (team lead)

import { initUI, showScreen, loadSettings, addLog } from "./ui.js";
import { initSpeak } from "./speak.js";
import { setupButtons } from "./simulator.js";

initUI();
initSpeak();
setupButtons();
showScreen(loadSettings() ? "idle" : "setup");
addLog("Voice Rescue ready · Demo mode: nothing is sent", "state");

// Offline support: caches the app so it opens without internet.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch((err) => console.warn("Service worker not registered:", err));
}
