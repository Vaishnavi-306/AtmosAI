import React, { useEffect, useState } from 'react';
import { X, Scale, ArrowRight, Loader2, Thermometer, Droplets, Wind, CloudRain } from 'lucide-react';
import { api } from '../api/client';
import { translations, formatLocalizedNumber, localizeCityName } from '../i18n/translations';

export default function CityComparison({ isOpen, onClose, language, theme = 'dark' }) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  const [cityA, setCityA] = useState('Pune');
  const [cityB, setCityB] = useState('Mumbai');
  const [weatherA, setWeatherA] = useState(null);
  const [weatherB, setWeatherB] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const handleCompare = async () => {
    if (!cityA.trim() || !cityB.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const [resA, resB] = await Promise.all([
        api.getCurrentWeather({ city: cityA.trim(), language }),
        api.getCurrentWeather({ city: cityB.trim(), language }),
      ]);
      setWeatherA(resA);
      setWeatherB(resB);
    } catch (err) {
      setError(err.message || t.compareError);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`rounded-3xl max-w-2xl w-full p-6 shadow-2xl relative overflow-hidden border ${
          isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-sky-200 text-slate-800'
        }`}
      >
        
        {/* Header */}
        <div className={`flex items-center justify-between pb-4 border-b ${isDark ? 'border-slate-800' : 'border-sky-100'}`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl">
              <Scale className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 id="compare-modal-title" className="text-lg font-bold">{t.compareCities}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label={t.closeLabel}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-sky-500 rounded-xl"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
          <div>
            <label htmlFor="compare-city-a" className={`text-xs font-semibold mb-1 block ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.cityA}</label>
            <input
              id="compare-city-a"
              type="text"
              value={cityA}
              onChange={(e) => setCityA(e.target.value)}
              className={`w-full text-sm rounded-xl px-4 py-2.5 border focus:outline-none focus:border-indigo-500 ${
                isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-sky-50 text-slate-900 border-sky-200'
              }`}
            />
          </div>
          <div>
            <label htmlFor="compare-city-b" className={`text-xs font-semibold mb-1 block ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t.cityB}</label>
            <input
              id="compare-city-b"
              type="text"
              value={cityB}
              onChange={(e) => setCityB(e.target.value)}
              className={`w-full text-sm rounded-xl px-4 py-2.5 border focus:outline-none focus:border-indigo-500 ${
                isDark ? 'bg-slate-800 text-white border-slate-700' : 'bg-sky-50 text-slate-900 border-sky-200'
              }`}
            />
          </div>
        </div>

        <button
          onClick={handleCompare}
          disabled={isLoading}
          className="mt-4 w-full py-2.5 min-h-[44px] bg-indigo-700 hover:bg-indigo-600 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Scale className="w-4 h-4" aria-hidden="true" />}
          <span>{t.compareButton}</span>
        </button>

        {error && (
          <p role="alert" className={`mt-4 text-xs border p-3 rounded-xl ${
            isDark ? 'text-rose-300 bg-rose-950/40 border-rose-800' : 'text-rose-800 bg-rose-50 border-rose-200'
          }`}>
            {error}
          </p>
        )}

        {/* Comparison Result Cards */}
        {weatherA && weatherB && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            {[weatherA, weatherB].map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border ${
                  isDark
                    ? 'bg-slate-800/80 border-slate-700/60 text-white'
                    : 'bg-sky-50 border-sky-200 text-slate-800 shadow-sm'
                }`}
              >
                <h3 className="font-bold text-base">{localizeCityName(item.location_name, language)}</h3>
                <p className={`text-xs capitalize ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{item.weather_description}</p>
                <div className="text-3xl font-extrabold my-2">
                  {formatLocalizedNumber(Math.round(item.temperature), language)}°C
                </div>

                <div className={`space-y-1.5 text-xs pt-2 border-t ${isDark ? 'border-slate-700/50 text-slate-300' : 'border-sky-200 text-slate-600'}`}>
                  <div className="flex justify-between">
                    <span>{t.feelsLike}:</span>
                    <span className="font-semibold">{formatLocalizedNumber(Math.round(item.apparent_temperature ?? item.temperature), language)}°C</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.humidity}:</span>
                    <span className="font-semibold">{formatLocalizedNumber(item.relative_humidity, language)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.wind}:</span>
                    <span className="font-semibold">{formatLocalizedNumber(item.wind_speed, language, { maximumFractionDigits: 1 })} {t.unitKmh}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.precipitation}:</span>
                    <span className="font-semibold">{formatLocalizedNumber(item.precipitation ?? 0, language, { maximumFractionDigits: 1 })} {t.unitMm}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
