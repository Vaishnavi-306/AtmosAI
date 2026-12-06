import React from 'react';
import { 
  Thermometer, Droplets, Wind, Gauge, CloudRain, Sunrise, Sunset, Sparkles, MapPin, ChevronRight, Calendar 
} from 'lucide-react';
import {
  translations,
  formatLocalizedDate,
  formatLocalizedNumber,
  formatLocalizedTime,
  localizeCityName,
  localizeProviderName,
} from '../i18n/translations';
import WeatherConditionIcon from './WeatherConditionIcon';

export default function CurrentWeather({ 
  weather, 
  language, 
  theme = 'dark', 
  onOpenAI, 
  onOpenLocationModal, 
  onOpenForecast 
}) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  if (!weather) return null;

  const fmtNum = (val, opts) => formatLocalizedNumber(val, language, opts);
  const todayDateStr = formatLocalizedDate(weather.observation_time || new Date(), language, {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const displayCity = localizeCityName(weather.location_name, language);
  const displayProvider = localizeProviderName(weather.provider, language);

  return (
    <div
      className={`rounded-3xl p-6 sm:p-8 transition-all duration-300 relative overflow-hidden ${
        isDark
          ? 'glass-card-dark text-white'
          : 'glass-card-light text-slate-800'
      }`}
    >
      {/* Subtle Atmosphere Gradient Accent */}
      <div
        className={`absolute -right-20 -top-20 w-72 h-72 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isDark ? 'bg-sky-500/10' : 'bg-sky-400/20'
        }`}
      />
      <div
        className={`absolute -left-20 -bottom-20 w-72 h-72 rounded-full blur-3xl pointer-events-none transition-opacity ${
          isDark ? 'bg-indigo-500/10' : 'bg-blue-300/20'
        }`}
      />

      {/* Top Header Row: Location chip, Date/Time, and AI Chat button */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 relative z-10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {displayCity || `${weather.latitude.toFixed(2)}°, ${weather.longitude.toFixed(2)}°`}
            </h1>
            <button
              onClick={onOpenLocationModal}
              className={`text-xs px-3 py-1.5 min-h-[40px] rounded-xl font-bold transition-all flex items-center gap-1 shadow-sm ${
                isDark
                  ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40'
                  : 'bg-sky-100 hover:bg-sky-200 text-sky-800 border border-sky-300'
              }`}
              title={t.changeLocation}
              aria-label={t.changeLocation}
            >
              <MapPin className={`w-3.5 h-3.5 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
              <span>{t.changeBtn}</span>
            </button>
            <span
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium ${
                isDark
                  ? 'bg-slate-700/70 text-slate-200 border border-slate-600/50'
                  : 'bg-sky-100/90 text-sky-900 border border-sky-200'
              }`}
            >
              {displayProvider}
            </span>
          </div>

          <p className={`text-xs font-medium mt-1 flex items-center gap-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            <span>{todayDateStr}</span>
            <span aria-hidden="true">•</span>
            <span>{formatLocalizedTime(weather.observation_time, language)}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenForecast && (
            <button
              onClick={onOpenForecast}
              className={`flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-all ${
                isDark
                  ? 'bg-slate-700/60 hover:bg-slate-700 text-slate-200 border border-slate-600/50'
                  : 'bg-white hover:bg-sky-50 text-slate-800 border border-sky-200 shadow-sm'
              }`}
              title={t.viewSevenDayForecast}
            >
              <Calendar className={`w-3.5 h-3.5 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
              <span>{language === 'hi' ? 'पूर्वानुमान' : language === 'mr' ? 'अंदाज' : 'Forecast'}</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          <button
            onClick={onOpenAI}
            className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-500 hover:to-indigo-600 text-white text-xs font-semibold shadow-md shadow-sky-500/20 transition-all hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.askAI}</span>
          </button>
        </div>
      </div>

      {/* Main Temperature & Condition Display (64–72px Temperature) */}
      <div
        className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b relative z-10 ${
          isDark ? 'border-slate-700/60' : 'border-sky-200/80'
        }`}
      >
        <div className="flex items-center gap-6">
          <div
            className={`p-3.5 rounded-3xl backdrop-blur-md shadow-md ${
              isDark ? 'bg-slate-800/80 border border-slate-700/60' : 'bg-white/90 border border-sky-200'
            }`}
          >
            <WeatherConditionIcon code={weather.weather_code} className="w-20 h-20" theme={theme} />
          </div>

          <div>
            <div className="flex items-baseline">
              <span
                className={`text-6xl sm:text-7xl font-extrabold tracking-tighter ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {fmtNum(Math.round(weather.temperature))}
              </span>
              <span className={`text-3xl sm:text-4xl font-light ml-1 ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>°C</span>
            </div>
            <p className={`text-base sm:text-lg font-semibold mt-1 capitalize ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
              {weather.weather_description}
            </p>
          </div>
        </div>

        {weather.apparent_temperature !== undefined && weather.apparent_temperature !== null && (
          <div
            className={`rounded-2xl px-5 py-3 border flex items-center gap-3 self-stretch sm:self-auto ${
              isDark
                ? 'bg-slate-800/60 border-slate-700/60 text-white'
                : 'bg-white/90 border-sky-200 text-slate-800 shadow-sm'
            }`}
          >
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <Thermometer className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.feelsLike}</p>
              <p className="text-base font-bold">{fmtNum(Math.round(weather.apparent_temperature))}°C</p>
            </div>
          </div>
        )}
      </div>

      {/* Metrics Row: Humidity, Wind, Rain, Pressure, Sunrise, Sunset */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 mt-6 relative z-10">
        {/* Humidity */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.humidity}</span>
            <Droplets className="w-4 h-4 text-sky-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {weather.relative_humidity !== null ? `${fmtNum(weather.relative_humidity)}%` : '--'}
          </span>
        </div>

        {/* Wind Speed */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.wind}</span>
            <Wind className="w-4 h-4 text-teal-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {weather.wind_speed !== null ? `${fmtNum(weather.wind_speed, { maximumFractionDigits: 1 })} ${t.unitKmh}` : '--'}
          </span>
        </div>

        {/* Precipitation */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.precipitation}</span>
            <CloudRain className="w-4 h-4 text-indigo-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {weather.precipitation !== null ? `${fmtNum(weather.precipitation, { maximumFractionDigits: 1 })} ${t.unitMm}` : `${fmtNum(0)} ${t.unitMm}`}
          </span>
        </div>

        {/* Atmospheric Pressure */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.pressure}</span>
            <Gauge className="w-4 h-4 text-violet-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {weather.surface_pressure !== null ? `${fmtNum(Math.round(weather.surface_pressure))} ${t.unitHpa}` : '--'}
          </span>
        </div>

        {/* Sunrise */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.sunrise}</span>
            <Sunrise className="w-4 h-4 text-amber-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {formatLocalizedTime(weather.sunrise, language)}
          </span>
        </div>

        {/* Sunset */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-colors ${
            isDark
              ? 'bg-slate-800/60 border-slate-700/40 text-white'
              : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.sunset}</span>
            <Sunset className="w-4 h-4 text-orange-500" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold">
            {formatLocalizedTime(weather.sunset, language)}
          </span>
        </div>
      </div>
    </div>
  );
}
