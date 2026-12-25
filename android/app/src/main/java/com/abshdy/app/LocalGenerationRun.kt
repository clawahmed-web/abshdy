package com.abshdy.app
import java.util.concurrent.CountDownLatch
import java.util.concurrent.atomic.AtomicBoolean
internal class LocalGenerationRun {
    val stopped=AtomicBoolean(false)
    val failed=AtomicBoolean(false)
    val done=CountDownLatch(1)
    private val buffer=StringBuilder()
    @Synchronized fun append(chunk:String):String {
        if(!stopped.get())buffer.append(chunk.take((6000-buffer.length).coerceAtLeast(0)))
        return buffer.toString()
    }
    @Synchronized fun snapshot():String=buffer.toString()
}
