package com.abshdy.app

internal object LocalSpeechPolicy {
    /** One fail-closed predicate shared by setup reporting and actual TTS selection. */
    fun isInstalledOfflineVoice(
        requestedLanguage: String,
        voiceLanguage: String,
        requiresNetwork: Boolean,
        features: Set<String>
    ): Boolean =
        requestedLanguage.isNotBlank() &&
            voiceLanguage.equals(requestedLanguage, ignoreCase = true) &&
            !requiresNetwork &&
            features.none { it.equals("notInstalled", ignoreCase = true) }

    /**
     * Pick the dominant supported script for one TTS utterance.
     * Arabic wins when it contributes at least one third of supported letters.
     *
     * Arabic block membership is checked before Character.isLetter because the
     * JDK bundled with some Android/CI toolchains may predate Arabic Extended-B.
     */
    fun languageFor(text: String): String {
        var arabicLetters = 0
        var latinLetters = 0
        text.forEach { character ->
            when {
                isArabicLetter(character) -> arabicLetters++
                character in 'A'..'Z' || character in 'a'..'z' -> latinLetters++
            }
        }
        return if (arabicLetters > 0 && arabicLetters * 2 >= latinLetters) "ar" else "en"
    }

    private fun isArabicLetter(character: Char): Boolean {
        val inArabicBlock =
            character in '\u0600'..'\u06FF' ||
                character in '\u0750'..'\u077F' ||
                character in '\u0870'..'\u089F' ||
                character in '\u08A0'..'\u08FF'
        if (!inArabicBlock) return false

        // Older Android/CI JDKs may not know Extended-B assignments yet.
        // Limit the compatibility fallback to the assigned letter range.
        if (character in '\u0870'..'\u088E') return true
        return Character.isLetter(character)
    }

    fun recognitionError(code:Int):String = when(code){
        6,7 -> "لم يتم سماع كلام واضح. حاول مجددًا / No clear speech detected"
        8 -> "محرك التعرف مشغول. حاول مجددًا / Recognizer busy"
        9 -> "صلاحية الميكروفون غير متاحة / Microphone permission unavailable"
        12,13 -> "لغة التعرف غير مدعومة أو غير مثبتة محليًا. راجع إعدادات اللغة / Offline recognition language unsupported or not installed"
        1,2 -> "خدمة التعرف المحلية غير متاحة دون اتصال على هذا الجهاز / On-device speech recognition service unavailable"
        else -> "تعذر التعرف المحلي / Local recognition failed ($code)"
    }

    /** Preserve all text; avoid splitting surrogate pairs. */
    fun chunks(text: String, limit: Int): List<String> {
        require(limit >= 2)
        if (text.isBlank()) return emptyList()
        val result = mutableListOf<String>()
        var start = 0
        while (start < text.length) {
            var end = minOf(text.length, start + limit)
            if (end < text.length && Character.isHighSurrogate(text[end - 1]) &&
                Character.isLowSurrogate(text[end])) end--
            if (end < text.length) {
                val space = text.lastIndexOf(' ', end - 1)
                if (space >= start + limit / 2) end = space + 1
            }
            result.add(text.substring(start, end))
            start = end
        }
        return result
    }
}
