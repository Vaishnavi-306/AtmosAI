const CITY_TRANSLATIONS = {
  "pune": { en: "Pune", hi: "पुणे", mr: "पुणे" },
  "mumbai": { en: "Mumbai", hi: "मुंबई", mr: "मुंबई" },
  "delhi": { en: "Delhi", hi: "दिल्ली", mr: "दिल्ली" },
  "new delhi": { en: "New Delhi", hi: "नई दिल्ली", mr: "नवी दिल्ली" },
  "bengaluru": { en: "Bengaluru", hi: "बेंगलुरु", mr: "बेंगळुरू" },
  "bangalore": { en: "Bengaluru", hi: "बेंगलुरु", mr: "बेंगळुरू" },
  "nagpur": { en: "Nagpur", hi: "नागपुर", mr: "नागपूर" },
  "nashik": { en: "Nashik", hi: "नासिक", mr: "नाशिक" },
  "chhatrapati sambhajinagar": { en: "Chhatrapati Sambhajinagar", hi: "छत्रपति संभाजीनगर", mr: "छत्रपती संभाजीनगर" },
  "kolhapur": { en: "Kolhapur", hi: "कोल्हापुर", mr: "कोल्हापूर" },
  "solapur": { en: "Solapur", hi: "सोलापुर", mr: "सोलापूर" },
  "amravati": { en: "Amravati", hi: "अमरावती", mr: "अमरावती" },
  "hyderabad": { en: "Hyderabad", hi: "हैदराबाद", mr: "हैदराबाद" },
  "chennai": { en: "Chennai", hi: "चेन्नई", mr: "चेन्नई" },
  "kolkata": { en: "Kolkata", hi: "कोलकाता", mr: "कोलकाता" },
  "ahmedabad": { en: "Ahmedabad", hi: "अहमदाबाद", mr: "अहमदाबाद" },
  "jaipur": { en: "Jaipur", hi: "जयपुर", mr: "जयपूर" },
  "lucknow": { en: "Lucknow", hi: "लखनऊ", mr: "लखनौ" },
  "chandigarh": { en: "Chandigarh", hi: "चंडीगढ़", mr: "चंदीगड" },
  "bhopal": { en: "Bhopal", hi: "भोपाल", mr: "भोपाळ" },
  "indore": { en: "Indore", hi: "इंदौर", mr: "इंदूर" },
  "dehradun": { en: "Dehradun", hi: "देहरादून", mr: "डेहराडून" },
  "kochi": { en: "Kochi", hi: "कोच्चि", mr: "कोची" },
  "visakhapatnam": { en: "Visakhapatnam", hi: "विशाखापत्तनम", mr: "विशाखापट्टणम" },
  "bhubaneswar": { en: "Bhubaneswar", hi: "भुवनेश्वर", mr: "भुवनेश्वर" },
  "guwahati": { en: "Guwahati", hi: "गुवाहाटी", mr: "गुवाहाटी" },
  "patna": { en: "Patna", hi: "पटना", mr: "पाटणा" },
  "shimla": { en: "Shimla", hi: "शिमला", mr: "शिमला" },
};

