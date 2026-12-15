package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class DashboardPolicyTest {
    @Test fun modelReadinessNeverClaimsUnverifiedInference() {
        assertEquals(ModelReadiness.MISSING,DashboardPolicy.readiness(false,true))
        assertEquals(ModelReadiness.TEXT_ONLY,DashboardPolicy.readiness(true,true))
        assertEquals(ModelReadiness.UNVERIFIED,DashboardPolicy.readiness(true,false))
    }
    @Test fun visionGate() {
        assertTrue(DashboardPolicy.canOfferVision(true,false,false))
        assertFalse(DashboardPolicy.canOfferVision(false,false,false))
        assertFalse(DashboardPolicy.canOfferVision(true,true,false))
        assertFalse(DashboardPolicy.canOfferVision(true,false,true))
    }
    @Test fun backReturnsHomeAndExitsOnlyFromHome() {
        for(page in AssistantPage.values()) {
            assertEquals(if(page==AssistantPage.HOME)null else AssistantPage.HOME,DashboardPolicy.back(page))
        }
    }
    @Test fun keyboardAndSmallHeightCompactOnlyChat() {
        assertTrue(DashboardPolicy.compact(AssistantPage.CHAT,true,700))
        assertTrue(DashboardPolicy.compact(AssistantPage.CHAT,false,350))
        assertFalse(DashboardPolicy.compact(AssistantPage.CHAT,false,700))
        assertFalse(DashboardPolicy.compact(AssistantPage.SETTINGS,true,350))
    }
}
