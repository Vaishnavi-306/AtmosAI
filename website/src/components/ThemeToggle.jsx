import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { translations } from '../i18n/translations';

export default function ThemeToggle({ theme = 'dark', onToggle, language = 'en' }) {
  const isDark = theme === 'dark';
  const t = translations[language] || translations.en;
  const label = isDark ? t.toggleThemeLight : t.toggleThemeDark;

  return (
    <button
      onClick={onToggle}
      className={`relative inline-flex items-center h-9 w-16 rounded-full p-1 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-sky-400/50 shadow-inner ${
        isDark
          ? 'bg-slate-800 border border-slate-700/80'
          : 'bg-sky-100 border border-sky-300'
      }`}
      aria-label={label}
      title={label}
    >
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 shadow-md ${
          isDark
            ? 'translate-x-0 bg-slate-900 text-sky-400'
            : 'translate-x-7 bg-amber-400 text-slate-900'
        }`}
      >
        {isDark ? (
          <Moon className="w-4 h-4" aria-hidden="true" />
        ) : (
          <Sun className="w-4 h-4 fill-slate-900 text-slate-900" aria-hidden="true" />
        )}
      </div>

      <div className="absolute inset-0 flex justify-between items-center px-2 pointer-events-none text-xs" aria-hidden="true">
        <span className={`transition-opacity ${isDark ? 'opacity-0' : 'opacity-60 text-sky-700'}`}>
          <Moon className="w-3.5 h-3.5" />
        </span>
        <span className={`transition-opacity ${isDark ? 'opacity-60 text-amber-400' : 'opacity-0'}`}>
          <Sun className="w-3.5 h-3.5" />
        </span>
      </div>
    </button>
  );
}
