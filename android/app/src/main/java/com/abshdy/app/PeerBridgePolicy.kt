package com.abshdy.app

import java.net.URI
import java.net.URL

internal data class PeerSession(val origin:String,val token:String,val expiresAt:Long)
internal object PeerBridgePolicy {
    const val SESSION_MS=15*60*1000L
    const val MAX_TASK=1200
    const val MAX_REPLY=3000
    fun origin(raw:String):String? {
        val text=raw.trim()
        if(text.length !in 9..300 || text.any { it.isWhitespace() || it.isISOControl() || it=='\\' })return null
        return runCatching {
            val u=URI(text)
            require(u.scheme=="https" && !u.host.isNullOrBlank() && u.rawUserInfo==null)
            require(u.rawPath in listOf("","/") && u.rawQuery==null && u.rawFragment==null)
            require(u.port==-1 || u.port in 1..65535)
            "https://"+u.host+(if(u.port==-1)"" else ":"+u.port)
        }.getOrNull()
    }
    fun session(available:Boolean,enabled:Boolean,rawOrigin:String,rawToken:String,now:Long):PeerSession? {
        if(!available || !enabled)return null
        val endpoint=origin(rawOrigin) ?: return null
        val token=rawToken.trim()
        if(!token.matches(Regex("[A-Za-z0-9_-]{43}")))return null
        return PeerSession(endpoint,token,now+SESSION_MS)
    }
    fun endpoint(session:PeerSession, task:Boolean, now:Long):URL? {
        if(now>=session.expiresAt || origin(session.origin)!=session.origin)return null
        return URL(session.origin+if(task)"/v1/abshdy/task" else "/v1/abshdy/capabilities")
    }
    fun task(raw:String):String? {
        val value=raw.trim()
        return value.takeIf { it.length in 1..MAX_TASK && it.none { c->(c.isISOControl() && c!='\n' && c!='\t') || Character.getType(c)==Character.FORMAT.toInt() } }
    }
    fun reply(raw:String):String? {
        val value=raw.filterNot { (it.isISOControl() && it!='\n' && it!='\t') || Character.getType(it)==Character.FORMAT.toInt() }.trim()
        return value.takeIf { it.length in 1..MAX_REPLY }
    }
}
