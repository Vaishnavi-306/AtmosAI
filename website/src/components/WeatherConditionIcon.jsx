import React, { memo } from 'react';
import { 
  Sun, CloudSun, Cloud, CloudRain, CloudLightning, CloudSnow, CloudFog 
} from 'lucide-react';

const WeatherConditionIcon = memo(function WeatherConditionIcon({ code = 0, className = 'w-16 h-16', theme = 'dark' }) {
  const isDark = theme === 'dark';

  // 1. Thunderstorm (95, 96, 99 or 2xx)
  if ([95, 96, 99].includes(code) || (code >= 200 && code < 300)) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudLightning className="w-full h-full text-amber-400 drop-shadow-md animate-pulse" />
      </div>
    );
  }

  // 2. Heavy or moderate Rain (63, 65, 81, 82)
  if ([63, 65, 81, 82].includes(code) || (code >= 502 && code <= 504)) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudRain className="w-full h-full text-sky-400 drop-shadow-md animate-bounce" />
      </div>
    );
  }

  // 3. Light rain or drizzle (51, 53, 55, 61, 80)
  if ([51, 53, 55, 61, 80].includes(code) || (code >= 500 && code < 600)) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudRain className="w-full h-full text-sky-400 drop-shadow-sm" />
      </div>
    );
  }

  // 4. Snow (71, 73, 75 or 6xx)
  if ([71, 73, 75].includes(code) || (code >= 600 && code < 700)) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudSnow className={`w-full h-full drop-shadow-sm ${isDark ? 'text-sky-200' : 'text-sky-600'}`} />
      </div>
    );
  }

  // 5. Fog / Mist (45, 48 or 7xx)
  if ([45, 48].includes(code) || (code >= 700 && code < 800)) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudFog className={`w-full h-full drop-shadow-sm ${isDark ? 'text-slate-300' : 'text-slate-500'}`} />
      </div>
    );
  }

  // 6. Clear sky (0 or 800)
  if (code === 0 || code === 800) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <Sun className="w-full h-full text-amber-400 drop-shadow-lg" />
      </div>
    );
  }

  // 7. Partly cloudy (1, 2 or 801, 802)
  if ([1, 2].includes(code) || code === 801 || code === 802) {
    return (
      <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
        <CloudSun className={`w-full h-full drop-shadow-md ${isDark ? 'text-amber-300' : 'text-amber-500'}`} />
      </div>
    );
  }

  // 8. Overcast (3 or 803, 804)
  return (
    <div aria-hidden="true" className={`relative flex items-center justify-center ${className}`}>
      <Cloud className={`w-full h-full drop-shadow-md ${isDark ? 'text-slate-300' : 'text-sky-400'}`} />
    </div>
  );
});

export default WeatherConditionIcon;
