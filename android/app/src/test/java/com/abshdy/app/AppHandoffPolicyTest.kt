package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class AppHandoffPolicyTest {
    @Test fun onlyExplicitPlainTextAndBoundedDrafts() {
        assertEquals("مرحبا\nHello",AppHandoffPolicy.incoming("android.intent.action.SEND","text/plain"," مرحبا\nHello "))
        assertNull(AppHandoffPolicy.incoming("android.intent.action.VIEW","text/plain","hello"))
        assertNull(AppHandoffPolicy.incoming("android.intent.action.SEND","image/png","hello"))
        assertNull(AppHandoffPolicy.incoming("android.intent.action.SEND","text/plain","x".repeat(1501)))
        assertNull(AppHandoffPolicy.incoming("android.intent.action.SEND","text/plain","x\u0000"))
    }
    @Test fun outgoingNeverSilentlyTruncates() {
        assertEquals("hello",AppHandoffPolicy.outgoing(" hello "))
        assertNull(AppHandoffPolicy.outgoing(" "))
        assertNull(AppHandoffPolicy.outgoing("x".repeat(6001)))
    }
    @Test fun browserAcceptsOnlyValidHttpsWithoutCredentials() {
        assertEquals("https://example.com/path?q=hello",AppHandoffPolicy.httpsUrl("https://example.com/path?q=hello"))
        for(value in listOf("http://example.com","javascript:alert(1)","intent://example.com","file:///tmp/a","https://a@evil.example","https://","https://example.com/a b","https://example.com:99999","https://example.com\\evil")) {
            assertNull(value,AppHandoffPolicy.httpsUrl(value))
        }
    }
}
