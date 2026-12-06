import React from 'react';
import { ArrowLeft, Calendar, CloudRain, Wind, MapPin, Sparkles } from 'lucide-react';
import { translations } from '../i18n/translations';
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

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const todayDateStr = new Date(weather?.observation_time || Date.now()).toLocaleDateString([], {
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
            className={`p-2.5 rounded-2xl transition-all duration-200 flex items-center gap-2 font-bold text-xs shadow-sm hover:scale-105 ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 text-sky-400 border border-slate-700'
                : 'bg-white hover:bg-sky-50 text-sky-600 border border-sky-200'
            }`}
            title="Back to Today's Weather"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'hi' ? 'मुख्य पृष्ठ' : language === 'mr' ? 'मुख्य पान' : 'Today'}</span>
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {weather?.location_name || 'Forecast'}
              </h2>
              <button
                onClick={onOpenLocationModal}
                className="p-1 text-sky-500 hover:text-sky-400 rounded-lg"
                title="Change Location"
              >
                <MapPin className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {todayDateStr} • {language === 'hi' ? '7 दिवसीय विस्तृत पूर्वानुमान' : language === 'mr' ? '७ दिवसांचा सविस्तर अंदाज' : '7-Day Extended Forecast'}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenAI}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-sky-500/20 transition-all hover:scale-105"
        >
          <Sparkles className="w-3.5 h-3.5" />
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
          <h3 className="text-lg font-bold tracking-tight">
            {language === 'hi' ? 'दैनिक मौसम पूर्वानुमान' : language === 'mr' ? 'दैनिक हवामान अंदाज' : 'Daily Weather Forecast'}
          </h3>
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
                        {isToday ? t.today : formatDate(item.date)}
                      </p>
                      {isToday && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500 text-white">
                          NOW
                        </span>
                      )}
                    </div>
                    <p className={`text-xs capitalize mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {item.weather_description}
                    </p>
                  </div>
                </div>

                {/* Metrics: Precipitation & Wind */}
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-1.5" title="Precipitation Probability">
                    <CloudRain className="w-4 h-4 text-sky-500" />
                    <span>
                      {item.precipitation_probability_max !== null && item.precipitation_probability_max > 0
                        ? `${Math.round(item.precipitation_probability_max)}%`
                        : '0%'}
                    </span>
                    {item.precipitation_sum !== null && item.precipitation_sum > 0 && (
                      <span className={`text-[11px] font-normal ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        ({item.precipitation_sum}mm)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5" title="Wind">
                    <Wind className="w-4 h-4 text-teal-500" />
                    <span>{Math.round(item.wind_speed_max || weather?.wind_speed || 10)} km/h</span>
                  </div>
                </div>

                {/* Min / Max Temperature Bar */}
                <div className="flex items-center gap-3 sm:w-48 justify-end">
                  <span className={`text-xs font-bold w-8 text-right ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {Math.round(item.temperature_min)}°
                  </span>
                  <div className={`h-2 flex-1 rounded-full overflow-hidden relative ${isDark ? 'bg-slate-700' : 'bg-sky-100'}`}>
                    <div
                      className="h-full bg-gradient-to-r from-sky-400 via-teal-400 to-amber-400 rounded-full"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <span className="text-sm font-extrabold w-8 text-right">
                    {Math.round(item.temperature_max)}°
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
