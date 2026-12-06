import React from 'react';
import { MapPin, Star } from 'lucide-react';
import { translations, localizeCityName } from '../i18n/translations';

const DEFAULT_CITIES = [
  { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
  { name: 'Delhi', lat: 28.6139, lon: 77.2090 },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { name: 'Nagpur', lat: 21.1458, lon: 79.0882 },
  { name: 'Nashik', lat: 19.9975, lon: 73.7898 },
];

export default function SavedLocations({ currentCity, onSelectCity, onOpenLocationModal, language, theme = 'dark' }) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  return (
    <div className="flex items-center gap-2 overflow-x-auto py-2 scrollbar-none">
      <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider shrink-0 mr-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" aria-hidden="true" />
        <span>{t.savedCities}:</span>
      </div>

      {DEFAULT_CITIES.map((c) => {
        const isActive = currentCity?.name?.toLowerCase() === c.name.toLowerCase();
        return (
          <button
            key={c.name}
            onClick={() => onSelectCity({ name: c.name, latitude: c.lat, longitude: c.lon })}
            aria-pressed={isActive}
            className={`px-3.5 py-2 min-h-[40px] rounded-full text-xs font-semibold whitespace-nowrap transition-all border flex items-center ${
              isActive
                ? isDark
                  ? 'bg-sky-500/25 text-sky-200 border-sky-400/60 shadow-sm'
                  : 'bg-sky-700 text-white border-sky-800 shadow-sm'
                : isDark
                  ? 'bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border-slate-700'
                  : 'bg-white hover:bg-sky-50 text-slate-800 border-sky-200 shadow-sm'
            }`}
          >
            {localizeCityName(c.name, language)}
          </button>
        );
      })}

      <button
        onClick={onOpenLocationModal}
        className={`px-3.5 py-2 min-h-[40px] rounded-full text-xs font-bold whitespace-nowrap border flex items-center gap-1 transition-all shrink-0 ${
          isDark
            ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-500/40'
            : 'bg-sky-100 hover:bg-sky-200 text-sky-800 border-sky-300 shadow-sm'
        }`}
      >
        <MapPin className="w-3 h-3" aria-hidden="true" />
        <span>{language === 'hi' ? '+ अन्य स्थान' : language === 'mr' ? '+ इतर शहरे' : '+ More Locations'}</span>
      </button>
    </div>
  );
}
