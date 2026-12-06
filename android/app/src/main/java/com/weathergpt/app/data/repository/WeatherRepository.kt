package com.weathergpt.app.data.repository

import com.google.gson.Gson
import com.weathergpt.app.data.api.ApiClient
import com.weathergpt.app.data.model.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import retrofit2.Response

class WeatherRepository {
    private val api = ApiClient.apiService
    private val gson = Gson()

    private fun <T> parseError(response: Response<ApiResponse<T>>, fallback: String): String {
        val body = response.body()
        if (body != null) {
            return body.message ?: body.error ?: fallback
        }
        return try {
            val raw = response.errorBody()?.string()
            if (!raw.isNullOrBlank()) {
                val parsed = gson.fromJson(raw, ApiResponse::class.java)
                parsed?.message ?: parsed?.error ?: fallback
            } else {
                response.message().ifBlank { fallback }
            }
        } catch (_: Exception) {
            response.message().ifBlank { fallback }
        }
    }

    suspend fun getCurrentWeather(
        city: String? = null,
        lat: Double? = null,
        lon: Double? = null,
        lang: String = "en"
    ): Result<CurrentWeather> = withContext(Dispatchers.IO) {
        try {
            val response = api.getCurrentWeather(city = city, latitude = lat, longitude = lon, language = lang)
            val body = response.body()
            if (response.isSuccessful && body?.success == true && body.data != null) {
                Result.success(body.data)
            } else {
                Result.failure(Exception(parseError(response, "Failed to fetch current weather")))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getForecast(
        lat: Double,
        lon: Double,
        days: Int = 7,
        lang: String = "en"
    ): Result<ForecastResponse> = withContext(Dispatchers.IO) {
        try {
            val response = api.getForecast(latitude = lat, longitude = lon, days = days, language = lang)
            val body = response.body()
            if (response.isSuccessful && body?.success == true && body.data != null) {
                Result.success(body.data)
            } else {
                Result.failure(Exception(parseError(response, "Failed to fetch forecast")))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun getAlerts(
        lat: Double,
        lon: Double,
        location: String? = null,
        lang: String = "en"
    ): Result<AlertsResponse> = withContext(Dispatchers.IO) {
        try {
            val response = api.getAlerts(latitude = lat, longitude = lon, location = location, language = lang)
            val body = response.body()
            if (response.isSuccessful && body?.success == true && body.data != null) {
                Result.success(body.data)
            } else {
                Result.failure(Exception(parseError(response, "Failed to fetch alerts")))
            }
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    suspend fun searchLocations(query: String, lang: String = "en"): Result<List<LocationInfo>> =
        withContext(Dispatchers.IO) {
            try {
                val response = api.searchLocations(query = query, count = 5, language = lang)
                val body = response.body()
                if (response.isSuccessful && body?.success == true && body.data != null) {
                    Result.success(body.data.results)
                } else {
                    Result.failure(Exception(parseError(response, "Location search failed")))
                }
            } catch (e: Exception) {
                Result.failure(e)
            }
        }

    suspend fun sendChatMessage(request: ChatRequest): Result<ChatResponse> =
        withContext(Dispatchers.IO) {
            try {
                val response = api.sendChatMessage(request)
                val body = response.body()
                if (response.isSuccessful && body?.success == true && body.data != null) {
                    Result.success(body.data)
                } else {
                    Result.failure(Exception(parseError(response, "AI assistant unavailable")))
                }
            } catch (e: Exception) {
                Result.failure(e)
            }
        }
}
