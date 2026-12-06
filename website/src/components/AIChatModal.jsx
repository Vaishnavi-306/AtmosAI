import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Send, Mic, MicOff, Volume2, Sparkles, Bot, User, Loader2 
} from 'lucide-react';
import { api } from '../api/client';
import { translations, localizeCityName } from '../i18n/translations';

function doesWeatherMatchCity(weatherObj, cityObj, language) {
  if (!weatherObj || weatherObj.temperature === undefined || weatherObj.temperature === null) {
    return false;
  }
  if (!cityObj) return true;

  const hasCityCoords =
    cityObj.latitude !== undefined &&
    cityObj.latitude !== null &&
    cityObj.longitude !== undefined &&
    cityObj.longitude !== null;
  const hasWeatherCoords =
    weatherObj.latitude !== undefined &&
    weatherObj.latitude !== null &&
    weatherObj.longitude !== undefined &&
    weatherObj.longitude !== null;

  if (hasCityCoords && hasWeatherCoords) {
    const dLat = Math.abs(Number(weatherObj.latitude) - Number(cityObj.latitude));
    const dLon = Math.abs(Number(weatherObj.longitude) - Number(cityObj.longitude));
    if (dLat <= 0.15 && dLon <= 0.15) {
      return true;
    }
  }

  if (cityObj.name && weatherObj.location_name) {
    const wName = String(weatherObj.location_name).trim().toLowerCase();
    const targetNames = new Set([
      String(cityObj.name).trim().toLowerCase(),
      localizeCityName(cityObj.name, language).trim().toLowerCase(),
      localizeCityName(cityObj.name, 'en').trim().toLowerCase(),
    ]);
    return targetNames.has(wName);
  }

  return false;
}

