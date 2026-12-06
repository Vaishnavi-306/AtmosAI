import React, { useState, useEffect } from 'react';
import { 
  X, MapPin, Search, Navigation, Compass, Globe, Check, Loader2, Sparkles 
} from 'lucide-react';
import { api } from '../api/client';
import { translations, localizeCityName, localizeRegionName } from '../i18n/translations';

const POPULAR_LOCATIONS = [
  {
    category: { en: "Maharashtra", hi: "महाराष्ट्र", mr: "महाराष्ट्र" },
    cities: [
      { name: "Pune", state: "Maharashtra", lat: 18.5204, lon: 73.8567 },
      { name: "Mumbai", state: "Maharashtra", lat: 19.0760, lon: 72.8777 },
      { name: "Nagpur", state: "Maharashtra", lat: 21.1458, lon: 79.0882 },
      { name: "Nashik", state: "Maharashtra", lat: 19.9975, lon: 73.7898 },
      { name: "Chhatrapati Sambhajinagar", state: "Maharashtra", lat: 19.8762, lon: 75.3433 },
      { name: "Kolhapur", state: "Maharashtra", lat: 16.7050, lon: 74.2433 },
      { name: "Solapur", state: "Maharashtra", lat: 17.6599, lon: 75.9064 },
      { name: "Amravati", state: "Maharashtra", lat: 20.9374, lon: 77.7796 },
    ]
  },
  {
    category: { en: "Major Metros", hi: "प्रमुख महानगर", mr: "प्रमुख शहरे" },
    cities: [
      { name: "New Delhi", state: "Delhi", lat: 28.6139, lon: 77.2090 },
      { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lon: 77.5946 },
      { name: "Hyderabad", state: "Telangana", lat: 17.3850, lon: 78.4867 },
      { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lon: 80.2707 },
      { name: "Kolkata", state: "West Bengal", lat: 22.5726, lon: 88.3639 },
      { name: "Ahmedabad", state: "Gujarat", lat: 23.0225, lon: 72.5714 },
    ]
  },
  {
    category: { en: "North & Central", hi: "उत्तर एवं मध्य भारत", mr: "उत्तर व मध्य भारत" },
    cities: [
      { name: "Jaipur", state: "Rajasthan", lat: 26.9124, lon: 75.7873 },
      { name: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lon: 80.9462 },
      { name: "Chandigarh", state: "Punjab/Haryana", lat: 30.7333, lon: 76.7794 },
      { name: "Bhopal", state: "Madhya Pradesh", lat: 23.2599, lon: 77.4126 },
      { name: "Indore", state: "Madhya Pradesh", lat: 22.7196, lon: 75.8577 },
      { name: "Dehradun", state: "Uttarakhand", lat: 30.3165, lon: 78.0322 },
    ]
  },
  {
    category: { en: "South & East", hi: "दक्षिण एवं पूर्वी भारत", mr: "दक्षिण व पूर्व भारत" },
    cities: [
      { name: "Kochi", state: "Kerala", lat: 9.9312, lon: 76.2673 },
      { name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.6868, lon: 83.2185 },
      { name: "Bhubaneswar", state: "Odisha", lat: 20.2961, lon: 85.8245 },
      { name: "Guwahati", state: "Assam", lat: 26.1445, lon: 91.7362 },
      { name: "Patna", state: "Bihar", lat: 25.5941, lon: 85.1376 },
    ]
  }
];

