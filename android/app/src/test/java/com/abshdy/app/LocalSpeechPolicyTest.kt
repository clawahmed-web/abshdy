package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalSpeechPolicyTest {
    @Test fun offlineVoiceEligibilityFailsClosedForWrongLanguageNetworkAndUninstalledVoices() {
        assertTrue(LocalSpeechPolicy.isInstalledOfflineVoice("ar", "ar", false, emptySet()))
        assertTrue(LocalSpeechPolicy.isInstalledOfflineVoice("en", "EN", false, setOf("quality")))
        assertFalse(LocalSpeechPolicy.isInstalledOfflineVoice("ar", "en", false, emptySet()))
        assertFalse(LocalSpeechPolicy.isInstalledOfflineVoice("en", "en", true, emptySet()))
        assertFalse(LocalSpeechPolicy.isInstalledOfflineVoice("ar", "ar", false, setOf("notInstalled")))
        assertFalse(LocalSpeechPolicy.isInstalledOfflineVoice("ar", "ar", false, setOf("NOTINSTALLED")))
        assertFalse(LocalSpeechPolicy.isInstalledOfflineVoice("", "ar", false, emptySet()))
    }

    @Test fun arabicAndEnglish() {
        assertEquals("ar", LocalSpeechPolicy.languageFor("مرحبا Abshdy"))
        assertEquals("en", LocalSpeechPolicy.languageFor("Hello Abshdy"))
        assertEquals("en",LocalSpeechPolicy.languageFor("Hello، ١٢٣"))
        assertEquals("ar",LocalSpeechPolicy.languageFor("أهلا"))
    }

    @Test fun mixedScriptTtsUsesTheDominantSupportedScript() {
        assertEquals("ar", LocalSpeechPolicy.languageFor("أهلاً بك يا Abshdy"))
        assertEquals("en", LocalSpeechPolicy.languageFor("Hello Abshdy، أهلاً"))
        assertEquals("en", LocalSpeechPolicy.languageFor("Hello, this is a longer English response with أهلاً"))
        assertEquals("ar", LocalSpeechPolicy.languageFor("أهلاً بكم في Abshdy"))
    }

    @Test fun arabicPunctuationAndDigitsDoNotBiasLanguageSelection() {
        assertEquals("en", LocalSpeechPolicy.languageFor("Hello، ١٢٣"))
        assertEquals("en", LocalSpeechPolicy.languageFor("English text؟ ٤٥٦"))
        assertEquals("ar", LocalSpeechPolicy.languageFor("مرحبا، ١٢٣"))
    }

    @Test fun arabicExtendedBLettersAreRecognized() {
        assertEquals("ar", LocalSpeechPolicy.languageFor("\u0870\u0870"))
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
    @Test fun actionableRecognitionErrors(){
        assertTrue(LocalSpeechPolicy.recognitionError(9).contains("permission"))
        assertTrue(LocalSpeechPolicy.recognitionError(13).contains("not installed"))
        assertTrue(LocalSpeechPolicy.recognitionError(8).contains("busy"))
        assertTrue(LocalSpeechPolicy.recognitionError(99).contains("99"))
    }
    @Test fun emptyText() {
        assertTrue(LocalSpeechPolicy.chunks(" ", 4).isEmpty())
    }
}
