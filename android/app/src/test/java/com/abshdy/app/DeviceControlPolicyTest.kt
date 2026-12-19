package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test

class DeviceControlPolicyTest {
    @Test fun blocksRecognizableFinancialAppsByPackageOrLabel() {
        val targets = listOf(
            DeviceAppTarget("com.example.bank.mobile"),
            DeviceAppTarget("com.example.wallet"),
            DeviceAppTarget("com.example.app", "Vodafone Cash"),
            DeviceAppTarget("com.example.app", "InstaPay")
        )
        targets.forEach {
            assertTrue(DeviceControlPolicy.isFinancialApp(it))
            assertFalse(DeviceControlPolicy.mayInteractWithApp(it, setOf(it.packageName)))
        }
    }

    @Test fun failsClosedForUnknownAppsAndAllowsReviewedNonFinancialApps() {
        val target = DeviceAppTarget("com.example.calendar", "Calendar")
        assertFalse(DeviceControlPolicy.mayInteractWithApp(target, emptySet()))
        assertTrue(DeviceControlPolicy.mayInteractWithApp(target, setOf("com.example.calendar")))
        assertFalse(DeviceControlPolicy.mayInteractWithApp(DeviceAppTarget(""), setOf("")))
    }

    @Test fun everyOperationRequiresItsSpecificPermission() {
        DeviceOperation.values().forEach { operation ->
            assertFalse(DeviceControlPolicy.mayExecute(operation, emptySet(), true))
        }
    }

    @Test fun destructiveAndExternalActionsNeedFreshConfirmation() {
        assertFalse(DeviceControlPolicy.mayExecute(DeviceOperation.DELETE_LOCAL_DATA, setOf(DevicePermission.FILE_DELETE), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.DELETE_LOCAL_DATA, setOf(DevicePermission.FILE_DELETE), true))
        assertFalse(DeviceControlPolicy.mayExecute(DeviceOperation.SEND_DATA_OUTSIDE_DEVICE, setOf(DevicePermission.EXTERNAL_SHARING), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.SEND_DATA_OUTSIDE_DEVICE, setOf(DevicePermission.EXTERNAL_SHARING), true))
    }

    @Test fun routineScopedActionsNeedNoPerStepConfirmation() {
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.OPEN_APP, setOf(DevicePermission.APP_LAUNCH), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.READ_LOCAL_DATA, setOf(DevicePermission.FILE_READ), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.CREATE_OR_EDIT_LOCAL_DATA, setOf(DevicePermission.FILE_WRITE), false))
        assertTrue(DeviceControlPolicy.mayExecute(DeviceOperation.CHANGE_DEVICE_SETTING, setOf(DevicePermission.DEVICE_SETTINGS), false))
    }
    @Test fun auditOutcomesAreFixedAndNeverExposeFailureDetails() {
        assertEquals("SUCCESS", DeviceFileAuditPolicy.outcome(DeviceFileResult.Success))
        assertEquals("SUCCESS", DeviceFileAuditPolicy.outcome(DeviceFileResult.Data(byteArrayOf(1))))
        assertEquals("PERMISSION_DENIED", DeviceFileAuditPolicy.outcome(DeviceFileResult.MissingPermission))
        assertEquals("INVALID_SELECTION", DeviceFileAuditPolicy.outcome(DeviceFileResult.InvalidUri))
        assertEquals("SIZE_LIMIT", DeviceFileAuditPolicy.outcome(DeviceFileResult.TooLarge))
        assertEquals("CONFIRMATION_REQUIRED", DeviceFileAuditPolicy.outcome(DeviceFileResult.ConfirmationRequired))
        assertEquals("PROVIDER_UNSUPPORTED", DeviceFileAuditPolicy.outcome(DeviceFileResult.UnsupportedProvider))
        assertEquals("PROVIDER_IO", DeviceFileAuditPolicy.outcome(DeviceFileResult.Failed("PROVIDER_IO")))
        assertEquals("PROVIDER_REJECTED", DeviceFileAuditPolicy.outcome(DeviceFileResult.Failed("PROVIDER_REJECTED")))
        assertEquals("PROVIDER_ERROR", DeviceFileAuditPolicy.outcome(DeviceFileResult.Failed("/private/user/document.txt")))
        assertEquals(40, DeviceFileAuditPolicy.MAX_ENTRIES)
    }

}
