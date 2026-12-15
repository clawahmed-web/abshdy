package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class CapturePolicyTest {
    @Test fun largeCameraBounds() {
        assertEquals(1,CapturePolicy.sample(1920,1080))
        for((w,h) in listOf(8000 to 6000,12000 to 8000,4096 to 4096)) {
            val n=CapturePolicy.sample(w,h)
            assertTrue(LocalImageLimits.acceptsDimensions((w+n-1)/n,(h+n-1)/n))
        }
    }
    @Test fun oneUseAndCancellation() {
        val slot=ScreenSlot({0L})
        val id=slot.begin()
        assertTrue(slot.complete(id,ScreenResult(byteArrayOf(1),"ok")))
        assertFalse(slot.complete(id,ScreenResult(null,"duplicate")))
        assertArrayEquals(byteArrayOf(1),slot.take(id)?.bytes)
        assertNull(slot.take(id))
        val next=slot.begin(); slot.clear(next)
        assertFalse(slot.complete(next,ScreenResult(null,"late")))
    }
    @Test fun expiryDropsBytesButStillReturnsTerminalResult() {
        var time=0L
        val slot=ScreenSlot({time})
        val id=slot.begin()
        assertTrue(slot.complete(id,ScreenResult(byteArrayOf(1),"ok")))
        time=120001
        slot.expire(id)
        val expired=slot.take(id)
        assertNotNull(expired)
        assertNull(expired?.bytes)
        assertNull(slot.take(id))
    }
    @Test fun expiryAndReplacement() {
        var time=0L
        val slot=ScreenSlot({time})
        val old=slot.begin(); val current=slot.begin()
        assertFalse(slot.complete(old,ScreenResult(null,"old")))
        time=120001
        assertFalse(slot.complete(current,ScreenResult(null,"late")))
        assertNotNull(slot.take(current))
        assertNull(slot.take(current))
    }
}
