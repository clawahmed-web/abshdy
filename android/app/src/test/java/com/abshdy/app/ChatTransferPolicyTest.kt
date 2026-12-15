package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class ChatTransferPolicyTest {
    @Test fun acceptsOnlyBoundedPlainText(){
        assertTrue(ChatTransferPolicy.valid(listOf("user" to "مرحبا","assistant" to "أهلا")))
        assertFalse(ChatTransferPolicy.valid(listOf("system" to "x")))
        assertFalse(ChatTransferPolicy.valid(listOf("user" to "x".repeat(6001))))
        assertFalse(ChatTransferPolicy.valid(List(41){"user" to "x"}))
        assertFalse(ChatTransferPolicy.valid(emptyList()))
        assertFalse(ChatTransferPolicy.valid(listOf("user" to "a\u0000b")))
    }
    @Test fun boundedFileRead(){
        assertEquals(3,ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(byteArrayOf(1,2,3))).size)
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(ByteArray(ChatTransferPolicy.MAX_BYTES+1)))}.isFailure)
    }
}
