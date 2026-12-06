import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  translations,
  localizeCityName,
  localizeProviderName,
  getLocale,
  formatLocalizedNumber,
  formatLocalizedDate,
  formatLocalizedTime,
} from '../src/i18n/translations.js';
import { generateGroundedAIResponse, extractMentionedCity } from '../src/api/client.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('translations cover en, hi, mr with AtmosAI branding and matching keys', () => {
  const enKeys = Object.keys(translations.en).sort();
  for (const lang of ['en', 'hi', 'mr']) {
    assert.ok(translations[lang], `Missing language ${lang}`);
    assert.deepEqual(Object.keys(translations[lang]).sort(), enKeys, `Key mismatch in ${lang}`);
    assert.equal(translations[lang].appTitle, 'AtmosAI');
    assert.ok(translations[lang].aiAssistant.includes('AtmosAI'), `Assistant title missing AtmosAI in ${lang}`);
    assert.ok(!JSON.stringify(translations[lang]).includes('WeatherGPT'), `Legacy branding found in ${lang}`);
  }
});

test('website components enforce AtmosAI branding and accessibility semantics', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('<title>AtmosAI'), 'index.html title must be AtmosAI');
  assert.ok(!indexHtml.includes('WeatherGPT'), 'index.html must not contain WeatherGPT');

  const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  assert.ok(appJsx.includes('href="#main-content"'), 'Missing skip-to-content link');
  assert.ok(appJsx.includes('role="status"'), 'Missing loading status role');
  assert.ok(appJsx.includes('role="alert"'), 'Missing error alert role');
  assert.ok(!appJsx.includes('WeatherGPT'), 'App.jsx must not contain WeatherGPT');

  const headerJsx = fs.readFileSync(path.join(ROOT, 'src/components/Header.jsx'), 'utf8');
  assert.ok(headerJsx.includes('aria-label="AtmosAI Home"'), 'Header brand should be an accessible button');
  assert.ok(headerJsx.includes('aria-label={t.useCurrentLocation}'), 'GPS icon button must have aria-label');
  assert.ok(!headerJsx.includes('WeatherGPT'), 'Header.jsx must not contain WeatherGPT');

  const chatModal = fs.readFileSync(path.join(ROOT, 'src/components/AIChatModal.jsx'), 'utf8');
  assert.ok(chatModal.includes('role="log"'), 'AIChatModal message list should expose role="log"');

  for (const modalFile of [
    'src/components/AIChatModal.jsx',
    'src/components/CityComparison.jsx',
    'src/components/LocationModal.jsx',
  ]) {
    const content = fs.readFileSync(path.join(ROOT, modalFile), 'utf8');
    assert.ok(content.includes('role="dialog"'), `${modalFile} missing role="dialog"`);
    assert.ok(content.includes('aria-modal="true"'), `${modalFile} missing aria-modal="true"`);
    assert.ok(content.includes("e.key === 'Escape'"), `${modalFile} missing Escape key handler`);
    assert.ok(!content.includes('WeatherGPT'), `${modalFile} must not contain WeatherGPT`);
  }
});

test('website source contains no hardcoded API secrets and includes dist production build', () => {
  const srcFiles = [
    'src/App.jsx',
    'src/api/client.js',
    'src/components/Header.jsx',
    'src/components/AIChatModal.jsx',
    'src/components/CityComparison.jsx',
    'src/components/LocationModal.jsx',
  ];
  const secretPattern = /(sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z\-_]{35}|appid=[0-9a-f]{16,})/;
  for (const file of srcFiles) {
    const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(!secretPattern.test(content), `Potential secret found in ${file}`);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'dist/index.html')), 'Production dist/index.html missing');
});

test('client-side AI assistant responses contain no emojis', () => {
  const clientJs = fs.readFileSync(path.join(ROOT, 'src/api/client.js'), 'utf8');
  const emojiRe = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/u;
  assert.ok(!emojiRe.test(clientJs), 'website/src/api/client.js must not contain emojis in AI replies');
});

