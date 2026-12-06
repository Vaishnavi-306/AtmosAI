package com.weathergpt.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.weathergpt.app.data.model.*
import com.weathergpt.app.data.repository.WeatherRepository
import com.weathergpt.app.ui.i18n.LocalizedStrings
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed interface UiState<out T> {
    object Idle : UiState<Nothing>
    object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val message: String) : UiState<Nothing>
}

data class CompareState(
    val city1: String = "Delhi",
    val city2: String = "Mumbai",
    val weather1: CurrentWeather? = null,
    val weather2: CurrentWeather? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

class WeatherViewModel(
    private val repository: WeatherRepository = WeatherRepository()
) : ViewModel() {

    private val _currentCity = MutableStateFlow("Delhi")
    val currentCity: StateFlow<String> = _currentCity.asStateFlow()

    private val _currentCoords = MutableStateFlow<Pair<Double, Double>?>(null)

    private val _language = MutableStateFlow("en")
    val language: StateFlow<String> = _language.asStateFlow()

    private val _weatherState = MutableStateFlow<UiState<CurrentWeather>>(UiState.Loading)
    val weatherState: StateFlow<UiState<CurrentWeather>> = _weatherState.asStateFlow()

    private val _forecastState = MutableStateFlow<UiState<ForecastResponse>>(UiState.Loading)
    val forecastState: StateFlow<UiState<ForecastResponse>> = _forecastState.asStateFlow()

    private val _alertsState = MutableStateFlow<UiState<List<WeatherAlert>>>(UiState.Idle)
    val alertsState: StateFlow<UiState<List<WeatherAlert>>> = _alertsState.asStateFlow()

    private val _chatMessages = MutableStateFlow<List<ChatMessage>>(
        listOf(
            ChatMessage(
                "assistant",
                "Hello! I am AtmosAI. How can I help you with weather updates, farm advice, or travel plans today?"
            )
        )
    )
    val chatMessages: StateFlow<List<ChatMessage>> = _chatMessages.asStateFlow()

    private val _isChatLoading = MutableStateFlow(false)
    val isChatLoading: StateFlow<Boolean> = _isChatLoading.asStateFlow()

    private val _compareState = MutableStateFlow(CompareState())
    val compareState: StateFlow<CompareState> = _compareState.asStateFlow()

    init {
        loadWeatherData()
    }

    fun setLanguage(lang: String) {
        if (_language.value != lang) {
            _language.value = lang
            val currentMessages = _chatMessages.value
            if (currentMessages.size == 1 && currentMessages[0].role == "assistant") {
                _chatMessages.value = listOf(
                    ChatMessage("assistant", LocalizedStrings.forLanguage(lang).welcomeMessage)
                )
            }
            loadWeatherData()
        }
    }

    fun searchCity(city: String) {
        val cleaned = city.trim()
        if (cleaned.isNotBlank()) {
            _currentCity.value = cleaned
            _currentCoords.value = null
            loadWeatherData()
        }
    }

    fun loadByCoordinates(lat: Double, lon: Double) {
        _currentCoords.value = lat to lon
        viewModelScope.launch {
            _weatherState.value = UiState.Loading
            _forecastState.value = UiState.Loading
            _alertsState.value = UiState.Loading

            val lang = _language.value
            val weatherDeferred = async { repository.getCurrentWeather(lat = lat, lon = lon, lang = lang) }
            val forecastDeferred = async { repository.getForecast(lat = lat, lon = lon, days = 7, lang = lang) }
            val alertDeferred = async { repository.getAlerts(lat = lat, lon = lon, lang = lang) }

            weatherDeferred.await().fold(
                onSuccess = {
                    _weatherState.value = UiState.Success(it)
                    if (!it.locationName.isNullOrBlank()) {
                        _currentCity.value = it.locationName
                    }
                },
                onFailure = { _weatherState.value = UiState.Error(it.message ?: "Failed to load weather") }
            )

            forecastDeferred.await().fold(
                onSuccess = { _forecastState.value = UiState.Success(it) },
                onFailure = { _forecastState.value = UiState.Error(it.message ?: "Failed to load forecast") }
            )

            alertDeferred.await().fold(
                onSuccess = { _alertsState.value = UiState.Success(it.alerts) },
                onFailure = { _alertsState.value = UiState.Success(emptyList()) }
            )
        }
    }

    fun loadWeatherData() {
        val city = _currentCity.value
        val lang = _language.value
        val coords = _currentCoords.value

        if (coords != null) {
            loadByCoordinates(coords.first, coords.second)
            return
        }

        viewModelScope.launch {
            _weatherState.value = UiState.Loading
            _forecastState.value = UiState.Loading
            _alertsState.value = UiState.Loading

            val weatherResult = repository.getCurrentWeather(city = city, lang = lang)
            weatherResult.fold(
                onSuccess = { weather ->
                    _weatherState.value = UiState.Success(weather)
                    _currentCoords.value = weather.latitude to weather.longitude
                    val resolvedName = weather.locationName ?: city

                    val forecastDeferred = async {
                        repository.getForecast(
                            lat = weather.latitude,
                            lon = weather.longitude,
                            days = 7,
                            lang = lang
                        )
                    }
                    val alertsDeferred = async {
                        repository.getAlerts(
                            lat = weather.latitude,
                            lon = weather.longitude,
                            location = resolvedName,
                            lang = lang
                        )
                    }

                    forecastDeferred.await().fold(
                        onSuccess = { _forecastState.value = UiState.Success(it) },
                        onFailure = { _forecastState.value = UiState.Error(it.message ?: "Failed to load forecast") }
                    )

                    alertsDeferred.await().fold(
                        onSuccess = { _alertsState.value = UiState.Success(it.alerts) },
                        onFailure = { _alertsState.value = UiState.Success(emptyList()) }
                    )
                },
                onFailure = { err ->
                    val msg = err.message ?: "Failed to load current weather"
                    _weatherState.value = UiState.Error(msg)
                    _forecastState.value = UiState.Error(msg)
                    _alertsState.value = UiState.Success(emptyList())
                }
            )
        }
    }

    fun sendChatMessage(messageText: String) {
        if (messageText.isBlank() || _isChatLoading.value) return

        val userMsg = ChatMessage("user", messageText.trim())
        val updatedList = _chatMessages.value + userMsg
        _chatMessages.value = updatedList
        _isChatLoading.value = true

        viewModelScope.launch {
            val activeCity = _currentCity.value
            val lang = _language.value
            val currentWeatherSuccess = _weatherState.value as? UiState.Success<CurrentWeather>
            val coords = if (currentWeatherSuccess != null) _currentCoords.value else null
            val req = ChatRequest(
                message = userMsg.content,
                language = lang,
                latitude = coords?.first,
                longitude = coords?.second,
                locationName = activeCity,
                history = updatedList.takeLast(6)
            )

            val result = repository.sendChatMessage(req)
            _isChatLoading.value = false
            result.fold(
                onSuccess = { resp ->
                    _chatMessages.value = _chatMessages.value + ChatMessage("assistant", resp.reply)
                },
                onFailure = {
                    val localizedCity = LocalizedStrings.localizeCity(activeCity, lang).ifBlank { activeCity }
                    val unavailableMsg = when (lang) {
                        "hi" -> "क्षमा करें, '$localizedCity' के लिए लाइव मौसम डेटा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।"
                        "mr" -> "क्षमस्व, '$localizedCity' साठी थेट हवामान माहिती सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा."
                        else -> "Sorry, live weather data for '$localizedCity' is currently unavailable. Please try again shortly."
                    }
                    _chatMessages.value = _chatMessages.value + ChatMessage(
                        "assistant",
                        unavailableMsg
                    )
                }
            )
        }
    }

    fun compareCities(city1: String, city2: String) {
        val c1 = city1.trim()
        val c2 = city2.trim()
        if (c1.isBlank() || c2.isBlank()) {
            _compareState.value = _compareState.value.copy(
                errorMessage = "Please enter two valid city names."
            )
            return
        }

        _compareState.value = _compareState.value.copy(
            city1 = c1,
            city2 = c2,
            isLoading = true,
            errorMessage = null
        )
        viewModelScope.launch {
            val d1 = async { repository.getCurrentWeather(city = c1, lang = _language.value) }
            val d2 = async { repository.getCurrentWeather(city = c2, lang = _language.value) }
            val res1 = d1.await()
            val res2 = d2.await()

            if (res1.isSuccess && res2.isSuccess) {
                _compareState.value = _compareState.value.copy(
                    weather1 = res1.getOrNull(),
                    weather2 = res2.getOrNull(),
                    isLoading = false
                )
            } else {
                _compareState.value = _compareState.value.copy(
                    isLoading = false,
                    errorMessage = res1.exceptionOrNull()?.message
                        ?: res2.exceptionOrNull()?.message
                        ?: "Failed to compare cities. Please ensure both names are valid."
                )
            }
        }
    }
}
