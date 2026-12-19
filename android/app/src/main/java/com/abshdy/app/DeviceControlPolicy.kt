package com.abshdy.app

/**
 * Central safety policy for the future Android device-control engine.
 *
 * Package-name markers are only a secondary financial-app detector. App interaction
 * fails closed unless the package is also present in a reviewed non-financial catalogue.
 * The production catalogue must be maintained and tested against Egyptian banks,
 * wallets and payment apps before broad device control is enabled.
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
        "nbe", "nationalbankofegypt", "alexbank", "hsbc", "adib",
        "mashreq", "saib", "aaib", "creditagricole", "abk", "fab", "meeza"
    )

    private val destructiveOperations = setOf(
        DeviceOperation.DELETE_LOCAL_DATA,
        DeviceOperation.SEND_DATA_OUTSIDE_DEVICE
    )

    /** Secondary detection; this cannot replace a reviewed financial-app package catalogue. */
    fun isFinancialApp(target: DeviceAppTarget): Boolean {
        val identity = normalize(target.packageName) + normalize(target.label)
        return financialMarkers.any { marker -> identity.contains(marker) }
    }

    /**
     * Fail closed: the app must be reviewed as non-financial and must not match a
     * financial marker. Unknown apps are not eligible for assistant-driven interaction.
     */
    fun mayInteractWithApp(
        target: DeviceAppTarget,
        reviewedNonFinancialPackages: Set<String>
    ): Boolean {
        val packageName = target.packageName.trim().lowercase()
        if (packageName.isBlank() || isFinancialApp(target)) return false
        return reviewedNonFinancialPackages.any { it.trim().lowercase() == packageName }
    }

    fun requiredPermission(operation: DeviceOperation): DevicePermission = when (operation) {
        DeviceOperation.OPEN_APP -> DevicePermission.APP_LAUNCH
        DeviceOperation.READ_LOCAL_DATA -> DevicePermission.FILE_READ
        DeviceOperation.CREATE_OR_EDIT_LOCAL_DATA -> DevicePermission.FILE_WRITE
        DeviceOperation.DELETE_LOCAL_DATA -> DevicePermission.FILE_DELETE
        DeviceOperation.CHANGE_DEVICE_SETTING -> DevicePermission.DEVICE_SETTINGS
        DeviceOperation.SEND_DATA_OUTSIDE_DEVICE -> DevicePermission.EXTERNAL_SHARING
    }

    /** Routine scoped actions avoid per-step prompts; destructive/external actions need confirmation. */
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
