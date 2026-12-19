package com.abshdy.app

/**
 * Central safety policy for the future Android device-control engine.
 *
 * This policy is deliberately separate from UI and Android execution APIs so it can be
 * tested without a device. It is a first guard, not a claim that package-name heuristics
 * can identify every financial app. The runtime must also use a maintained package
 * denylist and fail closed when an app cannot be classified safely.
 */
internal enum class DeviceOperation {
    OPEN_APP,
    READ_LOCAL_DATA,
    CREATE_OR_EDIT_LOCAL_DATA,
    DELETE_LOCAL_DATA,
    CHANGE_DEVICE_SETTING,
    SEND_DATA_OUTSIDE_DEVICE
}

internal enum class DevicePermission {
    APP_LAUNCH,
    FILE_READ,
    FILE_WRITE,
    FILE_DELETE,
    DEVICE_SETTINGS,
    EXTERNAL_SHARING
}

internal data class DeviceAppTarget(
    val packageName: String,
    val label: String = ""
)

internal object DeviceControlPolicy {
    private val financialMarkers = setOf(
        "bank", "banking", "wallet", "finance", "financial", "fintech",
        "payment", "payments", "pay", "instapay", "vodafonecash",
        "orangecash", "etisalatcash", "wepay", "telda", "valu",
        "fawry", "aman", "masary", "cib", "qnb", "banquemisr",
        "banquemisr", "nbe", "nationalbankofegypt", "alexbank",
        "hsbc", "adib", "mashreq", "saib", "aaib", "creditagricole",
        "abk", "fab", "bm", "meeza"
    )

    private val destructiveOperations = setOf(
        DeviceOperation.DELETE_LOCAL_DATA,
        DeviceOperation.SEND_DATA_OUTSIDE_DEVICE
    )

    /**
     * Detect obvious financial apps from package IDs or visible labels.
     * Production enforcement must supplement this with a reviewed package catalogue.
     */
    fun isFinancialApp(target: DeviceAppTarget): Boolean {
        val identity = normalize(target.packageName) + normalize(target.label)
        return financialMarkers.any { marker -> identity.contains(marker) }
    }

    /** Financial apps are excluded from all assistant-driven interaction, not just payments. */
    fun mayInteractWithApp(target: DeviceAppTarget): Boolean =
        target.packageName.isNotBlank() && !isFinancialApp(target)

    fun requiredPermission(operation: DeviceOperation): DevicePermission = when (operation) {
        DeviceOperation.OPEN_APP -> DevicePermission.APP_LAUNCH
        DeviceOperation.READ_LOCAL_DATA -> DevicePermission.FILE_READ
        DeviceOperation.CREATE_OR_EDIT_LOCAL_DATA -> DevicePermission.FILE_WRITE
        DeviceOperation.DELETE_LOCAL_DATA -> DevicePermission.FILE_DELETE
        DeviceOperation.CHANGE_DEVICE_SETTING -> DevicePermission.DEVICE_SETTINGS
        DeviceOperation.SEND_DATA_OUTSIDE_DEVICE -> DevicePermission.EXTERNAL_SHARING
    }

    /**
     * Routine, scoped actions can run without a confirmation on every step.
     * Destructive or externally visible actions always require a fresh confirmation.
     */
    fun mayExecute(
        operation: DeviceOperation,
        grantedPermissions: Set<DevicePermission>,
        explicitlyConfirmed: Boolean
    ): Boolean {
        if (requiredPermission(operation) !in grantedPermissions) return false
        return operation !in destructiveOperations || explicitlyConfirmed
    }

    private fun normalize(value: String): String =
        value.lowercase().filter { it.isLetterOrDigit() }
}
