# Voice Rescue 🚑

A voice-first emergency assistant for road accidents in India. One spoken phrase starts the 112 call, alerts family and shares live location. Then a calm voice guides basic first aid in **Telugu, Hindi or English**, even when all three are mixed in one sentence.

This repo is the **prototype**: a mobile web app for Chrome on Android, with a phone simulator for the triggers.

> **Demo mode:** nothing is ever sent. The 112 call, SMS and hospital alert are simulated and shown in the **Demo log**. The "Tap to call 112" button asks for confirmation before it opens the phone's dialer.

---

## Run it

**With Docker**
```bash
docker compose up --build
```
Open **http://localhost:8080** in Chrome.

**Without Docker** (VS Code): right-click `web/public/index.html` → **Open with Live Server**.

**On a phone:** the mic and GPS only work on `https://` (or `localhost`). Deploy `web/public` to Vercel, Netlify or GitHub Pages and open that link in Chrome on Android.

---

## How to test (judges)

1. **Setup** (once): name, up to 3 contacts, language (**English by default**; Auto also starts in English).
2. **Trigger** in any of these ways:
   - hold the **power button** for 2 s (right side of the phone)
   - press the **Action button** (left side)
   - switch on the **always-listening mic** and say *"accident ho gaya"*
   - click a phrase in **Try it** (no microphone needed)
3. Watch the 4 rows tick (112 · family · location · hospital) and the assistant start talking.
4. In **Try it**, type anything in **Say anything** (e.g. "my hand is hurting badly"), or play through the examples, answers, *ruko* (cancel), traffic noise, silence and offline.
5. No GPS on your laptop? Switch on **Use demo location** (NH44, Shamshabad).

---

## What happens

| Step | What the app does |
|---|---|
| 1. Trigger | Phrase, power hold, Action button or Try it |
| 2. All at once | Simulated 112 call + dispatch packet, SMS to family + 10 s voice note, GPS, nearest hospital alerted |
| 3. False alarm | 10 s to cancel: button, or *cancel / stop / ruko / कैंसल / రద్దు* |
| 4. Talk | *"Aap bol sakte ho? Kahan se khoon aa raha hai?"* in the person's language |
| 5. Guide | The person talks in their own words ("I have pain in my hands", "mera pair toot gaya", "నా కాలికి దెబ్బ తగిలింది"). It repeats serious facts back, gives one short instruction, then asks one follow-up question it hasn't asked before. "Help is on the way" every 30 s |
| 6. Nearest help | 3 nearest hospitals/clinics (OpenStreetMap). The nearest is read aloud and alerted |
| 7. I am safe | Family (and hospital) told, assistant stops |

**What it understands (voice first, any mix of Hindi / Telugu / English)**

- **What happened:** pain, bleeding, broken bone, head injury, can't breathe, can't move, burn, vomiting, dizzy, stuck in the vehicle, scared, cold, thirsty
- **Where:** hand/arm, leg/foot, head, chest, stomach, neck/back, eye, face
- **Who:** the person themselves, or someone else ("my friend is not responding" → bystander guidance)
- **No / not:** "khoon nahi aa raha", "no pain", "noppi ledu" are understood as *not*
- **Follow-up questions** (each asked only once): where it hurts → anywhere else → bleeding → breathing → fingers and toes → dizzy → anyone with you. When all are answered it just reassures.
- Clear speech it doesn't understand gets a short "I am listening" and the next question. The 4 big buttons appear **only** for bad audio or no microphone.

**When things go wrong**

| Problem | Behaviour |
|---|---|
| Noise / low confidence | Retry recognition in the other 2 languages, then say *"Mujhe sunayi nahi diya"* once and show 4 big buttons |
| No answer to "…sahi?" | Assume yes and give the safest advice |
| 10 s of silence | *"Help is coming. Your location has been shared"* every 15 s + "Tap if you can hear me" |
| No mic / no speech support | Large message + tap-only buttons, 112 always visible |
| No GPS | Large message, alerts still go out, location follows when available |
| Offline | Family and hospital alerts are queued and sent when back online. A false alarm removes queued alerts that never went out |
| No Telugu/Hindi voice on the device | Speaks English, still shows the text in the person's language |

---

## Project structure

