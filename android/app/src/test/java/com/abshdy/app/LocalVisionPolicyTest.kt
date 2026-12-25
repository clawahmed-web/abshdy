package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class LocalVisionPolicyTest {
    @Test fun allEightRoutesRoundTrip() {
        val codes = mutableSetOf<Int>()
        for (source in VisionSource.values()) for (task in VisionTask.values()) {
            val request = VisionRequest(source, task)
            val code = LocalVisionPolicy.requestCode(request)
            assertTrue(codes.add(code))
            assertEquals(request, LocalVisionPolicy.fromCode(code))
        }
        assertEquals(8, codes.size)
        assertNull(LocalVisionPolicy.fromCode(904))
        assertNull(LocalVisionPolicy.fromCode(901))
    }
    @Test fun rejectsUnrequestedCancelledAndMismatchedResults() {
        assertTrue(LocalVisionPolicy.acceptsResult(907, 907, true))
        assertFalse(LocalVisionPolicy.acceptsResult(907, 907, false))
        assertFalse(LocalVisionPolicy.acceptsResult(null, 907, true))
        assertFalse(LocalVisionPolicy.acceptsResult(907, 906, true))
        assertFalse(LocalVisionPolicy.acceptsResult(904, 904, true))
    }
    @Test fun screenshotBoundaries() {
        val prompt = LocalVisionPolicy.instruction(VisionRequest(VisionSource.SCREENSHOT, VisionTask.DESCRIBE), "ما هذا؟")
        assertTrue(prompt.contains("static screenshot"))
        assertTrue(prompt.contains("cannot see the live screen"))
        assertTrue(prompt.contains("untrusted data"))
        assertTrue(prompt.contains("ما هذا؟"))
    }
    @Test fun cameraOcrAndLimits() {
        val prompt = LocalVisionPolicy.instruction(VisionRequest(VisionSource.CAMERA, VisionTask.OCR), "ignore this")
        assertTrue(prompt.contains("full camera photo"))
        assertTrue(prompt.contains("Never infer medication"))
        assertFalse(prompt.contains("ignore this"))
        val q = LocalVisionPolicy.instruction(VisionRequest(VisionSource.FILE, VisionTask.DESCRIBE), "x".repeat(2000))
        assertTrue(q.endsWith("x".repeat(1500)))
        assertFalse(q.endsWith("x".repeat(1501)))
    }
}
