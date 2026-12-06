import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Header from './components/Header';
import CurrentWeather from './components/CurrentWeather';
import HourlyForecast from './components/HourlyForecast';
import DailyForecast from './components/DailyForecast';
import WeatherBackground from './components/WeatherBackground';
import AlertBanner from './components/AlertBanner';
import SavedLocations from './components/SavedLocations';
import { api } from './api/client';
import { translations, localizeCityName } from './i18n/translations';
import { 
  Loader2, AlertCircle, RefreshCw, Home, MapPin, Sparkles, Scale, Languages, Calendar 
} from 'lucide-react';

const ForecastView = lazy(() => import('./components/ForecastView'));
const AIChatModal = lazy(() => import('./components/AIChatModal'));
const CityComparison = lazy(() => import('./components/CityComparison'));
const LocationModal = lazy(() => import('./components/LocationModal'));

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('atmosai_theme') || localStorage.getItem('weathergpt_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activeView, setActiveView] = useState('home'); // 'home' | 'forecast'
  const [language, setLanguage] = useState(() => localStorage.getItem('atmosai_lang') || localStorage.getItem('weathergpt_lang') || 'en');
  const [currentCity, setCurrentCity] = useState(() => {
    try {
      const saved = localStorage.getItem('atmosai_city') || localStorage.getItem('weathergpt_city');
      return saved ? JSON.parse(saved) : { name: 'Pune', latitude: 18.5204, longitude: 73.8567 };
    } catch {
      return { name: 'Pune', latitude: 18.5204, longitude: 73.8567 };
    }
  });

  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const fetchRequestIdRef = useRef(0);

  // Modals state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('atmosai_theme', nextTheme);
    } catch {}
  };

  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    try {
      localStorage.setItem('atmosai_lang', newLang);
    } catch {}
  };

  const fetchWeatherData = async (targetCity = currentCity) => {
    const requestId = ++fetchRequestIdRef.current;
    setIsLoading(true);
    setError(null);
    // Clear stale previous city weather so AI Assistant never reads outdated city data
    setWeather(null);
    setForecast(null);
    setAlerts([]);

    try {
      // 1. Fetch current weather
      const weatherData = await api.getCurrentWeather({
        city: targetCity.name,
        latitude: targetCity.latitude,
        longitude: targetCity.longitude,
        language,
      });
      if (fetchRequestIdRef.current !== requestId) return;
      setWeather(weatherData);

      // 2. Fetch forecast & alerts in parallel using resolved coordinates
      const [forecastData, alertsData] = await Promise.all([
        api.getForecast({
          latitude: weatherData.latitude,
          longitude: weatherData.longitude,
          days: 7,
          language,
        }),
        api.getAlerts({
          latitude: weatherData.latitude,
          longitude: weatherData.longitude,
          language,
        }),
      ]);

      if (fetchRequestIdRef.current !== requestId) return;
      setForecast(forecastData);
      setAlerts(alertsData);
    } catch (err) {
      if (fetchRequestIdRef.current !== requestId) return;
      console.error('Weather fetch error:', err);
      setError(err.message || t.errorLoading);
    } finally {
      if (fetchRequestIdRef.current === requestId) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#0b1120' : '#e0f2fe');
    }
  }, [isDark]);

  useEffect(() => {
    fetchWeatherData(currentCity);
  }, [currentCity, language]);

  // Handle GPS location request
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert(t.geolocationUnsupported);
      return;
    }

    setIsLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLoadingLocation(false);
        const coords = {
          name: '',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCurrentCity(coords);
      },
      (err) => {
        setIsLoadingLocation(false);
        console.warn('Geolocation denied:', err);
        alert(t.locationPermissionDenied);
      },
      { timeout: 10000 }
    );
  };

  const handleSelectCity = (city) => {
    setCurrentCity(city);
    try {
      localStorage.setItem('atmosai_city', JSON.stringify(city));
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className={`min-h-screen relative flex flex-col justify-between selection:bg-sky-500 selection:text-white transition-colors duration-500 overflow-x-hidden ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-gradient-to-b from-sky-100 via-sky-50 to-white text-slate-900'
    }`}>
      {/* Skip to main content link for keyboard/screen-reader accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-sky-600 focus:text-white focus:font-bold focus:shadow-lg"
      >
        {t.skipToContent}
      </a>
      {/* Animated Weather Background (Clouds & Rain Particles) */}
      <WeatherBackground theme={theme} weatherCode={weather?.weather_code} />

      {/* Top Header */}
      <Header
        currentCity={currentCity}
        onSelectCity={handleSelectCity}
        onUseLocation={handleUseCurrentLocation}
        language={language}
        onLanguageChange={handleLanguageChange}
        onOpenChat={() => setIsChatOpen(true)}
        onOpenCompare={() => setIsCompareOpen(true)}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        isLoadingLocation={isLoadingLocation}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        activeView={activeView}
        onSelectView={setActiveView}
      />

      {/* Main Container */}
      <main id="main-content" className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28 md:pb-8 space-y-6">
        
        {/* Instant LCP Hero Skeleton while live weather fetches */}
        {isLoading && (
          <div role="status" aria-live="polite" className="space-y-6">
            <div className={`rounded-3xl p-6 sm:p-8 border transition-colors ${
              isDark ? 'glass-card-dark text-white' : 'glass-card-light text-slate-900'
            }`}>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    {localizeCityName(currentCity?.name, language) || t.selectCity}
                  </h1>
                  <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {t.loadingWeather}
                  </p>
                </div>
                <Loader2 className="w-8 h-8 text-sky-500 animate-spin shrink-0" aria-hidden="true" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-20 rounded-2xl animate-pulse ${isDark ? 'bg-slate-800/70' : 'bg-sky-100/80'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div role="alert" className={`border rounded-3xl p-8 text-center max-w-md mx-auto space-y-4 ${
            isDark ? 'bg-rose-950/40 border-rose-800/60' : 'bg-rose-50 border-rose-200'
          }`}>
            <h1 className="sr-only">
              {t.appTitle} — {localizeCityName(currentCity?.name, language) || t.selectCity}
            </h1>
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" aria-hidden="true" />
            <p className={`text-sm ${isDark ? 'text-rose-200' : 'text-rose-800'}`}>{error}</p>
            <button
              onClick={() => fetchWeatherData(currentCity)}
              className="px-4 py-2.5 min-h-[44px] bg-rose-700 hover:bg-rose-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 mx-auto transition-colors shadow-md"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>{t.retry}</span>
            </button>
          </div>
        )}

        {/* Loaded View Switcher */}
        {!isLoading && !error && weather && (
          <>
            {activeView === 'forecast' ? (
              /* Screen 2 (Dark) / Screen 4 (Light): Detailed 7-Day Forecast View */
              <Suspense fallback={null}>
                <ForecastView
                  weather={weather}
                  forecast={forecast}
                  language={language}
                  theme={theme}
                  onBack={() => setActiveView('home')}
                  onOpenLocationModal={() => setIsLocationModalOpen(true)}
                  onOpenAI={() => setIsChatOpen(true)}
                />
              </Suspense>
            ) : (
              /* Screen 1 (Dark) / Screen 3 (Light): Modern Weather Home Dashboard */
              <>
                {/* Quick Access Saved Cities */}
                <SavedLocations
                  currentCity={currentCity}
                  onSelectCity={handleSelectCity}
                  onOpenLocationModal={() => setIsLocationModalOpen(true)}
                  language={language}
                  theme={theme}
                />

                {/* Severe Alerts */}
                <AlertBanner alerts={alerts} language={language} theme={theme} />

                {/* Current Weather Card with Large Hero Temp & Weather SVG */}
                <CurrentWeather 
                  weather={weather} 
                  language={language} 
                  theme={theme}
                  onOpenAI={() => setIsChatOpen(true)}
                  onOpenLocationModal={() => setIsLocationModalOpen(true)}
                  onOpenForecast={() => setActiveView('forecast')}
                />

                {/* Hourly & Daily Forecasts */}
                {forecast && (
                  <div className="space-y-6">
                    <HourlyForecast hourly={forecast.hourly} language={language} theme={theme} />
                    <DailyForecast 
                      daily={forecast.daily} 
                      language={language} 
                      theme={theme}
                      onSelectForecast={() => setActiveView('forecast')}
                    />
                  </div>
                )}
              </>
            )}
          </>
        )}

      </main>

      {/* Footer */}
      <footer className={`relative z-10 border-t py-6 mt-12 text-center text-xs transition-colors duration-300 ${
        isDark ? 'border-slate-800/80 bg-slate-950/70 text-slate-400' : 'border-sky-200/60 bg-white/60 text-slate-700'
      }`}>
        <p>{t.poweredBy}</p>
        <p className="mt-1 font-medium">
          AtmosAI — AI-Powered Multilingual Weather & Alert Assistant
        </p>
      </footer>

      {/* Select Location Modal */}
      {isLocationModalOpen && (
        <Suspense fallback={null}>
          <LocationModal
            isOpen={isLocationModalOpen}
            onClose={() => setIsLocationModalOpen(false)}
            currentCity={currentCity}
            onSelectCity={handleSelectCity}
            onUseGPS={handleUseCurrentLocation}
            language={language}
            theme={theme}
          />
        </Suspense>
      )}

      {/* AI Assistant Modal */}
      {isChatOpen && (
        <Suspense fallback={null}>
          <AIChatModal
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            selectedCity={currentCity}
            weather={weather}
            forecast={forecast}
            isWeatherLoading={isLoading}
            weatherError={error}
            language={language}
            theme={theme}
          />
        </Suspense>
      )}

      {/* City Comparison Modal */}
      {isCompareOpen && (
        <Suspense fallback={null}>
          <CityComparison
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            language={language}
            theme={theme}
          />
        </Suspense>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav aria-label="Mobile navigation" className={`md:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl border-t px-2 py-1.5 flex items-center justify-around shadow-2xl safe-area-bottom transition-all duration-300 ${
        isDark ? 'bg-slate-950/95 border-slate-800/80 text-slate-300' : 'bg-white/95 border-sky-200/80 text-slate-700'
      }`}>
        {/* Home Tab */}
        <button
          onClick={() => {
            setActiveView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-current={activeView === 'home' ? 'page' : undefined}
          aria-label="Home weather view"
          className={`flex flex-col items-center justify-center p-1.5 active:scale-95 transition-all min-w-[48px] min-h-[48px] ${
            activeView === 'home'
              ? isDark ? 'text-sky-400 font-bold scale-105' : 'text-sky-700 font-bold scale-105'
              : isDark ? 'hover:text-white' : 'hover:text-slate-950'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] mt-0.5">
            {language === 'hi' ? 'होम' : language === 'mr' ? 'मुख्य' : 'Home'}
          </span>
        </button>

        {/* 7-Day Forecast Tab */}
        <button
          onClick={() => {
            setActiveView('forecast');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-current={activeView === 'forecast' ? 'page' : undefined}
          aria-label="7-Day forecast view"
          className={`flex flex-col items-center justify-center p-1.5 active:scale-95 transition-all min-w-[48px] min-h-[48px] ${
            activeView === 'forecast'
              ? isDark ? 'text-sky-400 font-bold scale-105' : 'text-sky-700 font-bold scale-105'
              : isDark ? 'hover:text-white' : 'hover:text-slate-950'
          }`}
        >
          <Calendar className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] mt-0.5">
            {language === 'hi' ? 'पूर्वानुमान' : language === 'mr' ? 'अंदाज' : 'Forecast'}
          </span>
        </button>

        {/* Center Featured Ask AI Button */}
        <button
          onClick={() => setIsChatOpen(true)}
          className="flex flex-col items-center justify-center -mt-5 bg-gradient-to-tr from-sky-600 via-indigo-600 to-sky-700 text-white rounded-full p-3.5 min-w-[52px] min-h-[52px] shadow-xl shadow-sky-500/40 border-2 border-white/25 active:scale-90 transition-transform hover:scale-105"
          aria-label="Ask AI Assistant"
          title="Ask AI Assistant"
        >
          <Sparkles className="w-6 h-6 animate-pulse" aria-hidden="true" />
        </button>

        {/* Location Picker Tab */}
        <button
          onClick={() => setIsLocationModalOpen(true)}
          aria-label={t.selectLocation}
          className={`flex flex-col items-center justify-center p-1.5 active:scale-95 transition-all min-w-[48px] min-h-[48px] ${
            isDark ? 'hover:text-amber-300' : 'hover:text-amber-700'
          }`}
        >
          <MapPin className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} aria-hidden="true" />
          <span className="text-[10px] font-medium mt-0.5">
            {language === 'hi' ? 'स्थान' : language === 'mr' ? 'स्थान' : 'Location'}
          </span>
        </button>

        {/* City Comparison Tab */}
        <button
          onClick={() => setIsCompareOpen(true)}
          aria-label={t.compareCities}
          className={`flex flex-col items-center justify-center p-1.5 active:scale-95 transition-all min-w-[48px] min-h-[48px] ${
            isDark ? 'hover:text-indigo-300' : 'hover:text-indigo-700'
          }`}
        >
          <Scale className={`w-5 h-5 ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`} aria-hidden="true" />
          <span className="text-[10px] font-medium mt-0.5">
            {language === 'hi' ? 'तुलना' : language === 'mr' ? 'तुलना' : 'Compare'}
          </span>
        </button>

        {/* Language Switcher Tab */}
        <button
          onClick={() => {
            const nextLang = language === 'en' ? 'hi' : language === 'hi' ? 'mr' : 'en';
            handleLanguageChange(nextLang);
          }}
          aria-label={`Cycle language (current ${language})`}
          className={`flex flex-col items-center justify-center p-1.5 active:scale-95 transition-all min-w-[48px] min-h-[48px] ${
            isDark ? 'hover:text-sky-300' : 'hover:text-sky-700'
          }`}
        >
          <Languages className={`w-5 h-5 ${isDark ? 'text-sky-400' : 'text-sky-700'}`} aria-hidden="true" />
          <span className="text-[10px] font-bold mt-0.5 uppercase tracking-wide">
            {language}
          </span>
        </button>
      </nav>

    </div>
  );
}
