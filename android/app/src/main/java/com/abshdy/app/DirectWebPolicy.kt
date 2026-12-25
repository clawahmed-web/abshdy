package com.abshdy.app

import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.net.URL
import java.net.URLEncoder

internal enum class WikiLanguage(val host:String) {
    ARABIC("ar.wikipedia.org"), ENGLISH("en.wikipedia.org")
}
internal data class WikiRequest(val query:String,val language:WikiLanguage) {
    val endpoint:URL get()=URL("https://"+language.host+"/w/api.php?action=query&list=search&format=json&formatversion=2&srlimit=5&srprop=&srsearch="+URLEncoder.encode(query,"UTF-8"))
}
internal object DirectWebPolicy {
    const val MAX_RESPONSE_BYTES=96*1024
    fun request(available:Boolean, enabled:Boolean, query:String, language:WikiLanguage):WikiRequest? {
        if(!available || !enabled)return null
        val clean=query.trim()
        if(clean.length !in 1..300 || clean.any { it.isISOControl() || Character.getType(it)==Character.FORMAT.toInt() })return null
        return WikiRequest(clean,language)
    }
    fun validEndpoint(url:URL, language:WikiLanguage):Boolean =
        url.protocol=="https" && url.host==language.host && url.port in listOf(-1,443) &&
            url.userInfo==null && url.path=="/w/api.php" && url.ref==null
    fun boundedRead(input:InputStream, active:()->Boolean):ByteArray {
        val out=ByteArrayOutputStream()
        val buffer=ByteArray(4096)
        while(true) {
            check(active())
            val count=input.read(buffer)
            if(count<0)break
            if(count==0)continue
            require(out.size()+count<=MAX_RESPONSE_BYTES)
            out.write(buffer,0,count)
        }
        check(active())
        return out.toByteArray()
    }
    fun extractEndpoint(available:Boolean,enabled:Boolean,language:WikiLanguage,pageId:Long):URL? {
        if(!available || !enabled || articleUrl(language,pageId)==null)return null
        return URL("https://"+language.host+"/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1000&format=json&formatversion=2&pageids="+pageId)
    }
    fun cleanExtract(raw:String):String {
        val text=raw.filterNot { (it.isISOControl() && it!='\n' && it!='\t') || Character.getType(it)==Character.FORMAT.toInt() }.trim()
        return text.take(1000).let { if(it.lastOrNull()?.isHighSurrogate()==true)it.dropLast(1) else it }
    }
    fun articleDraft(language:WikiLanguage,pageId:Long,title:String,extract:String):String? {
        val url=articleUrl(language,pageId) ?: return null
        val safeTitle=cleanExtract(title).take(200)
        val safeExtract=cleanExtract(extract)
        if(safeTitle.isBlank() || safeExtract.isBlank())return null
        return "Wikipedia — "+safeTitle+"\n"+url+"\n\n"+safeExtract+"\n\nExternal source excerpt; verify before relying on it."
    }
    fun articleUrl(language:WikiLanguage,pageId:Long):String? =
        if(pageId in 1..Int.MAX_VALUE.toLong()) "https://"+language.host+"/?curid="+pageId else null
}
