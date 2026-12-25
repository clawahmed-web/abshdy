package com.abshdy.app

/** In-memory master gate, deliberately reset to offline on activity creation. */
internal class NetworkModePolicy(private val available:Boolean) {
    var online:Boolean=false
        private set
    fun select(enable:Boolean):Boolean {
        online=available && enable
        return online
    }
    fun allows(serviceEnabled:Boolean):Boolean = available && online && serviceEnabled
    val label:String get()=if(!available)"Offline (no Internet permission)" else if(online)"Online tools enabled" else "Offline (local chat)"
}