export default function AIChatModal({
  isOpen,
  onClose,
  selectedCity = null,
  weather,
  forecast,
  isWeatherLoading = false,
  weatherError = null,
  language,
  theme = 'dark',
}) {
  const t = translations[language] || translations.en;
  const isDark = theme === 'dark';

  const matchedWeather = doesWeatherMatchCity(weather, selectedCity, language) ? weather : null;
  const matchedForecast = matchedWeather ? forecast : null;
  const activeCityName = selectedCity?.name || matchedWeather?.location_name || '';
  const activeLatitude = selectedCity?.latitude ?? matchedWeather?.latitude ?? null;
  const activeLongitude = selectedCity?.longitude ?? matchedWeather?.longitude ?? null;
  const selectedCityRef = useRef({
    name: activeCityName,
    latitude: activeLatitude,
    longitude: activeLongitude,
    weather: matchedWeather,
    forecast: matchedForecast,
    weatherError,
  });

  useEffect(() => {
    selectedCityRef.current = {
      name: activeCityName,
      latitude: activeLatitude,
      longitude: activeLongitude,
      weather: matchedWeather,
      forecast: matchedForecast,
      weatherError,
    };
  }, [activeCityName, activeLatitude, activeLongitude, matchedWeather, matchedForecast, weatherError]);

  useEffect(() => {
    if (isOpen && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }, [isOpen, activeCityName, activeLatitude, activeLongitude]);

  const getWelcomeMessage = (lang) => (
    lang === 'hi'
      ? "नमस्ते! मैं AtmosAI सहायक हूँ। मौसम, वर्षा, कपड़े, कृषि या यात्रा के बारे में कोई भी प्रश्न पूछें।"
      : lang === 'mr'
      ? "नमस्कार! मी AtmosAI सहाय्यक आहे. हवामान, पाऊस, शेती सल्ला किंवा प्रवासाबद्दल काहीही विचारा."
      : "Hello! I am AtmosAI Assistant. Ask me anything about current weather, rain, clothing advice, farming, or travel."
  );

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: getWelcomeMessage(language),
    }
  ]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [{ role: 'assistant', content: getWelcomeMessage(language) }];
      }
      return prev;
    });
  }, [language]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPills = language === 'hi' ? [
    "वर्तमान तापमान कितना है?",
    "क्या कल बारिश होगी?",
    "आज क्या पहनना चाहिए?",
    "क्या आज कपड़े बाहर सुखा सकते हैं?",
    "पुणे और मुंबई के मौसम की तुलना करें",
    "हवा और नमी की क्या स्थिति है?",
    "किसानों के लिए क्या सलाह है?",
    "सूर्योदय और सूर्यास्त का समय?",
  ] : language === 'mr' ? [
    "सध्याचे तापमान किती आहे?",
    "उद्या पाऊस पडेल का?",
    "आज कोणते कपडे घालावे?",
    "आज बाहेर कपडे वाळवता येतील का?",
    "पुणे आणि मुंबई हवामानाची तुलना करा",
    "वारा आणि हवेतील दमटपणा किती आहे?",
    "शेतीसाठी आजचा सल्ला काय आहे?",
    "सूर्योदय आणि सूर्यास्ताची वेळ?",
  ] : [
    "What is the temperature right now?",
    "Will it rain tomorrow?",
    "What should I wear today?",
    "Can I dry clothes outside?",
    "Compare Pune and Mumbai weather",
    "Wind speed and humidity?",
    "Agricultural weather advisory",
    "Sunrise and sunset times?",
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Voice Input (Web Speech API)
  const toggleListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(t.speechNotSupported);
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSend(transcript);
      };

      recognition.start();
    } catch (err) {
      console.error('Speech recognition error:', err);
      setIsListening(false);
    }
  };

  // Text-to-Speech Output
  const speakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async (messageToSend) => {
    const text = (messageToSend || input).trim();
    if (!text || isLoading) return;

    const currentCtx = selectedCityRef.current;
    setInput('');
    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const res = await api.sendChatMessage({
        message: text,
        language,
        latitude: currentCtx.latitude,
        longitude: currentCtx.longitude,
        location_name: currentCtx.name || null,
        history: messages
          .filter((m) => m && m.content)
          .slice(-8)
          .map((m) => ({ role: m.role, content: String(m.content).slice(0, 1500) })),
        weather: currentCtx.weather,
        forecast: currentCtx.forecast,
      });

      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: res.reply,
          facts: res.grounded_facts,
          suggestions: res.suggestions,
        }
      ]);
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: language === 'hi'
            ? "क्षमा करें, सर्वर से उत्तर प्राप्त करने में समस्या हुई। कृपया पुनः प्रयास करें।"
            : language === 'mr'
            ? "क्षमस्व, सर्व्हरशी संपर्क साधता आला नाही. कृपया पुन्हा प्रयत्न करा."
            : "Sorry, I encountered an issue retrieving the weather intelligence. Please retry.",
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-chat-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/60 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg h-full border-l shadow-2xl flex flex-col justify-between transition-colors ${
          isDark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-sky-200 text-slate-800'
        }`}
      >
        
        {/* Header */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between backdrop-blur-md ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-sky-100'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/20">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="ai-chat-modal-title" className="text-base font-bold tracking-tight">
                {t.aiAssistant}
              </h2>
              <p className="text-xs text-sky-500">
                {activeCityName
                  ? `${t.groundedInPrefix} ${localizeCityName(activeCityName, language)}`
                  : isWeatherLoading
                    ? t.loadingWeather
                    : t.readyForQueries}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t.closeLabel}
            className={`p-2 rounded-xl transition-colors ${
              isDark ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-sky-50'
            }`}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Message Stream */}
        <div role="log" aria-live="polite" className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  msg.role === 'user'
                    ? 'bg-sky-500 text-white'
                    : isDark ? 'bg-slate-800 border border-slate-700 text-sky-400' : 'bg-sky-100 border border-sky-200 text-sky-600'
                }`}
              >
                {msg.role === 'user' ? <User className="w-4 h-4" aria-hidden="true" /> : <Bot className="w-4 h-4" aria-hidden="true" />}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-sky-500 text-white rounded-tr-none'
                    : isDark
                      ? 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-tl-none shadow-md'
                      : 'bg-sky-50 text-slate-800 border border-sky-200 rounded-tl-none shadow-sm'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>

                {msg.role === 'assistant' && (
                  <div className={`mt-2.5 pt-2 border-t flex items-center justify-between text-[11px] ${
                    isDark ? 'border-slate-700/40 text-slate-400' : 'border-sky-200 text-slate-500'
                  }`}>
                    <span className="flex items-center gap-1 text-emerald-500 font-medium">
                      ✓ {t.verifiedWeatherData}
                    </span>
                    <button
                      onClick={() => speakText(msg.content)}
                      aria-label={t.readAloud}
                      title={t.readAloud}
                      className="p-1 hover:text-sky-500 rounded-md transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                isDark ? 'bg-slate-800 border-slate-700 text-sky-400' : 'bg-sky-100 border-sky-200 text-sky-600'
              }`}>
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className={`rounded-2xl px-4 py-3 border flex items-center gap-2 text-xs ${
                isDark ? 'bg-slate-800/80 border-slate-700/60 text-slate-400' : 'bg-sky-50 border-sky-200 text-slate-600'
              }`}>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" aria-hidden="true" />
                <span>{t.groundingAnswer}</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompt Pills */}
        <div className={`px-4 py-2 border-t flex gap-2 overflow-x-auto scrollbar-none ${
          isDark ? 'border-slate-800 bg-slate-900/60' : 'border-sky-100 bg-sky-50/60'
        }`}>
          {quickPills.map((pill, i) => (
            <button
              key={i}
              onClick={() => handleSend(pill)}
              className={`px-3 py-1.5 rounded-full text-xs border whitespace-nowrap transition-colors ${
                isDark
                  ? 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700/80'
                  : 'bg-white hover:bg-sky-100 text-slate-700 border-sky-200 shadow-sm'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className={`p-4 border-t ${
          isDark ? 'border-slate-800 bg-slate-900/90' : 'border-sky-100 bg-white/95'
        }`}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleListening}
              aria-label={t.voiceInput}
              aria-pressed={isListening}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-all ${
                isListening
                  ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                  : isDark
                    ? 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
                    : 'bg-sky-50 text-slate-700 hover:text-slate-900 border-sky-200'
              }`}
              title={t.voiceInput}
            >
              {isListening ? <MicOff className="w-5 h-5" aria-hidden="true" /> : <Mic className="w-5 h-5" aria-hidden="true" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatPlaceholder}
              aria-label={t.chatPlaceholder}
              className={`flex-1 min-h-[44px] text-sm rounded-xl px-4 py-2.5 border focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 ${
                isDark
                  ? 'bg-slate-800 text-slate-100 border-slate-700'
                  : 'bg-sky-50 text-slate-900 border-sky-200'
              }`}
            />

            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label={t.send}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white rounded-xl shadow-md transition-all"
            >
              <Send className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
}
