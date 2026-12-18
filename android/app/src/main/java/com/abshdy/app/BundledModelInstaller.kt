package com.abshdy.app

import java.io.File
import java.io.InputStream
import java.security.MessageDigest
import java.nio.file.Files
import java.nio.file.StandardCopyOption

/** Bounded streaming copy; publish only the complete, verified file. */
internal object BundledModelInstaller {
    fun install(input: InputStream, target: File, expectedBytes: Long, expectedHash: String,
                cancelled: () -> Boolean, replaceExisting: Boolean = false, progress: (Long) -> Unit = {}): Boolean {
        require(expectedBytes > 0 && expectedHash.matches(Regex("[0-9a-f]{64}")))
        if(target.exists() && !replaceExisting) return false
        val temporary=File(target.parentFile,"local-model.bundled.tmp")
        try {
            val digest=MessageDigest.getInstance("SHA-256")
            var count=0L
            var reported=0L
            input.use { source ->
                temporary.outputStream().buffered().use { output ->
                    val buffer=ByteArray(256*1024)
                    while(true) {
                        check(!cancelled())
                        val n=source.read(buffer)
                        if(n<0)break
                        if(n==0)continue
                        count+=n
                        require(count<=expectedBytes)
                        digest.update(buffer,0,n); output.write(buffer,0,n)
                        if(count-reported>=16L*1024*1024) { progress(count); reported=count }
                    }
                }
            }
            require(count==expectedBytes)
            val actual=digest.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
            require(actual==expectedHash)
            check(!cancelled())
            if(target.exists() && !replaceExisting)return false
            if(replaceExisting) Files.move(temporary.toPath(),target.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING)
            else Files.move(temporary.toPath(),target.toPath(),StandardCopyOption.ATOMIC_MOVE)
            return true
        } finally { temporary.delete() }
    }
}
