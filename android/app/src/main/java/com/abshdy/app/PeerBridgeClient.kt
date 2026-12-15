package com.abshdy.app

import android.os.SystemClock
import java.util.concurrent.atomic.AtomicBoolean
import javax.net.ssl.HttpsURLConnection
import org.json.JSONObject

internal class PeerBridgeClient(private val session:PeerSession) {
    private val cancelled=AtomicBoolean(false)
    @Volatile private var connection:HttpsURLConnection?=null
    fun cancel(){cancelled.set(true);runCatching { connection?.disconnect() }}
    fun isCancelled()=cancelled.get()
    private fun exchange(task:String?):JSONObject {
        val url=PeerBridgePolicy.endpoint(session,task!=null,SystemClock.elapsedRealtime()) ?: error("Expired")
        val conn=url.openConnection() as HttpsURLConnection
        connection=conn
        val deadline=SystemClock.elapsedRealtime()+35_000
        val active={ !isCancelled() && SystemClock.elapsedRealtime()<deadline && SystemClock.elapsedRealtime()<session.expiresAt }
        try {
            check(active())
            conn.instanceFollowRedirects=false
            conn.connectTimeout=8000
            conn.readTimeout=25000
            conn.useCaches=false
            conn.setRequestProperty("Authorization","Bearer "+session.token)
            conn.setRequestProperty("Accept","application/json")
            conn.setRequestProperty("Accept-Encoding","identity")
            if(task==null)conn.requestMethod="GET"
            else {
                val validated=PeerBridgePolicy.task(task) ?: error("Invalid task")
                val bytes=JSONObject().put("text",validated).toString().toByteArray(Charsets.UTF_8)
                conn.requestMethod="POST";conn.doOutput=true
                conn.setRequestProperty("Content-Type","application/json")
                conn.setFixedLengthStreamingMode(bytes.size)
                conn.outputStream.use { it.write(bytes) }
            }
            require(conn.responseCode==200)
            require(conn.contentType?.substringBefore(';')?.trim()?.equals("application/json",true)==true)
            require(conn.contentLengthLong<=DirectWebPolicy.MAX_RESPONSE_BYTES)
            val data=conn.inputStream.use { DirectWebPolicy.boundedRead(it,active) }
            return JSONObject(data.toString(Charsets.UTF_8))
        } finally {conn.disconnect();connection=null}
    }
    fun capabilities():String {
        val data=exchange(null)
        require(data.optString("protocol")=="abshdy-peer-v1" && data.optBoolean("textTask"))
        return PeerBridgePolicy.reply(data.optString("name"))?.take(80) ?: error("Invalid name")
    }
    fun ask(text:String):String {
        val data=exchange(text)
        require(data.optString("protocol")=="abshdy-peer-v1")
        return PeerBridgePolicy.reply(data.optString("reply")) ?: error("Invalid reply")
    }
}
