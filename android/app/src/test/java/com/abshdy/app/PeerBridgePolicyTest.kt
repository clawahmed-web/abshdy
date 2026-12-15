package com.abshdy.app
import org.junit.Assert.*
import org.junit.Test
class PeerBridgePolicyTest {
    private val token="x".repeat(43)
    @Test fun explicitHttpsOriginOnly(){
        assertEquals("https://assistant.example:8443",PeerBridgePolicy.origin("https://assistant.example:8443/"))
        for(x in listOf("http://localhost","https://x.example/other","https://a@x.example","https://x.example?x=1","https://x.example#x","https://x.example:99999"))assertNull(x,PeerBridgePolicy.origin(x))
    }
    @Test fun optInAndExpiry(){
        assertNull(PeerBridgePolicy.session(false,true,"https://assistant.example",token,0))
        assertNull(PeerBridgePolicy.session(true,false,"https://assistant.example",token,0))
        assertNull(PeerBridgePolicy.session(true,true,"https://assistant.example","short",0))
        val s=PeerBridgePolicy.session(true,true,"https://assistant.example",token,0)!!
        assertEquals("https://assistant.example/v1/abshdy/capabilities",PeerBridgePolicy.endpoint(s,false,0).toString())
        assertEquals("https://assistant.example/v1/abshdy/task",PeerBridgePolicy.endpoint(s,true,1).toString())
        assertNull(PeerBridgePolicy.endpoint(s,true,PeerBridgePolicy.SESSION_MS))
    }
    @Test fun boundedText(){
        assertEquals("مرحبا",PeerBridgePolicy.task(" مرحبا "))
        assertNull(PeerBridgePolicy.task("x".repeat(1201)))
        assertNull(PeerBridgePolicy.task("a\u0000b"))
        assertEquals("ab",PeerBridgePolicy.reply("a\u202eb"))
        assertNull(PeerBridgePolicy.reply("x".repeat(3001)))
    }
}
