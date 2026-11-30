// Understands what the person says in their own words: Hindi, Telugu, English, or all mixed.
// OWNER: Varshith (team lead)
//
// It looks for three things in every sentence:
//   1. WHAT happened   → pain, bleeding, broken bone, burn, can't breathe, stuck, scared…
//   2. WHERE on the body → hand, leg, head, chest, stomach, back, eye, face
//   3. WHO             → the person themselves, or someone else ("my friend is not responding")
// It also notices "no / nahi / ledu" next to a word ("khoon nahi aa raha" = NOT bleeding).
//
// Speech recognition can return native script (खून, రక్తం) OR romanized text (khoon, raktham),
// so every list holds both, plus common misspellings.

export const KEYWORDS = {
  TRIGGER: [
    "accident alert", "accident ho gaya", "accident hogaya", "accident ho gya", "accident hua", "accident ayindi",
    "help", "help me", "bachao", "bachaao", "bacha lo",
    "एक्सीडेंट", "मदद", "बचाओ", "बचा लो",
    "ప్రమాదం", "సహాయం", "కాపాడండి", "pramadam", "sahayam", "kapadandi",
  ],
  CANCEL: [
    "cancel", "stop", "ruko", "ruk jao", "band karo", "false alarm",
    "कैंसल", "रुको", "रुक जाओ", "बंद करो",
    "రద్దు", "క్యాన్సెల్", "ఆపండి", "raddu", "aapandi",
  ],
  BLEEDING: [
    "khoon", "khun", "bleeding", "blood", "bleed", "bleeds",
    "खून", "रक्त", "ख़ून",
    "రక్తం", "నెత్తురు", "raktham", "raktam", "netturu",
  ],
  NO_MOVE: [
    "cannot move", "can't move", "cant move", "unable to move", "neck", "back pain", "spine", "backbone",
    "hil nahi", "hila nahi", "hilna nahi", "gardan", "kamar", "peeth",
    "हिल नहीं", "गर्दन", "कमर", "रीढ़", "पीठ",
    "మెడ", "నడుము", "వీపు", "కదలలేను", "కదలలేక", "కదలలేకపోతున్నా", "meda", "nadumu", "veepu", "kadalalenu", "kadalaleka",
  ],
  BREATHING: [
    "breathe", "breathing", "breath", "saans", "sans", "saas",
    "सांस", "साँस", "श्वास",
    "ఊపిరి", "శ్వాస", "oopiri", "upiri", "swasa",
  ],
  DIZZY: [
    "dizzy", "sleepy", "faint", "fainting", "drowsy", "chakkar", "chakar", "neend",
    "चक्कर", "नींद",
    "కళ్ళు తిరుగు", "నిద్ర", "kallu tirugu", "nidra",
  ],
  PAIN: [
    "pain", "painful", "hurt", "hurts", "hurting", "ache", "aching", "sore", "injured", "injury", "wound", "swollen", "swelling",
    "dard", "dardh", "chot", "dukh raha", "dukhta", "sujan",
    "दर्द", "चोट", "दुख रहा", "सूजन", "घाव",
    "noppi", "noppiga", "debba", "gayam", "vapu",
    "నొప్పి", "దెబ్బ", "గాయం", "వాపు",
  ],
  FRACTURE: [
    "broken", "broke", "fracture", "fractured", "crack", "cracked",
    "toot gaya", "toot gayi", "tut gaya", "tut gayi", "toota", "haddi",
    "टूट गया", "टूट गई", "टूटा", "हड्डी",
    "virigindi", "virigipoyindi", "emuka",
    "విరిగింది", "విరిగిపోయింది", "ఎముక",
  ],
  HEAD_HIT: [
    "hit my head", "head hit", "head injury", "banged my head", "hit his head", "hit her head",
    "sir pe chot", "sir mein chot", "sar pe chot", "sar mein chot",
    "सिर पर चोट", "सिर में चोट", "सर पर चोट",
    "talaku debba", "tala ki debba", "తలకు దెబ్బ",
  ],
  BURN: [
    "burn", "burnt", "burned", "burns", "fire",
    "jal gaya", "jal gayi", "jala", "aag",
    "जल गया", "जल गई", "जला", "आग",
    "kaalindi", "kalindi", "kaalipoyindi", "mantalu",
    "కాలింది", "కాలిపోయింది", "మంటలు",
  ],
  VOMIT: [
    "vomit", "vomiting", "throw up", "throwing up", "nausea", "nauseous", "feel sick",
    "ulti", "ultee", "ji machla",
    "उल्टी", "जी मिचला",
    "vaanthi", "vanti", "vaanti",
    "వాంతి", "వాంతులు",
  ],
  TRAPPED: [
    "stuck", "trapped", "pinned", "can't get out", "cannot get out",
    "fasa", "fas gaya", "phans gaya", "phas gaya", "dab gaya",
    "फंस गया", "फँस गया", "दब गया",
    "irukkupoyanu", "irukkupoyindi", "irukkupoyaru",
    "ఇరుక్కుపోయాను", "ఇరుక్కుపోయింది", "ఇరుక్కుపోయారు",
  ],
  FEAR: [
    "scared", "afraid", "panic", "panicking", "frightened", "nervous", "anxious",
    "dar lag raha", "darr", "ghabrahat", "ghabra",
    "डर", "घबराहट", "घबरा",
    "bhayam", "bhayamga", "bhayanga",
    "భయం", "భయంగా",
  ],
  COLD: [
    "cold", "shivering", "freezing", "thand", "thandi", "kaanp",
    "ठंड", "काँप", "कांप",
    "chali", "vanukutunna", "వణుకు", "చలి",
  ],
  THIRST: [
    "thirsty", "thirst", "water", "pyaas", "pyas", "paani", "pani",
    "प्यास", "पानी",
    "daaham", "daham", "neellu", "neeru",
    "దాహం", "నీళ్ళు", "నీరు",
  ],
  UNCONSCIOUS: [
    "unconscious", "not responding", "no response", "fainted", "passed out", "not waking", "won't wake", "not talking",
    "behosh", "hosh nahi", "jawab nahi",
    "बेहोश", "होश नहीं", "जवाब नहीं",
    "spruha ledu", "palakadam ledu", "palakatledu",
    "స్పృహ", "పలకడం లేదు", "పలకట్లేదు",
  ],
  OTHER: [
    "he", "she", "him", "her", "his", "they", "them", "my friend", "friend", "brother", "sister", "father", "mother",
    "wife", "husband", "son", "daughter", "someone", "somebody", "person", "driver", "rider", "passenger", "uncle", "boy", "girl",
    "woh", "usko", "uska", "unko", "unka", "dost",
    "वो", "वह", "उसे", "उसको", "उनको", "दोस्त",
    "vaadu", "vadu", "aame", "atanu", "athanu", "ayana", "vaallu", "snehithudu",
    "వాడు", "ఆమె", "అతను", "ఆయన", "వాళ్ళు", "స్నేహితుడు",
  ],
  YES: [
    "haan", "han", "haa", "haanji", "ji haan", "yes", "yeah", "yep", "sahi", "correct",
    "हाँ", "हां", "सही", "जी हाँ",
    "అవును", "avunu", "avnu", "aunu",
  ],
  NO: [
    "nahi", "nahin", "nai", "no", "nope",
    "नहीं", "नही",
    "కాదు", "లేదు", "kaadu", "kadu", "ledu",
  ],
  SAFE: [
    "i am safe", "i'm safe", "im safe", "i am okay", "i am ok", "i'm okay", "i'm fine", "i am fine",
    "main theek hoon", "theek hoon", "thik hu", "theek hu",
    "ठीक हूँ", "ठीक हूं",
    "బాగానే ఉన్నాను", "బాగున్నాను", "bagunnanu", "baagunnanu",
  ],
};

