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
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

/** Only explicit, foreground, on-device speech. Never falls back to a remote recognizer. */
internal class LocalVoice(
    private val activity: Activity,
    private val status: (String) -> Unit,
    private val draft: (String) -> Unit,
    private val phase: (AvatarState) -> Unit
) {
    private var recognizer: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ready = false
    private var closed = false
    @Volatile private var initializationResult = "pending"
    @Volatile private var lastRecognitionIssue = "none"
    @Volatile private var lastSpeechIssue = "none"
    @Volatile private var selectedVoiceLocale = "none"
    private val utterances=UtteranceSession()
    private val main=Handler(Looper.getMainLooper())

    fun initialize() {
        if (closed || tts != null) return
        tts = TextToSpeech(activity.applicationContext) { result ->
            Handler(Looper.getMainLooper()).post {
                if (!closed) {
                    ready = result == TextToSpeech.SUCCESS
                    initializationResult = if (ready) "success" else "failure:$result"
                    if(ready) tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) {
                            main.post { if(!closed && utterances.accepts(utteranceId)) phase(AvatarState.SPEAKING) }
                        }
                        override fun onDone(utteranceId: String?) {
                            main.post { if(!closed && utterances.isLast(utteranceId)) { utterances.clear(); phase(AvatarState.IDLE) } }
                        }
                        @Deprecated("Android legacy callback")
                        override fun onError(utteranceId: String?) { speechError(utteranceId) }
                        override fun onError(utteranceId: String?, errorCode: Int) { speechError(utteranceId) }
                        override fun onStop(utteranceId: String?, interrupted: Boolean) {
                            main.post { if(utterances.accepts(utteranceId)) { utterances.clear(); phase(AvatarState.IDLE) } }
                        }
                    })
                }
            }
        }
    }

    fun listen(language: String) {
        if (closed) return
        stop()
        if (Build.VERSION.SDK_INT < 31 ||
            !SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)) {
            lastRecognitionIssue = "on_device_unavailable_or_api_below_31"
            status("التعرف الصوتي المحلي غير متاح على هذا الجهاز. استخدم الكتابة. / On-device speech unavailable.")
            return
        }
        try {
            val current = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity)
            recognizer = current
            current.setRecognitionListener(object : RecognitionListener {
                override fun onReadyForSpeech(params: Bundle?) {
                    if (recognizer === current) { phase(AvatarState.LISTENING); status("اتكلم الآن / Speak now") }
                }
                override fun onBeginningOfSpeech() { if(recognizer === current) phase(AvatarState.LISTENING) }
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() { if(recognizer === current) phase(AvatarState.IDLE) }
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
                override fun onError(error: Int) {
                    if (recognizer !== current) return
                    lastRecognitionIssue = "recognizer_error:$error"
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
                    } else { lastRecognitionIssue = "empty_result"; status("لم يتم التعرف على كلام. / No speech recognized.") }
                }
            })
            current.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            })
        } catch (e: Exception) {
            lastRecognitionIssue = "start_exception:${e.javaClass.simpleName}"
            releaseRecognizer()
            status("تعذر بدء التعرف الصوتي المحلي. / Cannot start on-device speech.")
        }
    }

    fun speak(text: String) {
        if (closed || text.isBlank()) return
        stop()
        val engine = tts
        if (!ready || engine == null) {
            lastSpeechIssue = "engine_not_ready"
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
            if (selected == null) {
                lastSpeechIssue = "offline_voice_missing:$language"
                status("لا يوجد صوت محلي مثبت لهذه اللغة. / No installed offline voice for this language.")
                return
            }
            val voiceResult = engine.setVoice(selected)
            if (voiceResult != TextToSpeech.SUCCESS) {
                lastSpeechIssue = "set_voice_failed:$voiceResult"
                status("لا يوجد صوت محلي مثبت لهذه اللغة. / No installed offline voice for this language.")
                return
            }
            selectedVoiceLocale = selected.locale.toLanguageTag()
            val limit = TextToSpeech.getMaxSpeechInputLength()
            val parts = LocalSpeechPolicy.chunks(text, limit)
            if(parts.isEmpty())return
            val ids=utterances.begin(parts.size)
            for ((i, part) in parts.withIndex()) {
                val result = engine.speak(part, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD,
                    null, ids[i])
                if (result != TextToSpeech.SUCCESS) {
                    lastSpeechIssue = "speak_request_failed:$result"
                    stop()
                    status("تعذر طلب النطق المحلي. / Local speech request failed.")
                    return
                }
            }
            lastSpeechIssue = "request_accepted"
            status("تم طلب قراءة الرد بالصوت المحلي. / Offline speech requested.")
        } catch (e: Exception) {
            lastSpeechIssue = "speak_exception:${e.javaClass.simpleName}"
            stop()
            status("تعذر النطق المحلي. / Local speech unavailable.")
        }
    }

    private fun speechError(id: String?) {
        main.post {
            if(!closed && utterances.accepts(id)) {
                lastSpeechIssue = "utterance_error"
                stop()
                status("تعذر النطق المحلي / Offline speech failed")
            }
        }
    }
    fun diagnostics(): List<String> {
        val voices = runCatching { tts?.voices.orEmpty() }.getOrDefault(emptySet())
        val installedOfflineLanguages = voices.filter { !it.isNetworkConnectionRequired &&
            !it.features.orEmpty().contains("notInstalled") }.map { it.locale.language }.toSet()
        return listOf(
            "TTS initialized: ${tts != null}",
            "TTS initialization result: $initializationResult",
            "Offline Arabic voice: ${"ar" in installedOfflineLanguages}",
            "Offline English voice: ${"en" in installedOfflineLanguages}",
            "Selected voice locale: $selectedVoiceLocale",
            "Recognizer active: ${recognizer != null}",
            "Last recognition issue: $lastRecognitionIssue",
            "Last speech issue: $lastSpeechIssue"
        )
    }

    private fun releaseRecognizer() {
        val current = recognizer
        recognizer = null
        if(current!=null) phase(AvatarState.IDLE)
        runCatching { current?.cancel() }
        runCatching { current?.destroy() }
    }

    fun stop() {
        utterances.clear()
        releaseRecognizer()
        phase(AvatarState.IDLE)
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
