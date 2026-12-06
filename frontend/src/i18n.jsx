/* Interface language switcher for English + the 22 languages of the Eighth Schedule.
   Core interface strings are translated; anything not yet translated falls back to
   English. Translations are drafts and should be reviewed by native speakers —
   the picker says so. Fonts load from Google Fonts (Noto) only when needed. */
import { createContext, useContext, useEffect, useState } from "react";

const KEYS = ["home", "states", "skills", "tourism", "training", "jobs", "login", "register", "search", "exploreIndia",
  "exploreSkills", "hero1", "hero2", "hero3", "pickState", "capital", "askGuide", "language", "districts", "places"];

const T = {
  en: ["Home", "States", "Skills", "Tourism", "Training", "Employment", "Login", "Register", "Search", "Explore the places", "Explore skills", "Discover traditional skills.", "Learn from the masters.", "Build your future.", "Pick a place to begin", "Capital", "Ask the guide", "Language", "districts", "Places"],
  as: ["মূল পৃষ্ঠা", "ৰাজ্যসমূহ", "দক্ষতা", "পৰ্যটন", "প্ৰশিক্ষণ", "নিয়োগ", "লগ ইন", "পঞ্জীয়ন", "সন্ধান", "ভাৰত অন্বেষণ কৰক", "দক্ষতা চাওক", "পৰম্পৰাগত দক্ষতা আৱিষ্কাৰ কৰক।", "শিল্পীসকলৰ সৈতে সংযোগ কৰক।", "আপোনাৰ ভৱিষ্যত গঢ়ক।", "আৰম্ভ কৰিবলৈ এখন ৰাজ্য বাছক", "ৰাজধানী", "গাইডক সোধক", "ভাষা", "জিলা"],
  bn: ["প্রথম পাতা", "রাজ্য", "দক্ষতা", "পর্যটন", "প্রশিক্ষণ", "কর্মসংস্থান", "লগ ইন", "নিবন্ধন", "খুঁজুন", "ভারত ঘুরে দেখুন", "দক্ষতা দেখুন", "ঐতিহ্যবাহী দক্ষতা আবিষ্কার করুন।", "কারিগরদের সঙ্গে যুক্ত হন।", "আপনার ভবিষ্যৎ গড়ুন।", "শুরু করতে একটি রাজ্য বেছে নিন", "রাজধানী", "গাইডকে জিজ্ঞাসা করুন", "ভাষা", "জেলা"],
  brx: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, "राव", null],
  doi: ["मुक्ख पन्ना", "राज", "हुनर", "सैर-सपाटा", "सिखलाई", "रोजगार", "लॉग इन", "रजिस्टर", "तुप्पो", "भारत दी खोज करो", "हुनर दिक्खो", "रवायती हुनर खोजो।", "कारीगरें कन्नै जुड़ो।", "अपना भविक्ख बनाओ।", "शुरू करने लेई इक राज चुनो", "राजधानी", "गाइड गी पुच्छो", "भाशा", "जिले"],
  gu: ["મુખ્ય પૃષ્ઠ", "રાજ્યો", "કૌશલ્ય", "પર્યટન", "તાલીમ", "રોજગાર", "લૉગ ઇન", "નોંધણી", "શોધો", "ભારત જાણો", "કૌશલ્ય જુઓ", "પરંપરાગત કૌશલ્ય શોધો.", "કારીગરો સાથે જોડાઓ.", "તમારું ભવિષ્ય ઘડો.", "શરૂ કરવા માટે રાજ્ય પસંદ કરો", "રાજધાની", "માર્ગદર્શકને પૂછો", "ભાષા", "જિલ્લા"],
  hi: ["मुखपृष्ठ", "राज्य", "कौशल", "पर्यटन", "प्रशिक्षण", "रोज़गार", "लॉग इन", "पंजीकरण", "खोजें", "भारत को जानें", "कौशल देखें", "पारंपरिक कौशल खोजें।", "कारीगरों से जुड़ें।", "अपना भविष्य बनाएँ।", "शुरू करने के लिए एक राज्य चुनें", "राजधानी", "मार्गदर्शक से पूछें", "भाषा", "ज़िले"],
  kn: ["ಮುಖಪುಟ", "ರಾಜ್ಯಗಳು", "ಕೌಶಲ್ಯಗಳು", "ಪ್ರವಾಸೋದ್ಯಮ", "ತರಬೇತಿ", "ಉದ್ಯೋಗ", "ಲಾಗಿನ್", "ನೋಂದಣಿ", "ಹುಡುಕಿ", "ಭಾರತವನ್ನು ಅನ್ವೇಷಿಸಿ", "ಕೌಶಲ್ಯಗಳನ್ನು ನೋಡಿ", "ಸಾಂಪ್ರದಾಯಿಕ ಕೌಶಲ್ಯಗಳನ್ನು ಅನ್ವೇಷಿಸಿ.", "ಕುಶಲಕರ್ಮಿಗಳೊಂದಿಗೆ ಸಂಪರ್ಕ ಸಾಧಿಸಿ.", "ನಿಮ್ಮ ಭವಿಷ್ಯವನ್ನು ರೂಪಿಸಿ.", "ಪ್ರಾರಂಭಿಸಲು ಒಂದು ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ", "ರಾಜಧಾನಿ", "ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಕೇಳಿ", "ಭಾಷೆ", "ಜಿಲ್ಲೆಗಳು"],
  ks: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, "زبان", null],
  kok: ["मुखेल पान", "राज्यां", "कुशळटाय", "पर्यटन", "प्रशिक्षण", "रोजगार", "लॉग इन", "नोंदणी", "सोद", "भारत सोदून काड", "कुशळटाय पळय", "पारंपारीक कुशळटाय सोद।", "कारागिरां कडेन जोडून घे।", "तुजें भविश्य घडय।", "सुरवात करपाक एक राज्य वेंच", "राजधानी", "मार्गदर्शकाक विचार", "भास", "जिल्हे"],
  mai: ["मुख्य पृष्ठ", "राज्य", "कौशल", "पर्यटन", "प्रशिक्षण", "रोजगार", "लॉग इन", "पंजीकरण", "खोजू", "भारत देखू", "कौशल देखू", "पारंपरिक कौशल खोजू।", "कारीगर सभसँ जुड़ू।", "अपन भविष्य बनाउ।", "शुरू करबाक लेल एकटा राज्य चुनू", "राजधानी", "मार्गदर्शकसँ पुछू", "भाषा", "जिला"],
  ml: ["പ്രധാന പേജ്", "സംസ്ഥാനങ്ങൾ", "നൈപുണ്യങ്ങൾ", "ടൂറിസം", "പരിശീലനം", "തൊഴിൽ", "ലോഗിൻ", "രജിസ്റ്റർ", "തിരയുക", "ഇന്ത്യയെ അറിയൂ", "നൈപുണ്യങ്ങൾ കാണൂ", "പരമ്പരാഗത നൈപുണ്യങ്ങൾ കണ്ടെത്തൂ.", "കരകൗശല വിദഗ്ധരുമായി ബന്ധപ്പെടൂ.", "നിങ്ങളുടെ ഭാവി കെട്ടിപ്പടുക്കൂ.", "തുടങ്ങാൻ ഒരു സംസ്ഥാനം തിരഞ്ഞെടുക്കൂ", "തലസ്ഥാനം", "ഗൈഡിനോട് ചോദിക്കൂ", "ഭാഷ", "ജില്ലകൾ"],
  mni: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  mr: ["मुख्यपृष्ठ", "राज्ये", "कौशल्ये", "पर्यटन", "प्रशिक्षण", "रोजगार", "लॉग इन", "नोंदणी", "शोधा", "भारत जाणून घ्या", "कौशल्ये पाहा", "पारंपरिक कौशल्ये शोधा.", "कारागिरांशी जोडले जा.", "तुमचे भविष्य घडवा.", "सुरुवात करण्यासाठी राज्य निवडा", "राजधानी", "मार्गदर्शकाला विचारा", "भाषा", "जिल्हे"],
  ne: ["गृहपृष्ठ", "राज्यहरू", "सीपहरू", "पर्यटन", "तालिम", "रोजगार", "लग इन", "दर्ता", "खोज्नुहोस्", "भारत अन्वेषण गर्नुहोस्", "सीपहरू हेर्नुहोस्", "परम्परागत सीपहरू पत्ता लगाउनुहोस्।", "कालिगढहरूसँग जोडिनुहोस्।", "आफ्नो भविष्य बनाउनुहोस्।", "सुरु गर्न एउटा राज्य छान्नुहोस्", "राजधानी", "गाइडलाई सोध्नुहोस्", "भाषा", "जिल्लाहरू"],
  or: ["ମୁଖ୍ୟ ପୃଷ୍ଠା", "ରାଜ୍ୟ", "ଦକ୍ଷତା", "ପର୍ଯ୍ୟଟନ", "ପ୍ରଶିକ୍ଷଣ", "ନିଯୁକ୍ତି", "ଲଗ୍ ଇନ୍", "ପଞ୍ଜୀକରଣ", "ଖୋଜନ୍ତୁ", "ଭାରତ ଅନ୍ୱେଷଣ କରନ୍ତୁ", "ଦକ୍ଷତା ଦେଖନ୍ତୁ", "ପାରମ୍ପରିକ ଦକ୍ଷତା ଆବିଷ୍କାର କରନ୍ତୁ।", "କାରିଗରଙ୍କ ସହ ଯୋଡ଼ି ହୁଅନ୍ତୁ।", "ଆପଣଙ୍କ ଭବିଷ୍ୟତ ଗଢ଼ନ୍ତୁ।", "ଆରମ୍ଭ କରିବାକୁ ଏକ ରାଜ୍ୟ ବାଛନ୍ତୁ", "ରାଜଧାନୀ", "ଗାଇଡଙ୍କୁ ପଚାରନ୍ତୁ", "ଭାଷା", "ଜିଲ୍ଲା"],
  pa: ["ਮੁੱਖ ਪੰਨਾ", "ਰਾਜ", "ਹੁਨਰ", "ਸੈਰ-ਸਪਾਟਾ", "ਸਿਖਲਾਈ", "ਰੁਜ਼ਗਾਰ", "ਲੌਗ ਇਨ", "ਰਜਿਸਟਰ", "ਖੋਜੋ", "ਭਾਰਤ ਦੀ ਖੋਜ ਕਰੋ", "ਹੁਨਰ ਵੇਖੋ", "ਰਵਾਇਤੀ ਹੁਨਰ ਖੋਜੋ।", "ਕਾਰੀਗਰਾਂ ਨਾਲ ਜੁੜੋ।", "ਆਪਣਾ ਭਵਿੱਖ ਬਣਾਓ।", "ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਇੱਕ ਰਾਜ ਚੁਣੋ", "ਰਾਜਧਾਨੀ", "ਗਾਈਡ ਨੂੰ ਪੁੱਛੋ", "ਭਾਸ਼ਾ", "ਜ਼ਿਲ੍ਹੇ"],
  sa: ["मुखपृष्ठम्", "राज्यानि", "कौशलानि", "पर्यटनम्", "प्रशिक्षणम्", "वृत्तिः", "प्रवेशः", "पञ्जीकरणम्", "अन्विष्यताम्", "भारतम् अन्विष्यताम्", "कौशलानि पश्यन्तु", "पारम्परिककौशलानि अन्विष्यन्तु।", "शिल्पिभिः सह सम्बध्यन्ताम्।", "स्वभविष्यं निर्मान्तु।", "आरम्भाय एकं राज्यं चिनोतु", "राजधानी", "मार्गदर्शकं पृच्छतु", "भाषा", "मण्डलानि"],
  sat: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
  sd: ["گهر", "رياستون", "هنر", "سياحت", "تربيت", "روزگار", null, null, "ڳوليو", null, null, null, null, null, null, null, null, "ٻولي", null],
  ta: ["முகப்பு", "மாநிலங்கள்", "திறன்கள்", "சுற்றுலா", "பயிற்சி", "வேலைவாய்ப்பு", "உள்நுழை", "பதிவு செய்", "தேடு", "இந்தியாவை ஆராயுங்கள்", "திறன்களைப் பாருங்கள்", "பாரம்பரிய திறன்களைக் கண்டறியுங்கள்.", "கைவினைஞர்களுடன் இணையுங்கள்.", "உங்கள் எதிர்காலத்தை உருவாக்குங்கள்.", "தொடங்க ஒரு மாநிலத்தைத் தேர்ந்தெடுங்கள்", "தலைநகரம்", "வழிகாட்டியிடம் கேளுங்கள்", "மொழி", "மாவட்டங்கள்"],
  te: ["హోమ్", "రాష్ట్రాలు", "నైపుణ్యాలు", "పర్యాటకం", "శిక్షణ", "ఉపాధి", "లాగిన్", "నమోదు", "వెతకండి", "భారతదేశాన్ని అన్వేషించండి", "నైపుణ్యాలు చూడండి", "సంప్రదాయ నైపుణ్యాలను కనుగొనండి.", "కళాకారులతో అనుసంధానం అవ్వండి.", "మీ భవిష్యత్తును నిర్మించుకోండి.", "ప్రారంభించడానికి ఒక రాష్ట్రాన్ని ఎంచుకోండి", "రాజధాని", "గైడ్‌ను అడగండి", "భాష", "జిల్లాలు"],
  ur: ["صفحۂ اول", "ریاستیں", "ہنر", "سیاحت", "تربیت", "روزگار", "لاگ ان", "رجسٹر", "تلاش کریں", "ہندوستان دریافت کریں", "ہنر دیکھیں", "روایتی ہنر دریافت کریں۔", "کاریگروں سے جڑیں۔", "اپنا مستقبل بنائیں۔", "شروع کرنے کے لیے ایک ریاست منتخب کریں", "دارالحکومت", "رہنما سے پوچھیں", "زبان", "اضلاع"],
};

