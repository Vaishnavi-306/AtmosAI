import React from 'react';
import { Clock, CloudRain } from 'lucide-react';
import { translations } from '../i18n/translations';
import WeatherConditionIcon from './WeatherConditionIcon';

export default function HourlyForecast({ hourly, language, theme = 'dark' }) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  if (!hourly || hourly.length === 0) return null;

  const formatHour = (timeStr) => {
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour: 'numeric', hour12: true });
    } catch {
      return timeStr.split('T')[1] || timeStr;
    }
  };

  return (
    <div
      className={`rounded-3xl p-6 transition-all duration-300 relative overflow-hidden ${
        isDark ? 'glass-card-dark text-white' : 'glass-card-light text-slate-800'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-sky-500" />
          <h2 className="text-base font-bold tracking-tight">{t.hourlyForecast}</h2>
        </div>
        <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {language === 'hi' ? 'अगले 24 घंटे' : language === 'mr' ? 'पुढील २४ तास' : 'Next 24 Hours'}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
        {hourly.slice(0, 24).map((item, idx) => (
          <div
            key={idx}
            className={`flex flex-col items-center justify-between min-w-[84px] p-3 rounded-2xl transition-all duration-200 hover:scale-105 shrink-0 border ${
              isDark
                ? 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700/60 text-white'
                : 'bg-white/90 hover:bg-sky-50/90 border-sky-200 text-slate-800 shadow-sm'
            }`}
          >
            <span className={`text-xs font-semibold mb-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {idx === 0 ? t.today : formatHour(item.time)}
            </span>

            <div className="my-1">
              <WeatherConditionIcon code={item.weather_code} className="w-8 h-8" theme={theme} />
            </div>

            <span className="text-base font-extrabold mt-2 tracking-tight">
              {Math.round(item.temperature)}°
            </span>

            {item.precipitation_probability !== null && item.precipitation_probability > 0 ? (
              <span className="text-[11px] font-bold text-sky-500 mt-1 flex items-center gap-0.5">
                <CloudRain className="w-2.5 h-2.5" />
                {Math.round(item.precipitation_probability)}%
              </span>
            ) : (
              <span className={`text-[11px] mt-1 ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>0%</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