const STATE_TRANSLATIONS = {
  "maharashtra": { en: "Maharashtra", hi: "महाराष्ट्र", mr: "महाराष्ट्र" },
  "delhi": { en: "Delhi", hi: "दिल्ली", mr: "दिल्ली" },
  "karnataka": { en: "Karnataka", hi: "कर्नाटक", mr: "कर्नाटक" },
  "telangana": { en: "Telangana", hi: "तेलंगाना", mr: "तेलंगणा" },
  "tamil nadu": { en: "Tamil Nadu", hi: "तमिलनाडु", mr: "तामिळनाडू" },
  "west bengal": { en: "West Bengal", hi: "पश्चिम बंगाल", mr: "पश्चिम बंगाल" },
  "gujarat": { en: "Gujarat", hi: "गुजरात", mr: "गुजरात" },
  "rajasthan": { en: "Rajasthan", hi: "राजस्थान", mr: "राजस्थान" },
  "uttar pradesh": { en: "Uttar Pradesh", hi: "उत्तर प्रदेश", mr: "उत्तर प्रदेश" },
  "punjab/haryana": { en: "Punjab/Haryana", hi: "पंजाब/हरियाणा", mr: "पंजाब/हरियाणा" },
  "madhya pradesh": { en: "Madhya Pradesh", hi: "मध्य प्रदेश", mr: "मध्य प्रदेश" },
  "uttarakhand": { en: "Uttarakhand", hi: "उत्तराखंड", mr: "उत्तराखंड" },
  "kerala": { en: "Kerala", hi: "केरल", mr: "केरळ" },
  "andhra pradesh": { en: "Andhra Pradesh", hi: "आंध्र प्रदेश", mr: "आंध्र प्रदेश" },
  "odisha": { en: "Odisha", hi: "ओडिशा", mr: "ओडिशा" },
  "assam": { en: "Assam", hi: "असम", mr: "आसाम" },
  "bihar": { en: "Bihar", hi: "बिहार", mr: "बिहार" },
  "india": { en: "India", hi: "भारत", mr: "भारत" },
};

const PROVIDER_TRANSLATIONS = {
  "open-meteo": { en: "open-meteo", hi: "ओपन-मीटियो", mr: "ओपन-मीटियो" },
  "live-meteo": { en: "live-meteo", hi: "लाइव मौसम", mr: "थेट हवामान" },
  "openweather": { en: "openweather", hi: "ओपनवेदर", mr: "ओपनवेदर" },
};

export function getLocale(lang = 'en') {
  if (lang === 'hi') return 'hi-IN';
  if (lang === 'mr') return 'mr-IN';
  return 'en-IN';
}

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toDevanagariDigits(text) {
  return String(text).replace(/[0-9]/g, (d) => DEVANAGARI_DIGITS[Number(d)]);
}

export function localizeDisplayDigits(text, lang = 'en') {
  if (text === null || text === undefined) return '';
  const str = String(text);
  if (lang !== 'hi' && lang !== 'mr') {
    return str.replace(/\b(am|pm)\b/gi, (m) => m.toUpperCase());
  }
  const amLabel = lang === 'hi' ? 'पूर्वाह्न' : 'म.पू.';
  const pmLabel = lang === 'hi' ? 'अपराह्न' : 'म.उ.';
  return str
    .split(/(https?:\/\/\S+)/g)
    .map((part) => {
      if (part.startsWith('http://') || part.startsWith('https://')) return part;
      const withPeriod = part
        .replace(/\bAM\b/gi, amLabel)
        .replace(/\bPM\b/gi, pmLabel);
      return toDevanagariDigits(withPeriod);
    })
    .join('');
}

export function parseDateSafe(input) {
  if (!input) return null;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input;
  }
  const str = String(input).trim();
  if (!str) return null;

  // Bare HH:mm or HH:mm:ss string
  const timeMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (timeMatch) {
    const h = Number(timeMatch[1]);
    const m = Number(timeMatch[2]);
    const s = Number(timeMatch[3] || 0);
    return new Date(2000, 0, 1, h, m, s);
  }

  // Calendar date YYYY-MM-DD (parse in local timezone so date never shifts)
  const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    return new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]));
  }

  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatLocalizedNumber(value, lang = 'en', options = {}) {
  if (value === null || value === undefined || value === '') return '--';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  try {
    const intlLocale = lang === 'hi' ? 'hi-IN-u-nu-deva' : lang === 'mr' ? 'mr-IN-u-nu-deva' : 'en-IN';
    const formatted = new Intl.NumberFormat(intlLocale, options).format(num);
    return lang === 'hi' || lang === 'mr' ? toDevanagariDigits(formatted) : formatted;
  } catch {
    return lang === 'hi' || lang === 'mr' ? toDevanagariDigits(num) : String(num);
  }
}

