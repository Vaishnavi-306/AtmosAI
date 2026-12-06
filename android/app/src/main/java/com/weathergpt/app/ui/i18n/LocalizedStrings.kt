package com.weathergpt.app.ui.i18n

import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class AppStrings(
    val searchHint: String,
    val hourlyForecast: String,
    val dailyForecast: String,
    val aiAssistant: String,
    val compareCities: String,
    val feelsLike: String,
    val humidity: String,
    val windSpeed: String,
    val pressure: String,
    val precipitation: String,
    val uvIndex: String,
    val sunrise: String,
    val askPlaceholder: String,
    val voiceInput: String,
    val listen: String,
    val send: String,
    val retry: String,
    val navHome: String,
    val navChat: String,
    val navCompare: String,
    val groundedPrefix: String,
    val analyzingData: String,
    val city1Label: String,
    val city2Label: String,
    val compareBtn: String,
    val metricHeader: String,
    val temperatureLabel: String,
    val conditionLabel: String,
    val unitKmh: String,
    val unitMm: String,
    val unitHpa: String,
    val welcomeMessage: String,
)

object LocalizedStrings {
    private val cityMap = mapOf(
        "pune" to Triple("Pune", "पुणे", "पुणे"),
        "mumbai" to Triple("Mumbai", "मुंबई", "मुंबई"),
        "delhi" to Triple("Delhi", "दिल्ली", "दिल्ली"),
        "new delhi" to Triple("New Delhi", "नई दिल्ली", "नवी दिल्ली"),
        "bengaluru" to Triple("Bengaluru", "बेंगलुरु", "बेंगळुरू"),
        "nagpur" to Triple("Nagpur", "नागपुर", "नागपूर"),
        "nashik" to Triple("Nashik", "नासिक", "नाशिक"),
        "kolhapur" to Triple("Kolhapur", "कोल्हापुर", "कोल्हापूर"),
        "solapur" to Triple("Solapur", "सोलापुर", "सोलापूर"),
        "hyderabad" to Triple("Hyderabad", "हैदराबाद", "हैदराबाद"),
        "chennai" to Triple("Chennai", "चेन्नई", "चेन्नई"),
        "kolkata" to Triple("Kolkata", "कोलकाता", "कोलकाता"),
        "ahmedabad" to Triple("Ahmedabad", "अहमदाबाद", "अहमदाबाद"),
        "jaipur" to Triple("Jaipur", "जयपुर", "जयपूर"),
    )

    fun localeForLanguage(lang: String): Locale = when (lang) {
        "hi" -> Locale.forLanguageTag("hi-IN")
        "mr" -> Locale.forLanguageTag("mr-IN")
        else -> Locale.forLanguageTag("en-IN")
    }

    private val devanagariDigits = charArrayOf('०', '१', '२', '३', '४', '५', '६', '७', '८', '९')

