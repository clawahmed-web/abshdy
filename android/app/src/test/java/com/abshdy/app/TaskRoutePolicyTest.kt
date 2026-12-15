package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class TaskRoutePolicyTest {
    @Test fun localDefaultDoesNotDependOnExternalAvailability() {
        val all=RouteCapabilities(true,true,true,true)
        assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.defaultRoute("search the internet",all))
        assertEquals(listOf(TaskRoute.LOCAL),TaskRoutePolicy.available("hello",RouteCapabilities(false,false,false,false)))
        assertEquals(listOf(TaskRoute.LOCAL,TaskRoute.WIKI,TaskRoute.PEER,TaskRoute.CHATGPT),TaskRoutePolicy.available("hello",all))
    }
    @Test fun providerGrantsAndInputBoundsAreIndependent() {
        val all=RouteCapabilities(true,true,true,true)
        assertFalse(TaskRoutePolicy.canRoute(TaskRoute.WIKI,"x".repeat(301),all))
        assertFalse(TaskRoutePolicy.canRoute(TaskRoute.PEER,"x".repeat(1201),all))
        assertFalse(TaskRoutePolicy.canRoute(TaskRoute.PEER,"hello",all.copy(peerReady=false)))
        assertFalse(TaskRoutePolicy.canRoute(TaskRoute.CHATGPT,"hello",all.copy(chatGptHandoff=false)))
        assertTrue(TaskRoutePolicy.available("hello",all.copy(directLookup=false)).contains(TaskRoute.PEER))
        assertTrue(TaskRoutePolicy.available("a\u0000b",all).isEmpty())
        assertTrue(TaskRoutePolicy.available(" ",all).isEmpty())
    }
    @Test fun fallbackPreservesTextWithoutSilentTruncation() {
        assertEquals("سؤال",TaskRoutePolicy.fallbackDraft(" سؤال "))
        assertNull(TaskRoutePolicy.fallbackDraft("x".repeat(1501)))
        assertNull(TaskRoutePolicy.fallbackDraft(""))
    }
}
