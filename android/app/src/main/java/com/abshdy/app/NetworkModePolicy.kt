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