    fun toDevanagariDigits(input: String): String {
        val sb = StringBuilder(input.length)
        for (ch in input) {
            if (ch in '0'..'9') {
                sb.append(devanagariDigits[ch - '0'])
            } else {
                sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun localizeDigitsAndMeridiem(input: String, lang: String): String {
        return when (lang) {
            "hi" -> toDevanagariDigits(
                input
                    .replace(Regex("(?i)\\bAM\\b"), "पूर्वाह्न")
                    .replace(Regex("(?i)\\bPM\\b"), "अपराह्न")
            )
            "mr" -> toDevanagariDigits(
                input
                    .replace(Regex("(?i)\\bAM\\b"), "म.पू.")
                    .replace(Regex("(?i)\\bPM\\b"), "म.उ.")
            )
            else -> input
                .replace(Regex("(?i)\\bam\\b"), "AM")
                .replace(Regex("(?i)\\bpm\\b"), "PM")
        }
    }

    fun formatNumber(value: Number?, lang: String, maxFractionDigits: Int = 1): String {
        if (value == null) return "--"
        val nf = NumberFormat.getNumberInstance(localeForLanguage(lang)).apply {
            maximumFractionDigits = maxFractionDigits
            minimumFractionDigits = 0
            isGroupingUsed = false
        }
        val formatted = nf.format(value)
        return if (lang == "hi" || lang == "mr") toDevanagariDigits(formatted) else formatted
    }

    private fun parseDateInput(raw: String?): Date? {
        if (raw.isNullOrBlank()) return null
        val cleaned = raw.trim()
        val patterns = listOf(
            "yyyy-MM-dd'T'HH:mm:ssXXX",
            "yyyy-MM-dd'T'HH:mm:ss.SSSXXX",
            "yyyy-MM-dd'T'HH:mm:ss'Z'",
            "yyyy-MM-dd'T'HH:mm:ss",
            "yyyy-MM-dd'T'HH:mm",
            "yyyy-MM-dd HH:mm:ss",
            "yyyy-MM-dd HH:mm",
            "yyyy-MM-dd",
            "HH:mm:ss",
            "HH:mm",
        )
        for (pattern in patterns) {
            try {
                val parser = SimpleDateFormat(pattern, Locale.US).apply {
                    isLenient = false
                }
                val parsed = parser.parse(cleaned)
                if (parsed != null) return parsed
            } catch (_: Exception) {
            }
        }
        return null
    }

    fun formatDate(raw: String?, lang: String, pattern: String = "EEE, d MMM"): String {
        if (raw.isNullOrBlank()) return ""
        val parsed = parseDateInput(raw) ?: return localizeDigitsAndMeridiem(raw, lang)
        val locale = localeForLanguage(lang)
        val formatter = SimpleDateFormat(pattern, locale).apply {
            numberFormat = NumberFormat.getNumberInstance(locale)
        }
        return localizeDigitsAndMeridiem(formatter.format(parsed), lang)
    }

    fun formatTime(raw: String?, lang: String, pattern: String = "hh:mm a"): String {
        if (raw.isNullOrBlank()) return "--:--"
        val parsed = parseDateInput(raw) ?: return localizeDigitsAndMeridiem(raw, lang)
        val locale = localeForLanguage(lang)
        val formatter = SimpleDateFormat(pattern, locale).apply {
            numberFormat = NumberFormat.getNumberInstance(locale)
        }
        return localizeDigitsAndMeridiem(formatter.format(parsed), lang)
    }

    fun localizeCity(name: String?, lang: String): String {
        if (name.isNullOrBlank()) return ""
        val entry = cityMap[name.trim().lowercase()] ?: return name
        return when (lang) {
            "hi" -> entry.second
            "mr" -> entry.third
            else -> entry.first
        }
    }

    fun forLanguage(lang: String): AppStrings = when (lang) {
        "hi" -> AppStrings(
            searchHint = "शहर या जिला खोजें...",
            hourlyForecast = "प्रति घंटा पूर्वानुमान",
            dailyForecast = "७-दिवसीय पूर्वानुमान",
            aiAssistant = "AtmosAI सहायक",
            compareCities = "शहरों की तुलना करें",
            feelsLike = "महसूस तापमान",
            humidity = "आर्द्रता",
            windSpeed = "हवा की गति",
            pressure = "वायुदाब",
            precipitation = "वर्षा",
            uvIndex = "यूवी सूचकांक",
            sunrise = "सूर्योदय",
            askPlaceholder = "हिंदी, अंग्रेजी या मराठी में पूछें...",
            voiceInput = "आवाज़ इनपुट",
            listen = "सुनें",
            send = "भेजें",
            retry = "पुनः प्रयास करें",
            navHome = "होम",
            navChat = "एआई चैट",
            navCompare = "तुलना",
            groundedPrefix = "लाइव मौसम:",
            analyzingData = "AtmosAI वास्तविक मौसम डेटा का विश्लेषण कर रहा है...",
            city1Label = "पहला शहर",
            city2Label = "दूसरा शहर",
            compareBtn = "लाइव मौसम तुलना करें",
            metricHeader = "मापदंड",
            temperatureLabel = "तापमान",
            conditionLabel = "स्थिति",
            unitKmh = "किमी/घंटा",
            unitMm = "मिमी",
            unitHpa = "हे.पा.",
            welcomeMessage = "नमस्ते! मैं AtmosAI हूँ। आज मौसम, कृषि सलाह या यात्रा योजना के बारे में पूछें।",
        )
        "mr" -> AppStrings(
            searchHint = "शहर किंवा जिल्हा शोधा...",
            hourlyForecast = "तासनिहाय अंदाज",
            dailyForecast = "७-दिवसांचा अंदाज",
            aiAssistant = "AtmosAI सहाय्यक",
            compareCities = "शहरांची तुलना करा",
            feelsLike = "जाणवणारे तापमान",
            humidity = "आर्द्रता",
            windSpeed = "वारा",
            pressure = "दाब",
            precipitation = "पर्जन्यमान",
            uvIndex = "यूव्ही निर्देशांक",
            sunrise = "सूर्योदय",
            askPlaceholder = "मराठी, हिंदी किंवा इंग्रजीत विचारा...",
            voiceInput = "आवाज इनपुट",
            listen = "ऐका",
            send = "पाठवा",
            retry = "पुन्हा प्रयत्न करा",
            navHome = "मुख्यपृष्ठ",
            navChat = "एआय सहाय्यक",
            navCompare = "तुलना",
            groundedPrefix = "थेट हवामान:",
            analyzingData = "AtmosAI थेट हवामान माहितीचे विश्लेषण करत आहे...",
            city1Label = "पहिले शहर",
            city2Label = "दुसरे शहर",
            compareBtn = "थेट हवामान तुलना करा",
            metricHeader = "घटक",
            temperatureLabel = "तापमान",
            conditionLabel = "स्थिती",
            unitKmh = "किमी/तास",
            unitMm = "मिमी",
            unitHpa = "हे.पा.",
            welcomeMessage = "नमस्कार! मी AtmosAI आहे. हवामान, शेती सल्ला किंवा प्रवासाबाबत काहीही विचारा.",
        )
        else -> AppStrings(
            searchHint = "Search city or district...",
            hourlyForecast = "Hourly Forecast",
            dailyForecast = "7-Day Forecast",
            aiAssistant = "AtmosAI Assistant",
            compareCities = "Compare Cities",
            feelsLike = "Feels like",
            humidity = "Humidity",
            windSpeed = "Wind",
            pressure = "Pressure",
            precipitation = "Precipitation",
            uvIndex = "UV Index",
            sunrise = "Sunrise",
            askPlaceholder = "Ask in English, Hindi, or Marathi...",
            voiceInput = "Voice Input",
            listen = "Listen",
            send = "Send",
            retry = "Retry",
            navHome = "Home",
            navChat = "AI Assistant",
            navCompare = "Compare",
            groundedPrefix = "Grounded with live weather in",
            analyzingData = "AtmosAI is analyzing real-time data...",
            city1Label = "City 1",
            city2Label = "City 2",
            compareBtn = "Compare Real-Time Weather",
            metricHeader = "Metric",
            temperatureLabel = "Temperature",
            conditionLabel = "Condition",
            unitKmh = "km/h",
            unitMm = "mm",
            unitHpa = "hPa",
            welcomeMessage = "Hello! I am AtmosAI. How can I help you with weather updates, farm advice, or travel plans today?",
        )
    }
}
