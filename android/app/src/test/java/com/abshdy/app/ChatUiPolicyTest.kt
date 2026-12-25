package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test
class ChatUiPolicyTest {
    @Test fun defaultsAndValidProfiles() {
        assertEquals(ChatUiProfile(ChatTheme.MIDNIGHT,16),ChatUiPolicy.profile("invalid",99))
        assertEquals(ChatUiProfile(ChatTheme.DAYLIGHT,19),ChatUiPolicy.profile("DAYLIGHT",19))
        assertEquals(ChatUiProfile(ChatTheme.GRAPHITE,14),ChatUiPolicy.profile("GRAPHITE",14))
    }
    @Test fun bubblesAdaptWithoutExcessiveWidth() {
        assertEquals(262,ChatUiPolicy.bubbleWidthDp(320))
        assertEquals(393,ChatUiPolicy.bubbleWidthDp(480))
        assertEquals(560,ChatUiPolicy.bubbleWidthDp(1200))
        assertEquals(96,ChatUiPolicy.bubbleWidthDp(0))
    }
    @Test fun colorAndReadableAccent() {
        assertEquals(0xFF254558.toInt(),ChatUiPolicy.accentText(ChatTheme.DAYLIGHT,AvatarAccent.AMBER))
        assertEquals(0xFF72D9D1.toInt(),ChatUiPolicy.accentText(ChatTheme.MIDNIGHT,AvatarAccent.TEAL))
        assertEquals(0xFFFFFFFF.toInt(),ChatUiPolicy.color(0xFFFFFF))
    }
    @Test fun newCharactersAndExistingProfileRemainAvailable() {
        assertEquals(AvatarStyle.CAT,AvatarPolicy.profile(null,"CAT",null,true).style)
        assertEquals(AvatarStyle.TURTLE,AvatarPolicy.profile(null,"TURTLE",null,true).style)
        assertEquals(AvatarStyle.FOX,AvatarPolicy.profile(null,"FOX","AMBER",true).style)
    }
}
