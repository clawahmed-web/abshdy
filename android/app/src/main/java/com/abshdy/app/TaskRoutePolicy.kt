package com.abshdy.app

internal enum class TaskRoute(val label:String) {
    LOCAL("المساعد المحلي / Local assistant"),
    WIKI("بحث ويكيبيديا / Wikipedia lookup"),
    PEER("مساعد مرتبط / Paired assistant"),
    CHATGPT("ChatGPT — مشاركة يدوية / Manual handoff")
}
internal data class RouteCapabilities(
    val localModel:Boolean,
    val directLookup:Boolean,
    val peerReady:Boolean,
    val chatGptHandoff:Boolean
)
internal object TaskRoutePolicy {
    const val MAX_DRAFT=1500
    fun validDraft(raw:String):String? {
        val value=raw.trim()
        return value.takeIf { it.length in 1..MAX_DRAFT && it.none { c->
            (c.isISOControl() && c!='\n' && c!='\t') || Character.getType(c)==Character.FORMAT.toInt()
        } }
    }
    fun available(raw:String, caps:RouteCapabilities):List<TaskRoute> {
        val draft=validDraft(raw) ?: return emptyList()
        return buildList {
            // Always offer the local path, even if model setup is required.
            add(TaskRoute.LOCAL)
            if(caps.directLookup && DirectWebPolicy.request(true,true,draft,WikiLanguage.ENGLISH)!=null)add(TaskRoute.WIKI)
            if(caps.peerReady && PeerBridgePolicy.task(draft)!=null)add(TaskRoute.PEER)
            if(caps.chatGptHandoff && AppHandoffPolicy.outgoing(draft)!=null)add(TaskRoute.CHATGPT)
        }
    }
    // Advisory only: never change the default or grant permission from text.
    fun suggestedRoute(raw:String,caps:RouteCapabilities):TaskRoute? {
        val draft=validDraft(raw) ?: return null
        val text=draft.lowercase(java.util.Locale.ROOT)
        fun requests(vararg prefixes:String)=prefixes.any { prefix ->
            text.startsWith(prefix) && text.substring(prefix.length).trim().let { it.isNotBlank() && it !in setOf("to","for","about","عن","على") }
        }
        val route=when {
            requests("wikipedia:","ويكيبيديا:","search wikipedia for ","look up on wikipedia ","ابحث في ويكيبيديا عن ","دور في ويكيبيديا على ","دور على ويكيبيديا عن ") -> TaskRoute.WIKI
            requests("paired assistant:","المساعد المرتبط:","ask the paired assistant to ","ask the paired assistant ","ask my paired assistant ","اسأل المساعد المرتبط عن ","اسأل المساعد المرتبط ","خلي المساعد المرتبط ") -> TaskRoute.PEER
            requests("chatgpt:","ask chatgpt to ","ask chatgpt about ","ask chatgpt ","send to chatgpt ","اسأل شات جي بي تي عن ","اسأل شات جي بي تي ","اسأل chatgpt عن ","اسأل chatgpt ") -> TaskRoute.CHATGPT
            else -> TaskRoute.LOCAL
        }
        return route.takeIf { canRoute(it,draft,caps) } ?: TaskRoute.LOCAL
    }
    // Local is the default. Never infer permission to send externally from the task wording.
    fun defaultRoute(raw:String,caps:RouteCapabilities):TaskRoute? = available(raw,caps).firstOrNull()
    fun canRoute(route:TaskRoute,raw:String,caps:RouteCapabilities):Boolean = route in available(raw,caps)
    fun fallbackDraft(raw:String):String? = validDraft(raw)
}
