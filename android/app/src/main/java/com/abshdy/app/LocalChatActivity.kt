package com.abshdy.app

import android.app.Activity
import android.Manifest
import android.content.pm.PackageManager
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.graphics.BitmapFactory
import android.graphics.Bitmap
import android.media.projection.MediaProjectionManager
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.content.ClipData
import android.content.ClipboardManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Message
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Backend
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

/** Offline text preview. No WebView, HTTP client or remote inference in this activity. */
class LocalChatActivity : Activity() {
    private val worker = Executors.newSingleThreadExecutor()
    private val prefs by lazy { getSharedPreferences("local_chat", MODE_PRIVATE) }
    private val model by lazy { File(filesDir, "local-model.litertlm") }
    private var engine: Engine? = null
    private var engineUsesVision = false
    private lateinit var imageButton: Button
    private lateinit var voice: LocalVoice
    private lateinit var mic: Button
    private lateinit var readReply: Button
    private lateinit var commandButton: Button
    private var pendingLanguage: String? = null
    private var pendingVisionCode: Int? = null
    private var cameraFile: File? = null
    private var cameraUri: Uri? = null
    private var screenToken: String? = null
    private var screenRequest: VisionRequest? = null
    private val screenHandler=Handler(Looper.getMainLooper())
    private val pollScreen=object : Runnable {
        override fun run() {
            val id=screenToken ?: return
            val result=LocalScreenService.slot.take(id)
            if(result==null) { screenHandler.postDelayed(this,350); return }
            screenToken=null
            val request=screenRequest; screenRequest=null
            setBusy(false,result.message)
            val bytes=result.bytes
            if(request!=null && bytes!=null && !disposed) {
                val preview=BitmapFactory.decodeByteArray(bytes,0,bytes.size) ?: run { status.text="Invalid capture / لقطة غير صالحة"; return }
                val view=android.widget.ImageView(this@LocalChatActivity).apply {
                    setImageBitmap(preview); adjustViewBounds=true; contentDescription="Screen capture preview"
                }
                val dialog=AlertDialog.Builder(this@LocalChatActivity).setTitle("تحليل لقطة الشاشة؟ / Analyze capture?")
                    .setView(view).setMessage("لقطة واحدة فقط؛ انتهت المشاركة. / Sharing ended.")
                    .setNegativeButton("إلغاء",null)
                    .setPositiveButton("تحليل / Analyze") { _,_ -> analyzeImage(request) { bytes } }.create()
                dialog.setOnDismissListener { preview.recycle() }
                dialog.show()
            }
        }
    }
    private lateinit var avatar: AssistantAvatarView
    private lateinit var avatarTitle: TextView
    private lateinit var avatarStatus: TextView
    private lateinit var avatarProfile: AvatarProfile
    private var voicePhase=AvatarState.IDLE
    private var inference=false
    private var busy = false
    @Volatile private var disposed = false
    private lateinit var status: TextView
    private lateinit var transcript: TextView
    private lateinit var question: EditText
    private lateinit var send: Button
    private lateinit var install: Button
    private lateinit var modelGuide: Button
    private lateinit var clear: Button
    private lateinit var deleteModel: Button
    private lateinit var scroll: ScrollView
    private val history = mutableListOf<Pair<String, String>>()
    private val maxModelBytes = 4L * 1024 * 1024 * 1024
    private val dark = Color.rgb(12,17,28)
    private val light = Color.rgb(238,242,246)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        LocalCaptureImages.cleanStale(this)
        window.statusBarColor = dark
        window.navigationBarColor = dark
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(dark)
        }
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            root.setOnApplyWindowInsetsListener { v, insets ->
                val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                val ime = insets.getInsets(WindowInsets.Type.ime())
                v.setPadding(dp(12)+bars.left, dp(12)+bars.top, dp(12)+bars.right, dp(8)+maxOf(bars.bottom,ime.bottom))
                insets
            }
        } else root.setPadding(dp(12),dp(12),dp(12),dp(8))
        avatarProfile=AvatarPolicy.profile(prefs.getString("avatar_name",null),prefs.getString("avatar_style",null),
            prefs.getString("avatar_accent",null),prefs.getBoolean("avatar_motion",true))
        val header=LinearLayout(this).apply { orientation=LinearLayout.HORIZONTAL; gravity=android.view.Gravity.CENTER_VERTICAL }
        avatar=AssistantAvatarView(this).apply { importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        header.addView(avatar,LinearLayout.LayoutParams(dp(68),dp(68)))
        val identity=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(8),0,0,0) }
        avatarTitle=TextView(this).apply { textSize=21f; setTextColor(light); maxLines=1; ellipsize=android.text.TextUtils.TruncateAt.END }
        avatarStatus=TextView(this).apply { textSize=13f; accessibilityLiveRegion=View.ACCESSIBILITY_LIVE_REGION_POLITE }
        identity.addView(avatarTitle); identity.addView(avatarStatus)
        header.addView(identity,LinearLayout.LayoutParams(0,-2,1f))
        header.addView(button("تخصيص / Style") { customizeAvatar() })
        root.addView(header)
        refreshAvatar()
        val toolsToggle=button("الأدوات والنموذج / Tools") {}
        root.addView(toolsToggle)
        val toolPanel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        val toolScroll=ScrollView(this).apply {
            addView(toolPanel)
            visibility=View.GONE
            isFillViewport=false
        }
        toolsToggle.setOnClickListener {
            val open=toolScroll.visibility!=View.VISIBLE
            toolScroll.visibility=if(open) View.VISIBLE else View.GONE
            toolsToggle.text=if(open) "إخفاء الأدوات / Hide tools" else "الأدوات والنموذج / Tools"
        }
        status = TextView(this).apply {
            setTextColor(light)
            textSize = 14f
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            setPadding(0,dp(8),0,dp(8))
        }
        status.maxLines=3
        root.addView(status)
        root.addView(toolScroll,LinearLayout.LayoutParams(-1,dp(160)))
        install = button("استيراد نموذج / Import model") {
            @Suppress("DEPRECATION")
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }, 901)
        }
        toolPanel.addView(install)
        modelGuide = button("موديل نصي محلي مقترح") { showRecommendedModel() }
        toolPanel.addView(modelGuide)
        imageButton = button("رؤية / كاميرا / شاشة") { chooseImageTask() }
        toolPanel.addView(imageButton)
        val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        clear = button("محادثة جديدة") {
            AlertDialog.Builder(this).setMessage("حذف سجل المحادثة المحلية؟")
                .setNegativeButton("إلغاء",null).setPositiveButton("حذف") { _,_ ->
                    history.clear(); persist(); render(); voice.stop(); readReply.isEnabled = false
                }.show()
        }
        deleteModel = button("حذف النموذج") {
            AlertDialog.Builder(this).setMessage("حذف ملف النموذج من هذا الجهاز؟")
                .setNegativeButton("إلغاء",null).setPositiveButton("حذف") { _,_ ->
                    setBusy(true,"جارٍ الحذف")
                    worker.execute {
                        var ok = false
                        try {
                            engine?.close(); engine = null
                            ok = !model.exists() || model.delete()
                            if(ok) prefs.edit().remove("model_filename").apply()
                        } catch (_: Exception) {}
                        finishWork(if(ok) "تم حذف النموذج" else "تعذر حذف النموذج")
                    }
                }.show()
        }
        actions.addView(clear,LinearLayout.LayoutParams(0,dp(48),1f))
        actions.addView(deleteModel,LinearLayout.LayoutParams(0,dp(48),1f))
        toolPanel.addView(actions)
        transcript = TextView(this).apply {
            setTextColor(light); textSize = 16f; setTextIsSelectable(true)
            setPadding(dp(8),dp(8),dp(8),dp(8))
        }
        scroll = ScrollView(this).apply { addView(transcript) }
        root.addView(scroll,LinearLayout.LayoutParams(-1,0,1f))
        question = EditText(this).apply {
            hint = "اكتب سؤالًا بالعربي أو الإنجليزي"
            setHintTextColor(Color.LTGRAY); setTextColor(light)
            maxLines = 4
            filters = arrayOf(android.text.InputFilter.LengthFilter(1500))
        }
        root.addView(question,LinearLayout.LayoutParams(-1,-2))
        send = button("إرسال / Send locally") { generate() }
        root.addView(send)
        voice = LocalVoice(this, { status.text = it }, { spoken ->
            if (!busy && !disposed) {
                question.setText(spoken)
                question.setSelection(question.length())
            }
        }, { state ->
            voicePhase=state
            refreshAvatar()
        })
        val voiceRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        mic = button("تحدث / Speak") {
            AlertDialog.Builder(this).setTitle("لغة الصوت المحلي / Offline language")
                .setItems(arrayOf("العربية (مصر)", "English")) { _, index ->
                    val language = if (index == 0) "ar-EG" else "en-US"
                    if (Build.VERSION.SDK_INT < 31) {
                        status.text = "يتطلب التعرف المحلي Android 12 أو أحدث."
                    } else if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        voice.listen(language)
                    } else {
                        pendingLanguage = language
                        requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 904)
                    }
                }.show()
        }
        readReply = button("اقرأ الرد / Read") {
            history.lastOrNull { it.first == "assistant" }?.let { voice.speak(it.second) }
        }
        val stopVoice = button("إيقاف الصوت / Stop") { voice.stop(); status.text = "تم إيقاف الصوت / Voice stopped" }
        voiceRow.addView(mic, LinearLayout.LayoutParams(0, dp(48), 1f))
        voiceRow.addView(readReply, LinearLayout.LayoutParams(0, dp(48), 1f))
        voiceRow.addView(stopVoice,LinearLayout.LayoutParams(0,dp(48),1f))
        root.addView(voiceRow)
        val commands = LocalCommandRunner(this) { status.text = it }
        val commandRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        commandButton = button("تنفيذ أمر / Run command") {
            voice.stop()
            commands.run(question.text.toString())
        }
        val commandHelp = button("الأوامر / Help") {
            AlertDialog.Builder(this).setTitle("أوامر الجهاز المحلية / Local commands")
                .setMessage(LocalCommandRunner.HELP).setPositiveButton("OK", null).show()
        }
        commandRow.addView(commandButton, LinearLayout.LayoutParams(0, dp(48), 1f))
        commandRow.addView(commandHelp, LinearLayout.LayoutParams(0, dp(48), 1f))
        toolPanel.addView(commandRow)
        setContentView(root)
        voice.initialize()
        root.requestApplyInsets()
        restore()
        render()
        setBusy(false, initialModelStatus())
    }

    private fun refreshAvatar() {
        if(!::avatar.isInitialized || !::avatarProfile.isInitialized)return
        val state=AvatarPolicy.state(busy,inference,voicePhase)
        avatarTitle.text=avatarProfile.name
        avatarStatus.text=state.label+" • Local"
        avatarStatus.setTextColor(avatarProfile.accent.rgb or (0xFF shl 24))
        avatar.update(avatarProfile,state)
    }
    private fun customizeAvatar() {
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(20),dp(8),dp(20),dp(8)) }
        val name=EditText(this).apply {
            setSingleLine(true); hint="اسم الشخصية / Name"; setText(avatarProfile.name)
            filters=arrayOf(android.text.InputFilter.LengthFilter(32))
        }
        panel.addView(name)
        fun selector(label:String, items:Array<String>, index:Int): android.widget.Spinner {
            panel.addView(TextView(this).apply { text=label })
            val spinner=android.widget.Spinner(this)
            spinner.adapter=android.widget.ArrayAdapter(this,android.R.layout.simple_spinner_dropdown_item,items)
            spinner.setSelection(index); panel.addView(spinner); return spinner
        }
        val style=selector("شكل الشخصية / Character",arrayOf("روبوت / Robot","كرة / Orb","ثعلب / Fox"),avatarProfile.style.ordinal)
        val accent=selector("اللون / Color",arrayOf("فيروزي / Teal","أزرق / Blue","بنفسجي / Violet","ذهبي / Amber"),avatarProfile.accent.ordinal)
        val motion=android.widget.CheckBox(this).apply { text="حركة الشخصية / Animate"; isChecked=avatarProfile.motion }
        panel.addView(motion)
        AlertDialog.Builder(this).setTitle("تخصيص أبشدي / Customize").setView(panel)
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("حفظ / Save") { _,_ ->
                avatarProfile=AvatarPolicy.profile(name.text.toString(),AvatarStyle.values()[style.selectedItemPosition.coerceAtLeast(0)].name,
                    AvatarAccent.values()[accent.selectedItemPosition.coerceAtLeast(0)].name,motion.isChecked)
                prefs.edit().putString("avatar_name",avatarProfile.name).putString("avatar_style",avatarProfile.style.name)
                    .putString("avatar_accent",avatarProfile.accent.name).putBoolean("avatar_motion",avatarProfile.motion).apply()
                refreshAvatar(); render()
            }.show()
    }

    private fun initialModelStatus():String = when {
        !model.isFile -> "استورد نموذج .litertlm متوافقًا أولًا. لا يحتاج إلى سيرفر."
        isRecommendedTextOnlyModel() -> "نموذج نصي محلي موجود؛ الصور وOCR غير متاحة بهذا النموذج."
        else -> "النموذج موجود. المحادثة تعمل محليًا."
    }
    private fun isRecommendedTextOnlyModel() = LocalModelCatalog.isTextOnly(prefs.getString("model_filename",null))
    private fun showRecommendedModel() {
        val message = "لهاتف HONOR 400 Pro: جرّب Qwen3 0.6B INT4 بصيغة LiteRT-LM، حجمه نحو 347 MB وترخيصه Apache 2.0. هذا ترشيح للتجربة فقط؛ لم يُختبر بعد على هاتفك. هو للمحادثة النصية فقط ولا يدعم الصور أو OCR.\n\nنزّله اختياريًا من صفحة الملفات، ثم ارجع واضغط استيراد نموذج. بعد الاستيراد تعمل المحادثة دون إنترنت أو كمبيوتر؛ لا تُرسل المحادثات إلى خادم. راجع الترخيص وبصمة الملف في المصدر قبل الاستخدام."
        AlertDialog.Builder(this).setTitle("نموذج محلي خفيف").setMessage(message)
            .setNegativeButton("إغلاق",null)
            .setPositiveButton("فتح مصدر النموذج") { _,_ ->
                runCatching { startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(LocalModelCatalog.MODEL_FILES_URL))) }
                    .onFailure { status.text="تعذر فتح صفحة النموذج؛ يمكنك مراجعة رابط المصدر في دليل أبشدي." }
            }.show()
    }
    private fun button(label:String, action:()->Unit) = Button(this).apply {
        text=label; minHeight=dp(48); setAllCaps(false); setOnClickListener { action() }
    }
    private fun dp(v:Int) = (resources.displayMetrics.density*v).toInt()
    private fun setBusy(value:Boolean, message:String, thinking:Boolean=false) {
        busy=value; inference=value && thinking; status.text=message
        if (value) voice.stop()
        refreshAvatar()
        mic.isEnabled = !value
        commandButton.isEnabled = !value
        readReply.isEnabled = !value && history.any { it.first == "assistant" }
        install.isEnabled=!value
        modelGuide.isEnabled=!value
        clear.isEnabled=!value
        deleteModel.isEnabled=!value && model.isFile
        send.isEnabled=!value && model.isFile
        question.isEnabled=!value
        imageButton.isEnabled=!value && model.isFile && !isRecommendedTextOnlyModel()
    }
    private fun finishWork(message:String, action:(()->Unit)?=null) = runOnUiThread {
        if(!disposed) { action?.invoke(); setBusy(false,message) }
    }
    private fun persist() {
        val data=JSONArray()
        history.takeLast(40).forEach { (role,text) ->
            data.put(JSONObject().put("role",role).put("text",text))
        }
        prefs.edit().putString("history",data.toString()).apply()
    }
    private fun restore() {
        runCatching {
            val a=JSONArray(prefs.getString("history","[]") ?: "[]")
            for(i in maxOf(0,a.length()-40) until a.length()) {
                val row=a.getJSONObject(i)
                val role=row.getString("role")
                if(role=="user" || role=="assistant") history.add(role to row.getString("text").take(6000))
            }
        }
    }
    private fun render() {
        transcript.text=if(history.isEmpty()) "محادثة نصية تجريبية على الجهاز. لا توجد محادثات بعد." else
            history.joinToString("\n\n") { (r,t) -> (if(r=="user") "أنت" else avatarProfile.name) + ":\n" + t }
        scroll.post { scroll.fullScroll(View.FOCUS_DOWN) }
    }
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?) {
        super.onActivityResult(requestCode,resultCode,data)
        val vision = LocalVisionPolicy.fromCode(requestCode)
        if (vision != null) {
            val expected = pendingVisionCode
            if (expected == requestCode) pendingVisionCode = null
            if (!LocalVisionPolicy.acceptsResult(expected, requestCode, resultCode == RESULT_OK) || busy || disposed) {
                if (expected == requestCode && vision.source == VisionSource.CAMERA) discardCamera()
                if (expected == requestCode && !busy && !disposed) status.text = "تم إلغاء اختيار الصورة / Image selection cancelled."
                return
            }
            if (!model.isFile || isRecommendedTextOnlyModel()) {
                if (vision.source == VisionSource.CAMERA) discardCamera()
                status.text = "يلزم نموذج رؤية محلي متوافق / A compatible local vision model is required."
                return
            }
            if (vision.source == VisionSource.CAMERA) {
                val file=cameraFile
                cameraUri?.let { runCatching { revokeUriPermission(it,Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) } }
                cameraFile=null; cameraUri=null
                if(file==null || !file.isFile || file.length()==0L) {
                    file?.delete(); status.text="لم تحفظ الكاميرا صورة كاملة / No full camera image"; return
                }
                val dialog=AlertDialog.Builder(this).setTitle("تحليل صورة الكاميرا؟ / Analyze photo?")
                    .setMessage("الصورة الأصلية من الكاميرا. تُصغّر عند تجاوز حدود النموذج؛ الملف المؤقت يُحذف بعد التحليل أو الإلغاء.")
                    .setNegativeButton("إلغاء") { _,_ -> file.delete() }
                    .setPositiveButton("تحليل / Analyze") { _,_ ->
                        analyzeImage(vision) { try { LocalCaptureImages.loadCamera(file) } finally { file.delete() } }
                    }.create()
                dialog.setOnCancelListener { file.delete() }
                dialog.show()
            } else if (vision.source == VisionSource.LIVE_SCREEN) {
                if(data==null) { status.text="لم يتم السماح بالشاشة / No screen consent"; return }
                val id=LocalScreenService.slot.begin()
                screenToken=id; screenRequest=vision
                try {
                    setBusy(true,"لقطة واحدة بعد ٤ ثوانٍ. ارجع لأبشدي للمراجعة. / One capture after 4 seconds.")
                    startForegroundService(Intent(this,LocalScreenService::class.java)
                        .putExtra(LocalScreenService.TOKEN,id).putExtra(LocalScreenService.GRANT,data))
                    screenHandler.removeCallbacks(pollScreen)
                    moveTaskToBack(true)
                } catch(_: Exception) {
                    LocalScreenService.slot.clear(id)
                    screenToken=null; screenRequest=null
                    setBusy(false,"تعذر بدء الالتقاط / Cannot start capture")
                }
            } else {
                val uri = data?.data
                if (uri == null || uri.scheme != "content") {
                    status.text = "اختر صورة محلية صالحة / Select a valid image."
                    return
                }
                val label = if (vision.source == VisionSource.SCREENSHOT) "تحليل لقطة الشاشة المختارة؟ / Analyze selected screenshot?" else "تحليل الصورة المختارة؟ / Analyze selected image?"
                AlertDialog.Builder(this).setTitle(label)
                    .setMessage("سيتم التحليل على جهازك فقط، دون حفظ الصورة في سجل أبشدي. لا يتم التقاط شاشة حية.")
                    .setNegativeButton("إلغاء", null)
                    .setPositiveButton("تحليل / Analyze") { _, _ -> analyzeImage(vision) { readImage(uri) } }
                    .show()
            }
            return
        }
        if(resultCode!=RESULT_OK || busy) return
        if(requestCode!=901) return
        val uri=data?.data ?: return
        if(uri.scheme!="content") { status.text="اختر ملفًا محليًا صالحًا"; return }
        setBusy(true,"جارٍ نسخ النموذج إلى التخزين الخاص…")
        worker.execute { importModel(uri) }
    }
    private fun importModel(uri:Uri) {
        val temp=File(filesDir,"local-model.import")
        try {
            var name:String?=null
            var expected:Long?=null
            contentResolver.query(uri,arrayOf(OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE),null,null,null)?.use { c ->
                if(c.moveToFirst()) {
                    val n=c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    val z=c.getColumnIndex(OpenableColumns.SIZE)
                    if(n>=0 && !c.isNull(n))name=c.getString(n)
                    if(z>=0 && !c.isNull(z))expected=c.getLong(z)
                }
            }
            require(name?.endsWith(".litertlm",ignoreCase=true)==true)
            expected?.let { require(it in 1..maxModelBytes); require(filesDir.usableSpace>it+128*1024*1024) }
            var count=0L
            contentResolver.openInputStream(uri)?.use { input ->
                temp.outputStream().buffered().use { output ->
                    val buffer=ByteArray(256*1024)
                    while(true) {
                        if(disposed) throw IllegalStateException()
                        val n=input.read(buffer); if(n<0)break
                        count+=n; require(count<=maxModelBytes)
                        require(filesDir.usableSpace>128*1024*1024)
                        output.write(buffer,0,n)
                    }
                }
            } ?: throw IllegalArgumentException()
            require(count>0 && (expected==null || expected==count))
            engine?.close(); engine=null
            Files.move(temp.toPath(),model.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING)
            prefs.edit().putString("model_filename",name).apply()
            finishWork(if(LocalModelCatalog.isTextOnly(name)) "تم استيراد نموذج نصي محلي. هذا النموذج لا يدعم الصور أو OCR." else "تم استيراد النموذج. سيتم التحقق من توافقه عند أول إرسال.")
        } catch (_:Exception) {
            finishWork("تعذر الاستيراد. استخدم ملف .litertlm متوافقًا ومساحة كافية.")
        } finally { temp.delete() }
    }
    private fun ensureEngine(vision:Boolean):Engine {
        if(engine!=null && engineUsesVision!=vision) { engine?.close(); engine=null }
        return engine ?: Engine(EngineConfig(
            modelPath=model.absolutePath,
            backend=Backend.CPU(),
            visionBackend=if(vision) Backend.CPU() else null,
            cacheDir=cacheDir.absolutePath
        )).also {
            try { it.initialize() } catch(e:Exception) { it.close(); throw e }
            engine=it
            engineUsesVision=vision
        }
    }
    private fun chooseImageTask() {
        if (busy || pendingVisionCode != null || !model.isFile || isRecommendedTextOnlyModel()) {
            status.text = "اختر نموذج رؤية متوافقًا أولًا / Select a compatible vision model first."
            return
        }
        voice.stop()
        AlertDialog.Builder(this).setTitle("مصدر الرؤية المحلية / Local vision source")
            .setItems(arrayOf("صورة محفوظة / Image file", "الكاميرا (صورة كاملة) / Full photo", "لقطة شاشة محفوظة / Saved screenshot", "التقاط الشاشة مرة واحدة / One-shot screen")) { _, index ->
                val source = VisionSource.values()[index]
                AlertDialog.Builder(this).setTitle("نوع التحليل / Task")
                    .setItems(arrayOf("استخراج النص / OCR", "فهم الصورة / Describe")) { _, task ->
                        val request = VisionRequest(source, VisionTask.values()[task])
                        if (source == VisionSource.SCREENSHOT) {
                            AlertDialog.Builder(this).setTitle("لقطة شاشة بموافقتك / Your screenshot")
                                .setMessage("التقط لقطة شاشة بنفسك من النظام، ثم اخترها من الملفات. أبشدي لا يراقب الشاشة ولا يطلب تسجيلها.")
                                .setNegativeButton("إلغاء", null)
                                .setPositiveButton("اختيار لقطة / Choose") { _, _ -> launchVision(request) }
                                .show()
                        } else if(source==VisionSource.LIVE_SCREEN) {
                            AlertDialog.Builder(this).setTitle("مشاركة الشاشة لمرة واحدة / One-shot capture")
                                .setMessage("سيطلب Android موافقة جديدة. لقطة واحدة بعد ٤ ثوانٍ، مع إشعار وإمكانية الإلغاء. اختر التطبيق المطلوب أو انتقل إليه، ثم ارجع للمراجعة. لا تسجيل مستمر.")
                                .setNegativeButton("إلغاء",null)
                                .setPositiveButton("متابعة / Continue") { _,_ -> launchVision(request) }.show()
                        } else launchVision(request)
                    }.show()
            }.show()
    }

    @Suppress("DEPRECATION")
    private fun launchVision(request: VisionRequest) {
        if (busy || disposed || pendingVisionCode != null) return
        val intent=try {
            when(request.source) {
                VisionSource.CAMERA -> {
                    discardCamera()
                    val (file,uri)=LocalCaptureImages.create(this)
                    cameraFile=file; cameraUri=uri
                    Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                        putExtra(MediaStore.EXTRA_OUTPUT,uri)
                        clipData=ClipData.newRawUri("camera output",uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                    }
                }
                VisionSource.LIVE_SCREEN -> requireNotNull(getSystemService(MediaProjectionManager::class.java)).createScreenCaptureIntent()
                else -> Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type="image/*"
                    putExtra(Intent.EXTRA_MIME_TYPES,arrayOf("image/jpeg","image/png","image/webp"))
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
            }
        } catch(_: Exception) {
            discardCamera(); status.text="Capture unavailable / الالتقاط غير متاح"; return
        }
        val code = LocalVisionPolicy.requestCode(request)
        pendingVisionCode = code
        try { startActivityForResult(intent, code) }
        catch (_: Exception) {
            pendingVisionCode = null
            discardCamera()
            status.text = "لا يوجد تطبيق متاح لهذا الاختيار / No camera or picker available."
        }
    }

    private fun discardCamera() {
        cameraUri?.let { runCatching { revokeUriPermission(it,Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) } }
        cameraFile?.delete(); cameraFile=null; cameraUri=null
    }

    override fun onResume() {
        super.onResume()
        if(::avatar.isInitialized) avatar.setForegroundVisible(true)
        screenHandler.removeCallbacks(pollScreen)
        if(screenToken!=null) screenHandler.post(pollScreen)
    }

    private fun readImage(uri:Uri):ByteArray {
        require(LocalImageLimits.acceptsMime(contentResolver.getType(uri)))
        val bytes=contentResolver.openInputStream(uri)?.use { input ->
            val out=ByteArrayOutputStream()
            val chunk=ByteArray(65536)
            while(true) {
                if(disposed) throw IllegalStateException()
                val n=input.read(chunk); if(n<0)break
                require(out.size()+n<=LocalImageLimits.MAX_BYTES)
                out.write(chunk,0,n)
            }
            out.toByteArray()
        } ?: throw IllegalArgumentException()
        val options=BitmapFactory.Options().apply { inJustDecodeBounds=true }
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,options)
        require(LocalImageLimits.acceptsBytes(bytes.size))
        require(LocalImageLimits.acceptsMime(options.outMimeType))
        require(LocalImageLimits.acceptsDimensions(options.outWidth,options.outHeight))
        return bytes
    }
    private fun analyzeImage(request: VisionRequest, load: () -> ByteArray) {
        if (busy || disposed || !model.isFile || isRecommendedTextOnlyModel()) return
        val extra=question.text.toString().trim()
        val ocr = request.task == VisionTask.OCR
        setBusy(true,"جارٍ تحليل الصورة على الجهاز…",thinking=true)
        worker.execute {
            try {
                val bytes=load()
                require(LocalImageLimits.acceptsBytes(bytes.size))
                val active=ensureEngine(true)
                val instruction=LocalVisionPolicy.instruction(request, extra)
                val result=active.createConversation().use { c ->
                    c.sendMessage(Contents.of(Content.ImageBytes(bytes),Content.Text(instruction))).toString().trim().take(12000)
                }
                require(result.isNotBlank())
                finishWork("اكتمل التحليل المحلي؛ راجع النتيجة قبل الاعتماد عليها.") {
                    val label=if(ocr) "OCR تجريبي — راجع النص، خصوصًا الروشتات" else "تحليل الصورة التجريبي"
                    AlertDialog.Builder(this).setTitle(label).setMessage(result)
                        .setNegativeButton("إغلاق",null)
                        .setPositiveButton("نسخ") { _,_ ->
                            (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Abshdy local result",result))
                        }.show()
                }
            } catch (_:Exception) {
                runCatching { engine?.close() };engine=null
                finishWork("تعذر التحليل: استخدم JPEG/PNG/WebP حتى 8 MB ونموذج رؤية متوافقًا.")
            } catch (_:OutOfMemoryError) {
                runCatching { engine?.close() };engine=null
                finishWork("الذاكرة غير كافية لتشغيل الرؤية.")
            } catch (_:LinkageError) {
                finishWork("محرك الرؤية غير متوافق مع هذا الجهاز.")
            }
        }
    }
    private fun generate() {
        val text=question.text.toString().trim()
        if(busy || text.isBlank() || !model.isFile)return
        val context = LocalContext.recent(history)
        history.add("user" to text); persist(); render()
        question.text.clear()
        setBusy(true,"جارٍ تشغيل النموذج على الجهاز…",thinking=true)
        worker.execute {
            try {
                val active=ensureEngine(false)
                val config = ConversationConfig(
                    systemInstruction = Contents.of("You are Abshdy, a helpful local assistant. Answer in the user's language, including Egyptian Arabic or English. Do not invent facts."),
                    initialMessages = context.map { (role, value) ->
                        if (role == "user") Message.user(value) else Message.model(value)
                    }
                )
                val answer=active.createConversation(config).use { c -> c.sendMessage(text).toString().trim().take(6000) }
                require(answer.isNotBlank())
                finishWork("اكتمل الرد محليًا مع سياق المحادثة الأخيرة.") {
                    history.add("assistant" to answer); while(history.size>40)history.removeAt(0)
                    persist(); render()
                }
            } catch (_:Exception) {
                runCatching { engine?.close() }; engine=null
                finishWork("تعذر تشغيل النموذج. تحقق من التوافق والذاكرة.")
            } catch (_:OutOfMemoryError) {
                runCatching { engine?.close() }; engine=null
                finishWork("الذاكرة غير كافية. اختر نموذجًا أصغر.")
            } catch (_:LinkageError) {
                finishWork("محرك التشغيل غير متوافق مع هذا الجهاز.")
            }
        }
    }
    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode != 904) return
        val language = pendingLanguage
        pendingLanguage = null
        if (!disposed && !busy && language != null && grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
            voice.listen(language)
        } else if (!disposed) status.text = "لم يتم منح صلاحية الميكروفون / Microphone not granted."
    }

    override fun onStop() {
        if(::avatar.isInitialized) avatar.setForegroundVisible(false)
        screenHandler.removeCallbacks(pollScreen)
        if (::voice.isInitialized) voice.stop()
        super.onStop()
    }

    override fun onDestroy() {
        disposed=true
        discardCamera()
        screenHandler.removeCallbacks(pollScreen)
        screenToken?.let { LocalScreenService.slot.clear(it); stopService(Intent(this,LocalScreenService::class.java)) }
        screenToken=null; screenRequest=null
        if (::voice.isInitialized) voice.close()
        worker.execute { runCatching { engine?.close() }; engine=null }
        worker.shutdown()
        super.onDestroy()
    }
}
