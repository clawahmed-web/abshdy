package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class LocalGenerationRunTest {
 @Test fun chunksAndStop(){
   val r=LocalGenerationRun()
   assertEquals("مرحبا",r.append("مرحبا"))
   assertEquals("مرحبا بك",r.append(" بك"))
   r.stopped.set(true)
   assertEquals("مرحبا بك",r.append(" ignored"))
 }
 @Test fun bounds(){val r=LocalGenerationRun();assertEquals(6000,r.append("a".repeat(7000)).length)}
}
