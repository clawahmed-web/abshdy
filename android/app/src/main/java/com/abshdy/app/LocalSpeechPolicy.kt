package com.abshdy.app

internal object LocalSpeechPolicy {
    fun languageFor(text: String): String =
        if (text.any { it in '\u0600'..'\u06FF' || it in '\u0750'..'\u077F' || it in '\u08A0'..'\u08FF' }) "ar" else "en"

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