test('accessibility contrast, heading hierarchy, layout stacking, and security headers', () => {
  const forecastView = fs.readFileSync(path.join(ROOT, 'src/components/ForecastView.jsx'), 'utf8');
  assert.ok(forecastView.includes('<h1'), 'ForecastView must render top-level h1');

  const weatherBg = fs.readFileSync(path.join(ROOT, 'src/components/WeatherBackground.jsx'), 'utf8');
  assert.ok(weatherBg.includes('aria-hidden="true"'), 'Decorative background must have aria-hidden');

  const iconCmp = fs.readFileSync(path.join(ROOT, 'src/components/WeatherConditionIcon.jsx'), 'utf8');
  assert.ok(iconCmp.includes('aria-hidden="true"'), 'Decorative weather icon must have aria-hidden');

  const appJsx = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8');
  const hourlyPos = appJsx.indexOf('<HourlyForecast');
  const dailyPos = appJsx.indexOf('<DailyForecast');
  assert.ok(hourlyPos > 0 && dailyPos > hourlyPos, 'DailyForecast must follow HourlyForecast vertically');

  const vercelJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const hdrs = JSON.stringify(vercelJson.headers || []);
  assert.ok(hdrs.includes('X-Content-Type-Options'), 'Missing X-Content-Type-Options in vercel.json');
  assert.ok(hdrs.includes('X-Frame-Options'), 'Missing X-Frame-Options in vercel.json');
  assert.ok(hdrs.includes('Strict-Transport-Security'), 'Missing HSTS header in vercel.json');
  assert.ok(hdrs.includes('immutable'), 'Missing immutable asset Cache-Control in vercel.json');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('name="description"'), 'index.html missing SEO meta description');
  assert.ok(indexHtml.includes('api.open-meteo.com'), 'index.html missing preconnect for Open-Meteo');
  assert.ok(
    indexHtml.includes('media="print"') && indexHtml.includes("this.media='all'"),
    'index.html should load Google Fonts asynchronously without blocking render'
  );
  assert.ok(indexHtml.includes('name="mobile-web-app-capable"'), 'index.html missing mobile-web-app-capable meta');
  assert.ok(fs.existsSync(path.join(ROOT, 'public/robots.txt')), 'public/robots.txt missing');

  const clientJs = fs.readFileSync(path.join(ROOT, 'src/api/client.js'), 'utf8');
  assert.ok(clientJs.includes('IS_LOCAL_HOST'), 'client.js must only default to localhost backend on local origins');

  assert.ok(appJsx.includes('document.documentElement.lang = language'), 'App.jsx must sync html lang dynamically');
  assert.ok(appJsx.includes('min-h-[48px]'), 'App.jsx mobile nav must enforce 48px touch targets');
  assert.ok(appJsx.includes('lazy(() => import('), 'App.jsx should lazy-load secondary views and modals');

  const headerJsx = fs.readFileSync(path.join(ROOT, 'src/components/Header.jsx'), 'utf8');
  assert.ok(headerJsx.includes('mobileDropdownRef') && headerJsx.includes('desktopDropdownRef'), 'Header.jsx must isolate mobile and desktop refs');
  assert.ok(headerJsx.includes('bg-sky-700 text-white'), 'Header active pills must meet WCAG AA contrast');

  const indexCss = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(indexCss.includes('prefers-reduced-motion'), 'index.css must respect prefers-reduced-motion');
  assert.ok(indexCss.includes('.safe-area-bottom'), 'index.css must define .safe-area-bottom');

  const locModalJsx = fs.readFileSync(path.join(ROOT, 'src/components/LocationModal.jsx'), 'utf8');
  assert.ok(locModalJsx.includes('aria-label={t.locationSearchPlaceholder}'), 'LocationModal search missing aria-label');
  assert.ok(locModalJsx.includes('bg-sky-700 text-white'), 'LocationModal tabs must use WCAG AA contrast');
  assert.ok(locModalJsx.includes('min-h-[44px]'), 'LocationModal interactive controls must enforce 44px touch targets');

  const compareJsx = fs.readFileSync(path.join(ROOT, 'src/components/CityComparison.jsx'), 'utf8');
  assert.ok(compareJsx.includes('role="alert"'), 'CityComparison errors should expose role=alert');
  assert.ok(compareJsx.includes('grid-cols-1 sm:grid-cols-2'), 'CityComparison cards must stack cleanly on narrow mobile screens');

  const bgJsx = fs.readFileSync(path.join(ROOT, 'src/components/WeatherBackground.jsx'), 'utf8');
  assert.ok(!bgJsx.includes('drop-shadow-lg'), 'WeatherBackground full-bleed SVG must avoid expensive drop-shadow filter');
});