export function formatLocalizedDate(dateInput, lang = 'en', options = { weekday: 'short', month: 'short', day: 'numeric' }) {
  const d = parseDateSafe(dateInput);
  if (!d) return dateInput ? localizeDisplayDigits(dateInput, lang) : '';
  try {
    const intlLocale = lang === 'hi' ? 'hi-IN-u-nu-deva' : lang === 'mr' ? 'mr-IN-u-nu-deva' : 'en-IN';
    const formatted = new Intl.DateTimeFormat(intlLocale, options).format(d);
    return lang === 'hi' || lang === 'mr' ? toDevanagariDigits(formatted) : formatted;
  } catch {
    return localizeDisplayDigits(dateInput, lang);
  }
}

export function formatLocalizedTime(timeInput, lang = 'en', options = { hour: '2-digit', minute: '2-digit', hour12: true }) {
  if (!timeInput) return '--:--';
  const d = parseDateSafe(timeInput);
  if (!d) return localizeDisplayDigits(timeInput, lang);
  try {
    const intlLocale = lang === 'hi' ? 'hi-IN-u-nu-deva' : lang === 'mr' ? 'mr-IN-u-nu-deva' : 'en-IN';
    const formatted = new Intl.DateTimeFormat(intlLocale, options).format(d);
    return localizeDisplayDigits(formatted, lang);
  } catch {
    return localizeDisplayDigits(timeInput, lang);
  }
}

export function localizeCityName(name, lang = 'en') {
  if (!name) return '';
  const entry = CITY_TRANSLATIONS[String(name).trim().toLowerCase()];
  return entry ? (entry[lang] || entry.en) : name;
}

export function localizeRegionName(name, lang = 'en') {
  if (!name) return '';
  const entry = STATE_TRANSLATIONS[String(name).trim().toLowerCase()];
  return entry ? (entry[lang] || entry.en) : name;
}

export function localizeProviderName(provider, lang = 'en') {
  if (!provider) return '';
  const entry = PROVIDER_TRANSLATIONS[String(provider).trim().toLowerCase()];
  return entry ? (entry[lang] || entry.en) : provider;
}

