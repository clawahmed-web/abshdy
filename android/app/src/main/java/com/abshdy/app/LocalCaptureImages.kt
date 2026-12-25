package com.abshdy.app

import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.MatrixCursor
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileNotFoundException
import java.util.UUID

internal object LocalCaptureImages {
    private val pattern = Regex("[0-9a-f-]{36}\\.jpg")
    private fun folder(context: Context) = File(context.cacheDir, "camera-input").apply { mkdirs() }
    fun cleanStale(context: Context) {
        folder(context).listFiles()?.forEach { if (pattern.matches(it.name)) it.delete() }
    }
    fun create(context: Context): Pair<File, Uri> {
        val file = File(folder(context), UUID.randomUUID().toString()+".jpg")
        check(file.createNewFile())
        return file to Uri.Builder().scheme("content").authority(context.packageName+".camera-input").appendPath(file.name).build()
    }
    fun resolve(context: Context, uri: Uri): File {
        val name = uri.pathSegments.singleOrNull()
        if (uri.authority != context.packageName+".camera-input" || name == null || !pattern.matches(name))
            throw FileNotFoundException("Invalid target")
        return File(folder(context),name).also { if (!it.isFile) throw FileNotFoundException("Missing target") }
    }
    fun encode(bitmap: Bitmap): ByteArray {
        require(LocalImageLimits.acceptsDimensions(bitmap.width,bitmap.height))
        for (quality in listOf(95,85,70,55)) {
            val out=ByteArrayOutputStream()
            check(bitmap.compress(Bitmap.CompressFormat.JPEG,quality,out))
            if (LocalImageLimits.acceptsBytes(out.size())) return out.toByteArray()
        }
        throw IllegalArgumentException("Image too large")
    }
    fun loadCamera(file: File): ByteArray {
        require(file.length() in 1L..48L*1024*1024)
        val bounds=BitmapFactory.Options().apply { inJustDecodeBounds=true }
        BitmapFactory.decodeFile(file.absolutePath,bounds)
        val w=bounds.outWidth; val h=bounds.outHeight
        require(bounds.outMimeType=="image/jpeg" && w>0 && h>0 && w.toLong()*h<=100_000_000L)
        val sample=CapturePolicy.sample(w,h)
        val bitmap=if (Build.VERSION.SDK_INT>=28) {
            ImageDecoder.decodeBitmap(ImageDecoder.createSource(file)) { decoder,_,_ ->
                decoder.allocator=ImageDecoder.ALLOCATOR_SOFTWARE
                decoder.setTargetSampleSize(sample)
            }
        } else BitmapFactory.decodeFile(file.absolutePath,BitmapFactory.Options().apply { inSampleSize=sample })
            ?: throw IllegalArgumentException("Cannot decode")
        return try { encode(bitmap) } finally { bitmap.recycle() }
    }
}

/** Private provider; only the selected camera receives temporary URI grants. */
class LocalCameraProvider : ContentProvider() {
    override fun onCreate()=true
    override fun getType(uri: Uri)="image/jpeg"
    override fun openFile(uri: Uri,mode: String): ParcelFileDescriptor {
        val file=LocalCaptureImages.resolve(requireNotNull(context),uri)
        val flags=when(mode) {
            "r" -> ParcelFileDescriptor.MODE_READ_ONLY
            "w","wt" -> ParcelFileDescriptor.MODE_WRITE_ONLY or ParcelFileDescriptor.MODE_TRUNCATE
            "rw" -> ParcelFileDescriptor.MODE_READ_WRITE
            "rwt" -> ParcelFileDescriptor.MODE_READ_WRITE or ParcelFileDescriptor.MODE_TRUNCATE
            else -> throw FileNotFoundException("Unsupported mode")
        }
        return ParcelFileDescriptor.open(file,flags)
    }
    override fun query(uri: Uri,projection: Array<out String>?,selection: String?,selectionArgs: Array<out String>?,sortOrder: String?): Cursor {
        val file=LocalCaptureImages.resolve(requireNotNull(context),uri)
        val columns=projection?.filter { it==OpenableColumns.DISPLAY_NAME || it==OpenableColumns.SIZE }?.toTypedArray()
            ?: arrayOf(OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE)
        return MatrixCursor(columns).apply { addRow(columns.map { if(it==OpenableColumns.SIZE) file.length() else file.name }) }
    }
    override fun insert(uri: Uri,values: ContentValues?): Uri?=throw UnsupportedOperationException()
    override fun delete(uri: Uri,selection: String?,selectionArgs: Array<out String>?): Int=throw UnsupportedOperationException()
    override fun update(uri: Uri,values: ContentValues?,selection: String?,selectionArgs: Array<out String>?): Int=throw UnsupportedOperationException()
}
