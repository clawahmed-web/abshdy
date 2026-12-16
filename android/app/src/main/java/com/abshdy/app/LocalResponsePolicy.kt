package com.abshdy.app
import java.util.Locale
internal object LocalResponsePolicy {
    fun greeting(input:String):String? = when(input.trim().lowercase(Locale.ROOT).replace(Regex("[\\u064B-\\u065F\\u0670\\u0640]"),"").replace(Regex("\\s+")," ").trimEnd('!','?','؟','.','،','…').trim()){
        "hi","hello","hey","good morning" -> "Hello! How can I help?"
        "هاي","هاى","هاي ابشدي","هاي أبشدي","هالو","مرحبا","اهلا","أهلا","ازيك","إزيك","صباح الخير" -> "أهلاً! أقدر أساعدك في إيه؟"
        "السلام عليكم" -> "وعليكم السلام! أقدر أساعدك في إيه؟"
        else -> null
    }
    fun hasLoop(raw:String):Boolean {
        val words=raw.trim().lowercase(Locale.ROOT).split(Regex("\\s+")).map { it.trim { c -> !c.isLetterOrDigit() } }.filter { it.isNotEmpty() }
        for(size in 1..minOf(8,words.size/4)){
            for(start in 0..words.size-size*4){
                val phrase=words.subList(start,start+size)
                if((1..3).all { n -> words.subList(start+n*size,start+(n+1)*size)==phrase })return true
            }
        }
        return false
    }
    fun clean(raw:String):String? = raw.trim().takeIf { it.isNotBlank() && !hasLoop(it) }
}
