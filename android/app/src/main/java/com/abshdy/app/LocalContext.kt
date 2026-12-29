package com.abshdy.app

/** Keep complete recent user/assistant pairs, never include a failed or pending turn. */
internal object LocalContext {
    fun recent(history: List<Pair<String, String>>, maxPairs: Int = 4, maxChars: Int = 3000): List<Pair<String, String>> {
        require(maxPairs >= 0 && maxChars >= 0)
        val pairs = mutableListOf<List<Pair<String, String>>>()
        var pending: Pair<String, String>? = null
        for (item in history) {
            when (item.first) {
                "user" -> pending = item.takeIf { it.second.isNotBlank() }
                "assistant" -> {
                    val user = pending
                    if (user != null && item.second.isNotBlank()) pairs.add(listOf(user, item))
                    pending = null
                }
                else -> pending = null
            }
        }
        var remaining = maxChars
        val selected = mutableListOf<List<Pair<String, String>>>()
        for (pair in pairs.asReversed().take(maxPairs)) {
            val length = pair.sumOf { it.second.length }
            if (length > remaining) continue
            selected.add(pair)
            remaining -= length
        }
        return selected.asReversed().flatten()
    }
}
