package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class PrivateFantasyChatPolicyTest {
    @Test fun passwordMustMeetLengthAndCharacterRules() {
        assertFalse(PrivateFantasyChatPolicy.validPassword("short7!".toCharArray()))
        assertTrue(PrivateFantasyChatPolicy.validPassword("long-enough-passphrase".toCharArray()))
        assertFalse(PrivateFantasyChatPolicy.validPassword("validpass\nword".toCharArray()))
    }

    @Test fun passwordHashVerifiesOnlyMatchingPassword() {
        val password = "correct-horse-battery".toCharArray()
        val credential = requireNotNull(PrivateFantasyChatPolicy.create(password))
        assertTrue(PrivateFantasyChatPolicy.verify(password, credential.salt, credential.hash))
        assertFalse(PrivateFantasyChatPolicy.verify("wrong-password".toCharArray(), credential.salt, credential.hash))
        assertFalse(PrivateFantasyChatPolicy.verify(password, ByteArray(4), credential.hash))
        password.fill('\u0000')
    }

    @Test fun adultInstructionIsOnlyAddedWhenUnlocked() {
        assertFalse(PrivateFantasyChatPolicy.systemInstruction(false).contains("Private Fantasy Chat is unlocked"))
        val enabled = PrivateFantasyChatPolicy.systemInstruction(true)
        assertTrue(enabled.contains("18+"))
        assertTrue(enabled.contains("consenting"))
        assertTrue(enabled.contains("does not grant device"))
    }
}