export const BODY = {
  ARM: [
    "hand", "hands", "arm", "arms", "wrist", "finger", "fingers", "elbow", "shoulder", "thumb",
    "haath", "hath", "baazu", "bazu", "ungli", "kalai", "kandha", "kohni",
    "हाथ", "बाजू", "बाँह", "उंगली", "कलाई", "कंधा", "कोहनी",
    "cheyyi", "cheyi", "chethi", "chetulu", "velu", "vellu", "bhujam", "mochey",
    "చేయి", "చెయ్యి", "చేతి", "చేతులు", "వేలు", "భుజం", "మోచేయి",
  ],
  LEG: [
    "leg", "legs", "foot", "feet", "knee", "knees", "ankle", "thigh", "toe", "toes", "hip",
    "pair", "paon", "pao", "ghutna", "ghutne", "taang", "tang", "edi",
    "पैर", "पाँव", "पांव", "घुटना", "घुटने", "टांग", "टाँग", "एड़ी",
    "kaalu", "kalu", "kaallu", "kaali", "mokalu", "mokaalu", "paadam",
    "కాలు", "కాళ్ళు", "కాలి", "మోకాలు", "పాదం",
  ],
  HEAD: [
    "head", "forehead", "skull", "sir", "sar", "maatha", "matha",
    "सिर", "सर", "माथा",
    "tala", "thala", "nuduru", "తల", "నుదురు",
  ],
  CHEST: [
    "chest", "rib", "ribs", "heart", "seena", "seene", "chhati", "chati", "pasli",
    "सीना", "सीने", "छाती", "पसली",
    "chaathi", "chaati", "gunde", "ఛాతీ", "ఛాతి", "గుండె",
  ],
  STOMACH: [
    "stomach", "belly", "abdomen", "tummy", "pet",
    "पेट",
    "kadupu", "potta", "కడుపు", "పొట్ట",
  ],
  BACK: [
    "back", "neck", "spine", "gardan", "kamar", "peeth",
    "गर्दन", "कमर", "पीठ", "रीढ़",
    "meda", "nadumu", "veepu", "మెడ", "నడుము", "వీపు",
  ],
  EYE: [
    "eye", "eyes", "aankh", "ankh", "aankhon",
    "आंख", "आँख",
    "kannu", "కన్ను", "కంటి",
  ],
  FACE: [
    "face", "nose", "mouth", "teeth", "tooth", "jaw", "lip", "lips", "ear",
    "chehra", "naak", "muh", "daant", "kaan",
    "चेहरा", "नाक", "मुंह", "मुँह", "दांत", "कान",
    "mukham", "mukku", "noru", "pallu", "chevi",
    "ముఖం", "ముక్కు", "నోరు", "పళ్ళు", "చెవి",
  ],
};

