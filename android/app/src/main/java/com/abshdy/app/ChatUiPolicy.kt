package com.abshdy.app

internal enum class ChatTheme(val background: Int,val surface: Int,val foreground: Int,val muted: Int,val user: Int) {
    MIDNIGHT(0x0C111C,0x182435,0xEEF2F6,0xB1C1D3,0x25434B),
    GRAPHITE(0x151515,0x26282B,0xF5F5F5,0xC5C5C5,0x363E48),
    DAYLIGHT(0xF0F4F9,0xFFFFFF,0x172538,0x4C5C70,0xD6E9EE)
}
internal data class ChatUiProfile(val theme: ChatTheme,val fontSp: Int)
internal object ChatUiPolicy {
    fun profile(theme: String?,font: Int): ChatUiProfile =
        ChatUiProfile(ChatTheme.values().firstOrNull { it.name==theme } ?: ChatTheme.MIDNIGHT,
            if(font in listOf(14,16,19))font else 16)
    fun bubbleWidthDp(screenDp: Int): Int =
        (screenDp.toLong()*82/100).coerceIn(96L,560L).toInt()
    fun color(rgb: Int) = rgb or (0xFF shl 24)
    fun accentText(theme: ChatTheme, accent: AvatarAccent): Int =
        color(if(theme==ChatTheme.DAYLIGHT) 0x254558 else accent.rgb)
}
