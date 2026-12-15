package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test
import java.net.URL
import java.io.ByteArrayInputStream

class DirectWebPolicyTest {
    @Test fun offlineAndOptOutCannotCreateRequest() {
        assertNull(DirectWebPolicy.request(false,true,"test",WikiLanguage.ENGLISH))
        assertNull(DirectWebPolicy.request(true,false,"test",WikiLanguage.ENGLISH))
        assertNull(DirectWebPolicy.request(true,true," ",WikiLanguage.ENGLISH))
        assertNull(DirectWebPolicy.request(true,true,"a".repeat(301),WikiLanguage.ENGLISH))
        assertNull(DirectWebPolicy.request(true,true,"a\nb",WikiLanguage.ENGLISH))
    }
    @Test fun fixedHostsAndEncodedSearch() {
        val r=DirectWebPolicy.request(true,true,"a&b=#x",WikiLanguage.ARABIC)!!
        assertTrue(DirectWebPolicy.validEndpoint(r.endpoint,WikiLanguage.ARABIC))
        assertTrue(r.endpoint.toString().endsWith("srsearch=a%26b%3D%23x"))
        for(url in listOf("http://ar.wikipedia.org/w/api.php","https://ar.wikipedia.org.evil.example/w/api.php","https://ar.wikipedia.org:444/w/api.php","https://user@ar.wikipedia.org/w/api.php","https://ar.wikipedia.org/other","https://ar.wikipedia.org/w/api.php#x"))
            assertFalse(url,DirectWebPolicy.validEndpoint(URL(url),WikiLanguage.ARABIC))
        assertFalse(DirectWebPolicy.validEndpoint(r.endpoint,WikiLanguage.ENGLISH))
    }
    @Test fun boundedReadsAndCancellation() {
        val limit=DirectWebPolicy.MAX_RESPONSE_BYTES
        assertEquals(limit,DirectWebPolicy.boundedRead(ByteArrayInputStream(ByteArray(limit)),{true}).size)
        assertTrue(runCatching { DirectWebPolicy.boundedRead(ByteArrayInputStream(ByteArray(limit+1)),{true}) }.isFailure)
        assertTrue(runCatching { DirectWebPolicy.boundedRead(ByteArrayInputStream(ByteArray(5)),{false}) }.isFailure)
    }
    @Test fun articleLinksAreFixedHostAndNumeric() {
        assertEquals("https://en.wikipedia.org/?curid=42",DirectWebPolicy.articleUrl(WikiLanguage.ENGLISH,42))
        assertNull(DirectWebPolicy.articleUrl(WikiLanguage.ENGLISH,0))
        assertNull(DirectWebPolicy.articleUrl(WikiLanguage.ENGLISH,Long.MAX_VALUE))
    }
}
