package com.abshdy.app

import java.net.URI

internal object AppHandoffPolicy {
    const val MAX_INCOMING=1500
    const val MAX_OUTGOING=6000
    fun incoming(action: String?, mime: String?, value: CharSequence?): String? {
        if(action!="android.intent.action.SEND" || mime!="text/plain" || value==null || value.length>MAX_INCOMING)return null
        return clean(value.toString(),MAX_INCOMING)
    }
    fun outgoing(value: String): String? = clean(value,MAX_OUTGOING)
    private fun clean(value:String, max:Int):String? {
        if(value.length>max || value.any { it.isISOControl() && it!='\n' && it!='\r' && it!='\t' })return null
        return value.trim().takeIf { it.isNotBlank() }
    }
    // External browser handoff only. Never execute URLs in an app WebView.
    fun httpsUrl(raw:String):String? {
        val value=raw.trim()
        if(value.length !in 9..2048 || value.any { it.isWhitespace() || it.isISOControl() || it=='\\' })return null
        return runCatching {
            val uri=URI(value)
            require(uri.scheme.equals("https",true) && !uri.host.isNullOrBlank() && uri.rawUserInfo==null)
            require(uri.port==-1 || uri.port in 1..65535)
            uri.toASCIIString()
        }.getOrNull()
    }
}
