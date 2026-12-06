# AtmosAI: AI-Powered Multilingual Weather Forecasting and Alert Assistant

[![SIH Problem Statement](https://img.shields.io/badge/SIH%20Problem%20Statement-SIH26068-blue.svg)](https://www.sih.gov.in/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![Android](https://img.shields.io/badge/Mobile-Android%20%28Jetpack%20Compose%29-3DDC84.svg?logo=android&logoColor=white)](https://developer.android.com/jetpack/compose)
[![Languages](https://img.shields.io/badge/Languages-English%20%7C%20Hindi%20%7C%20Marathi-orange.svg)](#multilingual-support)

AtmosAI is an intelligent, cross-platform weather intelligence and conversational advisory system built around a shared FastAPI backend, a responsive React 18 + Vite web application, and a native Kotlin + Jetpack Compose Android application.

---

## 1. Problem Statement & Proposed Solution

### Problem Statement
People often struggle to interpret traditional weather apps because they primarily display raw numbers and technical charts. Language barriers and lack of actionable context make it difficult for farmers, travelers, and everyday citizens to understand how weather impacts daily decisions.

### Proposed Solution
AtmosAI pairs live meteorological data (Open-Meteo and configurable OpenWeather) with a strictly grounded conversational assistant in **English**, **Hindi (हिन्दी)**, and **Marathi (मराठी)** to deliver:
- Plain-language weather explanations grounded in real API observations (never fabricated).
- Agriculture guidance (spraying windows, rainfall risk, field operations).
- Travel guidance (wind, rain, road visibility precautions).
- Severe weather alerts and city-to-city weather comparisons.
- Voice input (Web Speech API / Android `SpeechRecognizer`) and speech output (Web `speechSynthesis` / Android `TextToSpeech`).

---

## 2. System Architecture

```text
┌─────────────────────────────────────┐
│            Client Apps              │
├──────────────────┬──────────────────┤
│  React 18 + Vite │ Android (Kotlin) │
│     Website      │  Jetpack Compose │
└─────────┬────────┴─────────┬────────┘
          │   REST / JSON    │
          ▼                  ▼
┌─────────────────────────────────────┐
│        FastAPI Shared Backend       │
├─────────────────────────────────────┤
│ - Pydantic v2 Validation & Sanitizer│
│ - Rate Limiter & Security Headers   │
│ - Grounded Multilingual Chat Engine │
│ - L1 LRU + L2 SQLite TTL Cache      │
│ - Provider Factory (Open-Meteo / OW)│
└─────────┬──────────────────┬────────┘
          │                  │
          ▼                  ▼
┌───────────────────┐ ┌────────────────────┐
│ Open-Meteo API    │ │ OpenWeather API    │
│ (Default, keyless)│ │ (Optional via env) │
└───────────────────┘ └────────────────────┘
```

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Website (`website/`)** | React 18, Vite 5, Tailwind CSS 3, Lucide Icons, Web Speech API |
| **Android (`android/`)** | Kotlin, Jetpack Compose, Material 3, Retrofit 2, OkHttp 4, Coroutines, Gson |
| **Backend (`backend/`)** | Python 3.12, FastAPI, Uvicorn, Pydantic v2, HTTPX, SQLite + L1 LRU TTL Cache |
| **Weather Providers** | Open-Meteo (default), OpenWeather (configurable via `WEATHER_PROVIDER`) |
| **Testing & Audits** | pytest, pytest-asyncio, pytest-cov, Node `node:test`, JUnit 4, `pip-audit`, `npm audit` |

---

## 4. Feature Documentation

1. **Current Weather & Forecasts**: Temperature, feels-like, humidity, wind speed/direction, pressure, UV index, sunrise/sunset, 24–48h hourly forecast, and 1–14 day daily outlook.
2. **Location Search & GPS**: Autocomplete city/district search, popular Indian cities picker, custom decimal coordinates, and browser GPS geolocation.
3. **City Comparison**: Side-by-side comparison modal on web and dedicated comparison tab on Android.
4. **Grounded Conversational AI**: Natural-language weather Q&A, clothing/laundry/outdoor advice, agriculture & travel guidance, plus prompt-injection and off-topic domain guardrails.
5. **Multilingual & Voice**: Instant switching between English (`en`), Hindi (`hi`), and Marathi (`mr`), with voice dictation and audio read-aloud.
6. **Severe Weather Alerts**: Hazard alerts for heavy rainfall, thunderstorms, and extreme heatwaves (`>= 42°C`) with localized safety instructions.
7. **Dark & Light Themes**: Persistent dark/light theme toggle on the web application; Material 3 dark theme on Android.

---

## 5. API Documentation

Interactive OpenAPI docs when backend is running:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Root service metadata |
| `GET` | `/api/v1/health` | Service health, active weather provider, supported languages, cache count, uptime |
| `GET` | `/api/v1/weather/current` | Real-time weather by `city` or `latitude` & `longitude` (`language=en\|hi\|mr`) |
| `GET` | `/api/v1/weather/forecast` | Hourly & multi-day forecast (`latitude`, `longitude`, `days=1..14`, `language`) |
| `GET` | `/api/v1/locations/search` | Geocoding search (`q`, `count=1..20`, `language`) |
| `GET` | `/api/v1/alerts` | Severe weather alerts (`latitude`, `longitude`, `location`, `language`) |
| `POST` | `/api/v1/chat` | Grounded multilingual conversational weather assistant |

---

## 6. Installation & Setup Instructions

### Environment Configuration Templates
- Root template: `.env.example`
- Backend template: `backend/.env.example`
- Website template: `website/.env.example`

Never commit real `.env` files or API keys.

### A. Backend Setup (FastAPI)

```powershell
# From repository root
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
copy backend\.env.example backend\.env

# Start FastAPI server
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload --port 8000
```

Run backend tests:
```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -v --cov=backend\app --cov-report=term-missing
```

### B. Website Setup (React + Vite)

```powershell
cd website
npm install
npm run dev          # Development server at http://localhost:5173
npm run build        # Production bundle in website/dist
node --test tests\verify_website.mjs
```

### C. Android Setup (Kotlin + Jetpack Compose)

1. Ensure JDK 17 and Android SDK (Platform 34, Build Tools 34.0.0) are configured in `android/local.properties` (`sdk.dir=...`).
2. Default backend URL in `ApiClient.kt` is `http://10.0.2.2:8000/` (Android emulator host loopback).
3. Build debug APK and run unit tests:

```powershell
cd android
.\gradlew.bat assembleDebug testDebugUnitTest
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## 7. Detailed Evaluation & QA Reports

See [docs/competition_evaluation_report.md](docs/competition_evaluation_report.md) for full measured results across Testing, Security, Performance, Accessibility, Code Quality, and Problem Statement Alignment.

Additional docs in [docs/](docs/):
- [Project Overview](docs/project_overview.md)
- [Requirements Specification](docs/requirements.md)
- [System Architecture](docs/system_architecture.md)
- [Development Roadmap](docs/development_roadmap.md)
