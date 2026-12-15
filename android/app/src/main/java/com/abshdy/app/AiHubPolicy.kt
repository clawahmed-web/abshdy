package com.abshdy.app

import java.util.Locale

internal enum class AssistantConnector(val label: String) {
    LOCAL_API("Local API"), MCP("MCP"), CUSTOM("Custom adapter"), BLUETOOTH("Bluetooth")
}

internal data class AssistantRegistration(val name: String, val connector: AssistantConnector, val note: String)

internal object AiHubPolicy {
    const val MAX_ASSISTANTS = 20
    private fun safeText(value: String, limit: Int): String {
        val cleaned=value.filterNot { it.isISOControl() || Character.getType(it)==Character.FORMAT.toInt() }.trim()
        return cleaned.take(limit).let { if(it.lastOrNull()?.isHighSurrogate()==true) it.dropLast(1) else it }
    }
    fun registration(name: String, connector: String, note: String): AssistantRegistration? {
        val clean=safeText(name,48)
        if(clean.isBlank())return null
        val kind=AssistantConnector.values().firstOrNull { it.name==connector } ?: return null
        return AssistantRegistration(clean,kind,safeText(note,120))
    }
    fun canAdd(existing: List<AssistantRegistration>, next: AssistantRegistration): Boolean =
        existing.size<MAX_ASSISTANTS && existing.none { it.name.lowercase(Locale.ROOT)==next.name.lowercase(Locale.ROOT) }
    // Registration is not pairing or authorization; this build has no transport.
    const val CONNECTION_STATUS="غير متصل — تسجيل محلي فقط / Not connected — local registration only"
}