export const translations = {
  en: {
    appTitle: "AtmosAI",
    tagline: "AI-Powered Multilingual Weather Assistant",
    searchPlaceholder: "Search city (e.g. Pune, Mumbai, Delhi)...",
    useCurrentLocation: "Use GPS Location",
    locationPermissionDenied: "Location permission denied. Please search for a city.",
    geolocationUnsupported: "Geolocation is not supported by your browser.",
    loadingWeather: "Fetching live weather observation...",
    errorLoading: "Failed to load weather data. Please try again.",
    retry: "Retry",
    today: "Today",
    feelsLike: "Feels like",
    humidity: "Humidity",
    wind: "Wind",
    pressure: "Pressure",
    precipitation: "Precipitation",
    uvIndex: "UV Index",
    sunrise: "Sunrise",
    sunset: "Sunset",
    hourlyForecast: "Hourly Forecast",
    next24Hours: "Next 24 Hours",
    sevenDayForecast: "7-Day Outlook",
    sevenDaysLabel: "7 Days",
    dailyForecastTitle: "Daily Weather Forecast",
    extendedForecastSub: "7-Day Extended Forecast",
    nowBadge: "NOW",
    severeAlerts: "Severe Weather Alerts",
    noAlerts: "No active severe alerts for this region.",
    safetyInstruction: "Safety Advisory",
    aiAssistant: "AtmosAI Assistant",
    askAI: "Ask AI Assistant",
    chatPlaceholder: "Ask about weather, rain, outfits, farming, or travel...",
    send: "Send",
    quickPrompts: "Suggested Questions",
    compareCities: "Compare Cities",
    savedCities: "Favorite Locations",
    poweredBy: "Powered by Verified Meteorological Services",
    cityA: "First City",
    cityB: "Second City",
    compareButton: "Compare Now",
    compareError: "Failed to compare cities.",
    speechNotSupported: "Speech recognition not supported in this browser.",
    changeBtn: "Change",
    changeLocation: "Change Location",
    selectCity: "Select City",
    selectLocation: "Select Location",
    selectLocationSub: "Choose a city or enter coordinates for live weather",
    locationSearchPlaceholder: "Search any city or district name...",
    searchingLocations: "Searching locations...",
    noCitiesFound: "No matching cities found. Try searching for a different district or spelling.",
    popularTab: "Popular",
    coordinatesTab: "Coordinates",
    customCoordsInfo: "Enter exact geographic decimal coordinates for custom micro-climate weather data.",
    locationNameOptional: "Location Name (Optional)",
    locationNamePlaceholder: "e.g. My Farm / Home Town",
    latitudeLabel: "Latitude (-90 to 90)",
    longitudeLabel: "Longitude (-180 to 180)",
    invalidCoordsError: "Please enter valid latitude (-90 to 90) and longitude (-180 to 180).",
    applyCoordsBtn: "Apply Coordinates & View Weather",
    groundedInPrefix: "Grounded in",
    readyForQueries: "Ready for queries",
    verifiedWeatherData: "Verified Real Weather Data",
    groundingAnswer: "Grounding meteorological answer...",
    readAloud: "Read aloud",
    voiceInput: "Voice Input",
    closeLabel: "Close",
    viewSevenDayForecast: "View 7-day forecast",
    precipProbTitle: "Precipitation Probability",
    skipToContent: "Skip to main content",
    toggleThemeDark: "Switch to Dark Mode",
    toggleThemeLight: "Switch to Light Mode",
    unitKmh: "km/h",
    unitMm: "mm",
    unitHpa: "hPa",
  },
  hi: {
    appTitle: "AtmosAI",
    tagline: "एआई-संचालित बहुभाषी मौसम एवं चेतावनी सहायक",
    searchPlaceholder: "शहर खोजें (उदा: पुणे, मुंबई, दिल्ली)...",
    useCurrentLocation: "जीपीएस स्थान का उपयोग करें",
    locationPermissionDenied: "स्थान अनुमति अस्वीकृत। कृपया शहर का नाम खोजें।",
    geolocationUnsupported: "आपके ब्राउज़र में जियोलोकेशन समर्थित नहीं है।",
    loadingWeather: "सत्यापित मौसम जानकारी प्राप्त की जा रही है...",
    errorLoading: "मौसम डेटा लोड करने में असमर्थ। कृपया पुनः प्रयास करें।",
    retry: "पुनः प्रयास करें",
    today: "आज",
    feelsLike: "महसूस तापमान",
    humidity: "आर्द्रता",
    wind: "हवा की गति",
    pressure: "वायुदाब",
    precipitation: "वर्षा",
    uvIndex: "यूवी इंडेक्स",
    sunrise: "सूर्योदय",
    sunset: "सूर्यास्त",
    hourlyForecast: "प्रति घंटा पूर्वानुमान",
    next24Hours: "अगले २४ घंटे",
    sevenDayForecast: "७-दिवसीय मौसम पूर्वानुमान",
    sevenDaysLabel: "७ दिन",
    dailyForecastTitle: "दैनिक मौसम पूर्वानुमान",
    extendedForecastSub: "७-दिवसीय विस्तृत पूर्वानुमान",
    nowBadge: "अभी",
    severeAlerts: "मौसम चेतावनी और अलर्ट",
    noAlerts: "इस क्षेत्र के लिए कोई गंभीर चेतावनी नहीं है।",
    safetyInstruction: "सुरक्षा सलाह",
    aiAssistant: "AtmosAI सहायक",
    askAI: "एआई सहायक से पूछें",
    chatPlaceholder: "मौसम, वर्षा, खेती, यात्रा या पहनावे के बारे में पूछें...",
    send: "भेजें",
    quickPrompts: "सुझाए गए प्रश्न",
    compareCities: "शहरों की तुलना करें",
    savedCities: "पसंदीदा शहर",
    poweredBy: "सत्यापित मौसम विज्ञान सेवाओं द्वारा संचालित",
    cityA: "पहला शहर",
    cityB: "दूसरा शहर",
    compareButton: "तुलना करें",
    compareError: "शहरों की तुलना करने में विफल। कृपया नाम जांचें।",
    speechNotSupported: "इस ब्राउज़र में वॉयस इनपुट समर्थित नहीं है।",
    changeBtn: "स्थान बदलें",
    changeLocation: "स्थान बदलें",
    selectCity: "शहर चुनें",
    selectLocation: "स्थान चुनें",
    selectLocationSub: "सटीक मौसम देखने के लिए कोई शहर या जिला चुनें",
    locationSearchPlaceholder: "शहर का नाम खोजें (उदा: पुणे, मुंबई, नासिक)...",
    searchingLocations: "स्थान खोजे जा रहे हैं...",
    noCitiesFound: "कोई मिलता-जुलता शहर नहीं मिला। कृपया वर्तनी जांचें।",
    popularTab: "लोकप्रिय शहर",
    coordinatesTab: "निर्देशांक (GPS)",
    customCoordsInfo: "अपने क्षेत्र का सटीक मौसम देखने के लिए अक्षांश और देशांतर दर्ज करें।",
    locationNameOptional: "स्थान का नाम (वैकल्पिक)",
    locationNamePlaceholder: "उदा: मेरा खेत / गाँव",
    latitudeLabel: "अक्षांश (-९० से ९०)",
    longitudeLabel: "देशांतर (-१८० से १८०)",
    invalidCoordsError: "कृपया मान्य अक्षांश (-९० से ९०) और देशांतर (-१८० से १८०) दर्ज करें।",
    applyCoordsBtn: "निर्देशांक लागू करें और मौसम देखें",
    groundedInPrefix: "लाइव मौसम:",
    readyForQueries: "प्रश्नों के लिए तैयार",
    verifiedWeatherData: "सत्यापित वास्तविक मौसम डेटा",
    groundingAnswer: "मौसम जानकारी तैयार की जा रही है...",
    readAloud: "सुनें",
    voiceInput: "वॉयस इनपुट",
    closeLabel: "बंद करें",
    viewSevenDayForecast: "७-दिवसीय पूर्वानुमान देखें",
    precipProbTitle: "वर्षा की संभावना",
    skipToContent: "मुख्य सामग्री पर जाएं",
    toggleThemeDark: "डार्क मोड पर स्विच करें",
    toggleThemeLight: "लाइट मोड पर स्विच करें",
    unitKmh: "किमी/घंटा",
    unitMm: "मिमी",
    unitHpa: "हे.पा.",
  },
  mr: {
    appTitle: "AtmosAI",
    tagline: "एआय-सक्षम बहुभाषिक हवामान आणि अलर्ट सहाय्यक",
    searchPlaceholder: "शहर शोधा (उदा: पुणे, मुंबई, नाशिक)...",
    useCurrentLocation: "जीपीएस स्थान वापरा",
    locationPermissionDenied: "स्थान परवानगी नाकारली. कृपया शहराचे नाव शोधा.",
    geolocationUnsupported: "तुमच्या ब्राउझरमध्ये जिओलोकेशन उपलब्ध नाही.",
    loadingWeather: "थेट हवामान माहिती मिळवत आहे...",
    errorLoading: "हवामान माहिती लोड करण्यात अयशस्वी. कृपया पुन्हा प्रयत्न करा.",
    retry: "पुन्हा प्रयत्न करा",
    today: "आज",
    feelsLike: "जाणवणारे तापमान",
    humidity: "आर्द्रता",
    wind: "वाऱ्याचा वेग",
    pressure: "हवेचा दाब",
    precipitation: "पर्जन्यमान",
    uvIndex: "अतिनील निर्देशांक (UV)",
    sunrise: "सूर्योदय",
    sunset: "सूर्यास्त",
    hourlyForecast: "तासनिहाय अंदाज",
    next24Hours: "पुढील २४ तास",
    sevenDayForecast: "७-दिवसीय हवामान अंदाज",
    sevenDaysLabel: "७ दिवस",
    dailyForecastTitle: "दैनिक हवामान अंदाज",
    extendedForecastSub: "७ दिवसांचा सविस्तर अंदाज",
    nowBadge: "सध्या",
    severeAlerts: "हवामान इशारा व सूचना",
    noAlerts: "सध्या या भागासाठी कोणताही तीव्र हवामान इशारा नाही.",
    safetyInstruction: "सुरक्षा मार्गदर्शक",
    aiAssistant: "AtmosAI सहाय्यक",
    askAI: "एआय सहाय्यकाला विचारा",
    chatPlaceholder: "हवामान, पाऊस, शेती सल्ला किंवा प्रवासाबद्दल विचारा...",
    send: "पाठवा",
    quickPrompts: "सुचवलेले प्रश्न",
    compareCities: "दोन शहरांची तुलना",
    savedCities: "पसंतीचे शहरे",
    poweredBy: "अधिकृत हवामान माहिती प्रणालीद्वारे समर्थित",
    cityA: "पहिले शहर",
    cityB: "दुसरे शहर",
    compareButton: "तुलना करा",
    compareError: "शहरांची तुलना करता आली नाही. कृपया नावे तपासा.",
    speechNotSupported: "या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही.",
    changeBtn: "स्थान बदला",
    changeLocation: "स्थान बदला",
    selectCity: "शहर निवडा",
    selectLocation: "स्थान निवडा",
    selectLocationSub: "थेट हवामान पाहण्यासाठी शहर किंवा जिल्हा निवडा",
    locationSearchPlaceholder: "शहर शोधा (उदा: पुणे, मुंबई, नाशिक)...",
    searchingLocations: "शहरे शोधत आहे...",
    noCitiesFound: "जुळणारे शहर सापडले नाही. कृपया वेगळे नाव तपासा.",
    popularTab: "लोकप्रिय शहरे",
    coordinatesTab: "अक्षांश/रेखांश",
    customCoordsInfo: "अचूक हवामान माहितीसाठी अक्षांश आणि रेखांश प्रविष्ट करा.",
    locationNameOptional: "स्थानाचे नाव (ऐच्छिक)",
    locationNamePlaceholder: "उदा: माझे शेत / गाव",
    latitudeLabel: "अक्षांश (-९० ते ९०)",
    longitudeLabel: "रेखांश (-१८० ते १८०)",
    invalidCoordsError: "कृपया वैध अक्षांश (-९० ते ९०) आणि रेखांश (-१८० ते १८०) प्रविष्ट करा.",
    applyCoordsBtn: "निर्देशांक लागू करा आणि हवामान पहा",
    groundedInPrefix: "थेट हवामान:",
    readyForQueries: "प्रश्नांसाठी तयार",
    verifiedWeatherData: "पडताळलेली थेट हवामान माहिती",
    groundingAnswer: "हवामान उत्तर तयार करत आहे...",
    readAloud: "ऐका",
    voiceInput: "व्हॉइस इनपुट",
    closeLabel: "बंद करा",
    viewSevenDayForecast: "७-दिवसांचा अंदाज पहा",
    precipProbTitle: "पावसाची शक्यता",
    skipToContent: "मुख्य मजकुरावर जा",
    toggleThemeDark: "डार्क मोडवर बदला",
    toggleThemeLight: "लाइट मोडवर बदला",
    unitKmh: "किमी/तास",
    unitMm: "मिमी",
    unitHpa: "हे.पा.",
  }
};
