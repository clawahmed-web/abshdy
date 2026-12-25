package com.abshdy.app

import java.net.URLEncoder

internal data class IntegrationSettings(val sharing:Boolean=true,val browser:Boolean=true,val appLaunch:Boolean=true)
internal object IntegrationSettingsPolicy {
    fun searchUrl(raw:String):String? {
        val query=raw.trim()
        if(query.length !in 1..500 || query.any { it.isISOControl() })return null
        return "https://www.google.com/search?q="+URLEncoder.encode(query,"UTF-8")
    }
    fun dialNumber(raw:String):String? {
        val value=raw.trim().map { c ->
            when(c) {
                in '٠'..'٩' -> '0'+(c-'٠')
                in '۰'..'۹' -> '0'+(c-'۰')
                else -> c
            }
        }.joinToString("").replace(" ","").replace("-","")
        return value.takeIf { it.matches(Regex("\\+?[0-9]{3,15}")) }
    }
    fun allowsChatGptCopy(settings:IntegrationSettings, text:String):Boolean =
        settings.sharing && settings.appLaunch && AppHandoffPolicy.outgoing(text)!=null
}
