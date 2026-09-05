import re

CRITICAL_KEYWORDS = {
    "amblas": 0.95,
    "longsor": 0.95,
    "jebol": 0.90,
    "runtuh": 0.90,
    "putus": 0.85,
    "kebakaran": 0.95,
    "meledak": 0.95,
    "korban": 0.90,
    "tenggelam": 0.90,
    "parah": 0.70,
    "bahaya": 0.75,
    "darurat": 0.85,
    "kecelakaan": 0.85,
    "roboh": 0.80,
    "tersengat": 0.90,
    "listrik": 0.75,
}

INFRASTRUCTURE_KEYWORDS = {
    "jalan": 0.40,
    "lubang": 0.60,
    "aspal": 0.40,
    "banjir": 0.65,
    "genangan": 0.50,
    "lampu": 0.45,
    "padam": 0.50,
    "gelap": 0.50,
    "sampah": 0.45,
    "menumpuk": 0.50,
    "bau": 0.40,
    "saluran": 0.45,
    "drainase": 0.50,
    "got": 0.45,
    "trotoar": 0.40,
    "pipa": 0.50,
    "bocor": 0.50,
}

def classify_report(title: str, description: str, confirmation_count: int = 0, category_name: str = "Umum"):
    """
    Evaluates citizen report content for urgency severity, credibility, and spam risk.
    """
    text = f"{title} {description}".lower()
    clean_text = re.sub(r'[^\w\s]', ' ', text)
    words = clean_text.split()

    # 1. Spam & Quality Checks
    is_spam = False
    spam_reasons = []

    if len(words) < 2 and len(description.strip()) < 8:
        is_spam = True
        spam_reasons.append("Deskripsi terlalu singkat untuk laporan fasilitas publik.")

    # Check excessive character repetition (e.g. "asdfghjkl", "aaaaaa")
    if re.search(r'(.)\1{4,}', text):
        is_spam = True
        spam_reasons.append("Pola karakter repetitif mencurigakan.")

    # 2. Keyword Matching & Scoring
    detected_critical = []
    max_critical_weight = 0.0

    for word in words:
        if word in CRITICAL_KEYWORDS:
            weight = CRITICAL_KEYWORDS[word]
            detected_critical.append(word)
            if weight > max_critical_weight:
                max_critical_weight = weight

    detected_infra = [w for w in words if w in INFRASTRUCTURE_KEYWORDS]

    # Base credibility score
    word_count_factor = min(1.0, len(words) / 12.0)
    infra_factor = 0.3 if len(detected_infra) > 0 else 0.0
    confirmation_factor = min(0.3, confirmation_count * 0.05)
    
    credibility = round(0.40 * word_count_factor + infra_factor + confirmation_factor + (0.3 if not is_spam else 0.0), 2)
    credibility = max(0.1, min(0.99, credibility))

    # Urgency Level Assessment
    if max_critical_weight >= 0.85 or (max_critical_weight >= 0.70 and confirmation_count >= 5):
        urgency = "Darurat"
        recommended_action = "Peringatan Merah: Kirim notifikasi prioritas instan ke Command Center & Unit Reaksi Cepat."
        priority_color = "#ef4444"
    elif max_critical_weight >= 0.60 or confirmation_count >= 3:
        urgency = "Tinggi"
        recommended_action = "Prioritas Tinggi: Verifikasi dalam antrean teratas oleh Admin dalam 6 jam."
        priority_color = "#f97316"
    elif len(detected_infra) >= 2 or confirmation_count >= 1:
        urgency = "Sedang"
        recommended_action = "Prioritas Standar: Penugasan terjadwal sesuai jadwal wilayah kerja dinas."
        priority_color = "#f59e0b"
    else:
        urgency = "Rendah"
        recommended_action = "Pantauan Rutin: Tunggu konfirmasi tambahan warga sekitar sebelum dispatch."
        priority_color = "#10b981"

    return {
        "title": title,
        "is_potential_spam": is_spam,
        "spam_reasons": spam_reasons,
        "credibility_score": credibility,
        "urgency_level": urgency,
        "priority_color": priority_color,
        "detected_critical_keywords": list(set(detected_critical)),
        "detected_infra_keywords": list(set(detected_infra)),
        "recommended_action": recommended_action
    }
