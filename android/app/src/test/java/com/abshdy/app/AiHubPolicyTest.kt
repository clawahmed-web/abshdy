package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class AiHubPolicyTest {
    @Test fun supportedConnectorsAndValidation() {
        for(kind in AssistantConnector.values()) {
            assertEquals(kind,AiHubPolicy.registration("Jarvis",kind.name,"Laptop")?.connector)
        }
        assertNull(AiHubPolicy.registration(" ","MCP",""))
        assertNull(AiHubPolicy.registration("Jarvis","UNKNOWN",""))
    }
    @Test fun removesControlsAndBoundsFields() {
        val entry=AiHubPolicy.registration("  Jar\u202Evis\n ","LOCAL_API","a".repeat(300))!!
        assertEquals("Jarvis",entry.name)
        assertEquals(120,entry.note.length)
        assertEquals(48,AiHubPolicy.registration("a".repeat(90),"MCP","")!!.name.length)
    }
    @Test fun rejectsDuplicatesAndFullRoster() {
        val entry=AiHubPolicy.registration("Jarvis","MCP","")!!
        assertTrue(AiHubPolicy.canAdd(emptyList(),entry))
        assertFalse(AiHubPolicy.canAdd(listOf(entry),AiHubPolicy.registration("JARVIS","CUSTOM","")!!))
        val full=(1..AiHubPolicy.MAX_ASSISTANTS).map { AiHubPolicy.registration("Assistant $it","LOCAL_API","")!! }
        assertFalse(AiHubPolicy.canAdd(full,entry))
    }
}
