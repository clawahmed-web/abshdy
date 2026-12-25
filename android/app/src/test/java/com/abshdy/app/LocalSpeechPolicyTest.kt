package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalSpeechPolicyTest {
    @Test fun arabicAndEnglish() {
        assertEquals("ar", LocalSpeechPolicy.languageFor("مرحبا Abshdy"))
        assertEquals("en", LocalSpeechPolicy.languageFor("Hello Abshdy"))
    }
    @Test fun chunksPreserveContentAndLimit() {
        val text = "أهلا بكم في أبشدي " + "example ".repeat(20)
        val parts = LocalSpeechPolicy.chunks(text, 12)
        assertEquals(text, parts.joinToString(""))
        assertTrue(parts.all { it.length in 1..12 })
    }
    @Test fun noBrokenSurrogates() {
        val text = "abc😀def😀ghi"
        val parts = LocalSpeechPolicy.chunks(text, 4)
        assertEquals(text, parts.joinToString(""))
        assertTrue(parts.none { Character.isHighSurrogate(it.last()) || Character.isLowSurrogate(it.first()) })
    }
    @Test fun emptyText() {
        assertTrue(LocalSpeechPolicy.chunks(" ", 4).isEmpty())
    }
}
