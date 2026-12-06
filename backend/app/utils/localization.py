"""Multilingual city, date, time (AM/PM), and digit localization helpers for en/hi/mr."""

from datetime import datetime
import re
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


_REVERSE_CITY_MAP: Dict[str, str] = {}
for _en_key, _variants in CITY_TRANSLATIONS.items():
    _canonical = _variants["en"]
    for _val in _variants.values():
        _REVERSE_CITY_MAP[_val.strip().lower()] = _canonical


def canonical_city_name(name: Optional[str]) -> str:
    """Resolve localized (Hindi/Marathi) city name back to canonical ASCII name for geocoding."""
    if not name:
        return ""
    cleaned = name.strip()
    return _REVERSE_CITY_MAP.get(cleaned.lower(), cleaned)


_DEVANAGARI_TRANS = str.maketrans("0123456789", "०१२३४५६७८९")
_MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
_MONTHS_HI = ["जन", "फ़र", "मार्च", "अप्रैल", "मई", "जून", "जुल", "अग", "सित", "अक्तू", "नव", "दिस"]
_MONTHS_MR = ["जाने", "फेब्रु", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑग", "सप्टें", "ऑक्टो", "नोव्हें", "डिसें"]
_WEEKDAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
_WEEKDAYS_HI = ["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"]
_WEEKDAYS_MR = ["सोम", "मंगळ", "बुध", "गुरु", "शुक्र", "शनि", "रवि"]


def localize_digits_text(text: str, language: str = "en") -> str:
    """Convert ASCII digits (0-9) and AM/PM markers for hi/mr while keeping URLs intact."""
    if not text or language not in ("hi", "mr"):
        return text

    am_label = "पूर्वाह्न" if language == "hi" else "म.पू."
    pm_label = "अपराह्न" if language == "hi" else "म.उ."

    parts = re.split(r"(https?://\S+)", text)
    out = []
    for part in parts:
        if part.startswith(("http://", "https://")):
            out.append(part)
        else:
            updated = re.sub(r"\bAM\b", am_label, part, flags=re.IGNORECASE)
            updated = re.sub(r"\bPM\b", pm_label, updated, flags=re.IGNORECASE)
            out.append(updated.translate(_DEVANAGARI_TRANS))
    return "".join(out)


def _parse_datetime(raw: Optional[str]) -> Optional[datetime]:
    if not raw:
        return None
    s = raw.strip()
    if not s:
        return None
    if re.fullmatch(r"\d{1,2}:\d{2}(:\d{2})?", s):
        fmt = "%H:%M:%S" if s.count(":") == 2 else "%H:%M"
        try:
            return datetime.strptime(s, fmt)
        except ValueError:
            return None
    normalized = s.replace("Z", "+00:00")
    for candidate in (normalized, normalized[:19], normalized[:16], normalized[:10]):
        try:
            return datetime.fromisoformat(candidate)
        except ValueError:
            continue
    return None


def format_localized_time_str(raw: Optional[str], language: str = "en") -> str:
    """Format an ISO timestamp or HH:MM clock into localized 12-hour AM/PM clock."""
    if not raw:
        return "--:--"
    dt = _parse_datetime(raw)
    if not dt:
        return localize_digits_text(str(raw), language)
    clock = dt.strftime("%I:%M %p")
    return localize_digits_text(clock, language)


def format_localized_date_str(raw: Optional[str], language: str = "en") -> str:
    """Format a YYYY-MM-DD or ISO date string into localized weekday, day, month."""
    if not raw:
        return ""
    dt = _parse_datetime(raw)
    if not dt:
        return localize_digits_text(str(raw), language)
    lang = language if language in ("en", "hi", "mr") else "en"
    wd = dt.weekday()
    m_idx = dt.month - 1
    if lang == "hi":
        return localize_digits_text(f"{_WEEKDAYS_HI[wd]}, {dt.day} {_MONTHS_HI[m_idx]}", lang)
    if lang == "mr":
        return localize_digits_text(f"{_WEEKDAYS_MR[wd]}, {dt.day} {_MONTHS_MR[m_idx]}", lang)
    return f"{_WEEKDAYS_EN[wd]}, {dt.day} {_MONTHS_EN[m_idx]}"
