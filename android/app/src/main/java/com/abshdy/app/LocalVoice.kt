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
    private val utterances=UtteranceSession()
    private val main=Handler(Looper.getMainLooper())
    private var listenTimeout: Runnable? = null
    private var speechTimeout: Runnable? = null
    private var activeSpeech: String? = null
    private var speechCompletion: ((Boolean)->Unit)?=null
    private var lastEvent="idle"
    fun diagnostics():String = "TTS ready: $ready; speech event: $lastEvent"
    fun offlineVoiceAvailability(language:String):String {
        val engine=tts ?: return "not initialized"
        if(!ready)return "engine not ready"
        return runCatching {
            engine.voices.orEmpty().filter {
                LocalSpeechPolicy.isInstalledOfflineVoice(
                    language, it.locale.language, it.isNetworkConnectionRequired, it.features.orEmpty()
                )
            }.sortedByDescending { it.quality }.firstOrNull()?.let { "available (${it.locale.toLanguageTag()})" }
                ?: "not installed"
        }.getOrDefault("status unavailable")
    }
    private fun clearSpeechState(){
        speechTimeout?.let { main.removeCallbacks(it) };speechTimeout=null
        activeSpeech=null;speechCompletion=null;utterances.clear()
    }

    fun initialize() {
        if (closed || tts != null) return
        tts = TextToSpeech(activity.applicationContext) { result ->
            Handler(Looper.getMainLooper()).post {
                if (!closed) {
                    ready = result == TextToSpeech.SUCCESS
                    lastEvent=if(ready)"tts-ready" else "tts-init-error-$result"
                    if(!ready){runCatching{tts?.shutdown()};tts=null}
                    if(ready) tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) {
                            main.post { if(!closed && utterances.accepts(utteranceId)) phase(AvatarState.SPEAKING) }
                        }
                        override fun onDone(utteranceId: String?) {
                            main.post { if(!closed && utterances.isLast(utteranceId)) { val callback=speechCompletion;clearSpeechState();lastEvent="tts-complete";phase(AvatarState.IDLE);status("اكتمل النطق المحلي / Offline speech completed");callback?.invoke(true) } }
                        }
                        @Deprecated("Android legacy callback")
                        override fun onError(utteranceId: String?) { speechError(utteranceId) }
                        override fun onError(utteranceId: String?, errorCode: Int) { speechError(utteranceId) }
                        override fun onStop(utteranceId: String?, interrupted: Boolean) {
                            main.post { if(utterances.accepts(utteranceId)) { val callback=speechCompletion;clearSpeechState();lastEvent="tts-stopped";phase(AvatarState.IDLE);callback?.invoke(false) } }
                        }
                    })
                }
            }
        }
    }

    fun listen(language: String,onResult:((String)->Unit)?=null,onFailure:(()->Unit)?=null) {
        if (closed) return
        stop()
        lastEvent="stt-start-$language"
        if (Build.VERSION.SDK_INT < 31 ||
            !runCatching { SpeechRecognizer.isOnDeviceRecognitionAvailable(activity) }.getOrDefault(false)) {
            lastEvent="stt-unavailable"
            status("التعرف الصوتي المحلي غير متاح على هذا الجهاز. استخدم الكتابة. / On-device speech unavailable.")
            onFailure?.invoke()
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
                    releaseRecognizer()
                    lastEvent="stt-error-$error"
                    status(LocalSpeechPolicy.recognitionError(error))
                    onFailure?.invoke()
                }
                override fun onResults(results: Bundle?) {
                    if (recognizer !== current) return
                    val value = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        ?.firstOrNull()?.trim()?.take(1500).orEmpty()
                    releaseRecognizer()
                    if (value.isNotBlank()) {
                        lastEvent="stt-complete"
                        if(onResult!=null)onResult(value) else {
                            draft(value)
                            status("راجع النص ثم اضغط إرسال. / Review your draft before sending.")
                        }
                    } else {status("لم يتم التعرف على كلام. / No speech recognized.");onFailure?.invoke()}
                }
            })
            val timeout=Runnable {
                if(recognizer===current){
                    releaseRecognizer()
                    lastEvent="stt-timeout"
                    status("انتهت مهلة الاستماع المحلي. اضغط تحدث للمحاولة مجددًا. / Listening timed out; tap Speak to retry.")
                    onFailure?.invoke()
                }
            }
            listenTimeout=timeout
            main.postDelayed(timeout,15000L)
            current.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            })
        } catch (e: Exception) {
            releaseRecognizer()
            lastEvent="stt-exception-"+e.javaClass.simpleName
            status("تعذر بدء التعرف الصوتي المحلي. / Cannot start on-device speech.")
            onFailure?.invoke()
        }
    }

    fun speak(text: String,onComplete:((Boolean)->Unit)?=null) {
        if (closed || text.isBlank()){onComplete?.invoke(false);return}
        if(activeSpeech==text){status("الرد قيد القراءة بالفعل / Already reading this reply");onComplete?.invoke(false);return}
        stop()
        val engine = tts
        if (!ready || engine == null) {
            lastEvent="tts-not-ready"
            initialize()
            status("محرك النطق المحلي غير جاهز. اضغط قراءة مجددًا بعد التجهيز. / Local TTS not ready; retry after initialization.")
            onComplete?.invoke(false)
            return
        }
        try {
            val language = LocalSpeechPolicy.languageFor(text)
            val candidates = engine.voices.orEmpty().filter {
                LocalSpeechPolicy.isInstalledOfflineVoice(
                    language, it.locale.language, it.isNetworkConnectionRequired, it.features.orEmpty()
                )
            }
            val selected = candidates.sortedWith(compareByDescending<android.speech.tts.Voice> {
                it.locale.country == if (language == "ar") "EG" else "US"
            }.thenByDescending { it.quality }).firstOrNull()
            if (selected == null || engine.setVoice(selected) != TextToSpeech.SUCCESS) {
                lastEvent="tts-no-offline-voice-$language"
                status("لا يوجد صوت محلي مثبت لهذه اللغة. / No installed offline voice for this language.")
                onComplete?.invoke(false)
                return
            }
            val limit = TextToSpeech.getMaxSpeechInputLength()
            val parts = LocalSpeechPolicy.chunks(text, limit)
            if(parts.isEmpty()){onComplete?.invoke(false);return}
            engine.setSpeechRate(1.0f)
            engine.setPitch(1.0f)
            activeSpeech=text
            speechCompletion=onComplete
            lastEvent="tts-speaking-$language"
            val ids=utterances.begin(parts.size)
            for ((i, part) in parts.withIndex()) {
                val result = engine.speak(part, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD,
                    null, ids[i])
                if (result != TextToSpeech.SUCCESS) {
                    stop()
                    status("تعذر طلب النطق المحلي. / Local speech request failed.")
                    onComplete?.invoke(false)
                    return
                }
            }
            val timeout=Runnable {
                if(activeSpeech!=null){val callback=speechCompletion;stop();lastEvent="tts-timeout";status("انتهت مهلة النطق المحلي / Local speech timed out");callback?.invoke(false)}
            }
            speechTimeout=timeout
            main.postDelayed(timeout,(text.length*150L+15000L).coerceIn(30000L,180000L))
            status("تم طلب قراءة الرد بالصوت المحلي. / Offline speech requested.")
        } catch (_: Exception) {
            stop()
            status("تعذر النطق المحلي. / Local speech unavailable.")
            onComplete?.invoke(false)
        }
    }

    private fun speechError(id: String?) {
        main.post {
            if(!closed && utterances.accepts(id)) {
                val callback=speechCompletion
                stop()
                lastEvent="tts-callback-error"
                status("تعذر النطق المحلي / Offline speech failed")
                callback?.invoke(false)
            }
        }
    }
    private fun releaseRecognizer() {
        listenTimeout?.let { main.removeCallbacks(it) }
        listenTimeout=null
        val current = recognizer
        recognizer = null
        if(current!=null) phase(AvatarState.IDLE)
        runCatching { current?.cancel() }
        runCatching { current?.destroy() }
    }

    fun stop() {
        clearSpeechState()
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
