package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class NetworkModePolicyTest {
    @Test fun unifiedStartsOfflineAndRequiresBothGrants() {
        val mode=NetworkModePolicy(true)
        assertFalse(mode.online)
        assertFalse(mode.allows(true))
        assertTrue(mode.select(true))
        assertFalse(mode.allows(false))
        assertTrue(mode.allows(true))
        assertFalse(mode.select(false))
        assertFalse(mode.allows(true))
    }
    @Test fun noInternetBuildCannotEnableNetwork() {
        val mode=NetworkModePolicy(false)
        assertFalse(mode.select(true))
        assertFalse(mode.allows(true))
    }
    @Test fun newSessionDoesNotRememberOnlineState() {
        val before=NetworkModePolicy(true)
        before.select(true)
        assertFalse(NetworkModePolicy(true).allows(true))
    }
}
