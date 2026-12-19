package com.abshdy.app

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager

internal enum class AppLaunchResult {
    LAUNCHED,
    DISABLED_BY_USER,
    BLOCKED_FINANCIAL_APP,
    NOT_REVIEWED,
    APP_NOT_FOUND,
    NO_LAUNCH_ACTIVITY,
    LAUNCH_FAILED
}

/**
 * Narrow Android gateway for opening an installed app.
 *
 * It does not click controls, read another app's screen, bypass its security, or
 * interact with banking/payment apps. Only packages in a reviewed non-financial
 * catalogue supplied by the caller can be opened by the assistant.
 */
internal class DeviceAppLaunchGateway(private val context: Context) {
    fun launch(
        packageName: String,
        appLaunchEnabled: Boolean,
        reviewedNonFinancialPackages: Set<String>
    ): AppLaunchResult {
        if (!appLaunchEnabled) return AppLaunchResult.DISABLED_BY_USER

        val normalizedPackage = packageName.trim().lowercase()
        if (normalizedPackage.isBlank()) return AppLaunchResult.APP_NOT_FOUND

        val appInfo = try {
            context.packageManager.getApplicationInfo(normalizedPackage, 0)
        } catch (_: PackageManager.NameNotFoundException) {
            return AppLaunchResult.APP_NOT_FOUND
        } catch (_: RuntimeException) {
            return AppLaunchResult.LAUNCH_FAILED
        }

        val label = runCatching {
            context.packageManager.getApplicationLabel(appInfo).toString()
        }.getOrDefault("")

        val target = DeviceAppTarget(normalizedPackage, label)
        if (DeviceControlPolicy.isFinancialApp(target)) {
            return AppLaunchResult.BLOCKED_FINANCIAL_APP
        }
        if (!DeviceControlPolicy.mayInteractWithApp(target, reviewedNonFinancialPackages)) {
            return AppLaunchResult.NOT_REVIEWED
        }
        if (!DeviceControlPolicy.mayExecute(
                DeviceOperation.OPEN_APP,
                setOf(DevicePermission.APP_LAUNCH),
                explicitlyConfirmed = false
            )
        ) return AppLaunchResult.DISABLED_BY_USER

        val launchIntent = try {
            context.packageManager.getLaunchIntentForPackage(normalizedPackage)
        } catch (_: RuntimeException) {
            return AppLaunchResult.LAUNCH_FAILED
        } ?: return AppLaunchResult.NO_LAUNCH_ACTIVITY

        return try {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(launchIntent)
            AppLaunchResult.LAUNCHED
        } catch (_: SecurityException) {
            AppLaunchResult.LAUNCH_FAILED
        } catch (_: RuntimeException) {
            AppLaunchResult.LAUNCH_FAILED
        }
    }
}
