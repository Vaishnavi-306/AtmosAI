import React, { useState, useEffect, useRef } from 'react';
import { 
  CloudSun, Search, MapPin, Globe, Sparkles, Scale, Navigation, Loader2, Calendar, Home 
} from 'lucide-react';
import { api } from '../api/client';
import { translations, localizeCityName, localizeRegionName } from '../i18n/translations';
import ThemeToggle from './ThemeToggle';

export default function Header({ 
  currentCity, 
  onSelectCity, 
  onUseLocation, 
  language, 
  onLanguageChange,
  theme = 'dark',
  onToggleTheme,
  activeView = 'home',
  onSelectView,
  onOpenChat,
  onOpenCompare,
  onOpenLocationModal,
  isLoadingLocation 
}) {
  const isDark = theme === 'dark';
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const mobileDropdownRef = useRef(null);
  const desktopDropdownRef = useRef(null);

  const t = translations[language] || translations.en;

  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await api.searchLocations(query, language, 5);
        setSuggestions(results);
        setShowDropdown(results.length > 0);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, language]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      const inMobile = mobileDropdownRef.current && mobileDropdownRef.current.contains(event.target);
      const inDesktop = desktopDropdownRef.current && desktopDropdownRef.current.contains(event.target);
      if (!inMobile && !inDesktop) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item) => {
    onSelectCity({
      name: item.name,
      latitude: item.latitude,
      longitude: item.longitude,
      country: item.country,
      admin1: item.admin1
    });
    setQuery('');
    setShowDropdown(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && query.trim()) {
      if (suggestions.length > 0) {
        handleSelect(suggestions[0]);
      } else {
        onSelectCity({ name: query.trim() });
        setQuery('');
        setShowDropdown(false);
      }
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 backdrop-blur-xl border-b transition-colors duration-300 ${
        isDark
          ? 'bg-[#0F172A]/85 border-slate-800/80 text-white'
          : 'bg-white/80 border-sky-200/80 text-slate-800 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        
        {/* Mobile Header Row (< md) */}
        <div className="flex md:hidden items-center justify-between py-3 gap-2">
          {/* Brand */}
          <button
            type="button"
            className="flex items-center gap-2 cursor-pointer shrink-0 text-left focus:outline-none focus:ring-2 focus:ring-sky-500 rounded-xl p-0.5"
            aria-label="AtmosAI Home"
            onClick={() => onSelectView ? onSelectView('home') : onSelectCity({ name: currentCity?.name || 'Pune', latitude: currentCity?.latitude || 18.5204, longitude: currentCity?.longitude || 73.8567 })}
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-700 flex items-center justify-center shadow-md shadow-sky-500/20 text-white">
              <CloudSun className="w-5 h-5 animate-pulse" aria-hidden="true" />
            </div>
            <span className={`text-lg font-extrabold tracking-tight bg-gradient-to-r bg-clip-text text-transparent ${
              isDark ? 'from-sky-400 to-indigo-400' : 'from-sky-700 to-indigo-700'
            }`}>
              AtmosAI
            </span>
          </button>

          {/* Location Chip Button (Opens Location Modal) */}
          <button
            onClick={onOpenLocationModal}
            aria-label={t.changeLocation}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded-xl border text-xs font-semibold max-w-[130px] truncate transition-colors ${
              isDark
                ? 'bg-slate-800/90 border-slate-700 text-slate-100'
                : 'bg-sky-50 border-sky-200 text-slate-800'
            }`}
            title={t.changeLocation}
          >
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
            <span className="truncate">{localizeCityName(currentCity?.name, language) || t.selectCity}</span>
          </button>

          {/* Theme Toggle & Language Switcher */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleTheme && (
              <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
            )}

            <div
              className={`flex items-center rounded-xl p-0.5 border shrink-0 ${
                isDark ? 'bg-slate-800/90 border-slate-700/80' : 'bg-sky-50 border-sky-200'
              }`}
            >
              {[
                { code: 'en', label: 'EN', full: 'English' },
                { code: 'hi', label: 'हिं', full: 'Hindi' },
                { code: 'mr', label: 'मरा', full: 'Marathi' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => onLanguageChange(lang.code)}
                  aria-label={`Switch language to ${lang.full}`}
                  aria-pressed={language === lang.code}
                  className={`min-w-[34px] min-h-[38px] px-2 py-1.5 text-xs rounded-lg font-bold transition-all flex items-center justify-center ${
                    language === lang.code
                      ? 'bg-sky-700 text-white shadow-sm'
                      : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Search & View Tabs Row (< md) */}
        <div className="block md:hidden pb-3 space-y-2 relative" ref={mobileDropdownRef}>
          {/* View Switcher Tabs (Today vs 7-Day Forecast) */}
          {onSelectView && (
            <div className="flex items-center justify-center p-1 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-xs font-bold gap-1">
              <button
                onClick={() => onSelectView('home')}
                aria-pressed={activeView === 'home'}
                className={`flex-1 py-2 min-h-[44px] rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  activeView === 'home'
                    ? 'bg-sky-700 text-white shadow-sm'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{language === 'hi' ? 'आज का मौसम' : language === 'mr' ? 'आजचे हवामान' : 'Today'}</span>
              </button>
              <button
                onClick={() => onSelectView('forecast')}
                aria-pressed={activeView === 'forecast'}
                className={`flex-1 py-2 min-h-[44px] rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                  activeView === 'forecast'
                    ? 'bg-sky-700 text-white shadow-sm'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{language === 'hi' ? '7-दिवसीय पूर्वानुमान' : language === 'mr' ? '७-दिवसीय अंदाज' : '7-Day Forecast'}</span>
              </button>
            </div>
          )}

          {/* Search Bar Input */}
          <div className="relative">
            <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className={`w-full text-sm rounded-xl pl-10 pr-12 py-2.5 min-h-[44px] border focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition-all ${
                isDark
                  ? 'bg-slate-800/90 border-slate-700/80 text-slate-100 placeholder:text-slate-400'
                  : 'bg-white border-sky-200 text-slate-900 placeholder:text-slate-500 shadow-sm'
              }`}
            />
            {isSearching ? (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-500 animate-spin" aria-hidden="true" />
            ) : (
              <button
                type="button"
                onClick={onUseLocation}
                aria-label={t.useCurrentLocation}
                title={t.useCurrentLocation}
                disabled={isLoadingLocation}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-sky-500 rounded-lg hover:bg-slate-700/30 transition-colors"
              >
                {isLoadingLocation ? (
                  <Loader2 className="w-4 h-4 animate-spin text-sky-500" aria-hidden="true" />
                ) : (
                  <Navigation className={`w-4 h-4 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown (Mobile) */}
          {showDropdown && suggestions.length > 0 && (
            <div
              className={`absolute left-0 right-0 mt-1 rounded-xl shadow-2xl overflow-hidden z-50 divide-y max-h-60 overflow-y-auto border ${
                isDark
                  ? 'bg-slate-800 border-slate-700 divide-slate-700/50'
                  : 'bg-white border-sky-200 divide-sky-100 shadow-sky-500/10'
              }`}
            >
              {suggestions.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSelect(item)}
                  className={`w-full px-3 py-2.5 text-left transition-colors flex items-center justify-between text-xs ${
                    isDark ? 'hover:bg-slate-700/60' : 'hover:bg-sky-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                    <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{localizeCityName(item.name, language)}</span>
                    {item.admin1 && <span className="text-[10px] text-slate-400">({localizeRegionName(item.admin1, language)})</span>}
                  </div>
                  {item.country && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        isDark ? 'bg-slate-700 text-slate-300' : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {localizeRegionName(item.country, language)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Header Row (>= md) */}
        <div className="hidden md:flex h-20 items-center justify-between gap-4">
          
          {/* Brand */}
          <button
            type="button"
            className="flex items-center gap-3 cursor-pointer shrink-0 text-left focus:outline-none focus:ring-2 focus:ring-sky-500 rounded-2xl p-0.5"
            aria-label="AtmosAI Home"
            onClick={() => onSelectView ? onSelectView('home') : onSelectCity({ name: currentCity?.name || 'Pune', latitude: currentCity?.latitude || 18.5204, longitude: currentCity?.longitude || 73.8567 })}
          >
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20 text-white">
              <CloudSun className="w-6 h-6 animate-pulse" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xl font-extrabold tracking-tight bg-gradient-to-r bg-clip-text text-transparent ${
                  isDark ? 'from-sky-400 to-indigo-400' : 'from-sky-700 to-indigo-700'
                }`}>
                  AtmosAI
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/30 ${
                  isDark ? 'text-sky-300' : 'text-sky-800'
                }`}>
                  AI
                </span>
              </div>
              <p className={`text-xs hidden sm:block ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {t.tagline}
              </p>
            </div>
          </button>

          {/* View Switcher Tabs (Desktop) */}
          {onSelectView && (
            <div
              className={`flex items-center p-1 rounded-2xl border text-xs font-bold gap-1 ${
                isDark ? 'bg-slate-800/80 border-slate-700/80' : 'bg-sky-50 border-sky-200'
              }`}
            >
              <button
                onClick={() => onSelectView('home')}
                aria-pressed={activeView === 'home'}
                className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeView === 'home'
                    ? 'bg-sky-700 text-white shadow-md'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>{language === 'hi' ? 'आज' : language === 'mr' ? 'आज' : 'Today'}</span>
              </button>
              <button
                onClick={() => onSelectView('forecast')}
                aria-pressed={activeView === 'forecast'}
                className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                  activeView === 'forecast'
                    ? 'bg-sky-700 text-white shadow-md'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>{language === 'hi' ? 'पूर्वानुमान' : language === 'mr' ? 'अंदाज' : 'Forecast'}</span>
              </button>
            </div>
          )}

          {/* Desktop Search Bar */}
          <div className="relative flex-1 max-w-sm" ref={desktopDropdownRef}>
            <div className="relative">
              <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchPlaceholder}
                className={`w-full text-sm rounded-xl pl-10 pr-10 py-2.5 border focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition-all ${
                  isDark
                    ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-100 placeholder:text-slate-500 border-slate-700/80'
                    : 'bg-white hover:bg-sky-50/50 text-slate-800 placeholder:text-slate-400 border-sky-200 shadow-sm'
                }`}
              />
              {isSearching ? (
                <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-500 animate-spin" />
              ) : (
                <button
                  type="button"
                  onClick={onUseLocation}
                  aria-label={t.useCurrentLocation}
                  title={t.useCurrentLocation}
                  disabled={isLoadingLocation}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-500 rounded-lg hover:bg-slate-700/30 transition-colors"
                >
                  {isLoadingLocation ? (
                    <Loader2 className="w-4 h-4 animate-spin text-sky-500" aria-hidden="true" />
                  ) : (
                    <Navigation className="w-4 h-4 text-sky-500" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            {/* Autocomplete Dropdown (Desktop) */}
            {showDropdown && suggestions.length > 0 && (
              <div
                className={`absolute left-0 right-0 mt-2 rounded-xl shadow-2xl overflow-hidden z-50 divide-y max-h-80 overflow-y-auto border ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 divide-slate-700/50'
                    : 'bg-white border-sky-200 divide-sky-100 shadow-sky-500/10'
                }`}
              >
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelect(item)}
                    className={`w-full px-4 py-3 text-left transition-colors flex items-center justify-between text-sm ${
                      isDark ? 'hover:bg-slate-700/60' : 'hover:bg-sky-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-sky-500 shrink-0" />
                      <span className={`font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{localizeCityName(item.name, language)}</span>
                      {item.admin1 && <span className="text-xs text-slate-400">({localizeRegionName(item.admin1, language)})</span>}
                    </div>
                    {item.country && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded ${
                          isDark ? 'bg-slate-700 text-slate-300' : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {localizeRegionName(item.country, language)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions: ThemeToggle, Location, Compare, Ask AI & Language */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Theme Toggle Button */}
            {onToggleTheme && (
              <ThemeToggle theme={theme} onToggle={onToggleTheme} language={language} />
            )}

            {/* Select Location Button */}
            <button
              onClick={onOpenLocationModal}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all hover:scale-105 shrink-0 ${
                isDark
                  ? 'bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border-sky-500/30'
                  : 'bg-sky-100 hover:bg-sky-200 text-sky-700 border-sky-300'
              }`}
              title={language === 'hi' ? 'स्थान चुनें' : language === 'mr' ? 'स्थान निवडा' : 'Select Location'}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {language === 'hi' ? 'स्थान' : language === 'mr' ? 'स्थान' : 'Location'}
              </span>
            </button>

            {/* Compare Button */}
            <button
              onClick={onOpenCompare}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  : 'bg-white hover:bg-sky-50 text-slate-700 border-sky-200 shadow-sm'
              }`}
              title={t.compareCities}
            >
              <Scale className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              <span>{t.compareCities}</span>
            </button>

            {/* AI Assistant Button */}
            <button
              onClick={onOpenChat}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-sky-600 to-indigo-700 hover:from-sky-500 hover:to-indigo-600 text-white shadow-md shadow-sky-500/20 transition-all hover:scale-105"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>{t.askAI}</span>
            </button>

            {/* Language Switcher */}
            <div
              className={`flex items-center rounded-xl p-1 border ${
                isDark ? 'bg-slate-800/90 border-slate-700/80' : 'bg-white border-sky-200 shadow-sm'
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ml-1.5 mr-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} aria-hidden="true" />
              {[
                { code: 'en', label: 'EN', full: 'English' },
                { code: 'hi', label: 'हिं', full: 'Hindi' },
                { code: 'mr', label: 'मरा', full: 'Marathi' },
              ].map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => onLanguageChange(lang.code)}
                  aria-label={`Switch language to ${lang.full}`}
                  aria-pressed={language === lang.code}
                  className={`px-2 py-1 text-xs rounded-lg font-semibold transition-all ${
                    language === lang.code
                      ? 'bg-sky-700 text-white shadow-sm'
                      : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>
    </header>
  );
}
