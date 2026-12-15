package com.abshdy.app

import java.util.Locale

internal enum class LocalAction {
    TIME, DATE, BATTERY, STORAGE, SETTINGS, WIFI, BLUETOOTH, DISPLAY, SOUND, MEDIA_VOLUME
}

internal data class LocalCommand(val action: LocalAction, val percent: Int? = null) {
    val needsConfirmation: Boolean get() = action == LocalAction.MEDIA_VOLUME
}

/** Explicit input only. No model outputs, arbitrary intents, URLs, shell, or chained commands. */
internal object LocalCommandPolicy {
    private val aliases = mapOf(
        "time" to LocalAction.TIME, "what time is it" to LocalAction.TIME,
        "الوقت" to LocalAction.TIME, "الساعة كام" to LocalAction.TIME,
        "date" to LocalAction.DATE, "التاريخ" to LocalAction.DATE, "النهارده كام" to LocalAction.DATE,
        "battery" to LocalAction.BATTERY, "البطارية" to LocalAction.BATTERY, "شحن البطارية" to LocalAction.BATTERY,
        "storage" to LocalAction.STORAGE, "مساحة التخزين" to LocalAction.STORAGE,
        "settings" to LocalAction.SETTINGS, "open settings" to LocalAction.SETTINGS, "افتح الإعدادات" to LocalAction.SETTINGS, "افتح الاعدادات" to LocalAction.SETTINGS,
        "wifi settings" to LocalAction.WIFI, "open wifi settings" to LocalAction.WIFI, "افتح إعدادات الواي فاي" to LocalAction.WIFI,
        "bluetooth settings" to LocalAction.BLUETOOTH, "open bluetooth settings" to LocalAction.BLUETOOTH, "افتح إعدادات البلوتوث" to LocalAction.BLUETOOTH,
        "display settings" to LocalAction.DISPLAY, "افتح إعدادات الشاشة" to LocalAction.DISPLAY,
        "sound settings" to LocalAction.SOUND, "افتح إعدادات الصوت" to LocalAction.SOUND
    )
    private val volume = Regex("""(?:volume|media volume|صوت الوسائط|الصوت)\s+([0-9]{1,3})\s*%?""")
    fun parse(input: String): LocalCommand? {
        if (input.length > 150 || input.any { it == '\n' || it == '\r' || it.isISOControl() }) return null
        val normalized = input.trim().lowercase(Locale.ROOT)
            .map { c ->
                when (c) {
                    in '٠'..'٩' -> '0' + (c - '٠')
                    in '۰'..'۹' -> '0' + (c - '۰')
                    '٪' -> '%'
                    else -> c
                }
            }.joinToString("").replace(Regex("""\s+"""), " ")
        aliases[normalized]?.let { return LocalCommand(it) }
        val n = volume.matchEntire(normalized)?.groupValues?.get(1)?.toIntOrNull() ?: return null
        if (n !in 0..100) return null
        return LocalCommand(LocalAction.MEDIA_VOLUME, n)
    }
}
