package com.abshdy.app

internal object LocalImageLimits {
    const val MAX_BYTES = 8 * 1024 * 1024
    private val supported = setOf("image/jpeg","image/png","image/webp")
    fun acceptsMime(mime: String?) = mime in supported
    fun acceptsDimensions(width: Int, height: Int) =
        width in 1..4096 && height in 1..4096 && width.toLong()*height<=12_000_000L
    fun acceptsBytes(size: Int) = size in 1..MAX_BYTES
}
