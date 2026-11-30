// Every line the assistant speaks, in English, Hindi and Telugu.
// OWNER: Varshith (team lead)
// Keep lines short and calm: one or two sentences.
// Hindi is written in Devanagari because hi-IN voices read it far better than romanized Hindi.

export const LANG_CODE = { en: "en-IN", hi: "hi-IN", te: "te-IN" };
export const LANG_NAME = { en: "English", hi: "Hindi", te: "Telugu" };

export const LINES = {
  ask: {
    en: "Can you speak? Where are you bleeding from?",
    hi: "आप बोल सकते हो? कहाँ से खून आ रहा है?",
    te: "మీరు మాట్లాడగలరా? రక్తం ఎక్కడ నుండి వస్తోంది?",
  },
  askAgain: {
    en: "Tell me: are you bleeding, in pain, or finding it hard to breathe?",
    hi: "बताइए: खून आ रहा है, दर्द है, या साँस लेने में दिक्कत है?",
    te: "చెప్పండి: రక్తం వస్తోందా, నొప్పి ఉందా, లేదా ఊపిరి తీసుకోవడం కష్టంగా ఉందా?",
  },
  // ---- first aid (basic only) ----
  bleeding: {
    en: "Press a clean cloth firmly on the wound. Do not remove it.",
    hi: "घाव पर साफ कपड़ा ज़ोर से दबाइए। उसे मत हटाइए।",
    te: "గాయం మీద శుభ్రమైన గుడ్డను గట్టిగా నొక్కండి. దాన్ని తీయకండి.",
  },
  noMove: {
    en: "Do not move. Keep your neck still. Help is coming.",
    hi: "हिलिए मत। गर्दन स्थिर रखिए। मदद आ रही है।",
    te: "కదలకండి. మెడను కదపకండి. సహాయం వస్తోంది.",
  },
  breathing: {
    en: "Stay still and breathe slowly. Loosen tight clothing.",
    hi: "शांत रहिए और धीरे-धीरे साँस लीजिए। तंग कपड़े ढीले कीजिए।",
    te: "కదలకుండా ఉండండి, నెమ్మదిగా ఊపిరి తీసుకోండి. బిగుతైన బట్టలు వదులు చేయండి.",
  },
  dizzy: {
    en: "Stay awake and keep talking to me.",
    hi: "जागते रहिए और मुझसे बात करते रहिए।",
    te: "మెలకువగా ఉండండి, నాతో మాట్లాడుతూ ఉండండి.",
  },
  armPain: {
    en: "Keep your arm still and close to your body. Do not try to straighten it.",
    hi: "हाथ को स्थिर और शरीर के पास रखिए। उसे सीधा करने की कोशिश मत कीजिए।",
    te: "చేతిని కదపకుండా శరీరానికి దగ్గరగా ఉంచండి. దాన్ని నిటారుగా చేయడానికి ప్రయత్నించకండి.",
  },
  legPain: {
    en: "Do not stand or walk on that leg. Keep it still.",
    hi: "उस पैर पर खड़े मत होइए, चलिए मत। उसे स्थिर रखिए।",
    te: "ఆ కాలి మీద నిలబడకండి, నడవకండి. దాన్ని కదపకుండా ఉంచండి.",
  },
  headInjury: {
    en: "Keep your head still. Tell me if you feel sleepy or sick.",
    hi: "सिर को स्थिर रखिए। नींद या उल्टी जैसा लगे तो मुझे बताइए।",
    te: "తలను కదపకండి. నిద్ర వస్తున్నా, వాంతి వచ్చేలా ఉన్నా నాకు చెప్పండి.",
  },
  chestPain: {
    en: "Sit or lie in the most comfortable position. Breathe slowly and do not move around.",
    hi: "जिस तरह आराम लगे उस तरह बैठिए या लेटिए। धीरे साँस लीजिए और इधर-उधर मत हिलिए।",
    te: "మీకు సౌకర్యంగా ఉన్నట్టు కూర్చోండి లేదా పడుకోండి. నెమ్మదిగా ఊపిరి తీసుకోండి, అటూ ఇటూ కదలకండి.",
  },
  stomachPain: {
    en: "Lie still. Do not eat or drink anything.",
    hi: "शांत लेटे रहिए। कुछ भी खाइए या पीजिए मत।",
    te: "కదలకుండా పడుకోండి. ఏమీ తినకండి, తాగకండి.",
  },
  eyeInjury: {
    en: "Do not rub your eye. Keep it gently closed.",
    hi: "आँख मत मलिए। उसे धीरे से बंद रखिए।",
    te: "కంటిని రుద్దకండి. మెల్లగా మూసి ఉంచండి.",
  },
  painStill: {
    en: "Keep that part still and do not press on it.",
    hi: "उस हिस्से को स्थिर रखिए और उस पर दबाव मत डालिए।",
    te: "ఆ భాగాన్ని కదపకండి, దాని మీద ఒత్తిడి పెట్టకండి.",
  },
  burn: {
    en: "Cool the burn with clean water if you can. Do not put ice or oil on it.",
    hi: "हो सके तो जले हिस्से पर साफ पानी डालिए। बर्फ या तेल मत लगाइए।",
    te: "వీలైతే కాలిన చోట శుభ్రమైన నీళ్ళు పోయండి. మంచు గానీ నూనె గానీ పెట్టకండి.",
  },
  trapped: {
    en: "If you are hurt, do not pull yourself out. Stay still. Help is coming.",
    hi: "अगर चोट लगी है तो खुद को बाहर मत खींचिए। स्थिर रहिए। मदद आ रही है।",
    te: "గాయమైతే మిమ్మల్ని మీరు బయటకు లాగకండి. కదలకుండా ఉండండి. సహాయం వస్తోంది.",
  },
  vomit: {
    en: "Turn onto your side if you can, so you do not choke.",
    hi: "हो सके तो करवट लेकर लेटिए, ताकि दम न घुटे।",
    te: "వీలైతే పక్కకు తిరిగి పడుకోండి, గొంతులో అడ్డుపడకుండా ఉంటుంది.",
  },
  calm: {
    en: "You are not alone. I am with you. Breathe slowly.",
    hi: "आप अकेले नहीं हैं। मैं आपके साथ हूँ। धीरे-धीरे साँस लीजिए।",
    te: "మీరు ఒంటరిగా లేరు. నేను మీతో ఉన్నాను. నెమ్మదిగా ఊపిరి తీసుకోండి.",
  },
  cold: {
    en: "Keep yourself warm. Cover yourself with a jacket or cloth.",
    hi: "खुद को गर्म रखिए। जैकेट या कपड़े से ढक लीजिए।",
    te: "వెచ్చగా ఉండండి. జాకెట్ లేదా బట్టతో కప్పుకోండి.",
  },
  thirst: {
    en: "Do not eat or drink anything until a doctor sees you.",
    hi: "डॉक्टर के देखने तक कुछ भी खाइए या पीजिए मत।",
    te: "డాక్టర్ చూసే వరకు ఏమీ తినకండి, తాగకండి.",
  },
  otherPerson: {
    en: "Do not move them. Are they breathing?",
    hi: "उन्हें हिलाइए मत। क्या वे साँस ले रहे हैं?",
    te: "వారిని కదపకండి. వారు ఊపిరి తీసుకుంటున్నారా?",
  },
  otherBreathing: {
    en: "Good. Keep them still and warm until help arrives. Stay with them.",
    hi: "अच्छा। मदद आने तक उन्हें स्थिर और गर्म रखिए। उनके साथ रहिए।",
    te: "మంచిది. సహాయం వచ్చే వరకు వారిని కదపకుండా, వెచ్చగా ఉంచండి. వారితోనే ఉండండి.",
  },
  otherNotBreathing: {
    en: "Tell the 112 operator they are not breathing. They will guide you. Do not leave them.",
    hi: "112 पर बताइए कि वे साँस नहीं ले रहे। वे आपको बताएँगे क्या करना है। उन्हें अकेला मत छोड़िए।",
    te: "వారు ఊపిరి తీసుకోవడం లేదని 112 వారికి చెప్పండి. వారు ఏం చేయాలో చెబుతారు. వారిని వదిలి వెళ్ళకండి.",
  },
  keepGoing: {
    en: "Keep doing that. Help is coming.",
    hi: "वैसे ही करते रहिए। मदद आ रही है।",
    te: "అలాగే చేస్తూ ఉండండి. సహాయం వస్తోంది.",
  },
  // ---- follow-up questions (each asked only once) ----
  askWhere: {
    en: "Where does it hurt?",
    hi: "कहाँ दर्द हो रहा है?",
    te: "ఎక్కడ నొప్పిగా ఉంది?",
  },
  qBleeding: {
    en: "Are you bleeding anywhere?",
    hi: "क्या कहीं से खून आ रहा है?",
    te: "ఎక్కడైనా రక్తం వస్తోందా?",
  },
  qBreathing: {
    en: "Are you breathing normally?",
    hi: "क्या आप ठीक से साँस ले पा रहे हैं?",
    te: "మీరు సరిగ్గా ఊపిరి తీసుకోగలుగుతున్నారా?",
  },
  qMove: {
    en: "Can you move your fingers and toes?",
    hi: "क्या आप हाथ और पैर की उंगलियाँ हिला पा रहे हैं?",
    te: "మీ చేతి వేళ్ళు, కాలి వేళ్ళు కదపగలరా?",
  },
  qDizzy: {
    en: "Do you feel dizzy or sleepy?",
    hi: "क्या चक्कर या नींद आ रही है?",
    te: "కళ్ళు తిరుగుతున్నాయా, లేదా నిద్ర వస్తోందా?",
  },
  qAlone: {
    en: "Is anyone with you?",
    hi: "क्या कोई आपके साथ है?",
    te: "మీతో ఎవరైనా ఉన్నారా?",
  },
  good: {
    en: "Good.",
    hi: "अच्छा।",
    te: "మంచిది.",
  },
  withSomeone: {
    en: "Good. Ask them to stay with you and keep you still.",
    hi: "अच्छा। उनसे कहिए कि आपके साथ रहें और आपको हिलने न दें।",
    te: "మంచిది. వారిని మీతోనే ఉండమని, మిమ్మల్ని కదలనివ్వద్దని చెప్పండి.",
  },
  alone: {
    en: "I am with you. Help is coming.",
    hi: "मैं आपके साथ हूँ। मदद आ रही है।",
    te: "నేను మీతో ఉన్నాను. సహాయం వస్తోంది.",
  },
  listening: {
    en: "I am listening.",
    hi: "मैं सुन रहा हूँ।",
    te: "నేను వింటున్నాను.",
  },
  stayWithMe: {
    en: "Stay with me. Keep talking to me.",
    hi: "मेरे साथ रहिए। मुझसे बात करते रहिए।",
    te: "నాతో ఉండండి. నాతో మాట్లాడుతూ ఉండండి.",
  },
  // ---- repeat serious facts back ----
  confirmBleeding: {
    en: "You are bleeding, right?",
    hi: "आपको खून आ रहा है, सही?",
    te: "మీకు రక్తం వస్తోంది, అవునా?",
  },
  confirmNoMove: {
    en: "Your neck or back may be hurt. Is that right?",
    hi: "शायद आपकी गर्दन या कमर में चोट है, सही?",
    te: "మీ మెడకు లేదా నడుముకు దెబ్బ తగిలి ఉండవచ్చు, అవునా?",
  },
  confirmChest: {
    en: "You have chest pain, right?",
    hi: "आपके सीने में दर्द है, सही?",
    te: "మీకు ఛాతీలో నొప్పిగా ఉంది, అవునా?",
  },
  confirmHead: {
    en: "You hurt your head, right?",
    hi: "आपके सिर में चोट लगी है, सही?",
    te: "మీ తలకు దెబ్బ తగిలింది, అవునా?",
  },
  confirmBreathing: {
    en: "You have trouble breathing, right?",
    hi: "आपको साँस लेने में दिक्कत है, सही?",
    te: "మీకు ఊపిరి తీసుకోవడం కష్టంగా ఉంది, అవునా?",
  },
  confirmSafe: {
    en: "Are you safe? Say yes and I will tell your family.",
    hi: "क्या आप सुरक्षित हैं? हाँ बोलिए तो मैं परिवार को बता दूँगा।",
    te: "మీరు క్షేమంగా ఉన్నారా? అవును అంటే మీ కుటుంబానికి చెబుతాను.",
  },
  okay: {
    en: "Okay.",
    hi: "ठीक है।",
    te: "సరే.",
  },
  followUp: {
    en: "Does it hurt anywhere else?",
    hi: "और कहीं दर्द है?",
    te: "ఇంకా ఎక్కడైనా నొప్పి ఉందా?",
  },
  // ---- reassurance ----
  helpOnWay: {
    en: "Help is on the way.",
    hi: "मदद रास्ते में है।",
    te: "సహాయం వస్తోంది.",
  },
  notHeard: {
    en: "I could not hear you. Please say it again.",
    hi: "मुझे सुनाई नहीं दिया, फिर से बोलिए।",
    te: "నాకు వినిపించలేదు, మళ్ళీ చెప్పండి.",
  },
  silent: {
    en: "Help is coming. Your location has been shared.",
    hi: "मदद आ रही है। आपकी लोकेशन भेज दी गई है।",
    te: "సహాయం వస్తోంది. మీ లొకేషన్ పంపించాము.",
  },
  hearYou: {
    en: "Good. Stay with me. Help is coming.",
    hi: "अच्छा। मेरे साथ रहिए। मदद आ रही है।",
    te: "మంచిది. నాతో ఉండండి. సహాయం వస్తోంది.",
  },
  nearestHospital: {
    en: (v) => `The nearest hospital is ${v.name}, ${v.km} kilometres away.`,
    hi: (v) => `सबसे पास का अस्पताल ${v.name} है, ${v.km} किलोमीटर दूर।`,
    te: (v) => `దగ్గరలో ఉన్న ఆసుపత్రి ${v.name}, ${v.km} కిలోమీటర్ల దూరంలో ఉంది.`,
  },
  // ---- endings ----
  cancelled: {
    en: "Alert cancelled.",
    hi: "अलर्ट रद्द कर दिया गया।",
    te: "అలర్ట్ రద్దు చేశాము.",
  },
  safe: {
    en: "Glad you are safe. Your family has been told.",
    hi: "आप सुरक्षित हैं। आपके परिवार को बता दिया गया है।",
    te: "మీరు క్షేమంగా ఉన్నారు. మీ కుటుంబానికి తెలియజేశాము.",
  },
};

// Returns the line for a key in a language (falls back to English).
export function getLine(key, lang = "en", vars = {}) {
  const entry = LINES[key];
  if (!entry) return "";
  const line = entry[lang] ?? entry.en;
  return typeof line === "function" ? line(vars) : line;
}
