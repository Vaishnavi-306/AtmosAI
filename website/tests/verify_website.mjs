import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { translations, localizeCityName, localizeProviderName, getLocale } from '../src/i18n/translations.js';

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
  assert.ok(!headerJsx.includes('WeatherGPT'), 'Header.jsx must not contain WeatherGPT');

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
});

test('city, provider, unit, and locale helpers translate values for hi and mr', () => {
  assert.equal(getLocale('en'), 'en-US');
  assert.equal(getLocale('hi'), 'hi-IN');
  assert.equal(getLocale('mr'), 'mr-IN');
  assert.equal(localizeCityName('Pune', 'hi'), 'पुणे');
  assert.equal(localizeCityName('Pune', 'mr'), 'पुणे');
  assert.equal(localizeCityName('New Delhi', 'mr'), 'नवी दिल्ली');
  assert.equal(localizeProviderName('live-meteo', 'hi'), 'लाइव मौसम');
  assert.equal(localizeProviderName('live-meteo', 'mr'), 'थेट हवामान');
  assert.equal(translations.hi.unitKmh, 'किमी/घंटा');
  assert.equal(translations.mr.unitKmh, 'किमी/तास');
  assert.equal(translations.hi.sevenDaysLabel, '7 दिन');
  assert.equal(translations.mr.sevenDaysLabel, '७ दिवस');
});
