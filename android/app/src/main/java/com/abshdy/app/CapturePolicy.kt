package com.abshdy.app

import java.util.UUID

internal object CapturePolicy {
    fun sample(width: Int, height: Int): Int {
        require(width > 0 && height > 0)
        var n = 1
        while (!LocalImageLimits.acceptsDimensions(((width.toLong()+n-1)/n).toInt(), ((height.toLong()+n-1)/n).toInt())) n *= 2
        return n
    }
}

internal data class ScreenResult(val bytes: ByteArray?, val message: String)

internal class ScreenSlot(private val clock: () -> Long) {
    private var token: String? = null
    private var deadline = 0L
    private var result: ScreenResult? = null
    @Synchronized fun begin(): String {
        token = UUID.randomUUID().toString(); deadline = clock()+120_000; result = null
        return token!!
    }
    @Synchronized fun active(id: String) = token == id && clock() < deadline && result == null
    @Synchronized fun complete(id: String, value: ScreenResult): Boolean {
        if (!active(id)) return false
        result = value; return true
    }
    @Synchronized fun take(id: String): ScreenResult? {
        if (token != id) return null
        if (clock() >= deadline) { clear(id); return ScreenResult(null, "Capture expired / انتهت صلاحية الالتقاط") }
        val value = result ?: return null
        clear(id); return value
    }
    @Synchronized fun expire(id: String) {
        if (token == id && clock() >= deadline) result = null
    }
    @Synchronized fun clear(id: String) {
        if (token == id) { token = null; result = null; deadline = 0 }
    }
}
