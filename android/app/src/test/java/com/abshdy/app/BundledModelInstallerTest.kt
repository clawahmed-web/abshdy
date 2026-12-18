package com.abshdy.app

import org.junit.Assert.*
import org.junit.Test
import java.nio.file.Files
import java.io.ByteArrayInputStream
import java.security.MessageDigest

class BundledModelInstallerTest {
    private val bytes="test model bytes".toByteArray()
    private val hash=MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it.toInt() and 255) }
    @Test fun copiesVerifiedBytesAndPreservesExistingModel() {
        val folder=Files.createTempDirectory("bundle-test").toFile()
        try {
            val file=folder.resolve("model.litertlm")
            assertTrue(BundledModelInstaller.install(ByteArrayInputStream(bytes),file,bytes.size.toLong(),hash,{false}))
            assertArrayEquals(bytes,file.readBytes())
            assertFalse(BundledModelInstaller.install(ByteArrayInputStream(byteArrayOf(1)),file,bytes.size.toLong(),hash,{false}))
            assertArrayEquals(bytes,file.readBytes())
        } finally { folder.deleteRecursively() }
    }
    @Test fun explicitReplacementPreservesOldBytesUntilVerified() {
        val folder=Files.createTempDirectory("bundle-upgrade").toFile()
        try {
            val file=folder.resolve("model.litertlm")
            val original="old model".toByteArray()
            file.writeBytes(original)
            assertTrue(runCatching { BundledModelInstaller.install(ByteArrayInputStream(byteArrayOf(1)),file,bytes.size.toLong(),hash,{false},replaceExisting=true) }.isFailure)
            assertArrayEquals(original,file.readBytes())
            assertTrue(runCatching { BundledModelInstaller.install(ByteArrayInputStream(bytes),file,bytes.size.toLong(),hash,{true},replaceExisting=true) }.isFailure)
            assertArrayEquals(original,file.readBytes())
            assertTrue(BundledModelInstaller.install(ByteArrayInputStream(bytes),file,bytes.size.toLong(),hash,{false},replaceExisting=true))
            assertArrayEquals(bytes,file.readBytes())
        } finally { folder.deleteRecursively() }
    }
    @Test fun rejectsCorruptTruncatedOversizeAndCancelledCopies() {
        val folder=Files.createTempDirectory("bundle-test").toFile()
        try {
            val file=folder.resolve("model.litertlm")
            for((data,cancel) in listOf(bytes.copyOf(1) to false,bytes+byteArrayOf(1) to false,bytes.map { 0.toByte() }.toByteArray() to false,bytes to true)) {
                val result=runCatching { BundledModelInstaller.install(ByteArrayInputStream(data),file,bytes.size.toLong(),hash,{cancel}) }
                assertTrue(result.isFailure)
                assertFalse(file.exists())
                assertFalse(folder.resolve("local-model.bundled.tmp").exists())
            }
        } finally { folder.deleteRecursively() }
    }
}
