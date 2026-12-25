package com.abshdy.app

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.util.DisplayMetrics
import android.view.WindowManager
import java.nio.ByteBuffer
import kotlin.math.roundToInt

/** Fresh Android consent per session; one frame, no recording, no persistent file. */
class LocalScreenService : Service() {
    private val main=Handler(Looper.getMainLooper())
    private var token: String?=null
    private var projection: MediaProjection?=null
    private var display: VirtualDisplay?=null
    private var reader: ImageReader?=null
    private var finished=false
    private val callback=object : MediaProjection.Callback() {
        override fun onStop() { finish(null,"Sharing stopped / توقفت المشاركة") }
    }
    override fun onBind(intent: Intent?): IBinder?=null

    @Suppress("DEPRECATION")
    override fun onStartCommand(intent: Intent?,flags: Int,startId: Int): Int {
        if(intent?.action==STOP) { finish(null,"Capture cancelled / تم الإلغاء"); return START_NOT_STICKY }
        if(token!=null) return START_NOT_STICKY
        val request=intent ?: run { stopSelf(); return START_NOT_STICKY }
        val id=request.getStringExtra(TOKEN)
        if(id==null || !slot.active(id)) { stopSelf(); return START_NOT_STICKY }
        token=id
        try {
            val note=notification()
            if(Build.VERSION.SDK_INT>=29) startForeground(208,note,ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
            else startForeground(208,note)
            val grant=if(Build.VERSION.SDK_INT>=33) request.getParcelableExtra(GRANT,Intent::class.java)
                else request.getParcelableExtra<Intent>(GRANT)
            val manager=requireNotNull(getSystemService(MediaProjectionManager::class.java))
            val active=requireNotNull(manager.getMediaProjection(Activity.RESULT_OK,requireNotNull(grant)))
            projection=active
            active.registerCallback(callback,main)
            val metrics=DisplayMetrics()
            requireNotNull(getSystemService(WindowManager::class.java)).defaultDisplay.getRealMetrics(metrics)
            val ratio=minOf(1.0,1920.0/maxOf(metrics.widthPixels,metrics.heightPixels))
            val w=(metrics.widthPixels*ratio).roundToInt().coerceAtLeast(1)
            val h=(metrics.heightPixels*ratio).roundToInt().coerceAtLeast(1)
            require(LocalImageLimits.acceptsDimensions(w,h))
            val input=ImageReader.newInstance(w,h,PixelFormat.RGBA_8888,2)
            reader=input
            val earliest=SystemClock.elapsedRealtime()+4000
            input.setOnImageAvailableListener({ source ->
                try {
                    val image=source.acquireLatestImage() ?: return@setOnImageAvailableListener
                    var bytes: ByteArray?=null
                    image.use {
                        if(!finished && SystemClock.elapsedRealtime()>=earliest) {
                            val p=it.planes[0]
                            require(p.pixelStride==4 && p.rowStride>=w*4)
                            val packed=ByteBuffer.allocateDirect(w*h*4)
                            for(y in 0 until h) {
                                val row=p.buffer.duplicate()
                                row.position(y*p.rowStride); row.limit(y*p.rowStride+w*4)
                                packed.put(row)
                            }
                            packed.rewind()
                            val bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888)
                            try { bitmap.copyPixelsFromBuffer(packed); bytes=LocalCaptureImages.encode(bitmap) }
                            finally { bitmap.recycle() }
                        }
                    }
                    if(bytes!=null) finish(bytes,"Screen captured / تم التقاط الشاشة")
                } catch(_: Exception) { finish(null,"Capture failed / تعذر الالتقاط") }
                catch(_: OutOfMemoryError) { finish(null,"Insufficient memory / الذاكرة غير كافية") }
            },main)
            display=active.createVirtualDisplay("Abshdy one-shot",w,h,metrics.densityDpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,input.surface,null,main)
            main.postDelayed({ finish(null,"Capture timed out / انتهت المهلة") },12000)
        } catch(_: Exception) { finish(null,"Screen sharing unavailable / تعذر بدء المشاركة") }
        return START_NOT_STICKY
    }
    private fun notification(): Notification {
        requireNotNull(getSystemService(NotificationManager::class.java)).createNotificationChannel(
            NotificationChannel("abshdy_capture","Abshdy screen capture",NotificationManager.IMPORTANCE_LOW))
        val cancel=PendingIntent.getService(this,209,Intent(this,LocalScreenService::class.java).setAction(STOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        return Notification.Builder(this,"abshdy_capture").setSmallIcon(android.R.drawable.ic_menu_camera)
            .setContentTitle("Abshdy: one screen capture").setContentText("One frame after 4 seconds. Return to Abshdy to review.")
            .setOngoing(true).addAction(Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"Cancel",cancel).build()).build()
    }
    private fun finish(bytes: ByteArray?,message: String) {
        if(finished) return
        finished=true
        token?.let { id ->
            if(slot.complete(id,ScreenResult(bytes,message))) Handler(Looper.getMainLooper()).postDelayed({ slot.expire(id) },120000)
        }
        cleanup(); stopSelf()
    }
    private fun cleanup() {
        main.removeCallbacksAndMessages(null)
        runCatching { reader?.setOnImageAvailableListener(null,null) }
        runCatching { display?.release() }; display=null
        runCatching { reader?.close() }; reader=null
        runCatching { projection?.unregisterCallback(callback) }
        runCatching { projection?.stop() }; projection=null
        stopForeground(STOP_FOREGROUND_REMOVE)
    }
    override fun onDestroy() {
        if(!finished) {
            finished=true
            token?.let { slot.complete(it,ScreenResult(null,"Capture stopped / تم إيقاف الالتقاط")) }
            cleanup()
        }
        super.onDestroy()
    }
    companion object {
        internal val slot=ScreenSlot({SystemClock.elapsedRealtime()})
        const val TOKEN="capture_token"
        const val GRANT="projection_grant"
        const val STOP="cancel_capture"
    }
}
