package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class AvatarMotionPolicyTest {
    @Test fun defaultsAndPersistedSelections() {
        assertEquals(AvatarLayout(AvatarSize.NORMAL,AvatarPlacement.LEFT,AvatarTempo.NORMAL,true),
            AvatarMotionPolicy.layout("bad",null,null,true))
        val chosen=AvatarMotionPolicy.layout("LARGE","RIGHT","LIVELY",false)
        assertEquals(AvatarSize.LARGE,chosen.size)
        assertEquals(AvatarPlacement.RIGHT,chosen.placement)
        assertEquals(AvatarTempo.LIVELY,chosen.tempo)
        assertFalse(chosen.touch)
    }
    @Test fun boundedLayoutAndGaze() {
        val layout=AvatarMotionPolicy.layout("LARGE","CENTER",null,true)
        assertEquals(92,AvatarMotionPolicy.sizeDp(layout,600,800))
        assertEquals(68,AvatarMotionPolicy.sizeDp(layout,400,800))
        assertEquals(52,AvatarMotionPolicy.sizeDp(layout,320,800))
        assertEquals(AvatarPlacement.LEFT,AvatarMotionPolicy.placement(layout,360))
        assertEquals(AvatarPlacement.CENTER,AvatarMotionPolicy.placement(layout,700))
        assertEquals(1f,AvatarMotionPolicy.gaze(4f),0f)
        assertEquals(-1f,AvatarMotionPolicy.gaze(-4f),0f)
        assertEquals(0f,AvatarMotionPolicy.gaze(Float.NaN),0f)
    }
    @Test fun reducedMotionStillHasSemanticExpressions() {
        val speak=AvatarMotionPolicy.pose(AvatarState.SPEAKING,1200,AvatarTempo.LIVELY,false,false)
        assertEquals(0f,speak.lift,0f)
        assertEquals(0f,speak.tilt,0f)
        assertTrue(speak.mouth>0f)
        val listen=AvatarMotionPolicy.pose(AvatarState.LISTENING,1200,AvatarTempo.NORMAL,false,false)
        val think=AvatarMotionPolicy.pose(AvatarState.THINKING,1200,AvatarTempo.NORMAL,false,false)
        assertTrue(listen.eyeHeight>think.eyeHeight)
    }
    @Test fun motionAndReactionAreBounded() {
        for(state in AvatarState.values()) for(time in 0L..12000L step 47L) {
            val p=AvatarMotionPolicy.pose(state,time,AvatarTempo.LIVELY,true,true)
            assertTrue(p.eyeHeight in 0.8f..6.5f)
            assertTrue(p.lift in -4f..2f)
            assertTrue(p.tilt in -3f..3f)
            assertTrue(p.mouth in 0f..11f)
            assertTrue(p.reaction)
        }
    }
}
