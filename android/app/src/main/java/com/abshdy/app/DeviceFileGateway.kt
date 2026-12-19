package com.abshdy.app

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import java.io.ByteArrayOutputStream
import java.io.IOException

internal sealed class DeviceFileResult {
    data class Data(val bytes: ByteArray) : DeviceFileResult()
    object Success : DeviceFileResult()
    object MissingPermission : DeviceFileResult()
    object InvalidUri : DeviceFileResult()
    object TooLarge : DeviceFileResult()
    object ConfirmationRequired : DeviceFileResult()
    object UnsupportedProvider : DeviceFileResult()
    data class Failed(val reason: String) : DeviceFileResult()
}

/**
 * SAF-only file gateway. It operates on individual content:// URIs selected by
 * the user and granted to this app; it never scans arbitrary storage paths.
 */
internal class DeviceFileGateway(private val context: Context) {
    private val audit by lazy { DeviceFileAuditLog(context) }

    private fun auditOutcome(result: DeviceFileResult): String = when (result) {
        is DeviceFileResult.Data -> "SUCCESS"
        DeviceFileResult.Success -> "SUCCESS"
        DeviceFileResult.MissingPermission -> "PERMISSION_DENIED"
        DeviceFileResult.InvalidUri -> "INVALID_SELECTION"
        DeviceFileResult.TooLarge -> "SIZE_LIMIT"
        DeviceFileResult.ConfirmationRequired -> "CONFIRMATION_REQUIRED"
        DeviceFileResult.UnsupportedProvider -> "PROVIDER_UNSUPPORTED"
        is DeviceFileResult.Failed -> result.reason
    }

    private fun audited(operation: String, result: DeviceFileResult): DeviceFileResult {
        audit.record(operation, auditOutcome(result))
        return result
    }
    companion object {
        const val MAX_READ_BYTES = 10 * 1024 * 1024
        const val MAX_WRITE_BYTES = 10 * 1024 * 1024
    }

    fun read(uri: Uri, grantedPermissions: Set<DevicePermission>): DeviceFileResult =
        audited("READ", readInternal(uri, grantedPermissions))

    private fun readInternal(
        uri: Uri,
        grantedPermissions: Set<DevicePermission>
    ): DeviceFileResult {
        if (!hasScopedUri(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)) {
            return DeviceFileResult.MissingPermission
        }
        if (!DeviceControlPolicy.mayExecute(
                DeviceOperation.READ_LOCAL_DATA, grantedPermissions, false
            )
        ) return DeviceFileResult.MissingPermission

        return try {
            val input = context.contentResolver.openInputStream(uri)
                ?: return DeviceFileResult.UnsupportedProvider
            input.use { stream ->
                val output = ByteArrayOutputStream()
                val buffer = ByteArray(8192)
                var total = 0
                while (true) {
                    val count = stream.read(buffer)
                    if (count < 0) break
                    total += count
                    if (total > MAX_READ_BYTES) return DeviceFileResult.TooLarge
                    output.write(buffer, 0, count)
                }
                DeviceFileResult.Data(output.toByteArray())
            }
        } catch (error: SecurityException) {
            DeviceFileResult.MissingPermission
        } catch (error: IOException) {
            DeviceFileResult.Failed("PROVIDER_IO")
        } catch (error: RuntimeException) {
            DeviceFileResult.Failed("PROVIDER_ERROR")
        }
    }

    fun write(uri: Uri, bytes: ByteArray, grantedPermissions: Set<DevicePermission>): DeviceFileResult =
        audited("WRITE", writeInternal(uri, bytes, grantedPermissions))

    private fun writeInternal(
        uri: Uri,
        bytes: ByteArray,
        grantedPermissions: Set<DevicePermission>
    ): DeviceFileResult {
        if (bytes.size > MAX_WRITE_BYTES) return DeviceFileResult.TooLarge
        if (!hasScopedUri(uri, Intent.FLAG_GRANT_WRITE_URI_PERMISSION)) {
            return DeviceFileResult.MissingPermission
        }
        if (!DeviceControlPolicy.mayExecute(
                DeviceOperation.CREATE_OR_EDIT_LOCAL_DATA, grantedPermissions, false
            )
        ) return DeviceFileResult.MissingPermission

        return try {
            val output = context.contentResolver.openOutputStream(uri, "rwt")
                ?: return DeviceFileResult.UnsupportedProvider
            output.use { it.write(bytes); it.flush() }
            DeviceFileResult.Success
        } catch (error: SecurityException) {
            DeviceFileResult.MissingPermission
        } catch (error: IOException) {
            DeviceFileResult.Failed(error.javaClass.simpleName)
        } catch (error: RuntimeException) {
            DeviceFileResult.Failed(error.javaClass.simpleName)
        }
    }

    fun delete(
        uri: Uri,
        grantedPermissions: Set<DevicePermission>,
        explicitlyConfirmed: Boolean
    ): DeviceFileResult = audited("DELETE", deleteInternal(uri, grantedPermissions, explicitlyConfirmed))

    private fun deleteInternal(
        uri: Uri,
        grantedPermissions: Set<DevicePermission>,
        explicitlyConfirmed: Boolean
    ): DeviceFileResult {
        if (!DeviceControlPolicy.mayExecute(
                DeviceOperation.DELETE_LOCAL_DATA, grantedPermissions, explicitlyConfirmed
            )
        ) return if (!explicitlyConfirmed) DeviceFileResult.ConfirmationRequired
            else DeviceFileResult.MissingPermission
        if (!hasScopedUri(uri, Intent.FLAG_GRANT_WRITE_URI_PERMISSION)) {
            return DeviceFileResult.MissingPermission
        }
        if (uri.scheme != "content" || !DocumentsContract.isDocumentUri(context, uri)) {
            return DeviceFileResult.InvalidUri
        }

        return try {
            if (DocumentsContract.deleteDocument(context.contentResolver, uri)) {
                DeviceFileResult.Success
            } else {
                DeviceFileResult.Failed("PROVIDER_REJECTED")
            }
        } catch (error: SecurityException) {
            DeviceFileResult.MissingPermission
        } catch (error: Exception) {
            DeviceFileResult.Failed(error.javaClass.simpleName)
        }
    }

    private fun hasScopedUri(uri: Uri, mode: Int): Boolean {
        if (uri.scheme != "content" || uri.authority.isNullOrBlank()) return false
        return context.checkUriPermission(
            uri, android.os.Process.myPid(), android.os.Process.myUid(), mode
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
    }
}
