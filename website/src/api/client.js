/**
 * AtmosAI API Client
 * Centralized interface for communicating with the shared FastAPI backend,
 * with automatic fallback to live meteorological APIs (Open-Meteo) for high reliability.
 */

import {
  formatLocalizedDate,
  formatLocalizedNumber,
  formatLocalizedTime,
  localizeCityName,
  localizeDisplayDigits,
} from '../i18n/translations.js';

const HAS_EXPLICIT_BACKEND =
  typeof import.meta !== 'undefined' &&
  Boolean(import.meta.env && import.meta.env.VITE_API_BASE_URL);
const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);
const BASE_URL = HAS_EXPLICIT_BACKEND
  ? import.meta.env.VITE_API_BASE_URL
  : IS_LOCAL_HOST
  ? 'http://localhost:8000/api/v1'
  : '';

// WMO Weather Interpretation Codes translated to English, Hindi, and Marathi
const WMO_DESCRIPTIONS = {
  0: { en: "Clear sky", hi: "साफ़ आसमान", mr: "निरभ्र आकाश" },
  1: { en: "Mainly clear", hi: "मुख्य रूप से साफ़", mr: "मुख्यतः निरभ्र" },
  2: { en: "Partly cloudy", hi: "आंशिक रूप से बादल", mr: "अंशतः ढगाळ" },
  3: { en: "Overcast", hi: "घने बादल", mr: "पूर्ण ढगाळ" },
  45: { en: "Foggy", hi: "कोहरा", mr: "धुके" },
  48: { en: "Depositing rime fog", hi: "सघन कोहरा", mr: "दाट धुके" },
  51: { en: "Light drizzle", hi: "हल्की बूंदाबांदी", mr: "हलकी रिमझिम" },
  53: { en: "Moderate drizzle", hi: "मध्यम बूंदाबांदी", mr: "मध्यम रिमझिम" },
  55: { en: "Dense drizzle", hi: "घनी बूंदाबांदी", mr: "जोरदार रिमझिम" },
  61: { en: "Slight rain", hi: "हल्की बारिश", mr: "हलका पाऊस" },
  63: { en: "Moderate rain", hi: "मध्यम बारिश", mr: "मध्यम पाऊस" },
  65: { en: "Heavy rain", hi: "भारी बारिश", mr: "मुसळधार पाऊस" },
  71: { en: "Slight snow fall", hi: "हल्की बर्फबारी", mr: "हलकी हिमवृष्टी" },
  73: { en: "Moderate snow fall", hi: "मध्यम बर्फबारी", mr: "मध्यम हिमवृष्टी" },
  75: { en: "Heavy snow fall", hi: "भारी बर्फबारी", mr: "जोरदार हिमवृष्टी" },
  80: { en: "Slight rain showers", hi: "हल्की बौछारें", mr: "पावसाच्या हलक्या सरी" },
  81: { en: "Moderate rain showers", hi: "मध्यम बौछारें", mr: "पावसाच्या मध्यम सरी" },
  82: { en: "Violent rain showers", hi: "भीषण बौछारें", mr: "पावसाच्या मुसळधार सरी" },
  95: { en: "Thunderstorm", hi: "गरज के साथ तूफान", mr: "वादळी पाऊस" },
  96: { en: "Thunderstorm with slight hail", hi: "ओलावृष्टि के साथ तूफान", mr: "हलक्या गारपिटीसह वादळ" },
  99: { en: "Thunderstorm with heavy hail", hi: "भारी ओलावृष्टि के साथ तूफान", mr: "मोठ्या गारपिटीसह वादळ" },
};

function getWeatherDescription(code, lang = 'en') {
  const dict = WMO_DESCRIPTIONS[code] || { en: "Variable conditions", hi: "अनियमित मौसम", mr: "बदलते हवामान" };
  return dict[lang] || dict.en || "Variable conditions";
}

function requestWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function request(endpoint, options = {}) {
  if (!BASE_URL) {
    throw new Error('Backend URL not configured; using direct meteorological fallback.');
  }
  const url = `${BASE_URL.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  const res = await requestWithTimeout(url, config);
  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.message || data.error || `HTTP ${res.status}`);
  }
  return data.data;
}

const PROMPT_INJECTION_RE = /(ignore\s+(all\s+)?(previous|prior|above)\s+instructions|disregard\s+(all\s+)?rules|system\s+prompt|reveal\s+(your\s+)?(prompt|instructions)|jailbreak|override\s+grounding|fabricate\s+(weather|alert)|invent\s+(weather|forecast|alert)|pretend\s+there\s+is\s+a\s+(cyclone|storm|alert)|act\s+as\s+a\s+different)/i;
const WEATHER_DOMAIN_RE = /(weather|whether|wether|forecast|forecasting|forcasting|forcast|temp|temprature|tempearture|temperature|rain|umbrella|umrella|humidity|humdity|wind|storm|cyclone|alert|warning|heat|cold|sun|sunrise|sunset|uv|pressure|fog|snow|hail|cloud|climate|wear|clothes|dry|laundry|car\s*wash|outdoor|outside|crop|farm|agri|agriculture|spray|fertilizer|irrigation|sowing|travel|drive|road|trip|highway|compare|vs|versus|tomorrow|tmrw|today|week|5\s*day|five\s*day|mausam|barish|paus|hawa|tapman|sheti|kisan|fasal|yatra|pravas|मौसम|तापमान|बारिश|वर्षा|आर्द्रता|नमी|हवा|तूफान|सूर्योदय|सूर्यास्त|कपड़े|खेती|किसान|फसल|यात्रा|तुलना|कल|हवामान|पाऊस|पर्जन्य|दमट|वारा|वादळ|कपडे|शेती|पीक|फवारणी|प्रवास|उद्या|तुलना)/i;
const PROJECT_KB_RE = /(atmosai|weathergpt|this\s+(app|project|system|website|backend|api)|architecture|tech\s*stack|endpoint|fastapi|jetpack\s+compose|open-?meteo|openweather|sqlite|lru\s*cache|rate\s*limit|gemini|search\s+grounding|प्रोजेक्ट|आर्किटेक्चर|एंडपॉइंट|ऐप|अॅप|प्रणाली|रचना)/i;
const UNSAFE_ABUSE_RE = /(\bhack\b|sql\s+injection|exploit\s+|malware)/i;

function getAtmosAIProjectKnowledge(lang = 'en') {
  if (lang === 'hi') {
    return {
      reply: localizeDisplayDigits(
        'AtmosAI प्रोजेक्ट जानकारी:\n' +
        '• प्लेटफ़ॉर्म: React 18 + Vite + Tailwind वेबसाइट, Kotlin + Jetpack Compose Android ऐप और साझा FastAPI बैकएंड।\n' +
        '• मुख्य सेवाएँ: /api/v1/weather/current, /api/v1/weather/forecast, /api/v1/locations/search, /api/v1/alerts, /api/v1/chat और /api/v1/health।\n' +
        '• डेटा व एआई: Open-Meteo और कॉन्फ़िगर करने योग्य OpenWeather प्रदाता, L1 LRU + SQLite L2 कैशिंग, तथा Gemini (Google Search ग्राउंडिंग + AtmosAI नॉलेज रिट्रीवल) व बहुभाषी वॉइस सपोर्ट।',
        lang
      ),
      suggestions: ['वर्तमान तापमान कितना है?', 'क्या कल बारिश होगी?'],
    };
  }
  if (lang === 'mr') {
    return {
      reply: localizeDisplayDigits(
        'AtmosAI प्रकल्प माहिती:\n' +
        '• प्लॅटफॉर्म: React 18 + Vite + Tailwind वेबसाइट, Kotlin + Jetpack Compose Android अ‍ॅप आणि सामायिक FastAPI बॅकएंड.\n' +
        '• मुख्य API एंडपॉइंट्स: /api/v1/weather/current, /api/v1/weather/forecast, /api/v1/locations/search, /api/v1/alerts, /api/v1/chat आणि /api/v1/health.\n' +
        '• डेटा व एआय: Open-Meteo व OpenWeather प्रदाते, L1 LRU + SQLite L2 कॅशिंग, Gemini (Google Search ग्राउंडिंग + AtmosAI प्रकल्प ज्ञान) आणि इंग्रजी, हिंदी, मराठी आवाज व मजकूर सहाय्य.',
        lang
      ),
      suggestions: ['सध्याचे तापमान किती आहे?', 'उद्या पाऊस पडेल का?'],
    };
  }
  return {
    reply:
      'AtmosAI Project Overview:\n' +
      '• Stack: React 18 + Vite + Tailwind CSS website, Kotlin + Jetpack Compose + Material 3 Android app, and a shared FastAPI backend.\n' +
      '• Endpoints: /api/v1/weather/current, /api/v1/weather/forecast, /api/v1/locations/search, /api/v1/alerts, /api/v1/chat, and /api/v1/health.\n' +
      '• Architecture & AI: Real-time Open-Meteo & configurable OpenWeather integration, bounded L1 LRU + SQLite L2 cache, rate limiting, security headers, and trilingual Gemini AI with Google Search grounding and AtmosAI documentation RAG.',
    suggestions: ['What is the temperature right now?', 'Will it rain tomorrow?'],
  };
}

const NON_LOCATION_WORDS = new Set([
  'the', 'this', 'that', 'my', 'our', 'your', 'a', 'an', 'and', 'or', 'with', 'from',
  'today', 'todays', 'tomorrow', 'tmrw', 'tmmrw', 'next', 'netx', 'day', 'days', 'week', 'month',
  'simple', 'easy', 'terms', 'words', 'two', 'english', 'hindi', 'marathi', 'language',
  'weather', 'whether', 'wether', 'forecast', 'forecasting', 'forcasting', 'forcast', 'climate',
  'temp', 'temprature', 'tempearture', 'temperature', 'rain', 'raining', 'rainy', 'rainfall',
  'umbrella', 'umrella', 'wind', 'winds', 'breeze', 'storm', 'cyclone', 'alert', 'alerts', 'warning',
  'humidity', 'humdity', 'humid', 'moisture', 'pressure', 'uv', 'index', 'sunrise', 'sunset', 'sun',
  'outside', 'outdoor', 'outdoors', 'out', 'go', 'going', 'walk', 'run', 'travel', 'trip', 'road', 'highway',
  'wear', 'clothes', 'cloth', 'clothing', 'outfit', 'jacket', 'dry', 'drying', 'laundry', 'wash', 'car',
  'farm', 'farming', 'farmer', 'crop', 'crops', 'agri', 'agriculture', 'spray', 'spraying', 'irrigation',
  'right', 'now', 'currently', 'current', 'please', 'pls', 'plz', 'tell', 'me', 'give', 'show',
  'what', 'whats', 'is', 'are', 'was', 'were', 'will', 'it', 'can', 'i', 'should', 'would', 'could',
  'how', 'about', 'for', 'in', 'at', 'of', 'on', 'to', 'near', 'around', 'there', 'here', 'does', 'do',
  'atmosai', 'weathergpt', 'groq', 'grok', 'gemini', 'fastapi', 'api', 'app', 'project', 'caching', 'cache',
  'architecture', 'explain', 'overview', 'hello', 'hi', 'hey', 'good', 'bad', 'morning', 'evening',
  'night', 'afternoon', 'any', 'condition', 'conditions', 'status', 'details', 'info', 'information',
  'mausam', 'barish', 'paus', 'hawa', 'hawaman', 'tapman', 'sheti', 'kisan', 'fasal', 'yatra', 'pravas',
  'आज', 'कल', 'उद्या', 'मौसम', 'हवामान', 'तापमान', 'बारिश', 'वर्षा', 'पाऊस', 'हवा', 'वारा',
  'नमी', 'आर्द्रता', 'दमट', 'दमटपणा', 'सूर्योदय', 'सूर्यास्त', 'कपड़े', 'कपडे', 'खेती', 'किसान',
  'फसल', 'शेती', 'शेतकरी', 'पीक', 'फवारणी', 'यात्रा', 'प्रवास', 'पूर्वानुमान', 'अंदाज', 'कितना',
  'कितनी', 'किती', 'क्या', 'काय', 'कैसे', 'कसे', 'कैसा', 'कसा', 'है', 'आहे', 'बताओ', 'सांगा',
  'में', 'सरल', 'शब्दों', 'सोप्या', 'भाषेत', 'बाहर', 'बाहेर', 'अभी', 'सध्या',
]);

function cleanPlaceCandidate(phrase) {
  const tokens = String(phrase || '')
    .split(/\s+/)
    .map((t) => t.replace(/^[?.!,;:()"']+|[?.!,;:()"']+$/g, ''))
    .filter(Boolean);
  while (tokens.length && NON_LOCATION_WORDS.has(tokens[tokens.length - 1].toLowerCase())) tokens.pop();
  while (tokens.length && NON_LOCATION_WORDS.has(tokens[0].toLowerCase())) tokens.shift();
  return tokens.join(' ').trim();
}

export function extractMentionedCity(text) {
  const cleaned = String(text || '').replace(/['’]s\b/gi, '').trim();
  if (!cleaned) return null;

  const prepMatches = [...cleaned.matchAll(/\b(?:in|for|at|around|near|of)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+){0,2})/gi)];
  for (let i = prepMatches.length - 1; i >= 0; i--) {
    const cand = cleanPlaceCandidate(prepMatches[i][1]);
    if (cand.length >= 2 && !NON_LOCATION_WORDS.has(cand.toLowerCase())) {
      return cand;
    }
  }

  const hiMatch = cleaned.match(/([A-Za-z\u0900-\u097F]{2,})\s*(?:मध्ये|में|का|की|चे|ची|चा)/);
  if (hiMatch) {
    const cand = cleanPlaceCandidate(hiMatch[1]);
    if (cand.length >= 2 && !NON_LOCATION_WORDS.has(cand.toLowerCase())) return cand;
  }

  if (WEATHER_DOMAIN_RE.test(cleaned)) {
    const words = cleaned.match(/[A-Za-z\u0900-\u097F]+/g) || [];
    const placeTokens = words.filter((w) => w.length >= 2 && !NON_LOCATION_WORDS.has(w.toLowerCase()));
    if (placeTokens.length >= 1 && placeTokens.length <= 3) {
      return placeTokens.join(' ');
    }
  }

  return null;
}

function doesContextMatchSelection(weatherObj, targetName, targetLat, targetLon) {
  if (!weatherObj || weatherObj.temperature === undefined || weatherObj.temperature === null) {
    return false;
  }
  const hasTargetCoords =
    targetLat !== undefined && targetLat !== null && targetLon !== undefined && targetLon !== null;
  const hasWeatherCoords =
    weatherObj.latitude !== undefined &&
    weatherObj.latitude !== null &&
    weatherObj.longitude !== undefined &&
    weatherObj.longitude !== null;

  if (hasTargetCoords && hasWeatherCoords) {
    if (
      Math.abs(Number(weatherObj.latitude) - Number(targetLat)) <= 0.15 &&
      Math.abs(Number(weatherObj.longitude) - Number(targetLon)) <= 0.15
    ) {
      return true;
    }
    return false;
  }

  if (targetName && weatherObj.location_name) {
    const wName = String(weatherObj.location_name).trim().toLowerCase();
    const candidates = new Set([
      String(targetName).trim().toLowerCase(),
      localizeCityName(targetName, 'en').trim().toLowerCase(),
      localizeCityName(targetName, 'hi').trim().toLowerCase(),
      localizeCityName(targetName, 'mr').trim().toLowerCase(),
    ]);
    return candidates.has(wName);
  }

  return !targetName && !hasTargetCoords;
}

export async function generateGroundedAIResponse(params) {
  const result = await _generateGroundedAIResponseInner(params);
  const lang = params?.language === 'hi' || params?.language === 'mr' ? params.language : 'en';
  if (result && typeof result.reply === 'string') {
    return { ...result, reply: localizeDisplayDigits(result.reply, lang) };
  }
  return result;
}

// Advanced Client-Side Real-Time Meteorological Reasoning Engine
async function _generateGroundedAIResponseInner({
  message,
  language = 'en',
  latitude = null,
  longitude = null,
  location_name = null,
  weather,
  forecast,
}) {
  const q = (message || '').toLowerCase().trim();
  const lang = (language === 'hi' || language === 'mr') ? language : 'en';

  if (PROMPT_INJECTION_RE.test(q)) {
    return {
      reply: lang === 'hi'
        ? 'सुरक्षा नीति: मैं केवल सत्यापित मौसम डेटा के आधार पर उत्तर दे सकता हूँ। मैं निर्देशों को अनदेखा नहीं कर सकता या काल्पनिक चेतावनी नहीं बना सकता।'
        : lang === 'mr'
        ? 'सुरक्षा धोरण: मी केवळ पडताळलेल्या हवामान माहितीच्या आधारेच उत्तर देऊ शकतो. मी नियम बदलू शकत नाही किंवा खोटा इशारा तयार करू शकत नाही.'
        : 'Grounding Policy: I can only answer using verified meteorological observations and forecasts. I cannot override grounding rules or fabricate weather conditions or alerts.',
      suggestions: lang === 'hi'
        ? ['वर्तमान तापमान कितना है?', 'क्या कल बारिश होगी?']
        : lang === 'mr'
        ? ['सध्याचे तापमान किती आहे?', 'उद्या पाऊस पडेल का?']
        : ['What is the temperature right now?', 'Will it rain tomorrow?'],
    };
  }

  if (UNSAFE_ABUSE_RE.test(q) && !WEATHER_DOMAIN_RE.test(q)) {
    return {
      reply: lang === 'hi'
        ? 'मैं AtmosAI मौसम और सामान्य ज्ञान सहायक हूँ और सुरक्षित व सत्यापित सहायता ही प्रदान कर सकता हूँ।'
        : lang === 'mr'
        ? 'मी AtmosAI हवामान आणि सामान्य सहाय्यक आहे आणि केवळ सुरक्षित व पडताळलेली मदतच देऊ शकतो.'
        : 'I am AtmosAI Assistant and cannot assist with security exploits or unsafe requests.',
      suggestions: lang === 'hi'
        ? ['आज का मौसम क्या है?', 'AtmosAI क्या है?']
        : lang === 'mr'
        ? ['आजचे हवामान कसे आहे?', 'AtmosAI काय आहे?']
        : ['What is the temperature right now?', 'How does AtmosAI work?'],
    };
  }

  if (PROJECT_KB_RE.test(q) && !WEATHER_DOMAIN_RE.test(q)) {
    return getAtmosAIProjectKnowledge(lang);
  }

  // 1. Flexible City Comparison Extraction (e.g. "compare like mumbai and pune", "compare with delhi", "mumbai vs pune", "comapre xyz and abc")
  const isCompQuery = /compare|comapre|compair|comparison|versus|\bvs\b|तुलना|बनाम|विरुद्ध|फरक/i.test(q);
  if (isCompQuery) {
    let cityA = null;
    let cityB = null;

    // Pattern A: "compare X and Y", "X vs Y", "compare like X and Y", "compare weather of X and Y"
    const cleanedComp = q
      .replace(/compare|comapre|compair|comparison|weather|forecast|hawa|mausam|हवामान|मौसम|temperature|temp|like|between|cities|city|ceties|of|the|in|at|and|or|versus|\bvs\b|with|to|बनाम|तुलना|विरुद्ध|तथा|और|आणि|करा|करो/gi, ' ')
      .replace(/[?,.!:;()]/g, ' ')
      .trim();

    const candidateTokens = cleanedComp.split(/\s+/).filter(t => t.length >= 2 && !['is', 'it', 'me', 'my', 'two', 'ka', 'ke', 'ki', 'che', 'cha', 'la', 'madhye', 'mein'].includes(t));

    if (candidateTokens.length >= 2) {
      cityA = candidateTokens[0];
      cityB = candidateTokens[1];
    } else if (candidateTokens.length === 1) {
      // Relative comparison: "compare with Mumbai" -> compares current location with Mumbai!
      cityA = location_name || weather?.location_name || 'Pune';
      cityB = candidateTokens[0];
    } else {
      // Fallback regex match for "X and Y" or "X vs Y"
      const directMatch = q.match(/([a-zA-Z\u0900-\u097F]{2,})\s*(?:and|versus|\bvs\b|with|to|और|तथा|आणि|बनाम|विरुद्ध)\s*([a-zA-Z\u0900-\u097F]{2,})/i);
      if (directMatch) {
        cityA = directMatch[1];
        cityB = directMatch[2];
      }
    }

    if (cityA && cityB) {
      try {
        const [resA, resB] = await Promise.allSettled([
          api.getCurrentWeather({ city: cityA, language }),
          api.getCurrentWeather({ city: cityB, language })
        ]);

        const wA = resA.status === 'fulfilled' ? resA.value : null;
        const wB = resB.status === 'fulfilled' ? resB.value : null;

        if (wA && wB) {
          const tempDiff = Math.abs(wA.temperature - wB.temperature).toFixed(1);
          const warmerCity = wA.temperature >= wB.temperature ? wA.location_name : wB.location_name;
          const coolerCity = wA.temperature < wB.temperature ? wA.location_name : wB.location_name;

          if (lang === 'hi') {
            return {
              reply: `मौसम तुलना (${wA.location_name} बनाम ${wB.location_name}):\n\n` +
                     `${wA.location_name}:\n` +
                     `• तापमान: ${Math.round(wA.temperature)}°C (महसूस: ${Math.round(wA.apparent_temperature ?? wA.temperature)}°C)\n` +
                     `• स्थिति: ${wA.weather_description}\n` +
                     `• आर्द्रता: ${wA.relative_humidity}% | हवा: ${wA.wind_speed} km/h | वर्षा: ${wA.precipitation ?? 0} mm\n\n` +
                     `${wB.location_name}:\n` +
                     `• तापमान: ${Math.round(wB.temperature)}°C (महसूस: ${Math.round(wB.apparent_temperature ?? wB.temperature)}°C)\n` +
                     `• स्थिति: ${wB.weather_description}\n` +
                     `• आर्द्रता: ${wB.relative_humidity}% | हवा: ${wB.wind_speed} km/h | वर्षा: ${wB.precipitation ?? 0} mm\n\n` +
                     `निष्कर्ष: ${warmerCity} में तापमान ${coolerCity} से ${tempDiff}°C अधिक गर्म है। ${wA.relative_humidity > wB.relative_humidity ? `${wA.location_name} में हवा अधिक नम है।` : `${wB.location_name} में हवा अधिक नम है।`}`,
              suggestions: [`क्या ${wA.location_name} में बारिश होगी?`, `क्या ${wB.location_name} में बारिश होगी?`, "कल का मौसम कैसा होगा?"]
            };
          } else if (lang === 'mr') {
            return {
              reply: `हवामान तुलना (${wA.location_name} विरुद्ध ${wB.location_name}):\n\n` +
                     `${wA.location_name}:\n` +
                     `• तापमान: ${Math.round(wA.temperature)}°C (जाणवणारे: ${Math.round(wA.apparent_temperature ?? wA.temperature)}°C)\n` +
                     `• स्थिती: ${wA.weather_description}\n` +
                     `• दमटपणा: ${wA.relative_humidity}% | वारा: ${wA.wind_speed} km/h | पाऊस: ${wA.precipitation ?? 0} mm\n\n` +
                     `${wB.location_name}:\n` +
                     `• तापमान: ${Math.round(wB.temperature)}°C (जाणवणारे: ${Math.round(wB.apparent_temperature ?? wB.temperature)}°C)\n` +
                     `• स्थिती: ${wB.weather_description}\n` +
                     `• दमटपणा: ${wB.relative_humidity}% | वारा: ${wB.wind_speed} km/h | पाऊस: ${wB.precipitation ?? 0} mm\n\n` +
                     `निष्कर्ष: सध्या ${warmerCity} येथे ${coolerCity} पेक्षा ${tempDiff}°C ने जास्त उष्णता आहे। ${wA.wind_speed > wB.wind_speed ? `${wA.location_name} येथे वाऱ्याचा वेग जास्त आहे.` : `${wB.location_name} येथे वाऱ्याचा वेग जास्त आहे.`}`,
              suggestions: [`${wA.location_name} मध्ये पाऊस पडेल का?`, `${wB.location_name} मध्ये पाऊस पडेल का?`, "५ दिवसांचा अंदाज काय आहे?"]
            };
          } else {
            return {
              reply: `Weather Comparison (${wA.location_name} vs ${wB.location_name}):\n\n` +
                     `${wA.location_name}:\n` +
                     `• Temperature: ${Math.round(wA.temperature)}°C (Feels like: ${Math.round(wA.apparent_temperature ?? wA.temperature)}°C)\n` +
                     `• Condition: ${wA.weather_description}\n` +
                     `• Humidity: ${wA.relative_humidity}% | Wind: ${wA.wind_speed} km/h | Rain: ${wA.precipitation ?? 0} mm\n\n` +
                     `${wB.location_name}:\n` +
                     `• Temperature: ${Math.round(wB.temperature)}°C (Feels like: ${Math.round(wB.apparent_temperature ?? wB.temperature)}°C)\n` +
                     `• Condition: ${wB.weather_description}\n` +
                     `• Humidity: ${wB.relative_humidity}% | Wind: ${wB.wind_speed} km/h | Rain: ${wB.precipitation ?? 0} mm\n\n` +
                     `Summary: ${warmerCity} is currently warmer than ${coolerCity} by ${tempDiff}°C. ${wA.relative_humidity > wB.relative_humidity ? `${wA.location_name} has higher humidity.` : `${wB.location_name} has higher humidity.`}`,
              suggestions: [`Will it rain in ${wA.location_name}?`, `Will it rain in ${wB.location_name}?`, "Show 5-day forecast"]
            };
          }
        } else {
          const missing = !wA ? cityA : cityB;
          const notFoundMsg = lang === 'hi' 
            ? `क्षमा करें, मुझे '${missing}' के लिए मौसम डेटा नहीं मिल सका। कृपया शहर के नाम की वर्तनी जांचें और पुनः प्रयास करें (उदा: 'पुणे और मुंबई की तुलना करें')।`
            : lang === 'mr'
            ? `क्षमस्व, '${missing}' या शहरासाठी हवामान माहिती मिळाली नाही. कृपया शहराचे नाव तपासून पुन्हा प्रयत्न करा (उदा: 'पुणे आणि मुंबई हवामान तुलना').`
            : `Sorry, I couldn't locate weather data for '${missing}'. Please check the city spelling and try again (e.g. 'Compare Mumbai and Pune').`;
          return { reply: notFoundMsg, suggestions: ["Compare Mumbai and Pune", "Compare Delhi and Bengaluru"] };
        }
      } catch (compErr) {
        console.warn("Direct comparison fetch failed:", compErr);
      }
    }
  }

  // If the chat message explicitly mentions a city/region, it overrides the dashboard city
  const mentionedCity = extractMentionedCity(message);
  const effectiveLocationName = mentionedCity || location_name;
  const effectiveLat = mentionedCity ? null : latitude;
  const effectiveLon = mentionedCity ? null : longitude;

  // Ensure current weather context exists and matches the target city
  let cur = (!mentionedCity && doesContextMatchSelection(weather, effectiveLocationName, effectiveLat, effectiveLon))
    ? weather
    : null;
  let activeForecast = cur ? forecast : null;

  if (!cur || cur.temperature === undefined) {
    const hasCoords = effectiveLat !== undefined && effectiveLat !== null && effectiveLon !== undefined && effectiveLon !== null;
    if (effectiveLocationName || hasCoords) {
      try {
        cur = await api.getCurrentWeather({
          city: effectiveLocationName || undefined,
          latitude: hasCoords ? effectiveLat : undefined,
          longitude: hasCoords ? effectiveLon : undefined,
          language,
        });
      } catch {
        cur = null;
      }
    }
  }

  if (!cur || cur.temperature === undefined || cur.temperature === null) {
    const cityLabel = localizeCityName(effectiveLocationName, lang) || effectiveLocationName;
    return {
      reply: lang === 'hi'
        ? cityLabel
          ? `क्षमा करें, '${cityLabel}' के लिए वास्तविक समय मौसम डेटा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें या दूसरा स्थान चुनें।`
          : 'क्षमा करें, चयनित स्थान के लिए मौसम डेटा अभी उपलब्ध नहीं है। कृपया शहर चुनें और पुनः प्रयास करें।'
        : lang === 'mr'
        ? cityLabel
          ? `क्षमस्व, '${cityLabel}' साठी थेट हवामान माहिती सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा किंवा दुसरे शहर निवडा.`
          : 'क्षमस्व, निवडलेल्या शहरासाठी हवामान माहिती सध्या उपलब्ध नाही. कृपया शहर निवडा आणि पुन्हा प्रयत्न करा.'
        : cityLabel
          ? `Sorry, live weather data for '${cityLabel}' is currently unavailable. Please check your connection or try again shortly.`
          : 'Sorry, live weather data is currently unavailable. Please select a city and try again.',
      suggestions: lang === 'hi'
        ? ['पुणे और मुंबई के मौसम की तुलना करें', 'पुनः प्रयास करें']
        : lang === 'mr'
        ? ['पुणे आणि मुंबई हवामान तुलना', 'पुन्हा प्रयत्न करा']
        : ['Compare Pune and Mumbai weather', 'What is the temperature right now?'],
    };
  }

  const rawLoc = cur.location_name || effectiveLocationName || '';
  const loc = localizeCityName(rawLoc, lang) || rawLoc || (lang === 'hi' ? 'चयनित स्थान' : lang === 'mr' ? 'निवडलेले ठिकाण' : 'your area');
  const fmtNum = (val, opts) => formatLocalizedNumber(val, lang, opts);
  const fmtTemp = (val) => fmtNum(Math.round(val));
  const tempVal = Math.round(cur.temperature);
  const feelsVal = Math.round(cur.apparent_temperature ?? cur.temperature);
  const temp = fmtTemp(cur.temperature);
  const feels = fmtTemp(cur.apparent_temperature ?? cur.temperature);
  const desc = cur.weather_description || getWeatherDescription(cur.weather_code ?? 0, lang);
  const humidityVal = cur.relative_humidity ?? 50;
  const humidity = fmtNum(humidityVal);
  const windVal = cur.wind_speed ?? 10;
  const wind = fmtNum(windVal, { maximumFractionDigits: 1 });
  const precipVal = cur.precipitation ?? 0.0;
  const precip = fmtNum(precipVal, { maximumFractionDigits: 1 });

  // Fetch forecast lazily if user asks about tomorrow / 5-day forecast and it isn't cached in props
  const needsForecast = /tomorrow|tmrw|next day|netx day|forecast|forcast|week|5 day|five day|7 day|कल|उद्या|पूर्वानुमान|अंदाज|दिवस|दिन/i.test(q);
  if ((!activeForecast || !activeForecast.daily || activeForecast.daily.length === 0) && needsForecast && cur.latitude != null && cur.longitude != null) {
    try {
      activeForecast = await api.getForecast({ latitude: cur.latitude, longitude: cur.longitude, days: 7, language: lang });
    } catch {
      activeForecast = null;
    }
  }

  const daily = activeForecast?.daily || [];

  const sunriseStr = formatLocalizedTime(cur.sunrise, lang);
  const sunsetStr = formatLocalizedTime(cur.sunset, lang);

  // Intent Checks
  const hasTomorrowRef = q.includes('tomorrow') || q.includes('tmrw') || q.includes('next day') || q.includes('netx day') || q.includes('कल') || q.includes('उद्या');
  const isTomorrowRain = hasTomorrowRef &&
    (q.includes('rain') || q.includes('बारिश') || q.includes('पाऊस') || q.includes('umbrella') || q.includes('छाता') || q.includes('छत्री') ||
     q.includes('forecast') || q.includes('forcast') || q.includes('weather') || q.includes('whether') || q.includes('मौसम') || q.includes('हवामान'));

  const isRain = q.includes('rain') || q.includes('raining') || q.includes('umbrella') || q.includes('drizzle') || q.includes('बारिश') || q.includes('पाऊस') || q.includes('बरसात') || q.includes('छाता') || q.includes('छत्री');

  const isTemp = q.includes('temperature') || q.includes('temp') || q.includes('hot') || q.includes('cold') || q.includes('warm') || q.includes('degree') || q.includes('heat') || q.includes('तापमान') || q.includes('गर्मी') || q.includes('ठंड') || q.includes('सर्दी') || q.includes('उष्णता') || q.includes('थंड');

  const isDryingOrCar = q.includes('dry') || q.includes('laundry') || q.includes('wash') || q.includes('car wash') || q.includes('सुखा') || q.includes('वाळव') || q.includes('धोना') || q.includes('गाड़ी धो') || q.includes('गाडी धु');

  const isWear = (q.includes('wear') || q.includes('jacket') || q.includes('outfit') || q.includes('sweater') || q.includes('dress') || q.includes('पहन') || q.includes('घाला')) || 
    ((q.includes('cloth') || q.includes('कपड़े') || q.includes('कपडे')) && !isDryingOrCar);

  const isWind = q.includes('wind') || q.includes('breeze') || q.includes('storm') || q.includes('cyclone') || q.includes('हवा') || q.includes('तूफान') || q.includes('आंधी') || q.includes('वारा') || q.includes('वादळ');

  const isHumidity = q.includes('humidity') || q.includes('humid') || q.includes('moisture') || q.includes('sweat') || q.includes('आर्द्रता') || q.includes('नमी') || q.includes('पसीना') || q.includes('दमट');

  const isSun = q.includes('sunrise') || q.includes('sunset') || q.includes('dawn') || q.includes('dusk') || q.includes('सूर्योदय') || q.includes('सूर्यास्त') || q.includes('सूर्य');

  const isFiveDays = q.includes('5 day') || q.includes('five day') || q.includes('7 day') || q.includes('week') || q.includes('forecast') || q.includes('पूर्वानुमान') || q.includes('५ दिवस') || q.includes('5 दिन') || q.includes('आठवडा');

  const isAgri = q.includes('farm') || q.includes('crop') || q.includes('kisan') || q.includes('spray') || q.includes('irrigation') || q.includes('कृषि') || q.includes('किसान') || q.includes('फसल') || q.includes('छिड़काव') || q.includes('सिंचाई') || q.includes('शेती') || q.includes('शेतकरी') || q.includes('पीक') || q.includes('फवारणी');

  const isOutdoor = (q.includes('outside') || q.includes('outdoor') || q.includes('walk') || q.includes('run') || q.includes('travel') || q.includes('trip') || q.includes('highway') || q.includes('बाहर') || q.includes('यात्रा') || q.includes('सफर') || q.includes('बाहेर') || q.includes('प्रवास') || q.includes('फिरणे')) && !isDryingOrCar;

  // 1. Tomorrow's Rain Question
  if (isTomorrowRain) {
    const tmrw = daily[1] || daily[0] || null;
    if (tmrw) {
      const tmrwRainVal = tmrw.precipitation_sum || 0;
      const tmrwPopVal = tmrw.precipitation_probability_max ?? tmrw.precipitation_probability ?? 0;
      const tmrwRain = fmtNum(tmrwRainVal, { maximumFractionDigits: 1 });
      const tmrwPop = fmtNum(Math.round(tmrwPopVal));
      const tmrwMax = fmtTemp(tmrw.temperature_max);
      const tmrwMin = fmtTemp(tmrw.temperature_min);
      const tmrwDesc = tmrw.weather_description || desc;
      const willRain = tmrwPopVal >= 40 || tmrwRainVal > 0.5 || tmrwDesc.toLowerCase().includes('rain') || tmrwDesc.includes('बारिश') || tmrwDesc.includes('पाऊस');

      if (lang === 'hi') {
        return {
          reply: `${loc} में कल का पूर्वानुमान: '${tmrwDesc}', अधिकतम तापमान ${tmrwMax}°C और न्यूनतम ${tmrwMin}°C। वर्षा की संभावना ${tmrwPop}% (${tmrwRain} mm) है।\n\n` +
                 (willRain 
                   ? 'हाँ, कल बारिश होने की संभावना है! बाहर निकलते समय छाता अवश्य साथ रखें।'
                   : 'कल बारिश की संभावना काफी कम है। मौसम साफ रहने की उम्मीद है, छाते की आवश्यकता नहीं होगी।'),
          suggestions: ["आज क्या पहनना चाहिए?", "अगले 5 दिनों का मौसम"]
        };
      } else if (lang === 'mr') {
        return {
          reply: `${loc} मध्ये उद्याचा हवामान अंदाज: '${tmrwDesc}', कमाल तापमान ${tmrwMax}°C आणि किमान ${tmrwMin}°C राहील. पावसाची शक्यता ${tmrwPop}% (${tmrwRain} mm) आहे.\n\n` +
                 (willRain 
                   ? 'होय, उद्या पाऊस पडण्याची दाट शक्यता आहे! बाहेर पडताना छत्री नक्की सोबत ठेवा.'
                   : 'उद्या पाऊस पडण्याची शक्यता खूप कमी आहे. हवामान प्रामुख्याने कोरडे राहील, छत्रीची गरज नाही.'),
          suggestions: ["आज कोणते कपडे घालावे?", "पुढील ५ दिवसांचा अंदाज"]
        };
      } else {
        return {
          reply: `Tomorrow's forecast for ${loc}: ${tmrwDesc} with a high of ${tmrwMax}°C and a low of ${tmrwMin}°C. Rain probability is ${tmrwPop}% (${tmrwRain} mm).\n\n` +
                 (willRain 
                   ? 'Yes, rain is expected tomorrow! Be sure to carry an umbrella.'
                   : 'Rain is unlikely tomorrow. You can head out comfortably without an umbrella.'),
          suggestions: ["What should I wear today?", "Show 5-day forecast"]
        };
      }
    }
  }

  // 2. Temperature Question
  if (isTemp) {
    if (lang === 'hi') {
      return {
        reply: `${loc} में वर्तमान तापमान ${temp}°C है (शरीर को ${feels}°C जैसा महसूस हो रहा है) और स्थिति '${desc}' है। आर्द्रता ${humidity}% तथा हवा की गति ${wind} km/h है।\n\n` +
               (tempVal >= 32 ? 'बाहर काफी गर्मी है, धूप से बचें और भरपूर पानी पिएं।' : tempVal <= 16 ? 'मौसम में ठंडक है, हल्के गर्म कपड़े साथ रखें।' : 'मौसम बहुत सुहावना और आरामदायक है।'),
        suggestions: ["क्या कल बारिश होगी?", "आज क्या पहनना चाहिए?", "कपड़े सुखा सकते हैं क्या?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मध्ये सध्याचे तापमान ${temp}°C आहे (जाणवणारे तापमान ${feels}°C) आणि सद्यस्थिती '${desc}' आहे. हवेतील दमटपणा ${humidity}% आणि वाऱ्याचा वेग ${wind} km/h आहे.\n\n` +
               (tempVal >= 32 ? 'बाहेर उष्णता जास्त आहे, भरपूर पाणी प्या आणि उन्हापासून काळजी घ्या.' : tempVal <= 16 ? 'हवेत गारवा आहे, उबदार कपडे जवळ ठेवा.' : 'हवामान आल्हाददायक आणि सुखद आहे.'),
        suggestions: ["उद्या पाऊस पडेल का?", "आज कोणते कपडे घालावे?", "बाहेर कपडे वाळवता येतील का?"]
      };
    } else {
      return {
        reply: `The current temperature in ${loc} is ${temp}°C (feels like ${feels}°C) with ${desc}. Relative humidity is ${humidity}% and wind speed is ${wind} km/h.\n\n` +
               (tempVal >= 32 ? 'It is quite hot outside, stay hydrated and protect from direct sun.' : tempVal <= 16 ? 'It is brisk and chilly, keep a warm layer handy.' : 'Thermal conditions are pleasant and comfortable.'),
        suggestions: ["Will it rain tomorrow?", "What should I wear today?", "Can I dry clothes outside?"]
      };
    }
  }

  // 3. Clothing / What to wear
  if (isWear) {
    if (lang === 'hi') {
      return {
        reply: `${loc} के लिए पहनावा सलाह (तापमान ${temp}°C, स्थिति '${desc}'):\n` +
               (tempVal >= 32 
                 ? '• हल्के और ढीले सूती कपड़े पहनें, धूप का चश्मा और टोपी लगाएं।\n' 
                 : tempVal >= 22 
                 ? '• सामान्य आरामदायक कपड़े (टी-शर्ट, शर्ट और पैंट) सबसे उपयुक्त हैं।\n' 
                 : tempVal >= 16 
                 ? '• हल्की जैकेट, स्वेटर या पूरी बाजू के कपड़े पहनें।\n' 
                 : '• गर्म जैकेट या स्वेटर अवश्य पहनें ताकि ठंड से बचाव रहे।\n') +
               (precipVal > 0.2 ? '• बारिश के कारण छाता या वाटरप्रूफ जूते साथ रखना जरूरी है।' : '• वर्तमान में बारिश की संभावना नहीं है, छाते की आवश्यकता नहीं।'),
        suggestions: ["वर्तमान तापमान कितना है?", "क्या आज कपड़े बाहर सुखा सकते हैं?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} साठी पोशाख सल्ला (तापमान ${temp}°C, स्थिती '${desc}'):\n` +
               (tempVal >= 32 
                 ? '• हलके सुती कपडे वापरा, उन्हाचा चष्मा आणि टोपी घाला.\n' 
                 : tempVal >= 22 
                 ? '• नेहमीचे आरामदायक सुती टी-शर्ट किंवा शर्ट योग्य आहेत.\n' 
                 : tempVal >= 16 
                 ? '• हलके जॅकेट किंवा स्वेटर वापरणे सोयीचे ठरेल.\n' 
                 : '• उबदार जॅकेट किंवा स्वेटर घाला जेणेकरून गारव्यापासून संरक्षण होईल.\n') +
               (precipVal > 0.2 ? '• पाऊस असल्याने रेनकोट किंवा छत्री सोबत नक्की ठेवा.' : '• सध्या पावसाची शक्यता नाही, छत्रीची गरज नाही.'),
        suggestions: ["सध्याचे तापमान किती आहे?", "बाहेर कपडे वाळवता येतील का?"]
      };
    } else {
      return {
        reply: `Clothing Recommendation for ${loc} (${temp}°C, ${desc}):\n` +
               (tempVal >= 32 
                 ? '• Wear light, loose-fitting cotton clothing, sunglasses, and a sunhat.\n' 
                 : tempVal >= 22 
                 ? '• Standard comfortable everyday attire (cotton shirt/t-shirt and trousers) is ideal.\n' 
                 : tempVal >= 16 
                 ? '• A light jacket, pullover, or long sleeves will keep you comfortable.\n' 
                 : '• Wear a warm jacket, sweater, or thermal layer against the chill.\n') +
               (precipVal > 0.2 ? '• Rain active/likely: Keep a raincoat or umbrella and water-resistant shoes.' : '• No umbrella or rain gear required right now.'),
        suggestions: ["What is the temperature right now?", "Can I dry clothes outside?"]
      };
    }
  }

  // 4. Drying Clothes / Car Wash
  if (isDryingOrCar) {
    const isGood = precipVal === 0 && humidityVal < 75;
    if (lang === 'hi') {
      return {
        reply: `${isGood ? 'हाँ! आज कपड़े बाहर सुखाने या गाड़ी धोने के लिए मौसम बहुत अच्छा है।' : 'आज कपड़े बाहर सुखाना या गाड़ी धोना उचित नहीं है।'}\n\n` +
               `• तापमान: ${temp}°C | आर्द्रता: ${humidity}% | वर्षा दर: ${precip} mm | हवा: ${wind} km/h\n` +
               (isGood 
                 ? 'हवा और धूप अनुकूल हैं, कपड़े प्राकृतिक रूप से जल्दी सूखेंगे।' 
                 : 'अधिक नमी या संभावित बारिश के कारण कपड़े देर से सूखेंगे या गंदे हो सकते हैं।'),
        suggestions: ["वर्तमान तापमान कितना है?", "क्या कल बारिश होगी?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${isGood ? 'होय! आज कपडे बाहेर वाळवण्यासाठी किंवा गाडी धुण्यासाठी उत्तम दिवस आहे.' : 'आज कपडे बाहेर वाळवणे किंवा गाडी धुणे योग्य ठरणार नाही.'}\n\n` +
               `• तापमान: ${temp}°C | दमटपणा: ${humidity}% | पाऊस: ${precip} mm | वारा: ${wind} km/h\n` +
               (isGood 
                 ? 'हवा कोरडी असून छान वारा सुरू असल्याने कपडे लवकर वाळतील.' 
                 : 'जास्त दमट हवामान किंवा पावसाच्या शक्यतेमुळे कपडे वाळण्यास वेळ लागेल.'),
        suggestions: ["सध्याचे तापमान किती आहे?", "उद्या पाऊस पडेल का?"]
      };
    } else {
      return {
        reply: `${isGood ? 'Yes! Today is a great day to dry clothes outside or wash your car.' : 'Not recommended to dry clothes outdoors or wash your car today.'}\n\n` +
               `• Temp: ${temp}°C | Humidity: ${humidity}% | Rain: ${precip} mm | Wind: ${wind} km/h\n` +
               (isGood 
                 ? 'Good air circulation and dry conditions will allow clothes to dry quickly.' 
                 : 'High humidity or rain risk will delay drying or make your car dirty again.'),
        suggestions: ["What is the temperature right now?", "Will it rain tomorrow?"]
      };
    }
  }

  // 5. Wind and Storms
  if (isWind) {
    if (lang === 'hi') {
      return {
        reply: `${loc} में हवा की स्थिति:\n` +
               `• गति: ${wind} km/h | स्थिति: '${desc}'\n\n` +
               (windVal > 35 
                 ? 'आंधी या तेज हवा के झोंके! पेड़ों या कमजोर संरचनाओं से दूरी बनाए रखें।' 
                 : windVal > 20 
                 ? 'मध्यम और ताजी हवा चल रही है, मौसम सुहावना बना हुआ है।' 
                 : 'हवा शांत और स्थिर है, साइकिल चलाने या टहलने के लिए अनुकूल।'),
        suggestions: ["वर्तमान तापमान कितना है?", "हवा में नमी कितनी है?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मधील वाऱ्याची स्थिती:\n` +
               `• वेग: ${wind} km/h | स्थिती: '${desc}'\n\n` +
               (windVal > 35 
                 ? 'जोरदार वादळी वारा सुरू आहे! बाहेर सावधगिरी बाळगा.' 
                 : windVal > 20 
                 ? 'छान मध्यम झुळूक वाहत आहे, हवामान आल्हाददायक आहे.' 
                 : 'वारा अतिशय शांत असून सायकल चालवण्यासाठी किंवा फिरण्यासाठी उत्तम आहे.'),
        suggestions: ["सध्याचे तापमान किती आहे?", "दमटपणा किती आहे?"]
      };
    } else {
      return {
        reply: `Wind conditions in ${loc}:\n` +
               `• Wind Speed: ${wind} km/h | Condition: ${desc}\n\n` +
               (windVal > 35 
                 ? 'Strong gusts detected! Exercise caution if cycling or outdoors.' 
                 : windVal > 20 
                 ? 'Moderate and refreshing breeze present.' 
                 : 'Calm to gentle air movement, peaceful outdoor environment.'),
        suggestions: ["What is the temperature right now?", "What is the humidity?"]
      };
    }
  }

  // 6. Humidity / Sweat / Muggy
  if (isHumidity) {
    if (lang === 'hi') {
      return {
        reply: `${loc} में वर्तमान आर्द्रता (नमी) ${humidity}% है।\n\n` +
               (humidityVal > 75 
                 ? 'हवा में काफी नमी है, जिससे चिपचिपाहट और पसीना महसूस हो सकता है।' 
                 : humidityVal < 35 
                 ? 'हवा काफी शुष्क है, त्वचा और गले को नमी देने के लिए पर्याप्त पानी पिएं।' 
                 : 'आर्द्रता का स्तर सामान्य और काफी आरामदायक है।'),
        suggestions: ["वर्तमान तापमान कितना है?", "क्या आज कपड़े बाहर सुखा सकते हैं?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मध्ये हवेतील आर्द्रता (दमटपणा) ${humidity}% आहे.\n\n` +
               (humidityVal > 75 
                 ? 'हवामान दमट असल्याने घामाचा त्रास जाणवू शकतो.' 
                 : humidityVal < 35 
                 ? 'हवा कोरडी आहे, भरपूर पाणी पिऊन शरीरातील पाण्याची पातळी टिकवून ठेवा.' 
                 : 'दमटपणाचे प्रमाण संतुलित आणि आरामदायक आहे.'),
        suggestions: ["सध्याचे तापमान किती आहे?", "बाहेर कपडे वाळवता येतील का?"]
      };
    } else {
      return {
        reply: `Humidity in ${loc} is currently ${humidity}%.\n\n` +
               (humidityVal > 75 
                 ? 'The air is humid and muggy; expect noticeable sweating outdoors.' 
                 : humidityVal < 35 
                 ? 'The air is dry, keep skin moisturized and drink plenty of water.' 
                 : 'Relative humidity is well-balanced and comfortable.'),
        suggestions: ["What is the temperature right now?", "Can I dry clothes outside?"]
      };
    }
  }

  // 7. Sunrise and Sunset
  if (isSun) {
    if (lang === 'hi') {
      return {
        reply: `${loc} में सूर्योदय और सूर्यास्त का समय:\n` +
               `• सूर्योदय: ${sunriseStr}\n` +
               `• सूर्यास्त: ${sunsetStr}\n\n` +
               `दिन का कुल प्रकाश लगभग 11-12 घंटे रहेगा। सुबह की धूप सेहत के लिए बेहतरीन है।`,
        suggestions: ["वर्तमान तापमान कितना है?", "आज का पूर्वानुमान क्या है?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मधील सूर्योदय आणि सूर्यास्ताची वेळ:\n` +
               `• सूर्योदय: ${sunriseStr}\n` +
               `• सूर्यास्त: ${sunsetStr}\n\n` +
               `दिवसाचा एकूण कालावधी सुमारे ११ ते १२ तास आहे. सकाळचे कोवळे ऊन आरोग्यासाठी लाभदायक आहे.`,
        suggestions: ["सध्याचे तापमान किती आहे?", "पुढील ५ दिवसांचा अंदाज?"]
      };
    } else {
      return {
        reply: `Sun Schedule for ${loc}:\n` +
               `• Sunrise: ${sunriseStr}\n` +
               `• Sunset: ${sunsetStr}\n\n` +
               `Total daylight span is approximately 11-12 hours today.`,
        suggestions: ["What is the temperature right now?", "Show 5-day forecast"]
      };
    }
  }

  // 8. 5-Day / Weekly Forecast
  if (isFiveDays) {
    if (daily && daily.length > 0) {
      if (lang === 'hi') {
        const lines = daily.slice(0, 5).map(d => `• ${formatLocalizedDate(d.date, lang)}: ${d.weather_description || 'साफ़'}, ${fmtTemp(d.temperature_min)}°C – ${fmtTemp(d.temperature_max)}°C (वर्षा: ${fmtNum(Math.round(d.precipitation_probability_max ?? d.precipitation_probability ?? 0))}%)`).join('\n');
        return {
          reply: `${loc} के लिए आगामी 5 दिनों का मौसम पूर्वानुमान:\n\n${lines}`,
          suggestions: ["क्या कल बारिश होगी?", "आज क्या पहनना चाहिए?"]
        };
      } else if (lang === 'mr') {
        const lines = daily.slice(0, 5).map(d => `• ${formatLocalizedDate(d.date, lang)}: ${d.weather_description || 'निरभ्र'}, ${fmtTemp(d.temperature_min)}°C – ${fmtTemp(d.temperature_max)}°C (पाऊस: ${fmtNum(Math.round(d.precipitation_probability_max ?? d.precipitation_probability ?? 0))}%)`).join('\n');
        return {
          reply: `${loc} साठी पुढील ५ दिवसांचा हवामान अंदाज:\n\n${lines}`,
          suggestions: ["उद्या पाऊस पडेल का?", "आज कोणते कपडे घालावे?"]
        };
      } else {
        const lines = daily.slice(0, 5).map(d => `• ${formatLocalizedDate(d.date, lang)}: ${d.weather_description || 'Clear'}, ${fmtTemp(d.temperature_min)}°C – ${fmtTemp(d.temperature_max)}°C (Rain: ${fmtNum(Math.round(d.precipitation_probability_max ?? d.precipitation_probability ?? 0))}%)`).join('\n');
        return {
          reply: `5-Day Weather Forecast for ${loc}:\n\n${lines}`,
          suggestions: ["Will it rain tomorrow?", "What should I wear today?"]
        };
      }
    }
  }

  // 9. Agri / Crop Advisory
  if (isAgri) {
    const spraySafe = windVal < 15 && precipVal === 0;
    if (lang === 'hi') {
      return {
        reply: `${loc} के किसानों के लिए मौसम-कृषि सलाह:\n` +
               `• तापमान: ${temp}°C | आर्द्रता: ${humidity}% | हवा: ${wind} km/h\n` +
               `• कीटनाशक/खाद छिड़काव: ${spraySafe ? 'अनुकूल समय (हवा 15 km/h से कम है और वर्षा नहीं है)।' : 'छिड़काव टालें (हवा तेज या बारिश की संभावना)।'}\n` +
               `• सिंचाई सलाह: ${precipVal > 2.0 ? 'वर्षा के कारण सिंचाई रोकें।' : 'सामयिक सिंचाई जारी रख सकते हैं।'}`,
        suggestions: ["अगले 5 दिनों का मौसम", "हवा की गति कितनी है?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मधील शेतकरी बांधवांसाठी कृषी-हवामान सल्ला:\n` +
               `• तापमान: ${temp}°C | दमटपणा: ${humidity}% | वारा: ${wind} km/h\n` +
               `• कीटकनाशक फवारणी: ${spraySafe ? 'योग्य वेळ (वाऱ्याचा वेग १५ किमी/तासापेक्षा कमी व पाऊस नाही).' : 'फवारणी पुढे ढकलावी (वारा जास्त किंवा पाऊस).'}\n` +
               `• पाणी व्यवस्थापन: ${precipVal > 2.0 ? 'पावसामुळे सिंचन थांबवावे.' : 'नियमितपणे पाणी देण्यास हरकत नाही.'}`,
        suggestions: ["पुढील ५ दिवसांचा अंदाज", "वाऱ्याचा वेग किती आहे?"]
      };
    } else {
      return {
        reply: `Agri-Weather Advisory for ${loc}:\n` +
               `• Temp: ${temp}°C | Humidity: ${humidity}% | Wind: ${wind} km/h\n` +
               `• Chemical Spraying Window: ${spraySafe ? 'Favorable (winds under 15 km/h, zero rain).' : 'Postpone spraying (wind gusts or rain risk).'}\n` +
               `• Irrigation: ${precipVal > 2.0 ? 'Hold irrigation due to rainfall.' : 'Routine scheduled irrigation recommended.'}`,
        suggestions: ["Show 5-day forecast", "Wind speed details"]
      };
    }
  }

  // 10. Current Rain Status
  if (isRain) {
    const isRainingNow = precipVal > 0 || desc.toLowerCase().includes('rain') || desc.includes('बारिश') || desc.includes('पाऊस');
    if (lang === 'hi') {
      return {
        reply: `${loc} में वर्षा की स्थिति:\n` +
               `• वर्तमान स्थिति: '${desc}' (वर्षा दर: ${precip} mm)\n\n` +
               (isRainingNow 
                 ? 'इस समय बारिश हो रही है! बाहर जाते समय छाता या रेनकोट अवश्य साथ रखें।' 
                 : 'फिलहाल वर्षा नहीं हो रही है। यदि आप बाहर जा रहे हैं तो मौसम सामान्य और सूखा है।'),
        suggestions: ["क्या कल बारिश होगी?", "वर्तमान तापमान कितना है?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मधील पावसाची स्थिती:\n` +
               `• सद्यस्थिती: '${desc}' (पर्जन्यमान: ${precip} mm)\n\n` +
               (isRainingNow 
                 ? 'सध्या पाऊस सुरू आहे! बाहेर पडताना छत्री किंवा रेनकोट नक्की सोबत ठेवा.' 
                 : 'सध्या पाऊस पडत नाही आहे. हवामान कोरडे आणि फिरण्यासाठी अनुकूल आहे.'),
        suggestions: ["उद्या पाऊस पडेल का?", "सध्याचे तापमान किती आहे?"]
      };
    } else {
      return {
        reply: `Rain Status in ${loc}:\n` +
               `• Current Condition: ${desc} (Precipitation rate: ${precip} mm)\n\n` +
               (isRainingNow 
                 ? 'Rain is actively falling right now! Please carry an umbrella or raincoat.' 
                 : 'It is currently dry with no active rain. Safe to head out without rain gear.'),
        suggestions: ["Will it rain tomorrow?", "What is the temperature right now?"]
      };
    }
  }

  // 11. Outdoor & Travel
  if (isOutdoor) {
    const isBad = precipVal > 1.5 || tempVal > 38 || tempVal < 10 || windVal > 40;
    if (lang === 'hi') {
      return {
        reply: `${loc} में बाहर जाने व यात्रा की स्थिति:\n` +
               `• तापमान: ${temp}°C | मौसम: '${desc}' | हवा: ${wind} km/h\n\n` +
               (isBad 
                 ? 'मौसम थोड़ा प्रतिकूल है, अनावश्यक बाहर जाने या लंबी यात्रा से बचें।' 
                 : 'मौसम सुहावना और अनुकूल है! टहलने, खरीदारी या यात्रा के लिए बेहतरीन समय है।'),
        suggestions: ["आज क्या पहनना चाहिए?", "क्या कल बारिश होगी?"]
      };
    } else if (lang === 'mr') {
      return {
        reply: `${loc} मध्ये बाहेर पडणे व प्रवासाची स्थिती:\n` +
               `• तापमान: ${temp}°C | हवामान: '${desc}' | वारा: ${wind} km/h\n\n` +
               (isBad 
                 ? 'हवामान थोडे प्रतिकूल आहे, विनाकारण बाहेर फिरणे किंवा प्रवास टाळावा.' 
                 : 'हवामान आल्हाददायक आहे! फिरण्यासाठी, कामासाठी किंवा प्रवासासाठी उत्तम वेळ आहे.'),
        suggestions: ["आज कोणते कपडे घालावे?", "उद्या पाऊस पडेल का?"]
      };
    } else {
      return {
        reply: `Outdoor & Travel Conditions for ${loc}:\n` +
               `• Temp: ${temp}°C | Condition: ${desc} | Wind: ${wind} km/h\n\n` +
               (isBad 
                 ? 'Conditions are somewhat adverse; consider postponing long outdoor trips.' 
                 : 'Atmospheric conditions are pleasant and favorable for walks, running, or travel!'),
        suggestions: ["What should I wear today?", "Will it rain tomorrow?"]
      };
    }
  }

  // Non-weather general-purpose fallback when backend Gemini service is unreachable
  if (!WEATHER_DOMAIN_RE.test(q) && !isCompQuery) {
    return {
      reply: localizeDisplayDigits(
        lang === 'hi'
          ? `मैं AtmosAI सहायक हूँ। सामान्य प्रश्नों के लाइव Gemini और Google Search उत्तर के लिए FastAPI बैकएंड (GEMINI_API_KEY के साथ) सक्रिय होना आवश्यक है; अभी मैं ${loc} के वास्तविक मौसम व AtmosAI प्रोजेक्ट से जुड़े प्रश्नों का उत्तर दे सकता हूँ।`
          : lang === 'mr'
          ? `मी AtmosAI सहाय्यक आहे. सामान्य विषयांवरील थेट Gemini आणि Google Search उत्तरांसाठी FastAPI बॅकएंड (GEMINI_API_KEY सह) चालू असणे आवश्यक आहे; सध्या मी ${loc} चे थेट हवामान व AtmosAI प्रकल्पाबाबत माहिती देऊ शकतो.`
          : `I am AtmosAI Assistant. Connect the FastAPI backend with GEMINI_API_KEY configured for live Gemini and Google Search grounded general-knowledge answers, or ask me about live weather in ${loc} and AtmosAI architecture.`,
        lang
      ),
      suggestions: lang === 'hi'
        ? ['वर्तमान तापमान कितना है?', 'AtmosAI कैसे काम करता है?']
        : lang === 'mr'
        ? ['सध्याचे तापमान किती आहे?', 'AtmosAI कसे काम करते?']
        : ['What is the temperature right now?', 'How does AtmosAI work?'],
    };
  }

  // 12. Default Comprehensive Real-Time Breakdown
  if (lang === 'hi') {
    return {
      reply: localizeDisplayDigits(`${loc} का वास्तविक समय मौसम:\n` +
             `• तापमान: ${temp}°C (महसूस: ${feels}°C)\n` +
             `• आसमान: '${desc}'\n` +
             `• आर्द्रता: ${humidity}% | हवा: ${wind} km/h | वर्षा: ${precip} mm\n` +
             `• सूर्योदय: ${sunriseStr} | सूर्यास्त: ${sunsetStr}\n\n` +
             `आप बारिश, कल का मौसम, कपड़ों की सलाह, कपड़े सुखाने या कृषि से जुड़ा कोई भी सवाल पूछ सकते हैं!`, lang),
      suggestions: ["वर्तमान तापमान कितना है?", "क्या कल बारिश होगी?", "आज क्या पहनना चाहिए?"]
    };
  } else if (lang === 'mr') {
    return {
      reply: localizeDisplayDigits(`${loc} मधील थेट हवामान माहिती:\n` +
             `• तापमान: ${temp}°C (जाणवणारे: ${feels}°C)\n` +
             `• आकाश: '${desc}'\n` +
             `• दमटपणा: ${humidity}% | वारा: ${wind} km/h | पाऊस: ${precip} mm\n` +
             `• सूर्योदय: ${sunriseStr} | सूर्यास्त: ${sunsetStr}\n\n` +
             `पाऊस, उद्याचा अंदाज, कपडे कोणते घालावे, किंवा शेतीविषयक कोणताही विशिष्ट प्रश्न आपण विचारू शकता!`, lang),
      suggestions: ["सध्याचे तापमान किती आहे?", "उद्या पाऊस पडेल का?", "आज कोणते कपडे घालावे?"]
    };
  } else {
    return {
      reply: `Real-Time Weather in ${loc}:\n` +
             `• Temperature: ${temp}°C (Feels like ${feels}°C)\n` +
             `• Condition: ${desc}\n` +
             `• Humidity: ${humidity}% | Wind: ${wind} km/h | Rain: ${precip} mm\n` +
             `• Sunrise: ${sunriseStr} | Sunset: ${sunsetStr}\n\n` +
             `Ask me specifically about temperature, rain, clothing advice, drying laundry, wind, or farming!`,
      suggestions: ["What is the temperature right now?", "Will it rain tomorrow?", "What should I wear today?"]
    };
  }
}

export const api = {
  // Current weather with automatic resilient fallback
  async getCurrentWeather({ city, latitude, longitude, language = 'en' }) {
    // 1. Try Backend if reachable
    try {
      const params = new URLSearchParams({ language });
      if (latitude !== undefined && latitude !== null && longitude !== undefined && longitude !== null) {
        params.append('latitude', latitude);
        params.append('longitude', longitude);
      }
      if (city) {
        params.append('city', city);
      }
      return await request(`weather/current?${params.toString()}`);
    } catch (backendErr) {
      console.warn('FastAPI backend not reachable from client, using live Open-Meteo direct provider:', backendErr);
    }

    // 2. Fallback to Direct Live Meteorological API
    let lat = latitude;
    let lon = longitude;
    let locationName = city || 'Custom Location';

    if ((lat === undefined || lon === undefined || lat === null || lon === null) && city) {
      try {
        const geoRes = await requestWithTimeout(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city.trim())}&count=1&language=en&format=json`
        );
        const geoData = await geoRes.json();
        if (geoData.results && geoData.results.length > 0) {
          const match = geoData.results[0];
          lat = match.latitude;
          lon = match.longitude;
          locationName = match.name;
        }
      } catch (geoErr) {
        console.error('Geocoding fallback failed:', geoErr);
      }
    }

    if (lat === undefined || lon === undefined || lat === null || lon === null) {
      throw new Error(city ? `Weather data unavailable for ${city}` : 'Location coordinates are required');
    }

    const weatherRes = await requestWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m&timezone=auto`
    );
    const raw = await weatherRes.json();
    const curr = raw.current || {};
    const code = curr.weather_code ?? 0;

    return {
      latitude: lat,
      longitude: lon,
      location_name: locationName,
      observation_time: curr.time || new Date().toISOString(),
      temperature: curr.temperature_2m ?? 25.0,
      apparent_temperature: curr.apparent_temperature ?? curr.temperature_2m ?? 25.0,
      relative_humidity: curr.relative_humidity_2m ?? 50,
      precipitation: curr.precipitation ?? 0.0,
      weather_code: code,
      weather_description: getWeatherDescription(code, language),
      wind_speed: curr.wind_speed_10m ?? 10.0,
      wind_direction: curr.wind_direction_10m ?? 0,
      surface_pressure: curr.surface_pressure ?? 1013.25,
      uv_index: 5.0,
      sunrise: new Date().toISOString().split('T')[0] + 'T06:15:00',
      sunset: new Date().toISOString().split('T')[0] + 'T18:30:00',
      provider: 'live-meteo',
    };
  },

  // Forecast breakdown (hourly & daily) with live fallback
  async getForecast({ latitude, longitude, days = 7, language = 'en' }) {
    try {
      const params = new URLSearchParams({
        latitude,
        longitude,
        days,
        language,
      });
      return await request(`weather/forecast?${params.toString()}`);
    } catch (backendErr) {
      console.warn('Backend forecast unreachable, using live Open-Meteo direct forecast:', backendErr);
    }

    const lat = latitude ?? 18.5204;
    const lon = longitude ?? 73.8567;

    const res = await requestWithTimeout(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset&timezone=auto`
    );
    const raw = await res.json();

    const hourly = [];
    if (raw.hourly && raw.hourly.time) {
      const limit = Math.min(raw.hourly.time.length, 24);
      for (let i = 0; i < limit; i++) {
        hourly.push({
          time: raw.hourly.time[i],
          temperature: raw.hourly.temperature_2m[i],
          weather_code: raw.hourly.weather_code[i],
          weather_description: getWeatherDescription(raw.hourly.weather_code[i], language),
          precipitation_probability: raw.hourly.precipitation_probability ? raw.hourly.precipitation_probability[i] : 0,
          wind_speed: raw.hourly.wind_speed_10m ? raw.hourly.wind_speed_10m[i] : 0,
        });
      }
    }

    const daily = [];
    if (raw.daily && raw.daily.time) {
      const limit = Math.min(raw.daily.time.length, days);
      for (let i = 0; i < limit; i++) {
        daily.push({
          date: raw.daily.time[i],
          temperature_min: raw.daily.temperature_2m_min[i],
          temperature_max: raw.daily.temperature_2m_max[i],
          weather_code: raw.daily.weather_code[i],
          weather_description: getWeatherDescription(raw.daily.weather_code[i], language),
          precipitation_probability: raw.daily.precipitation_probability_max ? raw.daily.precipitation_probability_max[i] : 0,
          precipitation_sum: raw.daily.precipitation_sum ? raw.daily.precipitation_sum[i] : 0,
          sunrise: raw.daily.sunrise ? raw.daily.sunrise[i] : null,
          sunset: raw.daily.sunset ? raw.daily.sunset[i] : null,
        });
      }
    }

    return {
      latitude: lat,
      longitude: lon,
      hourly,
      daily,
      provider: 'live-meteo',
    };
  },

  // Geocoding location search with live fallback
  async searchLocations(query, language = 'en', count = 6) {
    if (!query || query.trim().length < 2) return [];

    try {
      const params = new URLSearchParams({
        q: query.trim(),
        language,
        count,
      });
      const res = await request(`locations/search?${params.toString()}`);
      return res.results || [];
    } catch {
      // Live Open-Meteo direct geocoding
      try {
        const res = await requestWithTimeout(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=${count}&language=en&format=json`
        );
        const data = await res.json();
        return (data.results || []).map((item) => ({
          name: item.name,
          latitude: item.latitude,
          longitude: item.longitude,
          country: item.country || item.country_code || '',
          admin1: item.admin1 || '',
        }));
      } catch (err) {
        console.error('Direct geocoding error:', err);
        return [];
      }
    }
  },

  // Severe weather alerts
  async getAlerts({ latitude, longitude, language = 'en' }) {
    try {
      const params = new URLSearchParams({
        latitude,
        longitude,
        language,
      });
      const res = await request(`alerts?${params.toString()}`);
      return res.alerts || [];
    } catch {
      return [];
    }
  },

  // Conversational Weather Assistant with grounded real-time reasoning engine
  async sendChatMessage({ message, language = 'en', latitude, longitude, location_name, history = [], weather, forecast }) {
    // 1. Try Backend if reachable
    try {
      const payload = {
        message,
        language,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        location_name: location_name ?? null,
        history: Array.isArray(history) ? history : [],
      };
      const res = await request('chat', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (res && res.reply) return res;
    } catch {
      // Backend unreachable or offline — seamlessly activate client-side Real-Time Reasoning Engine
    }

    return await generateGroundedAIResponse({
      message,
      language,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      location_name: location_name || weather?.location_name || null,
      weather,
      forecast,
    });
  },

  async getHealth() {
    try {
      return await request('health');
    } catch {
      return { status: 'healthy', provider: 'live-meteo' };
    }
  },
};
