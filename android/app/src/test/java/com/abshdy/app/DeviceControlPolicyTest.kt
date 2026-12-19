package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class DeviceControlPolicyTest {
    @Test fun blocksRecognizableFinancialApps() {
        val targets = listOf(
            DeviceAppTarget("com.example.bank.mobile"),
            DeviceAppTarget("com.example.wallet"),
            DeviceAppTarget("com.example.app", "Vodafone Cash"),
            DeviceAppTarget("com.example.app", "InstaPay")
        )
        targets.forEach {
            assertTrue(DeviceControlPolicy.isFinancialApp(it))
            assertFalse(DeviceControlPolicy.mayInteractWithApp(it))
        }
    }

    @Test fun permitsOrdinaryAppsButRejectsBlankPackage() {
        assertTrue(DeviceControlPolicy.mayInteractWithApp(DeviceAppTarget("com.example.calendar", "Calendar")))
        assertFalse(DeviceControlPolicy.mayInteractWithApp(DeviceAppTarget("")))
    }

    @Test fun eachOperationNeedsItsOwnPermission() {
        DeviceOperation.values().forEach { operation ->
            assertFalse(DeviceControlPolicy.mayExecute(operation, emptySet(), true))
        }
    }

    @Test fun destructiveAndExternalActionsNeedConfirmation() {
        assertFalse(DeviceControlPolicy.mayExecute(DeviceOperation.DELETE_LOCAL_DATA, setOf(DevicePermission.FILE_DELETE), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.DELETE_LOCAL_DATA, setOf(DevicePermission.FILE_DELETE), true))
        assertFalse(DeviceControlPolicy.mayExecute(DeviceOperation.SEND_DATA_OUTSIDE_DEVICE, setOf(DevicePermission.EXTERNAL_SHARING), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.SEND_DATA_OUTSIDE_DEVICE, setOf(DevicePermission.EXTERNAL_SHARING), true))
    }

    @Test fun routineActionsNeedNoPerStepConfirmation() {
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.OPEN_APP, setOf(DevicePermission.APP_LAUNCH), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.READ_LOCAL_DATA, setOf(DevicePermission.FILE_READ), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.CREATE_OR_EDIT_LOCAL_DATA, setOf(DevicePermission.FILE_WRITE), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.CHANGE_DEVICE_SETTING, setOf(DevicePermission.DEVICE_SETTINGS), false))
    }
}
