package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class IntegrationSettingsPolicyTest {
    @Test fun searchesEncodeUserInputWithoutChangingHost() {
        assertEquals("https://www.google.com/search?q=Excel+%26+AI",IntegrationSettingsPolicy.searchUrl(" Excel & AI "))
        assertNull(IntegrationSettingsPolicy.searchUrl(""))
        assertNull(IntegrationSettingsPolicy.searchUrl("x\ny"))
        assertNull(IntegrationSettingsPolicy.searchUrl("x".repeat(501)))
        assertTrue(IntegrationSettingsPolicy.searchUrl("ابشدي")!!.startsWith("https://www.google.com/search?q="))
    }
    @Test fun dialerRejectsCodesAndNonNumbers() {
        assertEquals("+201234567890",IntegrationSettingsPolicy.dialNumber("+٢٠ ١٢٣٤٥٦٧٨٩٠"))
        assertEquals("12345",IntegrationSettingsPolicy.dialNumber("123-45"))
        for(value in listOf("*123#","123;456","tel:123","123\n456","12","1".repeat(16)))assertNull(IntegrationSettingsPolicy.dialNumber(value))
    }
    @Test fun copyHandoffRespectsBothSwitches() {
        assertTrue(IntegrationSettingsPolicy.allowsChatGptCopy(IntegrationSettings(),"question"))
        assertFalse(IntegrationSettingsPolicy.allowsChatGptCopy(IntegrationSettings(sharing=false),"question"))
        assertFalse(IntegrationSettingsPolicy.allowsChatGptCopy(IntegrationSettings(appLaunch=false),"question"))
        assertFalse(IntegrationSettingsPolicy.allowsChatGptCopy(IntegrationSettings()," "))
    }
}
