package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class AppActionPolicyTest {
    @Test fun requiresExplicitCapabilityAndExistingMasterSwitches(){
        for(action in AppAction.values()){
            assertFalse(AppActionPolicy.allowed(action,true,true,emptySet()))
            assertFalse(AppActionPolicy.allowed(action,false,true,setOf(action)))
            assertTrue(AppActionPolicy.allowed(action,true,true,setOf(action)))
        }
        assertFalse(AppActionPolicy.allowed(AppAction.SMS,true,false,setOf(AppAction.SMS)))
        assertTrue(AppActionPolicy.allowed(AppAction.MAP,true,false,setOf(AppAction.MAP)))
    }
    @Test fun validatesDraftInputs(){
        assertEquals("+201234567890",AppActionPolicy.draft(AppAction.SMS,"+٢٠١٢٣٤٥٦٧٨٩٠","Hello")?.target)
        assertNull(AppActionPolicy.draft(AppAction.SMS,"*123#","Hello"))
        assertNull(AppActionPolicy.draft(AppAction.EMAIL,"a@example.com?bcc=other@example.com","Hello"))
        assertNotNull(AppActionPolicy.draft(AppAction.EMAIL,"a@example.com","Hello\nWorld"))
        assertNull(AppActionPolicy.draft(AppAction.EMAIL,"a@example.com","x".repeat(1001)))
        assertNotNull(AppActionPolicy.draft(AppAction.CALENDAR,"Meeting",""))
        assertNull(AppActionPolicy.draft(AppAction.CALENDAR,"",""))
        assertNotNull(AppActionPolicy.draft(AppAction.MAP,"Cairo",""))
        assertNull(AppActionPolicy.draft(AppAction.MAP,"Cairo","unexpected"))
        assertNull(AppActionPolicy.draft(AppAction.MAP,"x\u202Ey",""))
    }
    @Test fun auditContainsOnlyActionOutcomeAndTime(){
        val next=AppActionPolicy.auditLine(AppAction.SMS,true,123)
        assertEquals("123|SMS|HANDED_OFF",next)
        assertEquals(next,AppActionPolicy.auditRows("private text",next))
        var rows=""
        repeat(40){rows=AppActionPolicy.auditRows(rows,AppActionPolicy.auditLine(AppAction.MAP,false,it.toLong()))}
        assertEquals(30,rows.lines().size)
        assertTrue(rows.startsWith("10|MAP|UNAVAILABLE"))
    }
}
