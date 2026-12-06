import React from 'react';
import { ArrowLeft, Calendar, CloudRain, Wind, MapPin, Sparkles } from 'lucide-react';
import { translations, formatLocalizedDate, formatLocalizedNumber, localizeCityName } from '../i18n/translations';
import WeatherConditionIcon from './WeatherConditionIcon';
import HourlyForecast from './HourlyForecast';

export default function ForecastView({ 
  weather, 
  forecast, 
  language, 
  theme = 'dark', 
  onBack, 
  onOpenLocationModal,
  onOpenAI 
}) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  if (!forecast || !forecast.daily) return null;

  const fmtNum = (val, opts) => formatLocalizedNumber(val, language, opts);
  const todayDateStr = formatLocalizedDate(weather?.observation_time || new Date(), language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Navigation & Location Header */}
      <div
        className={`rounded-3xl p-5 sm:p-6 transition-all duration-300 flex flex-wrap items-center justify-between gap-4 ${
          isDark ? 'glass-card-dark text-white' : 'glass-card-light text-slate-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className={`px-3 py-2 min-h-[40px] rounded-2xl transition-all duration-200 flex items-center gap-2 font-bold text-xs shadow-sm hover:scale-105 ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700'
                : 'bg-white hover:bg-sky-50 text-sky-700 border border-sky-200'
            }`}
            title="Back to Today's Weather"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{language === 'hi' ? 'मुख्य पृष्ठ' : language === 'mr' ? 'मुख्य पान' : 'Today'}</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {localizeCityName(weather?.location_name, language) || t.sevenDayForecast}
              </h1>
              <button
                onClick={onOpenLocationModal}
                aria-label={t.changeLocation}
                className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg ${isDark ? 'text-sky-400 hover:text-sky-300' : 'text-sky-700 hover:text-sky-600'}`}
                title={t.changeLocation}
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {todayDateStr} • {t.extendedForecastSub}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenAI}
          className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-500 hover:to-indigo-600 text-white text-xs font-semibold shadow-md shadow-sky-500/20 transition-all hover:scale-105"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.askAI}</span>
        </button>
      </div>

      {/* Horizontal Hourly Forecast section */}
      {forecast.hourly && (
        <HourlyForecast hourly={forecast.hourly} language={language} theme={theme} />
      )}

      {/* Vertical Seven-Day Forecast List */}
      <div
        className={`rounded-3xl p-6 transition-all duration-300 ${
          isDark ? 'glass-card-dark text-white' : 'glass-card-light text-slate-800'
        }`}
      >
        <div className="flex items-center gap-2 mb-6">
          <Calendar className="w-5 h-5 text-sky-500" />
          <h2 className="text-lg font-bold tracking-tight">
            {t.dailyForecastTitle}
          </h2>
        </div>

        <div className="space-y-3">
          {forecast.daily.map((item, idx) => {
            const isToday = idx === 0;
            return (
              <div
                key={idx}
                className={`p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-200 hover:scale-[1.01] border ${
                  isDark
                    ? isToday
                      ? 'bg-sky-500/10 border-sky-500/40 text-white'
                      : 'bg-slate-800/70 hover:bg-slate-700/70 border-slate-700/50 text-white'
                    : isToday
                      ? 'bg-sky-100/90 border-sky-300 text-slate-900'
                      : 'bg-white/90 hover:bg-sky-50/90 border-sky-100 text-slate-800 shadow-sm'
                }`}
              >
                {/* Date and Condition Name */}
                <div className="flex items-center gap-4 min-w-[180px]">
                  <div className="p-2 rounded-2xl bg-sky-500/10 shrink-0">
                    <WeatherConditionIcon code={item.weather_code} className="w-10 h-10" theme={theme} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-extrabold text-sm sm:text-base">
                        {isToday ? t.today : formatLocalizedDate(item.date, language)}
                      </p>
                      {isToday && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-700 text-white">
                          {t.nowBadge}
                        </span>
                      )}
                    </div>
                    <p className={`text-xs capitalize mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {item.weather_description}
                    </p>
                  </div>
                </div>

                {/* Metrics: Precipitation & Wind */}
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-1.5" title={t.precipProbTitle}>
                    <CloudRain className={`w-4 h-4 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
                    <span>
                      {item.precipitation_probability_max !== null && item.precipitation_probability_max > 0
                        ? `${fmtNum(Math.round(item.precipitation_probability_max))}%`
                        : `${fmtNum(0)}%`}
                    </span>
                    {item.precipitation_sum !== null && item.precipitation_sum > 0 && (
                      <span className={`text-[11px] font-normal ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        ({fmtNum(item.precipitation_sum, { maximumFractionDigits: 1 })}{t.unitMm})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5" title={t.wind}>
                    <Wind className="w-4 h-4 text-teal-500" aria-hidden="true" />
                    <span>{fmtNum(Math.round(item.wind_speed_max || weather?.wind_speed || 10))} {t.unitKmh}</span>
                  </div>
                </div>

                {/* Min / Max Temperature Bar */}
                <div className="flex items-center gap-3 sm:w-48 justify-end">
                  <span className={`text-xs font-bold w-8 text-right ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {fmtNum(Math.round(item.temperature_min))}°
                  </span>
                  <div className={`h-2 flex-1 rounded-full overflow-hidden relative ${isDark ? 'bg-slate-700' : 'bg-sky-100'}`}>
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 via-teal-400 to-amber-400 rounded-full"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <span className="text-sm font-extrabold w-8 text-right">
                    {fmtNum(Math.round(item.temperature_max))}°
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
