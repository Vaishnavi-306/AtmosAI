import React from 'react';
import { Calendar, CloudRain, Wind } from 'lucide-react';
import { translations, formatLocalizedDate, formatLocalizedNumber } from '../i18n/translations';
import WeatherConditionIcon from './WeatherConditionIcon';

export default function DailyForecast({ daily, language, theme = 'dark', isDetailed = false }) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  if (!daily || daily.length === 0) return null;

  const fmtNum = (val) => formatLocalizedNumber(val, language);

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 relative overflow-hidden ${
        isDark ? 'glass-card-dark text-white' : 'glass-card-light text-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className={`w-4 h-4 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
          <h2 className="text-base font-bold tracking-tight">{t.sevenDayForecast}</h2>
        </div>
        <span className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          {t.sevenDaysLabel}
        </span>
      </div>

      <div className="space-y-2.5">
        {daily.map((item, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 sm:gap-4 text-sm transition-all duration-200 hover:scale-[1.01] border ${
              isDark
                ? 'bg-slate-800/60 hover:bg-slate-700/60 border-slate-700/40 text-white'
                : 'bg-white/80 hover:bg-sky-50/80 border-sky-100 text-slate-800 shadow-sm'
            }`}
          >
            {/* Day and Condition */}
            <div className="w-28 sm:w-32 shrink-0">
              <p className="font-bold">
                {idx === 0 ? t.today : formatLocalizedDate(item.date, language)}
              </p>
              <p className={`text-xs capitalize truncate ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {item.weather_description}
              </p>
            </div>

            {/* Icon */}
            <div className="shrink-0">
              <WeatherConditionIcon code={item.weather_code} className="w-8 h-8" theme={theme} />
            </div>

            {/* Precipitation & Wind if detailed */}
            <div className="flex items-center gap-2 shrink-0 text-xs">
              {item.precipitation_probability_max !== null && item.precipitation_probability_max > 0 ? (
                <span className={`font-bold flex items-center gap-0.5 ${isDark ? 'text-sky-400' : 'text-sky-700'}`}>
                  <CloudRain className="w-3 h-3" aria-hidden="true" />
                  {fmtNum(Math.round(item.precipitation_probability_max))}%
                </span>
              ) : (
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>{fmtNum(0)}%</span>
              )}

              {isDetailed && item.wind_speed_max !== undefined && (
                <span className={`hidden sm:flex items-center gap-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <Wind className="w-3 h-3 text-teal-500" aria-hidden="true" />
                  {fmtNum(Math.round(item.wind_speed_max))} {t.unitKmh}
                </span>
              )}
            </div>

            {/* Min & Max Temp Bar */}
            <div className="flex items-center gap-2.5 flex-1 justify-end max-w-xs">
              <span className={`text-xs font-semibold w-7 text-right ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {fmtNum(Math.round(item.temperature_min))}°
              </span>
              <div className={`h-2 flex-1 rounded-full overflow-hidden relative ${isDark ? 'bg-slate-700' : 'bg-sky-100'}`}>
                <div 
                  className="h-full bg-gradient-to-r from-sky-400 via-teal-400 to-amber-400 rounded-full"
                  style={{ width: '100%' }}
                />
              </div>
              <span className="text-xs font-extrabold w-7 text-right">
                {fmtNum(Math.round(item.temperature_max))}°
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