// code, native name, English name, Google font family, right-to-left
export const LANGUAGES = [
  ["en", "English", "English", null, false],
  ["as", "অসমীয়া", "Assamese", "Noto Sans Bengali", false],
  ["bn", "বাংলা", "Bengali", "Noto Sans Bengali", false],
  ["brx", "बड़ो", "Bodo", "Noto Sans Devanagari", false],
  ["doi", "डोगरी", "Dogri", "Noto Sans Devanagari", false],
  ["gu", "ગુજરાતી", "Gujarati", "Noto Sans Gujarati", false],
  ["hi", "हिन्दी", "Hindi", "Noto Sans Devanagari", false],
  ["kn", "ಕನ್ನಡ", "Kannada", "Noto Sans Kannada", false],
  ["ks", "کٲشُر", "Kashmiri", "Noto Nastaliq Urdu", true],
  ["kok", "कोंकणी", "Konkani", "Noto Sans Devanagari", false],
  ["mai", "मैथिली", "Maithili", "Noto Sans Devanagari", false],
  ["ml", "മലയാളം", "Malayalam", "Noto Sans Malayalam", false],
  ["mni", "ꯃꯩꯇꯩꯂꯣꯟ", "Manipuri", "Noto Sans Meetei Mayek", false],
  ["mr", "मराठी", "Marathi", "Noto Sans Devanagari", false],
  ["ne", "नेपाली", "Nepali", "Noto Sans Devanagari", false],
  ["or", "ଓଡ଼ିଆ", "Odia", "Noto Sans Oriya", false],
  ["pa", "ਪੰਜਾਬੀ", "Punjabi", "Noto Sans Gurmukhi", false],
  ["sa", "संस्कृतम्", "Sanskrit", "Noto Sans Devanagari", false],
  ["sat", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali", "Noto Sans Ol Chiki", false],
  ["sd", "سنڌي", "Sindhi", "Noto Naskh Arabic", true],
  ["ta", "தமிழ்", "Tamil", "Noto Sans Tamil", false],
  ["te", "తెలుగు", "Telugu", "Noto Sans Telugu", false],
  ["ur", "اردو", "Urdu", "Noto Nastaliq Urdu", true],
];

/* One stylesheet for every Indian script — browsers only download the glyph ranges a page uses. */
export const SCRIPT_FONTS = ["Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Gujarati", "Noto Sans Gurmukhi", "Noto Sans Kannada",
  "Noto Sans Malayalam", "Noto Sans Oriya", "Noto Sans Tamil", "Noto Sans Telugu", "Noto Sans Ol Chiki", "Noto Sans Meetei Mayek",
  "Noto Nastaliq Urdu", "Noto Naskh Arabic"];
export function loadScriptFonts() {
  if (typeof document === "undefined" || document.getElementById("hp-script-fonts")) return;
  const l = document.createElement("link");
  l.id = "hp-script-fonts"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?" + SCRIPT_FONTS.map((f) => `family=${f.replace(/ /g, "+")}:wght@400;600`).join("&") + "&display=swap";
  document.head.appendChild(l);
}

const Ctx = createContext({ lang: "en", setLang: () => {}, t: (k) => k });
export const useI18n = () => useContext(Ctx);

export function coverage(code) {
  const row = T[code] || [];
  return Math.round((row.filter(Boolean).length / KEYS.length) * 100);
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => { try { return localStorage.getItem("hp_lang") || "en"; } catch { return "en"; } });
  useEffect(() => {
    const meta = LANGUAGES.find((l) => l[0] === lang) || LANGUAGES[0];
    document.documentElement.lang = lang;
    // keep whole clusters in one font: the script's Noto face leads the font stack
    if (meta[3]) document.documentElement.style.setProperty("--lang-font", `"${meta[3]}"`);
    else document.documentElement.style.removeProperty("--lang-font");
    if (lang !== "en") loadScriptFonts();
  }, [lang]);
  const setLang = (l) => { setLangState(l); try { localStorage.setItem("hp_lang", l); } catch { /* ignore */ } };
  const t = (key) => {
    const i = KEYS.indexOf(key);
    return (T[lang] && T[lang][i]) || T.en[i] || key;
  };
  const meta = LANGUAGES.find((l) => l[0] === lang) || LANGUAGES[0];
  return <Ctx.Provider value={{ lang, setLang, t, rtl: meta[4], font: meta[3] }}>{children}</Ctx.Provider>;
}