// Words that turn a symptom around: "no pain", "khoon nahi aa raha", "noppi ledu".
const NEGATIONS = new Set([
  "not", "no", "dont", "don't", "isn't", "didn't", "never", "without", "nothing",
  "nahi", "nahin", "nai", "नहीं", "नही",
  "ledu", "ledhu", "raaledu", "kaadu", "లేదు", "రాలేదు", "కాదు",
]);
const CHECK_NEGATION = ["BLEEDING", "PAIN", "BREATHING", "DIZZY"];

// Order matters when only one intent is needed: most urgent first.
const PRIORITY = [
  "CANCEL", "SAFE", "UNCONSCIOUS", "BREATHING", "BLEEDING", "HEAD_HIT", "NO_MOVE", "FRACTURE", "BURN", "PAIN",
  "TRAPPED", "VOMIT", "DIZZY", "FEAR", "COLD", "THIRST", "OTHER", "TRIGGER", "YES", "NO",
];

// Romanized words that hint at the language of Latin-script text.
const HINGLISH = ["hai", "ho", "gaya", "gya", "gayi", "raha", "rahi", "nahi", "khoon", "bhai", "bulao", "mera", "meri", "mere", "mujhe", "aur", "dard", "ruko", "bachao", "haan", "saans", "aa", "se", "mein", "chakkar", "neend", "hil", "chot", "toot", "pair", "haath", "sir", "pet", "lagi", "lag"];
const TENGLISH = ["undi", "ledu", "avunu", "kaadu", "naaku", "naku", "vastundi", "vastondi", "ayindi", "raktham", "meda", "oopiri", "kadu", "nenu", "chala", "noppi", "raddu", "debba", "tagilindi", "kaalu", "cheyyi", "tala", "kadupu"];

