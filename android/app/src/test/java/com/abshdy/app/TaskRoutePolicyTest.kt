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
    @Test fun suggestionsDoNotGrantPermissionOrChangeDefault(){
        val all=RouteCapabilities(true,true,true,true)
        assertEquals(TaskRoute.WIKI,TaskRoutePolicy.suggestedRoute("Wikipedia: Cairo",all))
        assertEquals(TaskRoute.PEER,TaskRoutePolicy.suggestedRoute("المساعد المرتبط: سؤال",all))
        assertEquals(TaskRoute.CHATGPT,TaskRoutePolicy.suggestedRoute("ChatGPT: hello",all))
        assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.suggestedRoute("Wikipedia: Cairo",all.copy(directLookup=false)))
        assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.suggestedRoute("Explain ChatGPT",all))
        assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.defaultRoute("ChatGPT: hello",all))
        assertNull(TaskRoutePolicy.suggestedRoute(" ",all))
    }
    @Test fun naturalLanguageSuggestionsStayAdvisory(){
        val all=RouteCapabilities(true,true,true,true)
        val cases=mapOf("Search Wikipedia for Cairo" to TaskRoute.WIKI,
            "ابحث في ويكيبيديا عن القاهرة" to TaskRoute.WIKI,
            "Ask the paired assistant to summarize this" to TaskRoute.PEER,
            "اسأل المساعد المرتبط عن الطقس" to TaskRoute.PEER,
            "Ask ChatGPT about Kotlin" to TaskRoute.CHATGPT,
            "Ask my paired assistant about Kotlin" to TaskRoute.PEER,
            "Ask ChatGPT for an explanation" to TaskRoute.CHATGPT,
            "دور على ويكيبيديا عن مصر" to TaskRoute.WIKI,
            "اسأل شات جي بي تي عن البرمجة" to TaskRoute.CHATGPT)
        for((draft,route) in cases){
            assertEquals(route,TaskRoutePolicy.suggestedRoute(draft,all))
            assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.defaultRoute(draft,all))
            assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.suggestedRoute(draft,RouteCapabilities(true,false,false,false)))
        }
        for(draft in listOf("Do not search Wikipedia for Cairo","Explain how to ask ChatGPT about Kotlin","لا تبحث في ويكيبيديا عن القاهرة","Wikipedia:","Ask ChatGPT to"))
            assertEquals(TaskRoute.LOCAL,TaskRoutePolicy.suggestedRoute(draft,all))
    }
    @Test fun fallbackPreservesTextWithoutSilentTruncation() {
        assertEquals("سؤال",TaskRoutePolicy.fallbackDraft(" سؤال "))
        assertNull(TaskRoutePolicy.fallbackDraft("x".repeat(1501)))
        assertNull(TaskRoutePolicy.fallbackDraft(""))
    }
}