export default function LocationModal({ isOpen, onClose, currentCity, onSelectCity, onUseGPS, language, theme = 'dark' }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState('popular'); // 'popular', 'search', 'custom'
  const [customLat, setCustomLat] = useState('');
  const [customLon, setCustomLon] = useState('');
  const [customName, setCustomName] = useState('');
  const [coordError, setCoordError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const isDark = theme === 'dark';
  const t = translations[language] || translations.en;

  // Search autocomplete with debounce
  useEffect(() => {
    if (!searchTerm || searchTerm.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await api.searchLocations(searchTerm, language, 6);
        setSearchResults(results);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm, language]);

  if (!isOpen) return null;

  const handleSelect = (cityObj) => {
    onSelectCity({
      name: cityObj.name,
      latitude: cityObj.lat || cityObj.latitude,
      longitude: cityObj.lon || cityObj.longitude,
      country: cityObj.country,
      admin1: cityObj.admin1 || cityObj.state,
    });
    onClose();
  };

  const handleApplyCoordinates = (e) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setCoordError(t.invalidCoordsError);
      return;
    }
    setCoordError(null);
    onSelectCity({
      name: customName.trim() || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
    });
    onClose();
  };

  const getCategoryTitle = (cat) => {
    return cat[language] || cat.en;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn"
    >
      <div 
        className={`border rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden transition-all duration-300 ${
          isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-sky-200 text-slate-800'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className={`px-6 py-5 border-b flex items-center justify-between ${
          isDark ? 'border-slate-800 bg-slate-900/90' : 'border-sky-100 bg-sky-50/70'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
              isDark ? 'bg-sky-500/10 border border-sky-500/30 text-sky-400' : 'bg-sky-100 border border-sky-300 text-sky-600'
            }`}>
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="location-modal-title" className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {t.selectLocation}
              </h2>
              <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {t.selectLocationSub}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            aria-label={t.closeLabel}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors ${
              isDark ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-sky-100'
            }`}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Search Bar & GPS Trigger */}
        <div className={`p-6 border-b space-y-3 ${
          isDark ? 'border-slate-800/80 bg-slate-900/50' : 'border-sky-100 bg-white'
        }`}>
          <div className="relative">
            <Search className={`absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`} aria-hidden="true" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.locationSearchPlaceholder}
              aria-label={t.locationSearchPlaceholder}
              className={`w-full text-sm rounded-2xl pl-10 pr-12 py-3 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500/20 ${
                isDark
                  ? 'bg-slate-800/90 border border-slate-700/80 text-slate-100 placeholder:text-slate-400 focus:border-sky-500'
                  : 'bg-sky-50/50 border border-sky-200 text-slate-900 placeholder:text-slate-500 focus:border-sky-500'
              }`}
              autoFocus
            />
            {isSearching && (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sky-400 animate-spin" aria-hidden="true" />
            )}
            {searchTerm && !isSearching && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label={t.closeLabel}
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl ${isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              onClick={() => {
                onUseGPS();
                onClose();
              }}
              className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                isDark
                  ? 'bg-gradient-to-r from-sky-500/20 to-indigo-500/20 hover:from-sky-500/30 hover:to-indigo-500/30 border-sky-500/40 text-sky-200'
                  : 'bg-gradient-to-r from-sky-100 to-indigo-50 hover:from-sky-200 hover:to-indigo-100 border-sky-300 text-sky-800'
              }`}
            >
              <Navigation className="w-4 h-4 text-sky-500 animate-pulse" aria-hidden="true" />
              <span>{t.useCurrentLocation}</span>
            </button>

            <div className={`flex rounded-xl p-1 border text-xs font-medium ${
              isDark ? 'bg-slate-800/80 border-slate-700/80' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                onClick={() => setActiveTab('popular')}
                aria-pressed={activeTab === 'popular'}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg transition-all ${
                  activeTab === 'popular'
                    ? 'bg-sky-700 text-white shadow'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {language === 'hi' ? 'लोकप्रिय शहर' : language === 'mr' ? 'लोकप्रिय शहरे' : 'Popular'}
              </button>
              <button
                onClick={() => setActiveTab('custom')}
                aria-pressed={activeTab === 'custom'}
                className={`px-3 py-1.5 min-h-[38px] rounded-lg transition-all ${
                  activeTab === 'custom'
                    ? 'bg-sky-700 text-white shadow'
                    : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {language === 'hi' ? 'निर्देशांक (GPS)' : language === 'mr' ? 'अक्षांश/रेखांश' : 'Coordinates'}
              </button>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Autocomplete Search Results */}
          {searchTerm.trim().length >= 2 ? (
            <div className="space-y-2">
              <h3 className={`text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {language === 'hi' ? 'खोज परिणाम' : language === 'mr' ? 'शोध निकाल' : 'Search Results'} ({searchResults.length})
              </h3>
              {isSearching ? (
                <div className={`py-8 text-center text-sm flex items-center justify-center gap-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <Loader2 className="w-5 h-5 animate-spin text-sky-400" aria-hidden="true" />
                  <span>{t.searchingLocations}</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {searchResults.map((loc, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelect(loc)}
                      className={`p-3 min-h-[44px] text-left rounded-2xl transition-all flex items-center justify-between group border ${
                        isDark
                          ? 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 hover:border-sky-500/50'
                          : 'bg-sky-50/40 hover:bg-sky-50 border-sky-100 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin className="w-4 h-4 text-sky-500 group-hover:scale-110 transition-transform" aria-hidden="true" />
                        <div>
                          <div className={`text-sm font-semibold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>{localizeCityName(loc.name, language)}</div>
                          <div className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{loc.admin1 ? `${localizeRegionName(loc.admin1, language)}, ` : ''}{localizeRegionName(loc.country, language)}</div>
                        </div>
                      </div>
                      <span className={`text-[11px] font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className={`py-8 text-center text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {t.noCitiesFound}
                </div>
              )}
            </div>
          ) : activeTab === 'custom' ? (
            /* Custom Coordinates Form */
            <form onSubmit={handleApplyCoordinates} className="space-y-4 max-w-md mx-auto py-2">
              <div className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 ${
                isDark ? 'bg-sky-950/30 border-sky-800/40 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}>
                <Compass className="w-5 h-5 text-sky-500 shrink-0" aria-hidden="true" />
                <span>{t.customCoordsInfo}</span>
              </div>

              {coordError && (
                <p role="alert" className={`text-xs border p-3 rounded-xl ${
                  isDark ? 'text-rose-300 bg-rose-950/40 border-rose-800' : 'text-rose-800 bg-rose-50 border-rose-200'
                }`}>
                  {coordError}
                </p>
              )}

              <div>
                <label htmlFor="custom-loc-name" className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{t.locationNameOptional}</label>
                <input
                  id="custom-loc-name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={t.locationNamePlaceholder}
                  className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-500 ${
                    isDark ? 'bg-slate-800/90 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-sky-200 text-slate-800 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-lat" className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{t.latitudeLabel}</label>
                  <input
                    id="custom-lat"
                    type="number"
                    step="any"
                    required
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    placeholder="18.5204"
                    className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-500 font-mono ${
                      isDark ? 'bg-slate-800/90 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-sky-200 text-slate-800 placeholder:text-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <label htmlFor="custom-lon" className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{t.longitudeLabel}</label>
                  <input
                    id="custom-lon"
                    type="number"
                    step="any"
                    required
                    value={customLon}
                    onChange={(e) => setCustomLon(e.target.value)}
                    placeholder="73.8567"
                    className={`w-full border rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-500 font-mono ${
                      isDark ? 'bg-slate-800/90 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-sky-200 text-slate-800 placeholder:text-slate-400'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 min-h-[44px] rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-bold text-sm shadow-lg shadow-sky-500/20 transition-all mt-4"
              >
                {t.applyCoordsBtn}
              </button>
            </form>
          ) : (
            /* Popular Categorized Cities Grid */
            <div className="space-y-6">
              {POPULAR_LOCATIONS.map((group, gIdx) => (
                <div key={gIdx} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-3.5 rounded-full bg-sky-400" aria-hidden="true" />
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      {getCategoryTitle(group.category)}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {group.cities.map((city, cIdx) => {
                      const isCurrent = currentCity?.name?.toLowerCase() === city.name.toLowerCase();
                      return (
                        <button
                          key={cIdx}
                          onClick={() => handleSelect(city)}
                          aria-pressed={isCurrent}
                          className={`px-3.5 py-2.5 min-h-[44px] rounded-xl text-left border transition-all flex items-center justify-between ${
                            isCurrent
                              ? isDark
                                ? 'bg-sky-500/20 border-sky-500/60 text-sky-200 shadow-sm'
                                : 'bg-sky-100 border-sky-400 text-sky-900 shadow-sm'
                              : isDark
                                ? 'bg-slate-800/60 hover:bg-slate-800 border-slate-700/60 hover:border-slate-600 text-slate-200'
                                : 'bg-sky-50/40 hover:bg-sky-50 border-sky-100 hover:border-sky-300 text-slate-800'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold">{localizeCityName(city.name, language)}</div>
                            <div className={`text-[10px] ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{localizeRegionName(city.state, language)}</div>
                          </div>
                          {isCurrent && <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
