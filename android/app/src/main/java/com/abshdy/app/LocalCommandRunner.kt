package com.abshdy.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.media.AudioManager
import android.os.BatteryManager
import android.os.StatFs
import android.provider.Settings
import java.text.DateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

/** Only user-triggered, foreground commands. The LLM is never an execution source. */
internal class LocalCommandRunner(private val activity: Activity, private val show: (String) -> Unit) {
    fun run(input: String) {
        val command = LocalCommandPolicy.parse(input)
        if (command == null) {
            show("أمر غير مدعوم. راجع قائمة الأوامر / Unsupported command. See command help.")
            return
        }
        if (command.needsConfirmation) {
            val percent = command.percent ?: return
            AlertDialog.Builder(activity)
                .setTitle("تغيير صوت الوسائط / Change media volume")
                .setMessage("ضبط مستوى صوت الوسائط إلى $percent%؟")
                .setNegativeButton("إلغاء / Cancel", null)
                .setPositiveButton("تأكيد / Confirm") { _, _ -> execute(command) }
                .show()
        } else execute(command)
    }

    private fun execute(command: LocalCommand) {
        try {
            when (command.action) {
                LocalAction.TIME -> show(DateFormat.getTimeInstance(DateFormat.SHORT).format(Date()))
                LocalAction.DATE -> show(DateFormat.getDateInstance(DateFormat.FULL).format(Date()))
                LocalAction.BATTERY -> {
                    val battery = activity.getSystemService(BatteryManager::class.java)
                    val n = battery?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
                    show(if (n != null && n in 0..100) "البطارية / Battery: $n%" else "تعذر قياس البطارية / Battery unavailable")
                }
                LocalAction.STORAGE -> {
                    val stat = StatFs(activity.filesDir.absolutePath)
                    val gib = 1024.0 * 1024 * 1024
                    show(String.format(Locale.ROOT, "المساحة المتاحة / Available storage: %.2f / %.2f GiB", stat.availableBytes / gib, stat.totalBytes / gib))
                }
                LocalAction.SETTINGS -> launch(Settings.ACTION_SETTINGS)
                LocalAction.WIFI -> launch(Settings.ACTION_WIFI_SETTINGS)
                LocalAction.BLUETOOTH -> launch(Settings.ACTION_BLUETOOTH_SETTINGS)
                LocalAction.DISPLAY -> launch(Settings.ACTION_DISPLAY_SETTINGS)
                LocalAction.SOUND -> launch(Settings.ACTION_SOUND_SETTINGS)
                LocalAction.MEDIA_VOLUME -> {
                    val audio = activity.getSystemService(AudioManager::class.java)
                    if (audio == null || audio.isVolumeFixed) {
                        show("مستوى الصوت غير قابل للتغيير / Fixed or unavailable volume")
                        return
                    }
                    val stream = AudioManager.STREAM_MUSIC
                    val max = audio.getStreamMaxVolume(stream)
                    val min = if (android.os.Build.VERSION.SDK_INT >= 28) audio.getStreamMinVolume(stream) else 0
                    if (max <= min) {
                        show("تعذر قياس مستوى الصوت / Volume range unavailable")
                        return
                    }
                    val p = command.percent ?: return
                    val target = (min + (max - min) * p / 100.0).roundToInt().coerceIn(min, max)
                    audio.setStreamVolume(stream, target, 0)
                    val actual = audio.getStreamVolume(stream)
                    val actualPercent = ((actual - min) * 100.0 / (max - min)).roundToInt().coerceIn(0, 100)
                    show(if (actual == target) "صوت الوسائط / Media volume: $actualPercent%" else "لم يتغير إلى المستوى المطلوب / Requested level not reached: $actualPercent%")
                }
            }
        } catch (_: Exception) {
            show("تعذر تنفيذ الأمر على هذا الجهاز / Command unavailable on this device")
        }
    }

    private fun launch(action: String) {
        activity.startActivity(Intent(action))
        // Android does not provide a readback for the external settings screen.
        show("تم طلب فتح الإعدادات / Settings launch requested")
    }

    companion object {
        const val HELP = "الوقت / time\nالتاريخ / date\nالبطارية / battery\nمساحة التخزين / storage\nافتح الإعدادات / open settings\nافتح إعدادات الواي فاي / wifi settings\nافتح إعدادات البلوتوث / bluetooth settings\nافتح إعدادات الشاشة / display settings\nافتح إعدادات الصوت / sound settings\nصوت الوسائط ٥٠ / volume 50\n\nاكتب أمرًا واحدًا أو استخدم الإملاء ثم اضغط تنفيذ أمر. لا يُنفذ رد النموذج كأمر."
    }
}
