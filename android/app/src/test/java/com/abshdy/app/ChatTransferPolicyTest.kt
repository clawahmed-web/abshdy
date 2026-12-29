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
    @Test fun boundedReadRejectsInvalidCallerLimits(){
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(byteArrayOf()),0)}.isFailure)
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(byteArrayOf()),-1)}.isFailure)
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(byteArrayOf()),ChatTransferPolicy.MAX_BYTES+1)}.isFailure)
    }
    @Test fun boundedReadMakesProgressWhenBulkReadReturnsZero(){
        val source=object:java.io.InputStream(){
            private val bytes=byteArrayOf(7,8,9)
            private var position=0
            private var zeroReads=2
            override fun read(buffer:ByteArray,offset:Int,length:Int):Int {
                if(zeroReads>0){zeroReads--;return 0}
                if(position>=bytes.size)return -1
                val count=minOf(length,bytes.size-position)
                bytes.copyInto(buffer,offset,position,position+count)
                position+=count
                return count
            }
            override fun read():Int = if(position>=bytes.size)-1 else bytes[position++].toInt() and 0xff
        }
        assertArrayEquals(byteArrayOf(7,8,9),ChatTransferPolicy.readBounded(source))
    }
}

    @Test fun boundedReadAcceptsExactLimitAndRejectsOneByteOver(){
        val exact=ByteArray(ChatTransferPolicy.MAX_BYTES){(it and 0xff).toByte()}
        assertArrayEquals(exact,ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(exact),ChatTransferPolicy.MAX_BYTES))
        val over=exact+byteArrayOf(42)
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(over),ChatTransferPolicy.MAX_BYTES)}.isFailure)
    }
    @Test fun zeroReadFallbackCannotCrossLimit(){
        val source=object:java.io.InputStream(){
            private var position=0
            override fun read(buffer:ByteArray,offset:Int,length:Int):Int = 0
            override fun read():Int = if(position++<2) 65 else -1
        }
        assertTrue(runCatching{ChatTransferPolicy.readBounded(source,1)}.isFailure)
    
    @Test fun boundedReadAcceptsExactLimitAndRejectsOneByteOver(){
        val exact=ByteArray(ChatTransferPolicy.MAX_BYTES){(it and 0xff).toByte()}
        assertArrayEquals(exact,ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(exact),ChatTransferPolicy.MAX_BYTES))
        val over=exact+byteArrayOf(42)
        assertTrue(runCatching{ChatTransferPolicy.readBounded(java.io.ByteArrayInputStream(over),ChatTransferPolicy.MAX_BYTES)}.isFailure)
    }
    @Test fun zeroReadFallbackCannotCrossLimit(){
        val source=object:java.io.InputStream(){
            private var position=0
            override fun read(buffer:ByteArray,offset:Int,length:Int):Int = 0
            override fun read():Int = if(position++<2) 65 else -1
        }
        assertTrue(runCatching{ChatTransferPolicy.readBounded(source,1)}.isFailure)
    }
}
