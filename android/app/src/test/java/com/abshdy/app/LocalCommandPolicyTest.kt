package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalCommandPolicyTest {
    @Test fun bilingualQueries() {
        assertEquals(LocalAction.TIME, LocalCommandPolicy.parse(" الساعة كام ")?.action)
        assertEquals(LocalAction.BATTERY, LocalCommandPolicy.parse("BATTERY")?.action)
        assertEquals(LocalAction.STORAGE, LocalCommandPolicy.parse("مساحة التخزين")?.action)
        assertEquals(LocalAction.DATE, LocalCommandPolicy.parse("date")?.action)
    }
    @Test fun settingsAllowlist() {
        assertEquals(LocalAction.WIFI, LocalCommandPolicy.parse("open wifi settings")?.action)
        assertEquals(LocalAction.BLUETOOTH, LocalCommandPolicy.parse("افتح إعدادات البلوتوث")?.action)
        assertEquals(LocalAction.DISPLAY, LocalCommandPolicy.parse("display settings")?.action)
        assertEquals(LocalAction.SOUND, LocalCommandPolicy.parse("sound settings")?.action)
        assertEquals(LocalAction.SETTINGS, LocalCommandPolicy.parse("open settings")?.action)
    }
    @Test fun volumeRangeAndConfirmation() {
        for (input in listOf("volume 50%", "صوت الوسائط ٥٠٪", "الصوت ۵۰")) {
            val command = LocalCommandPolicy.parse(input)
            assertEquals(50, command?.percent)
            assertTrue(command!!.needsConfirmation)
        }
        assertEquals(0, LocalCommandPolicy.parse("volume 0")?.percent)
        assertEquals(100, LocalCommandPolicy.parse("volume 100")?.percent)
        assertFalse(LocalCommandPolicy.parse("battery")!!.needsConfirmation)
        for (input in listOf("volume 101", "volume -1", "volume 1000", "volume 1.5")) assertNull(LocalCommandPolicy.parse(input))
    }
    @Test fun rejectsUntrustedAndCompoundInput() {
        for (input in listOf("", "battery and volume 100", "volume 10\nvolume 100", "battery; settings", "open https://example.com", "adb shell", "delete files", "send message", "battery\u0000", "x".repeat(151))) {
            assertNull(input, LocalCommandPolicy.parse(input))
        }
    }
}
