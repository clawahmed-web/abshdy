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
        val selection=mode.selectWithServiceGrants(true,true,true)
        assertFalse(selection.online)
        assertFalse(selection.directWebEnabled)
        assertFalse(selection.peerBridgeEnabled)
    }

    @Test fun newSessionDoesNotRememberOnlineState() {
        val before=NetworkModePolicy(true)
        before.select(true)
        assertFalse(NetworkModePolicy(true).allows(true))
    }

    @Test fun offlineTransitionClearsBothServiceGrantsAndOnlineDoesNotRestoreThem() {
        val mode=NetworkModePolicy(true)
        val enabled=mode.selectWithServiceGrants(true,true,true)
        assertTrue(enabled.online)
        assertTrue(enabled.directWebEnabled)
        assertTrue(enabled.peerBridgeEnabled)

        val offline=mode.selectWithServiceGrants(false,enabled.directWebEnabled,enabled.peerBridgeEnabled)
        assertFalse(offline.online)
        assertFalse(offline.directWebEnabled)
        assertFalse(offline.peerBridgeEnabled)
        assertFalse(mode.allows(true))

        val onlineAgain=mode.selectWithServiceGrants(true,offline.directWebEnabled,offline.peerBridgeEnabled)
        assertTrue(onlineAgain.online)
        assertFalse(onlineAgain.directWebEnabled)
        assertFalse(onlineAgain.peerBridgeEnabled)
    }

    @Test fun onlineMasterGatePreservesIndependentServiceChoices() {
        val mode=NetworkModePolicy(true)
        val selection=mode.selectWithServiceGrants(true,true,false)
        assertTrue(selection.online)
        assertTrue(selection.directWebEnabled)
        assertFalse(selection.peerBridgeEnabled)
        assertTrue(mode.allows(selection.directWebEnabled))
        assertFalse(mode.allows(selection.peerBridgeEnabled))
    }

    @Test fun labelsReflectAvailabilityAndCurrentMode() {
        val unavailable=NetworkModePolicy(false)
        assertEquals("Offline (no Internet permission)",unavailable.label)
        val available=NetworkModePolicy(true)
        assertEquals("Offline (local chat)",available.label)
        available.select(true)
        assertEquals("Online tools enabled",available.label)
    }
}
