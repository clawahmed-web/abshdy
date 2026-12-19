package com.abshdy.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Minimal local audit trail. It stores only operation, coarse outcome and time.
 * Never pass a URI, provider authority, file name, path, MIME value or file bytes.
 */
internal data class DeviceFileAuditEntry(
    val timestampMillis: Long,
    val operation: String,
    val outcome: String
)

internal class DeviceFileAuditLog(context: Context) {
    private val preferences = context.getSharedPreferences("device_file_audit", Context.MODE_PRIVATE)

    @Synchronized
    fun record(operation: String, outcome: String) {
        val safeOperation = safeOperation(operation)
        val safeOutcome = safeOutcome(outcome)
        val entries = runCatching {
            JSONArray(preferences.getString(KEY_ENTRIES, "[]") ?: "[]")
        }.getOrElse { JSONArray() }

        entries.put(JSONObject().apply {
            put("at", System.currentTimeMillis())
            put("operation", safeOperation)
            put("outcome", safeOutcome)
        })

        val bounded = JSONArray()
        val start = (entries.length() - DeviceFileAuditPolicy.MAX_ENTRIES).coerceAtLeast(0)
        for (index in start until entries.length()) {
            val entry = entries.optJSONObject(index) ?: continue
            val oldOperation = when (entry.optString("operation")) {
                "READ", "WRITE", "DELETE" -> entry.optString("operation")
                else -> "OTHER"
            }
            val oldOutcome = when (entry.optString("outcome")) {
                "SUCCESS", "PERMISSION_DENIED", "INVALID_SELECTION", "SIZE_LIMIT",
                "CONFIRMATION_REQUIRED", "PROVIDER_UNSUPPORTED", "PROVIDER_IO",
                "PROVIDER_REJECTED", "PROVIDER_ERROR" -> entry.optString("outcome")
                else -> "PROVIDER_ERROR"
            }
            bounded.put(JSONObject().apply {
                put("at", entry.optLong("at").coerceAtLeast(0L))
                put("operation", oldOperation)
                put("outcome", oldOutcome)
            })
        }
        preferences.edit().putString(KEY_ENTRIES, bounded.toString()).apply()
    }


    fun readEntries(): List<DeviceFileAuditEntry> = runCatching {
        val entries = JSONArray(preferences.getString(KEY_ENTRIES, "[]") ?: "[]")
        val result = mutableListOf<DeviceFileAuditEntry>()
        val start = (entries.length() - DeviceFileAuditPolicy.MAX_ENTRIES).coerceAtLeast(0)
        for (index in start until entries.length()) {
            val entry = entries.optJSONObject(index) ?: continue
            result += DeviceFileAuditEntry(
                timestampMillis = entry.optLong("at").coerceAtLeast(0L),
                operation = safeOperation(entry.optString("operation")),
                outcome = safeOutcome(entry.optString("outcome"))
            )
        }
        result
    }.getOrDefault(emptyList())

    private fun safeOperation(value: String): String = when (value) {
        "READ", "WRITE", "DELETE" -> value
        else -> "OTHER"
    }

    private fun safeOutcome(value: String): String = when (value) {
        "SUCCESS", "PERMISSION_DENIED", "INVALID_SELECTION", "SIZE_LIMIT",
        "CONFIRMATION_REQUIRED", "PROVIDER_UNSUPPORTED", "PROVIDER_IO",
        "PROVIDER_REJECTED", "PROVIDER_ERROR" -> value
        else -> "PROVIDER_ERROR"
    }

    private companion object {
        const val KEY_ENTRIES = "entries"
    }
}
