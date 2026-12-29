package com.abshdy.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LocalContextTest {
    @Test fun ignoresFailedAndPendingTurns() {
        val history = listOf("user" to "failed", "user" to "hello", "assistant" to "hi", "user" to "pending")
        assertEquals(listOf("user" to "hello", "assistant" to "hi"), LocalContext.recent(history))
    }
    @Test fun retainsNewestCompletePairsWithinBudget() {
        val history = (1..5).flatMap { listOf("user" to "q$it", "assistant" to "a$it") }
        assertEquals(history.takeLast(4), LocalContext.recent(history, maxPairs=2))
        assertEquals(history.takeLast(2), LocalContext.recent(history, maxChars=5))
    }
    @Test fun skipsOversizedRecentPairAndKeepsOlderPairWithinBudget() {
        val history = listOf(
            "user" to "older",
            "assistant" to "ok",
            "user" to "this newest pair is too large",
            "assistant" to "also too large"
        )
        assertEquals(listOf("user" to "older", "assistant" to "ok"), LocalContext.recent(history, maxChars=7))
    }
    @Test fun noPartialTurnWhenOverBudget() {
        assertTrue(LocalContext.recent(listOf("assistant" to "orphan", "user" to "long", "assistant" to "answer"), maxChars=4).isEmpty())
    }
    @Test fun defaultWindowKeepsFourNewestCompletePairs() {
        val history = (1..6).flatMap { listOf("user" to "سؤال$it", "assistant" to "إجابة$it") }
        assertEquals(history.takeLast(8), LocalContext.recent(history))
    }
    @Test fun preservesArabicAndEnglishVerbatim() {
        val history = listOf("user" to "أنا اسمي أحمد", "assistant" to "Nice to meet you")
        assertEquals(history, LocalContext.recent(history))
    }
}
