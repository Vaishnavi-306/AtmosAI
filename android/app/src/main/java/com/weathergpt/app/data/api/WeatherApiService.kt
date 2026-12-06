package com.weathergpt.app.data.api

import com.weathergpt.app.data.model.*
import retrofit2.Response
import retrofit2.http.*

interface WeatherApiService {

    @GET("api/v1/health")
    suspend fun checkHealth(): Response<ApiResponse<Map<String, Any>>>

    @GET("api/v1/weather/current")
    suspend fun getCurrentWeather(
        @Query("city") city: String? = null,
        @Query("latitude") latitude: Double? = null,
        @Query("longitude") longitude: Double? = null,
        @Query("language") language: String = "en"
    ): Response<ApiResponse<CurrentWeather>>

    @GET("api/v1/weather/forecast")
    suspend fun getForecast(
        @Query("latitude") latitude: Double,
        @Query("longitude") longitude: Double,
        @Query("days") days: Int = 7,
        @Query("language") language: String = "en"
    ): Response<ApiResponse<ForecastResponse>>

    @GET("api/v1/locations/search")
    suspend fun searchLocations(
        @Query("q") query: String,
        @Query("count") count: Int = 5,
        @Query("language") language: String = "en"
    ): Response<ApiResponse<LocationSearchResponse>>

    @GET("api/v1/alerts")
    suspend fun getAlerts(
        @Query("latitude") latitude: Double,
        @Query("longitude") longitude: Double,
        @Query("location") location: String? = null,
        @Query("language") language: String = "en"
    ): Response<ApiResponse<AlertsResponse>>

    @POST("api/v1/chat")
    suspend fun sendChatMessage(
        @Body request: ChatRequest
    ): Response<ApiResponse<ChatResponse>>
}
