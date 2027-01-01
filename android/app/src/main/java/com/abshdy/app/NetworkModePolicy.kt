package com.abshdy.app

/** Result of selecting the master network mode and its independent service grants. */
internal data class NetworkModeSelection(
    val online:Boolean,
    val directWebEnabled:Boolean,
    val peerBridgeEnabled:Boolean
)

/** In-memory master gate, deliberately reset to offline on activity creation. */
internal class NetworkModePolicy(private val available:Boolean) {
    var online:Boolean=false
        private set

    fun select(enable:Boolean):Boolean {
        online=available && enable
        return online
    }

    /**
     * Offline selection clears service grants as well as the master gate.
     * Returning online never restores grants that were cleared by going offline.
     */
    fun selectWithServiceGrants(
        enable:Boolean,
        directWebGranted:Boolean,
        peerBridgeGranted:Boolean
    ):NetworkModeSelection {
        val selected=select(enable)
        return NetworkModeSelection(
            online=selected,
            directWebEnabled=selected && directWebGranted,
            peerBridgeEnabled=selected && peerBridgeGranted
        )
    }

    fun allows(serviceEnabled:Boolean):Boolean = available && online && serviceEnabled
    val label:String get()=if(!available)"Offline (no Internet permission)" else if(online)"Online tools enabled" else "Offline (local chat)"
}

/** Short bilingual copy shared by the compact dialog and screen-reader summary. */
internal object NetworkModeUiPolicy {
    fun dialogExplanation(online:Boolean):String =
        (if(online) "Online tools are available only after separate service opt-in."
         else "Offline: chat and the local model continue to work on this device.") +
        "\n" +
        "المحادثة والنموذج محليان في الوضعين. أدوات الإنترنت تحتاج تفعيلًا منفصلًا."

    fun dashboardDescription(available:Boolean,online:Boolean):String = when {
        !available -> "Network mode: offline; this build has no Internet permission. وضع عدم الاتصال؛ لا يوجد إذن إنترنت."
        online -> "Network mode: online tools available; each service still needs separate opt-in. أدوات الإنترنت متاحة، وكل خدمة تحتاج تفعيلًا منفصلًا."
        else -> "Network mode: offline; local chat remains available. وضع عدم الاتصال؛ المحادثة المحلية متاحة."
    }

    const val offlineStatus = "Offline — تم إلغاء الاتصال المباشر / Direct network disabled"
    const val onlineStatus = "Online tools enabled — المحادثة لا تزال محلية"
}
