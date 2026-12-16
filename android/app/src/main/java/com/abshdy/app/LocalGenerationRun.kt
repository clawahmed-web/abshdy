package com.abshdy.app
import java.util.concurrent.CountDownLatch
import java.util.concurrent.atomic.AtomicBoolean
internal class LocalGenerationRun {
    val stopped=AtomicBoolean(false)
    val failed=AtomicBoolean(false)
    val loopDetected=AtomicBoolean(false)
    val timedOut=AtomicBoolean(false)
    fun abortRequested()=stopped.get() || loopDetected.get() || timedOut.get()
    val done=CountDownLatch(1)
    private val buffer=StringBuilder()
    @Synchronized fun append(chunk:String):String {
        if(!abortRequested()){
            buffer.append(chunk.take((6000-buffer.length).coerceAtLeast(0)))
            if(LocalResponsePolicy.hasLoop(buffer.toString()) || buffer.length>=6000)loopDetected.set(true)
        }
        return buffer.toString()
    }
    @Synchronized fun snapshot():String=buffer.toString()
}
