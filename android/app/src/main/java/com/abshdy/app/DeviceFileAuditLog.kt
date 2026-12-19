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
        val entries = runCatching {
            JSONArray(preferences.getString(KEY_ENTRIES, "[]") ?: "[]")
        }.getOrElse { JSONArray() }

        entries.put(JSONObject().apply {
            put("at", System.currentTimeMillis())
            put("operation", operation)
            put("outcome", outcome)
        })

        val bounded = JSONArray()
        val start = (entries.length() - MAX_ENTRIES).coerceAtLeast(0)
        for (index in start until entries.length()) bounded.put(entries.getJSONObject(index))
        preferences.edit().putString(KEY_ENTRIES, bounded.toString()).apply()
    }

    private companion object {
        const val KEY_ENTRIES = "entries"
        const val MAX_ENTRIES = 40
    }
}
