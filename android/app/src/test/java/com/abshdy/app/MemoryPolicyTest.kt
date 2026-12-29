package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class MemoryPolicyTest {
    @Test fun normalizesAndAddsExplicitEntries() {
        assertEquals(listOf("preferred language"), MemoryPolicy.add(emptyList(), " preferred   language "))
    }
    @Test fun rejectsBlankDuplicateAndOversizedEntries() {
        assertTrue(runCatching { MemoryPolicy.add(emptyList(), "  ") }.isFailure)
        assertTrue(runCatching { MemoryPolicy.add(listOf("Keep this"), "keep THIS") }.isFailure)
        assertTrue(runCatching { MemoryPolicy.add(emptyList(), "x".repeat(241)) }.isFailure)
    }
    @Test fun enforcesCountAndAggregateBudgets() {
        assertTrue(runCatching { MemoryPolicy.add((1..20).map { "item $it" }, "extra") }.isFailure)
        assertTrue(runCatching { MemoryPolicy.add(listOf("x".repeat(2398)), "abc") }.isFailure)
    }
    @Test fun contextContainsOnlySavedItemsAndIsBounded() {
        assertEquals("first\nsecond", MemoryPolicy.context(listOf("first", "second")))
        assertEquals("", MemoryPolicy.context(emptyList()))
    }
}
