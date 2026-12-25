package com.abshdy.app
import java.util.Locale
internal object LocalResponsePolicy {
    fun greeting(input:String):String? = when(input.trim().lowercase(Locale.ROOT).trimEnd('!','?','؟','.','،').trim()){
        "hi","hello","hey" -> "Hello! How can I help?"
        "هاي","هالو","مرحبا","مرحبًا","اهلا","أهلا","أهلاً","ازيك","إزيك" -> "أهلاً! أقدر أساعدك في إيه؟"
        "السلام عليكم" -> "وعليكم السلام! أقدر أساعدك في إيه؟"
        else -> null
    }
    fun clean(raw:String):String? {
        val value=raw.trim()
        if(value.isBlank())return null
        val words=value.lowercase(Locale.ROOT).split(Regex("\\s+")).map { it.trim { c -> !c.isLetterOrDigit() } }.filter { it.isNotEmpty() }
        for(size in 1..minOf(8,words.size/4)){
            for(start in 0..words.size-size*4){
                val phrase=words.subList(start,start+size)
                if((1..3).all { n -> words.subList(start+n*size,start+(n+1)*size)==phrase })return null
            }
        }
        return value
    }
}