test('city, provider, unit, and locale helpers translate values and format IN locales', () => {
  assert.equal(getLocale('en'), 'en-IN');
  assert.equal(getLocale('hi'), 'hi-IN');
  assert.equal(getLocale('mr'), 'mr-IN');
  assert.equal(localizeCityName('Pune', 'hi'), 'पुणे');
  assert.equal(localizeCityName('Pune', 'mr'), 'पुणे');
  assert.equal(localizeCityName('New Delhi', 'mr'), 'नवी दिल्ली');
  assert.equal(localizeProviderName('live-meteo', 'hi'), 'लाइव मौसम');
  assert.equal(localizeProviderName('live-meteo', 'mr'), 'थेट हवामान');
  assert.equal(translations.hi.unitKmh, 'किमी/घंटा');
  assert.equal(translations.mr.unitKmh, 'किमी/तास');
  assert.equal(translations.hi.sevenDaysLabel, '७ दिन');
  assert.equal(translations.mr.sevenDaysLabel, '७ दिवस');

  assert.equal(formatLocalizedNumber(27, 'en'), '27');
  assert.equal(formatLocalizedNumber(27, 'hi'), '२७');
  assert.equal(formatLocalizedNumber(27, 'mr'), '२७');

  const enTime = formatLocalizedTime('2026-12-06T06:15:00', 'en');
  assert.ok(enTime.includes('AM'), `Expected English AM in ${enTime}`);

  const hiTimeAm = formatLocalizedTime('2026-12-06T06:15:00', 'hi');
  const hiTimePm = formatLocalizedTime('2026-12-06T18:30:00', 'hi');
  assert.ok(hiTimeAm.includes('०६') && hiTimeAm.includes('पूर्वाह्न'), `Expected Hindi AM in ${hiTimeAm}`);
  assert.ok(hiTimePm.includes('०६') && hiTimePm.includes('अपराह्न'), `Expected Hindi PM in ${hiTimePm}`);

  const mrTimeAm = formatLocalizedTime('2026-12-06T06:15:00', 'mr');
  const mrTimePm = formatLocalizedTime('2026-12-06T18:30:00', 'mr');
  assert.ok(mrTimeAm.includes('०६') && mrTimeAm.includes('म.पू.'), `Expected Marathi AM in ${mrTimeAm}`);
  assert.ok(mrTimePm.includes('०६') && mrTimePm.includes('म.उ.'), `Expected Marathi PM in ${mrTimePm}`);

  assert.ok(formatLocalizedDate('2026-12-06', 'hi').includes('६') && formatLocalizedDate('2026-12-06', 'hi').includes('दिस'));
  assert.ok(formatLocalizedDate('2026-12-06', 'mr').includes('६') && formatLocalizedDate('2026-12-06', 'mr').includes('डिसें'));
});

test('AI grounded fallback strictly uses selected city and never fabricates unavailable weather', async () => {
  const cities = [
    { name: 'Pune', lat: 18.5204, lon: 73.8567, temp: 27 },
    { name: 'Mumbai', lat: 19.076, lon: 72.8777, temp: 31 },
    { name: 'Delhi', lat: 28.6139, lon: 77.209, temp: 21 },
    { name: 'Nagpur', lat: 21.1458, lon: 79.0882, temp: 33 },
  ];

  for (const c of cities) {
    const res = await generateGroundedAIResponse({
      message: 'What is the temperature right now?',
      language: 'en',
      latitude: c.lat,
      longitude: c.lon,
      location_name: c.name,
      weather: {
        latitude: c.lat,
        longitude: c.lon,
        location_name: c.name,
        temperature: c.temp,
        apparent_temperature: c.temp,
        weather_description: 'Clear sky',
        relative_humidity: 45,
        wind_speed: 8,
        precipitation: 0,
        sunrise: '06:15',
        sunset: '18:30',
      },
      forecast: null,
    });
    assert.ok(res.reply.includes(c.name), `Expected reply to use ${c.name}`);
    assert.ok(res.reply.includes(String(c.temp)), `Expected reply to include temp ${c.temp}`);
    assert.ok(!res.reply.includes('Ahmedabad'), 'Reply must never fall back to Ahmedabad');
  }

  // Unavailable data without network/coordinates must return an unavailable notice instead of fake numbers
  const unavailable = await generateGroundedAIResponse({
    message: 'What is the temperature right now?',
    language: 'mr',
    latitude: null,
    longitude: null,
    location_name: null,
    weather: null,
    forecast: null,
  });
  assert.ok(unavailable.reply.includes('उपलब्ध नाही'), 'Should show unavailable notice instead of fake weather');

  // AtmosAI project knowledge retrieval in EN, HI, MR
  for (const lang of ['en', 'hi', 'mr']) {
    const kbRes = await generateGroundedAIResponse({
      message: 'How does AtmosAI architecture work?',
      language: lang,
      latitude: null,
      longitude: null,
      location_name: 'Pune',
      weather: null,
      forecast: null,
    });
    assert.ok(kbRes.reply.includes('FastAPI'), `Expected AtmosAI stack details in ${lang}`);
  }

  // Explicitly mentioned cities in chat override dashboard context regardless of typos
  assert.equal(extractMentionedCity('tempearture in pune'), 'pune');
  assert.equal(extractMentionedCity('weather in new delhi tomorrow'), 'new delhi');
  assert.equal(extractMentionedCity('pune netx day whether forcasting'), 'pune');
  assert.equal(extractMentionedCity('what is temperature right now?'), null);
});
