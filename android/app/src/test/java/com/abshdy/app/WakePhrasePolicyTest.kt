package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class WakePhrasePolicyTest {
    @Test fun exactBilingualWake(){
        assertTrue(WakePhrasePolicy.isWake("يا أبشدي!","ar-EG"))
        assertTrue(WakePhrasePolicy.isWake("يا أبجدي","ar-EG"))
        assertTrue(WakePhrasePolicy.isWake("Hey, Abshdy!","en-US"))
        assertFalse(WakePhrasePolicy.isWake("Don't say hey Abshdy","en-US"))
        assertFalse(WakePhrasePolicy.isWake("Hey Abshdy open settings","en-US"))
        assertFalse(WakePhrasePolicy.isWake("Hey Abshdy","ar-EG"))
    }
    @Test fun stopIsExact(){
        assertTrue(WakePhrasePolicy.isStop("إيقاف!"))
        assertTrue(WakePhrasePolicy.isStop("Stop listening"))
        assertFalse(WakePhrasePolicy.isStop("Explain stop listening"))
    }
}
