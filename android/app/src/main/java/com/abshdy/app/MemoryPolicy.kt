package com.abshdy.app

internal object MemoryPolicy {
    const val MAX_ITEMS = 20
    const val MAX_ITEM_CHARS = 240
    const val MAX_TOTAL_CHARS = 2400
    fun normalize(value: String): String = value.trim().replace(Regex("\\s+"), " ")
    fun add(existing: List<String>, candidate: String): List<String> {
        val clean = normalize(candidate)
        require(clean.isNotEmpty()) { "Memory cannot be blank" }
        require(clean.length <= MAX_ITEM_CHARS) { "Memory is too long" }
        val current = existing.map(::normalize).filter(String::isNotEmpty).takeLast(MAX_ITEMS)
        require(current.none { it.equals(clean, ignoreCase = true) }) { "Memory already exists" }
        require(current.size < MAX_ITEMS) { "Memory item limit reached" }
        require(current.sumOf(String::length) + clean.length <= MAX_TOTAL_CHARS) { "Memory limit reached" }
        return (current + clean).takeLast(MAX_ITEMS)
    }
    fun context(items: List<String>): String = items.map(::normalize).filter(String::isNotEmpty)
        .takeLast(MAX_ITEMS).joinToString("\n").take(MAX_TOTAL_CHARS)
}
