package com.weathergpt.app.data.model

import com.google.gson.annotations.SerializedName

data class ApiResponse<T>(
    @SerializedName("success") val success: Boolean,
    @SerializedName("message") val message: String? = null,
    @SerializedName("data") val data: T? = null,
    @SerializedName("error") val error: String? = null,
    @SerializedName("timestamp") val timestamp: String? = null
)

data class LocationInfo(
    @SerializedName("id") val id: Long? = null,
    @SerializedName("name") val name: String,
    @SerializedName("latitude") val latitude: Double,
    @SerializedName("longitude") val longitude: Double,
    @SerializedName("elevation") val elevation: Double? = null,
    @SerializedName("country") val country: String? = null,
    @SerializedName("admin1") val admin1: String? = null,
    @SerializedName("country_code") val countryCode: String? = null
)

data class LocationSearchResponse(
    @SerializedName("query") val query: String,
    @SerializedName("count") val count: Int,
    @SerializedName("results") val results: List<LocationInfo> = emptyList()
)

data class CurrentWeather(
    @SerializedName("latitude") val latitude: Double,
    @SerializedName("longitude") val longitude: Double,
    @SerializedName("location_name") val locationName: String? = null,
    @SerializedName("observation_time") val observationTime: String = "",
    @SerializedName("temperature") val temperatureC: Double,
    @SerializedName("apparent_temperature") val apparentTemperatureC: Double? = null,
    @SerializedName("relative_humidity") val humidityPercent: Double? = null,
    @SerializedName("precipitation") val precipitationMm: Double? = null,
    @SerializedName("weather_code") val weatherCode: Int = 0,
    @SerializedName("weather_description") val weatherDescription: String = "",
    @SerializedName("wind_speed") val windSpeedKmh: Double? = null,
    @SerializedName("wind_direction") val windDirectionDeg: Double? = null,
    @SerializedName("surface_pressure") val pressureHpa: Double? = null,
    @SerializedName("uv_index") val uvIndex: Double? = null,
    @SerializedName("sunrise") val sunrise: String? = null,
    @SerializedName("sunset") val sunset: String? = null,
    @SerializedName("provider") val provider: String = "open-meteo"
) {
    val feelsLikeC: Double
        get() = apparentTemperatureC ?: temperatureC
}

data class HourlyPoint(
    @SerializedName("time") val time: String,
    @SerializedName("temperature") val temperatureC: Double,
    @SerializedName("precipitation_probability") val precipitationProbability: Double? = null,
    @SerializedName("precipitation") val precipitationMm: Double? = null,
    @SerializedName("weather_code") val weatherCode: Int = 0,
    @SerializedName("weather_description") val weatherDescription: String = "",
    @SerializedName("wind_speed") val windSpeedKmh: Double? = null
)

data class DailyForecast(
    @SerializedName("date") val date: String,
    @SerializedName("temperature_max") val maxTempC: Double,
    @SerializedName("temperature_min") val minTempC: Double,
    @SerializedName("precipitation_sum") val precipitationMm: Double? = null,
    @SerializedName("precipitation_probability_max") val precipitationProbability: Double? = null,
    @SerializedName("weather_code") val weatherCode: Int = 0,
    @SerializedName("weather_description") val weatherDescription: String = ""
)

data class ForecastResponse(
    @SerializedName("latitude") val latitude: Double,
    @SerializedName("longitude") val longitude: Double,
    @SerializedName("timezone") val timezone: String = "UTC",
    @SerializedName("hourly") val hourly: List<HourlyPoint> = emptyList(),
    @SerializedName("daily") val daily: List<DailyForecast> = emptyList(),
    @SerializedName("provider") val provider: String = "open-meteo"
)

data class WeatherAlert(
    @SerializedName("id") val id: String,
    @SerializedName("title") val title: String,
    @SerializedName("severity") val severity: String,
    @SerializedName("urgency") val urgency: String? = null,
    @SerializedName("description") val description: String,
    @SerializedName("instruction") val instruction: String? = null,
    @SerializedName("areas") val areas: List<String> = emptyList(),
    @SerializedName("effective") val effective: String = "",
    @SerializedName("expires") val expires: String? = null,
    @SerializedName("source") val source: String = ""
)

data class AlertsResponse(
    @SerializedName("location") val location: String? = null,
    @SerializedName("latitude") val latitude: Double? = null,
    @SerializedName("longitude") val longitude: Double? = null,
    @SerializedName("count") val count: Int = 0,
    @SerializedName("alerts") val alerts: List<WeatherAlert> = emptyList()
)

data class ChatMessage(
    @SerializedName("role") val role: String,
    @SerializedName("content") val content: String
)

data class ChatRequest(
    @SerializedName("message") val message: String,
    @SerializedName("language") val language: String = "en",
    @SerializedName("latitude") val latitude: Double? = null,
    @SerializedName("longitude") val longitude: Double? = null,
    @SerializedName("location_name") val locationName: String? = null,
    @SerializedName("history") val history: List<ChatMessage> = emptyList()
)

data class ChatResponse(
    @SerializedName("reply") val reply: String,
    @SerializedName("language") val language: String,
    @SerializedName("model") val model: String? = null,
    @SerializedName("grounded_facts") val groundedFacts: Map<String, Any?>? = null,
    @SerializedName("suggestions") val suggestions: List<String> = emptyList()
)