```
voice-rescue/
├── docker-compose.yml
├── README.md
└── web/
    ├── Dockerfile
    ├── nginx.conf
    └── public/
        ├── index.html        screens + Try it + log
        ├── styles.css        design tokens (FigureAI reference) + layout
        ├── manifest.json
        ├── sw.js             offline cache
        └── js/
            ├── main.js       starts the app
            ├── state.js      the brain: flow, timers, decisions
            ├── keywords.js   understands Hindi / Telugu / English (mixed)
            ├── lines.js      everything the assistant says, in 3 languages
            ├── speak.js      voice out (speech synthesis)
            ├── speech.js     voice in (speech recognition)
            ├── ui.js         everything on screen
            ├── simulator.js  power / Action / mic buttons, Try it
            ├── location.js   GPS + map link
            ├── hospitals.js  nearest hospitals (OpenStreetMap Overpass)
            ├── alerts.js     112, SMS, hospital alert, offline queue
            └── voicenote.js  10 s voice note (MediaRecorder)
```

## Team and function contracts

Files talk to each other by calling these functions. **Never rename one without telling the team.**

| Owner | File | Functions others call |
|---|---|---|
| Varshith (lead) | `state.js` | `startEmergency(source)`, `handleUserInput(text, { confidence, source })`, `cancelEmergency()`, `markSafe()`, `iCanHear()`, `setIdleListening(on)`, `backToIdle()`, `refreshLocation()` |
| | `keywords.js` | `findIntents(text)`, `findIntent(text)`, `detectLang(text)` |
| | `lines.js` | `getLine(key, lang, vars)` |
| | `speak.js` | `speak(text, lang)`, `stopSpeaking()`, `canSpeak(lang)` |
| | `speech.js` | `startListening(onText, lang, onError)`, `stopListening()` |
| Member 2 | `ui.js` | `showScreen(name)`, `showPanel(name)`, `showText(text, lang)`, `setRow(row, { state, note })`, `showHospitals(list)`, `showCountdown(n)`, `showBanner(text)`, `addLog(text, kind)`, `loadSettings()` |
| | `simulator.js` | `setupButtons()` |
| Member 3 | `location.js` | `getLocation()`, `setDemoLocation(on)` |
| | `hospitals.js` | `findHospitals(lat, lng)` |
| | `alerts.js` | `call112()`, `sendFamilyAlert()`, `alertHospital()`, `sendFalseAlarm()`, `sendSafe()`, `setSimulatedOffline(on)` |
| | `voicenote.js` | `recordVoiceNote(ms)`, `stopVoiceNote()` |

## Git workflow

- `main` holds the stable demo, `dev` is where work is merged, and each task gets its own `feature/<task>` branch.
- Open a Pull Request into `dev` and get 1 review. When `dev` works end to end, the lead merges `dev → main`.
- Commit style: `feat:`, `fix:`, `style:`, `refactor:`, `docs:`, `chore:`

## Tech stack (prototype)

| Layer | Tech |
|---|---|
| App | Plain HTML, CSS, JavaScript (ES modules), no build step |
| Voice in | Web Speech API (`hi-IN`, `te-IN`, `en-IN`) |
| Voice out | `speechSynthesis`, slow rate |
| Location | Geolocation API |
| Hospitals | OpenStreetMap Overpass API (free, no key) |
| Voice note | MediaRecorder |
| Storage | localStorage |
| Offline | Service worker |
| Serving | nginx in Docker |
| Fonts | Space Grotesk + Inter (free stand-ins for the reference's licensed faces), Noto Sans Telugu / Devanagari |

## Prototype vs production

| Feature | Prototype (this repo) | Production plan |
|---|---|---|
| Trigger | Simulator buttons + Web Speech API | Kotlin foreground service + on-device wake word |
| 112 call | Simulated + `tel:112` backup | Automatic call; ERSS integration via partnership |
| Family alert | Simulated, queued offline | Native SMS from the phone + Spring Boot tracking |
| Hospital alert | Simulated (OSM phone number) | SMS / partner hospital dashboard |
| Speech | Web Speech API | Bhashini / AI4Bharat IndicConformer |
| Backend | None | Spring Boot + PostgreSQL/PostGIS + Redis |
| Web | Single page | Next.js family tracking page + dashboard |

## Safety note

Voice Rescue is a helper, not a replacement for 112. It gives basic first aid only. Real integration with emergency services is needed before anyone relies on it.
