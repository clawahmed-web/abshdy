package com.abshdy.app

/** Only fixed, non-identifying outcome labels may enter the file-operation audit log. */
internal object DeviceFileAuditPolicy {
    const val MAX_ENTRIES = 40

    fun outcome(result: DeviceFileResult): String = when (result) {
        is DeviceFileResult.Data -> "SUCCESS"
        DeviceFileResult.Success -> "SUCCESS"
        DeviceFileResult.MissingPermission -> "PERMISSION_DENIED"
        DeviceFileResult.InvalidUri -> "INVALID_SELECTION"
        DeviceFileResult.TooLarge -> "SIZE_LIMIT"
        DeviceFileResult.ConfirmationRequired -> "CONFIRMATION_REQUIRED"
        DeviceFileResult.UnsupportedProvider -> "PROVIDER_UNSUPPORTED"
        is DeviceFileResult.Failed -> when (result.reason) {
            "PROVIDER_IO" -> "PROVIDER_IO"
            "PROVIDER_REJECTED" -> "PROVIDER_REJECTED"
            else -> "PROVIDER_ERROR"
        }
    }
}
