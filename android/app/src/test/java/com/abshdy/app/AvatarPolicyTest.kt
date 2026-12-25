package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class AvatarPolicyTest {
    @Test fun statesRespectActualBusyAndVoiceEvents() {
        assertEquals(AvatarState.IDLE,AvatarPolicy.state(false,false,AvatarState.IDLE))
        assertEquals(AvatarState.LISTENING,AvatarPolicy.state(false,false,AvatarState.LISTENING))
        assertEquals(AvatarState.SPEAKING,AvatarPolicy.state(false,false,AvatarState.SPEAKING))
        assertEquals(AvatarState.THINKING,AvatarPolicy.state(true,true,AvatarState.SPEAKING))
        assertEquals(AvatarState.WORKING,AvatarPolicy.state(true,false,AvatarState.LISTENING))
    }
    @Test fun profileDefaultsAndCustomizes() {
        val defaults=AvatarPolicy.profile("  ","unknown","unknown",true)
        assertEquals("Abshdy",defaults.name)
        assertEquals(AvatarStyle.ROBOT,defaults.style)
        assertEquals(AvatarAccent.TEAL,defaults.accent)
        val chosen=AvatarPolicy.profile("أبشدي", "FOX","VIOLET",false)
        assertEquals("أبشدي",chosen.name)
        assertEquals(AvatarStyle.FOX,chosen.style)
        assertEquals(AvatarAccent.VIOLET,chosen.accent)
        assertFalse(chosen.motion)
    }
    @Test fun boundedNameAndControlCharacters() {
        assertEquals("AB",AvatarPolicy.profile(" A\n\u202EB ",null,null,true).name)
        assertEquals(32,AvatarPolicy.profile("x".repeat(100),null,null,true).name.length)
        assertEquals("x".repeat(31),AvatarPolicy.profile("x".repeat(31)+"😀",null,null,true).name)
    }
    @Test fun staleUtterancesCannotChangeNewSession() {
        val tracker=UtteranceSession()
        val a=tracker.begin(2)
        assertTrue(tracker.accepts(a.first()))
        assertFalse(tracker.isLast(a.first()))
        assertTrue(tracker.isLast(a.last()))
        tracker.clear()
        assertFalse(tracker.accepts(a.last()))
        val b=tracker.begin(1)
        assertFalse(tracker.accepts(a.first()))
        assertTrue(tracker.isLast(b.first()))
    }
}