export function normalize(text = "") {
  return String(text)
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/["“”()]/g, " ")
    .replace(/[.,!?;:।|]+/g, " , ") // keep a clause break so "no, my leg hurts" isn't read as "no pain"
    .replace(/\s+/g, " ")
    .replace(/^[ ,]+|[ ,]+$/g, "")
    .trim();
}

// Edit distance: lets "bleding" still match "bleeding".
export function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

const isLatinWord = (w) => /^[a-z']+$/.test(w);

// Token positions where a keyword matches (empty array = no match).
function positions(text, tokens, kw) {
  if (kw.includes(" ")) {
    const out = [];
    let idx = text.indexOf(kw);
    while (idx !== -1) {
      const before = text.slice(0, idx).trim();
      out.push(before ? before.split(" ").length : 0);
      idx = text.indexOf(kw, idx + 1);
    }
    return out;
  }
  if (!isLatinWord(kw)) {
    // native script: substring, so suffixes still match (రక్తం వస్తోంది, హాథ్ में)
    return tokens.map((t, i) => (t.includes(kw) ? i : -1)).filter((i) => i >= 0);
  }
  return tokens
    .map((t, i) => {
      if (t === kw) return i;
      // fuzzy only for longer words, so "need" never matches "neend"
      if (kw.length >= 6 && Math.abs(t.length - kw.length) <= 1 && levenshtein(t, kw) <= 1) return i;
      return -1;
    })
    .filter((i) => i >= 0);
}

const CLAUSE_BREAKS = new Set([",", "but", "lekin", "par", "kani", "కానీ", "लेकिन", "and", "aur", "और"]);

// Is there a "no / nahi / ledu" within 3 words before or 2 after, in the same clause?
// `taken` = positions already used by other phrases ("hil nahi" means can't move, not "no").
function isNegatedAt(tokens, i, taken) {
  for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
    if (CLAUSE_BREAKS.has(tokens[j])) break;
    if (NEGATIONS.has(tokens[j]) && !taken.has(j)) return true;
  }
  for (let j = i + 1; j <= Math.min(tokens.length - 1, i + 2); j++) {
    if (CLAUSE_BREAKS.has(tokens[j])) break;
    if (NEGATIONS.has(tokens[j]) && !taken.has(j)) return true;
  }
  return false;
}

// Full understanding of one sentence.
// → { intents: Set, body: Set, negated: Set, other: boolean, lang }
export function understand(rawText, fallbackLang = "en") {
  const text = normalize(rawText);
  const result = { intents: new Set(), body: new Set(), negated: new Set(), other: false, lang: detectLang(rawText, fallbackLang) };
  if (!text) return result;
  const tokens = text.split(" ");

  // words already used inside multi-word phrases ("hil nahi", "hosh nahi", "palakadam ledu")
  const taken = new Set();
  for (const intent of PRIORITY) {
    for (const kw of KEYWORDS[intent]) {
      if (!kw.includes(" ")) continue;
      const len = kw.split(" ").length;
      positions(text, tokens, kw).forEach((p) => { for (let k = 0; k < len; k++) taken.add(p + k); });
    }
  }

  for (const intent of PRIORITY) {
    let hits = KEYWORDS[intent].flatMap((kw) => positions(text, tokens, kw));
    // "nahi" inside "hil nahi sakta" is part of a symptom, not a "no" answer
    if (intent === "YES" || intent === "NO") hits = hits.filter((i) => !taken.has(i));
    if (!hits.length) continue;
    // a negation word that is itself the only hit ("no") is an answer, not a symptom
    result.intents.add(intent);
    if (CHECK_NEGATION.includes(intent) && hits.every((i) => isNegatedAt(tokens, i, taken))) result.negated.add(intent);
  }
  for (const part of Object.keys(BODY)) {
    if (BODY[part].some((kw) => positions(text, tokens, kw).length)) result.body.add(part);
  }
  result.other = result.intents.has("OTHER");
  result.intents.delete("OTHER");
  return result;
}

// Every intent found in one sentence (kept for older code and tests).
export function findIntents(rawText) {
  const u = understand(rawText);
  return PRIORITY.filter((i) => u.intents.has(i));
}

// The single most urgent intent, or "UNKNOWN".
export function findIntent(rawText) {
  return findIntents(rawText)[0] || "UNKNOWN";
}

// Which language did the person just use? Used to reply in the same language.
export function detectLang(rawText, fallback = "en") {
  if (/[ఀ-౿]/.test(rawText)) return "te";
  if (/[ऀ-ॿ]/.test(rawText)) return "hi";
  const tokens = normalize(rawText).split(" ");
  const te = tokens.filter((t) => TENGLISH.includes(t)).length;
  const hi = tokens.filter((t) => HINGLISH.includes(t)).length;
  if (te > hi) return "te";
  if (hi > 0) return "hi";
  return tokens.some((t) => /^[a-z]+$/.test(t)) ? "en" : fallback;
}
