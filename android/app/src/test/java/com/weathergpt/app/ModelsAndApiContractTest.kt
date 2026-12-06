package com.weathergpt.app

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import com.weathergpt.app.data.model.*
import com.weathergpt.app.ui.i18n.LocalizedStrings
import org.junit.Assert.*
import org.junit.Test

class ModelsAndApiContractTest {

    private val gson = Gson()

    @Test
    fun parsesCurrentWeatherFastApiEnvelope() {
        val json = """
            {
              "success": true,
              "message": "Current weather retrieved successfully",
              "data": {
                "latitude": 18.5204,
                "longitude": 73.8567,
                "location_name": "Pune",
                "observation_time": "2026-12-06T09:00",
                "temperature": 27.5,
                "apparent_temperature": 28.2,
                "relative_humidity": 54.0,
                "precipitation": 0.0,
                "weather_code": 1,
                "weather_description": "Mainly clear",
                "wind_speed": 10.5,
                "wind_direction": 190.0,
                "surface_pressure": 1013.0,
                "uv_index": 6.0,
                "sunrise": "2026-12-06T06:45",
                "sunset": "2026-12-06T17:55",
                "provider": "open-meteo"
              },
              "error": null,
              "timestamp": "2026-12-06T03:30:00Z"
            }
        """.trimIndent()

        val type = object : TypeToken<ApiResponse<CurrentWeather>>() {}.type
        val parsed: ApiResponse<CurrentWeather> = gson.fromJson(json, type)

        assertTrue(parsed.success)
        assertNotNull(parsed.data)
        assertEquals("Pune", parsed.data?.locationName)
        assertEquals(27.5, parsed.data?.temperatureC ?: 0.0, 0.01)
        assertEquals(28.2, parsed.data?.feelsLikeC ?: 0.0, 0.01)
        assertEquals("Mainly clear", parsed.data?.weatherDescription)
    }

    @Test
    fun parsesForecastAndAlertsAndChatFastApiPayloads() {
        val forecastJson = """
            {
              "success": true,
              "message": "7-day forecast retrieved successfully",
              "data": {
                "latitude": 18.5204,
                "longitude": 73.8567,
                "timezone": "Asia/Kolkata",
                "hourly": [
                  {
                    "time": "2026-12-06T10:00",
                    "temperature": 28.0,
                    "precipitation_probability": 10.0,
                    "precipitation": 0.0,
                    "weather_code": 0,
                    "weather_description": "Clear sky",
                    "wind_speed": 8.0
                  }
                ],
                "daily": [
                  {
                    "date": "2026-12-06",
                    "temperature_max": 30.0,
                    "temperature_min": 18.0,
                    "precipitation_sum": 0.0,
                    "precipitation_probability_max": 15.0,
                    "weather_code": 1,
                    "weather_description": "Mainly clear"
                  }
                ],
                "provider": "open-meteo"
              }
            }
        """.trimIndent()

        val forecastType = object : TypeToken<ApiResponse<ForecastResponse>>() {}.type
        val forecast: ApiResponse<ForecastResponse> = gson.fromJson(forecastJson, forecastType)
        assertTrue(forecast.success)
        assertEquals(1, forecast.data?.hourly?.size)
        assertEquals(1, forecast.data?.daily?.size)
        assertEquals(30.0, forecast.data?.daily?.get(0)?.maxTempC ?: 0.0, 0.01)

        val chatJson = """
            {
              "success": true,
              "message": "Assistant response generated",
              "data": {
                "reply": "Pune temperature is 27.5°C.",
                "language": "en",
                "model": "AtmosAI-GroundedCore (Safe)",
                "suggestions": ["Will it rain tomorrow?"]
              }
            }
        """.trimIndent()
        val chatType = object : TypeToken<ApiResponse<ChatResponse>>() {}.type
        val chat: ApiResponse<ChatResponse> = gson.fromJson(chatJson, chatType)
        assertTrue(chat.success)
        assertEquals("AtmosAI-GroundedCore (Safe)", chat.data?.model)
        assertEquals(1, chat.data?.suggestions?.size)
    }

    @Test
    fun parsesErrorEnvelopeWithStringError() {
        val errJson = """
            {
              "success": false,
              "message": "Location 'Xyz' could not be resolved.",
              "data": null,
              "error": "Location 'Xyz' could not be resolved."
            }
        """.trimIndent()
        val type = object : TypeToken<ApiResponse<CurrentWeather>>() {}.type
        val parsed: ApiResponse<CurrentWeather> = gson.fromJson(errJson, type)
        assertFalse(parsed.success)
        assertNull(parsed.data)
        assertEquals("Location 'Xyz' could not be resolved.", parsed.error)
    }

    @Test
    fun localizesValuesUnitsAndCitiesForHindiAndMarathi() {
        assertEquals("पुणे", LocalizedStrings.localizeCity("Pune", "hi"))
        assertEquals("पुणे", LocalizedStrings.localizeCity("Pune", "mr"))
        assertEquals("नवी दिल्ली", LocalizedStrings.localizeCity("New Delhi", "mr"))

        val hi = LocalizedStrings.forLanguage("hi")
        assertEquals("किमी/घंटा", hi.unitKmh)
        assertEquals("७-दिवसीय पूर्वानुमान", hi.dailyForecast)

        val mr = LocalizedStrings.forLanguage("mr")
        assertEquals("किमी/तास", mr.unitKmh)
        assertEquals("७-दिवसांचा अंदाज", mr.dailyForecast)

        assertEquals("en-IN", LocalizedStrings.localeForLanguage("en").toLanguageTag())
        assertEquals("hi-IN", LocalizedStrings.localeForLanguage("hi").toLanguageTag())
        assertEquals("mr-IN", LocalizedStrings.localeForLanguage("mr").toLanguageTag())
        assertEquals("27", LocalizedStrings.formatNumber(27, "en", 0))
        assertEquals("२७", LocalizedStrings.formatNumber(27, "hi", 0))
        assertEquals("२७", LocalizedStrings.formatNumber(27, "mr", 0))

        val enTime = LocalizedStrings.formatTime("2026-12-06T06:15", "en")
        assertTrue(enTime.contains("AM"))
        val hiTime = LocalizedStrings.formatTime("2026-12-06T06:15", "hi")
        assertTrue(hiTime.contains("०६") && hiTime.contains("पूर्वाह्न"))
        val mrTime = LocalizedStrings.formatTime("2026-12-06T18:30", "mr")
        assertTrue(mrTime.contains("०६") && mrTime.contains("म.उ."))

        assertTrue(LocalizedStrings.formatDate("2026-12-06", "hi").contains("६"))
        assertTrue(LocalizedStrings.formatDate("2026-12-06", "mr").contains("६"))
    }
}
