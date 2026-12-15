package com.abshdy.app

import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

internal data class WikiHit(val title:String,val pageId:Long)
internal class DirectWikiClient(private val request:WikiRequest) {
    private val cancelled=AtomicBoolean(false)
    @Volatile private var connection:HttpsURLConnection?=null
    fun cancel() { cancelled.set(true); runCatching { connection?.disconnect() } }
    fun isCancelled()=cancelled.get()
    fun search():List<WikiHit> {
        check(!isCancelled())
        val url:URL=request.endpoint
        require(DirectWebPolicy.validEndpoint(url,request.language))
        val conn=url.openConnection() as HttpsURLConnection
        connection=conn
        val deadline=System.nanoTime()+20_000_000_000L
        val active={ !isCancelled() && System.nanoTime()<deadline }
        try {
            check(active())
            conn.instanceFollowRedirects=false
            conn.requestMethod="GET"
            conn.connectTimeout=8000
            conn.readTimeout=8000
            conn.useCaches=false
            conn.setRequestProperty("Accept","application/json")
            conn.setRequestProperty("Accept-Encoding","identity")
            conn.setRequestProperty("User-Agent","AbshdyAI/120 (https://github.com/clawahmed-web/abshdy)")
            require(conn.responseCode==200)
            require(conn.contentType?.substringBefore(';')?.trim()?.equals("application/json",true)==true)
            val length=conn.contentLengthLong
            require(length<0 || length<=DirectWebPolicy.MAX_RESPONSE_BYTES)
            val bytes=conn.inputStream.use { DirectWebPolicy.boundedRead(it,active) }
            val root=JSONObject(bytes.toString(Charsets.UTF_8))
            require(!root.has("error"))
            val results=root.getJSONObject("query").getJSONArray("search")
            val hits=mutableListOf<WikiHit>()
            for(i in 0 until minOf(results.length(),5)) {
                val item=results.optJSONObject(i) ?: continue
                val id=item.optLong("pageid",0L)
                val title=item.optString("title").filterNot { it.isISOControl() || Character.getType(it)==Character.FORMAT.toInt() }.trim().take(240)
                if(title.isNotBlank() && DirectWebPolicy.articleUrl(request.language,id)!=null)hits.add(WikiHit(title,id))
            }
            check(active())
            return hits
        } finally { conn.disconnect(); connection=null }
    }
}
