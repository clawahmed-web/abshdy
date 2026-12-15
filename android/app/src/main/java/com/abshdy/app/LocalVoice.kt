package com.abshdy.app

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import java.util.Locale

/** Only explicit, foreground, on-device speech. Never falls back to a remote recognizer. */
internal class LocalVoice(
    private val activity: Activity,
    private val status: (String) -> Unit,
    private val draft: (String) -> Unit
) {
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ready = false
    private var closed = false

    fun initialize() {
        if (closed || tts != null) return
        tts = TextToSpeech(activity.applicationContext) { result ->
            Handler(Looper.getMainLooper()).post {
                if (!closed) ready = result == TextToSpeech.SUCCESS
            }
        }
    }

    fun listen(language: String) {
        if (closed) return
        stop()
        if (Build.VERSION.SDK_INT < 31 ||
            !SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)) {
            status("التعرف الصوتي المحلي غير متاح على هذا الجهاز. استخدم الكتابة. / On-device speech unavailable.")
            return
        }
        try {
            val current = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
            recognizer = current
            current.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    if (recognizer === current) status("اتكلم الآن / Speak now")
                }
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
                override fun onError(error: Int) {
                    if (recognizer !== current) return
                    releaseRecognizer()
                    status("تعذر التعرف المحلي. تحقق من حزمة اللغة أو اكتب رسالتك. / Local speech failed ($error).")
                }
                override fun onResults(results: Bundle?) {
                    if (recognizer !== current) return
                    val value = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()?.trim()?.take(1500).orEmpty()
                    releaseRecognizer()
                    if (value.isNotBlank()) {
                        draft(value)
                        status("راجع النص ثم اضغط إرسال. / Review your draft before sending.")
                    } else status("لم يتم التعرف على كلام. / No speech recognized.")
                }
            })
            current.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            })
        } catch (_: Exception) {
            releaseRecognizer()
            status("تعذر بدء التعرف الصوتي المحلي. / Cannot start on-device speech.")
        }
    }

    fun speak(text: String) {
        if (closed || text.isBlank()) return
        stop()
        val engine = tts
        if (!ready || engine == null) {
            status("محرك النطق المحلي غير جاهز. / Local speech engine not ready.")
            return
        }
        try {
            val language = LocalSpeechPolicy.languageFor(text)
            val candidates = engine.voices.orEmpty().filter {
                it.locale.language == language && !it.isNetworkConnectionRequired &&
                    !it.features.orEmpty().contains("notInstalled")
            }
            val selected = candidates.sortedWith(compareByDescending<android.speech.tts.Voice> {
                it.locale.country == if (language == "ar") "EG" else "US"
            }.thenByDescending { it.quality }).firstOrNull()
            if (selected == null || engine.setVoice(selected) != TextToSpeech.SUCCESS) {
                status("لا يوجد صوت محلي مثبت لهذه اللغة. / No installed offline voice for this language.")
                return
            }
            val limit = TextToSpeech.getMaxSpeechInputLength()
            val parts = LocalSpeechPolicy.chunks(text, limit)
            for ((i, part) in parts.withIndex()) {
                val result = engine.speak(part, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD,
                    null, "abshdy-local-$i")
                if (result != TextToSpeech.SUCCESS) {
                    engine.stop()
                    status("تعذر طلب النطق المحلي. / Local speech request failed.")
                    return
                }
            }
            status("تم طلب قراءة الرد بالصوت المحلي. / Offline speech requested.")
        } catch (_: Exception) {
            status("تعذر النطق المحلي. / Local speech unavailable.")
        }
    }

    private fun releaseRecognizer() {
        val current = recognizer
        recognizer = null
        runCatching { current?.cancel() }
        runCatching { current?.destroy() }
    }

    fun stop() {
        releaseRecognizer()
        runCatching { tts?.stop() }
    }

    fun close() {
        closed = true
        stop()
        runCatching { tts?.shutdown() }
        tts = null
        ready = false
    }
}
