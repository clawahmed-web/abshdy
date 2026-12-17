package com.abshdy.app

import java.util.Locale

/** Explicit foreground wake session only. Never authorizes an external action. */
internal object WakePhrasePolicy {
    private fun normalize(text:String)=text.lowercase(Locale.ROOT)
        .replace(Regex("[\\u064B-\\u065F\\u0670\\u0640]"),"")
        .replace(Regex("[أإآ]"),"ا")
        .replace(Regex("[\\p{P}\\s]+")," ").trim()
    fun isWake(text:String,language:String):Boolean{
        val phrase=normalize(text)
        return if(language=="ar-EG")phrase in setOf("يا ابشدي","يا ابجدي","يا ابشدى","يا ابجدى")
        else if(language=="en-US")phrase in setOf("hey abshdy","hey abshdi","hey abshady")
        else false
    }
    fun isStop(text:String)=normalize(text) in setOf("stop","stop listening","وقف","ايقاف","توقف","وقف الاستماع")
    const val MAX_TURNS=6
    const val MAX_SESSION_MS=300000L
}
