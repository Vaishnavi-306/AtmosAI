package com.weathergpt.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.CompareArrows
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.weathergpt.app.R
import com.weathergpt.app.data.model.CurrentWeather
import com.weathergpt.app.ui.i18n.AppStrings
import com.weathergpt.app.ui.i18n.LocalizedStrings
import com.weathergpt.app.ui.theme.*
import com.weathergpt.app.ui.viewmodel.WeatherViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CompareScreen(
    viewModel: WeatherViewModel,
    modifier: Modifier = Modifier
) {
    val compareState by viewModel.compareState.collectAsState()
    val language by viewModel.language.collectAsState()
    val strings = LocalizedStrings.forLanguage(language)

    var inputCity1 by remember { mutableStateOf(compareState.city1) }
    var inputCity2 by remember { mutableStateOf(compareState.city2) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(DarkBackground)
            .padding(16.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = strings.compareCities,
            style = MaterialTheme.typography.titleLarge,
            color = TextPrimary
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = inputCity1,
                onValueChange = { inputCity1 = it },
                label = { Text(strings.city1Label, fontSize = 12.sp) },
                modifier = Modifier.weight(1f),
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = DarkSurface,
                    unfocusedContainerColor = DarkSurface,
                    focusedTextColor = TextPrimary,
                    unfocusedTextColor = TextPrimary,
                    cursorColor = Blue80,
                    focusedBorderColor = Blue80,
                    unfocusedBorderColor = DarkSurfaceVariant
                )
            )

            OutlinedTextField(
                value = inputCity2,
                onValueChange = { inputCity2 = it },
                label = { Text(strings.city2Label, fontSize = 12.sp) },
                modifier = Modifier.weight(1f),
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = DarkSurface,
                    unfocusedContainerColor = DarkSurface,
                    focusedTextColor = TextPrimary,
                    unfocusedTextColor = TextPrimary,
                    cursorColor = Blue80,
                    focusedBorderColor = Blue80,
                    unfocusedBorderColor = DarkSurfaceVariant
                )
            )
        }

        Button(
            onClick = {
                viewModel.compareCities(inputCity1, inputCity2)
            },
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Blue80)
        ) {
            Icon(Icons.AutoMirrored.Filled.CompareArrows, contentDescription = null, tint = DarkBackground)
            Spacer(modifier = Modifier.width(8.dp))
            Text(strings.compareBtn, color = DarkBackground, fontWeight = FontWeight.Bold)
        }

        if (compareState.isLoading) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(180.dp),
                contentAlignment = Alignment.Center
            ) {
                CircularProgressIndicator(color = Blue80)
            }
        } else if (compareState.errorMessage != null) {
            Card(
                colors = CardDefaults.cardColors(containerColor = DarkSurface),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text(
                    text = compareState.errorMessage ?: "",
                    color = AlertRed,
                    modifier = Modifier.padding(16.dp),
                    fontSize = 14.sp
                )
            }
        } else if (compareState.weather1 != null && compareState.weather2 != null) {
            ComparisonTable(
                w1 = compareState.weather1!!,
                w2 = compareState.weather2!!,
                language = language,
                strings = strings
            )
        }
    }
}

@Composable
fun ComparisonTable(w1: CurrentWeather, w2: CurrentWeather, language: String, strings: AppStrings) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = DarkSurface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Header Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(strings.metricHeader, fontWeight = FontWeight.Bold, color = TextSecondary, modifier = Modifier.weight(1.2f))
                Text(LocalizedStrings.localizeCity(w1.locationName, language).ifBlank { strings.city1Label }, fontWeight = FontWeight.Bold, color = Blue80, modifier = Modifier.weight(1f))
                Text(LocalizedStrings.localizeCity(w2.locationName, language).ifBlank { strings.city2Label }, fontWeight = FontWeight.Bold, color = Cyan80, modifier = Modifier.weight(1f))
            }
            HorizontalDivider(color = DarkSurfaceVariant, modifier = Modifier.padding(vertical = 10.dp))

            ComparisonRow(strings.temperatureLabel, "${LocalizedStrings.formatNumber(w1.temperatureC.toInt(), language, 0)}°C", "${LocalizedStrings.formatNumber(w2.temperatureC.toInt(), language, 0)}°C")
            ComparisonRow(strings.feelsLike, "${LocalizedStrings.formatNumber(w1.feelsLikeC.toInt(), language, 0)}°C", "${LocalizedStrings.formatNumber(w2.feelsLikeC.toInt(), language, 0)}°C")
            ComparisonRow(strings.conditionLabel, w1.weatherDescription, w2.weatherDescription)
            ComparisonRow(strings.humidity, "${w1.humidityPercent?.let { LocalizedStrings.formatNumber(it.toInt(), language, 0) } ?: "--"}%", "${w2.humidityPercent?.let { LocalizedStrings.formatNumber(it.toInt(), language, 0) } ?: "--"}%")
            ComparisonRow(strings.windSpeed, "${w1.windSpeedKmh?.let { LocalizedStrings.formatNumber(it, language, 1) } ?: "--"} ${strings.unitKmh}", "${w2.windSpeedKmh?.let { LocalizedStrings.formatNumber(it, language, 1) } ?: "--"} ${strings.unitKmh}")
            ComparisonRow(strings.pressure, "${w1.pressureHpa?.let { LocalizedStrings.formatNumber(it.toInt(), language, 0) } ?: "--"} ${strings.unitHpa}", "${w2.pressureHpa?.let { LocalizedStrings.formatNumber(it.toInt(), language, 0) } ?: "--"} ${strings.unitHpa}")
            ComparisonRow(strings.precipitation, "${LocalizedStrings.formatNumber(w1.precipitationMm ?: 0.0, language, 1)} ${strings.unitMm}", "${LocalizedStrings.formatNumber(w2.precipitationMm ?: 0.0, language, 1)} ${strings.unitMm}")
        }
    }
}

@Composable
fun ComparisonRow(metric: String, val1: String, val2: String) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(metric, fontSize = 13.sp, color = TextSecondary, modifier = Modifier.weight(1.2f))
        Text(val1, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary, modifier = Modifier.weight(1f))
        Text(val2, fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = TextPrimary, modifier = Modifier.weight(1f))
    }
}
