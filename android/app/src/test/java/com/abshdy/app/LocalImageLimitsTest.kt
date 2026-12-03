package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalImageLimitsTest {
    @Test fun allowedImageTypesOnly() {
        assertTrue(LocalImageLimits.acceptsMime("image/png"))
        assertTrue(LocalImageLimits.acceptsMime("image/jpeg"))
        assertTrue(LocalImageLimits.acceptsMime("image/webp"))
        assertFalse(LocalImageLimits.acceptsMime("image/svg+xml"))
        assertFalse(LocalImageLimits.acceptsMime(null))
    }
    @Test fun exactByteLimit() {
        assertTrue(LocalImageLimits.acceptsBytes(8*1024*1024))
        assertFalse(LocalImageLimits.acceptsBytes(8*1024*1024+1))
        assertFalse(LocalImageLimits.acceptsBytes(0))
    }
    @Test fun rejectExcessivePixelsAndInvalidBounds() {
        assertTrue(LocalImageLimits.acceptsDimensions(4000,3000))
        assertFalse(LocalImageLimits.acceptsDimensions(4096,4096))
        assertFalse(LocalImageLimits.acceptsDimensions(4097,1))
        assertFalse(LocalImageLimits.acceptsDimensions(-1,1))
    }
}
