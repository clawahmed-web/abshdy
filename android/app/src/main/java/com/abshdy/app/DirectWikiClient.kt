package com.abshdy.app

import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.util.concurrent.atomic.AtomicBoolean
import org.json.JSONObject

internal data class WikiHit(val title:String,val pageId:Long)
internal data class WikiArticle(val title:String,val pageId:Long,val extract:String)
internal class DirectWikiClient(private val request:WikiRequest) {
    private val cancelled=AtomicBoolean(false)
    @Volatile private var connection:HttpsURLConnection?=null
    fun cancel() { cancelled.set(true); runCatching { connection?.disconnect() } }
    fun isCancelled()=cancelled.get()
    private fun fetchJson(url:URL):JSONObject {
        check(!isCancelled())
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
            check(active())
            return root
        } finally { conn.disconnect(); connection=null }
    }
    fun search():List<WikiHit> {
        val results=fetchJson(request.endpoint).getJSONObject("query").getJSONArray("search")
        val hits=mutableListOf<WikiHit>()
        for(i in 0 until minOf(results.length(),5)) {
            val item=results.optJSONObject(i) ?: continue
            val id=item.optLong("pageid",0L)
            val title=DirectWebPolicy.cleanExtract(item.optString("title")).take(240)
            if(title.isNotBlank() && DirectWebPolicy.articleUrl(request.language,id)!=null)hits.add(WikiHit(title,id))
        }
        return hits
    }
    fun article(pageId:Long):WikiArticle {
        val url=DirectWebPolicy.extractEndpoint(true,true,request.language,pageId) ?: error("Invalid page ID")
        val pages=fetchJson(url).getJSONObject("query").getJSONArray("pages")
        require(pages.length()==1)
        val page=pages.getJSONObject(0)
        require(page.optLong("pageid",0L)==pageId && !page.has("missing"))
        val title=DirectWebPolicy.cleanExtract(page.optString("title")).take(240)
        val extract=DirectWebPolicy.cleanExtract(page.optString("extract"))
        require(title.isNotBlank() && extract.isNotBlank())
        return WikiArticle(title,pageId,extract)
    }
}
