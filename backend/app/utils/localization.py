"""Multilingual city & region display localization helpers for English, Hindi, and Marathi."""

from typing import Dict, Optional

CITY_TRANSLATIONS: Dict[str, Dict[str, str]] = {
    "pune": {"en": "Pune", "hi": "पुणे", "mr": "पुणे"},
    "mumbai": {"en": "Mumbai", "hi": "मुंबई", "mr": "मुंबई"},
    "delhi": {"en": "Delhi", "hi": "दिल्ली", "mr": "दिल्ली"},
    "new delhi": {"en": "New Delhi", "hi": "नई दिल्ली", "mr": "नवी दिल्ली"},
    "bengaluru": {"en": "Bengaluru", "hi": "बेंगलुरु", "mr": "बेंगळुरू"},
    "bangalore": {"en": "Bengaluru", "hi": "बेंगलुरु", "mr": "बेंगळुरू"},
    "nagpur": {"en": "Nagpur", "hi": "नागपुर", "mr": "नागपूर"},
    "nashik": {"en": "Nashik", "hi": "नासिक", "mr": "नाशिक"},
    "chhatrapati sambhajinagar": {"en": "Chhatrapati Sambhajinagar", "hi": "छत्रपति संभाजीनगर", "mr": "छत्रपती संभाजीनगर"},
    "kolhapur": {"en": "Kolhapur", "hi": "कोल्हापुर", "mr": "कोल्हापूर"},
    "solapur": {"en": "Solapur", "hi": "सोलापुर", "mr": "सोलापूर"},
    "amravati": {"en": "Amravati", "hi": "अमरावती", "mr": "अमरावती"},
    "hyderabad": {"en": "Hyderabad", "hi": "हैदराबाद", "mr": "हैदराबाद"},
    "chennai": {"en": "Chennai", "hi": "चेन्नई", "mr": "चेन्नई"},
    "kolkata": {"en": "Kolkata", "hi": "कोलकाता", "mr": "कोलकाता"},
    "ahmedabad": {"en": "Ahmedabad", "hi": "अहमदाबाद", "mr": "अहमदाबाद"},
    "jaipur": {"en": "Jaipur", "hi": "जयपुर", "mr": "जयपूर"},
    "lucknow": {"en": "Lucknow", "hi": "लखनऊ", "mr": "लखनौ"},
    "shimla": {"en": "Shimla", "hi": "शिमला", "mr": "शिमला"},
}


def localize_city_name(name: Optional[str], language: str = "en") -> Optional[str]:
    """Return localized display name for common Indian cities when available."""
    if not name:
        return name
    entry = CITY_TRANSLATIONS.get(name.strip().lower())
    if not entry:
        return name
    return entry.get(language, entry["en"])
