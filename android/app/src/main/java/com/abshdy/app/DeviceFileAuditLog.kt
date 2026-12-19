package com.abshdy.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Minimal local audit trail. It stores only operation, coarse outcome and time.
 * Never pass a URI, provider authority, file name, path, MIME value or file bytes.
 */
internal class DeviceFileAuditLog(context: Context) {
    private val preferences = context.getSharedPreferences("device_file_audit", Context.MODE_PRIVATE)

    @Synchronized
    fun record(operation: String, outcome: String) {
        val safeOperation = when (operation) {
            "READ", "WRITE", "DELETE" -> operation
            else -> "OTHER"
        }
        val safeOutcome = when (outcome) {
            "SUCCESS", "PERMISSION_DENIED", "INVALID_SELECTION", "SIZE_LIMIT",
            "CONFIRMATION_REQUIRED", "PROVIDER_UNSUPPORTED", "PROVIDER_IO",
            "PROVIDER_REJECTED", "PROVIDER_ERROR" -> outcome
            else -> "PROVIDER_ERROR"
        }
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

    private companion object {
        const val KEY_ENTRIES = "entries"
    }
}
