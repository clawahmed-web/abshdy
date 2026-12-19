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
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.MessageCallback
import com.google.ai.edge.litertlm.RepetitionPenaltyConfig
import com.google.ai.edge.litertlm.SamplerConfig
import com.google.ai.edge.litertlm.ThinkingConfig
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

/** Local chat; optional, explicitly confirmed public lookup in the Connected build only. */
class LocalChatActivity : Activity() {
    private val worker = Executors.newSingleThreadExecutor()
    private val networkMode=NetworkModePolicy(BuildConfig.DIRECT_WEB_AVAILABLE)
    private var directWikiClient:DirectWikiClient?=null
    private var peerSession:PeerSession?=null
    private var peerClient:PeerBridgeClient?=null
    private var peerName:String?=null
    private val deviceFiles by lazy { DeviceFileGateway(this) }
    private val deviceAppLauncher by lazy { DeviceAppLaunchGateway(this) }
    // Only individually reviewed non-financial packages may be launched by assistant UI.
    private val reviewedNonFinancialPackages = setOf("com.openai.chatgpt")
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
    private lateinit var avatarLayout: AvatarLayout
    private lateinit var avatarHeader: LinearLayout
    private lateinit var avatarIdentity: LinearLayout
    private lateinit var avatarStyleButton: Button
    private var voicePhase=AvatarState.IDLE
    private var inference=false
    private lateinit var streamingPreview: TextView
    @Volatile private var diagnosticStage="idle"
    @Volatile private var diagnosticError="none"
    @Volatile private var diagnosticStarted=0L
    @Volatile private var diagnosticFirstMs=-1L
    @Volatile private var diagnosticTotalMs=-1L
    @Volatile private var textRun: LocalGenerationRun? = null
    @Volatile private var textConversation: Conversation? = null
    private var busy = false
    @Volatile private var disposed = false
    private lateinit var status: TextView
    private lateinit var transcript: LinearLayout
    private lateinit var rootLayout: LinearLayout
    private lateinit var chatUi: ChatUiProfile
    private val themedButtons=mutableListOf<Button>()
    private val dashboardLabels=mutableListOf<TextView>()
    private val dashboardCards=mutableListOf<LinearLayout>()
    private val pages=linkedMapOf<AssistantPage,View>()
    private val navButtons=linkedMapOf<AssistantPage,Button>()
    private var page=AssistantPage.HOME
    private var imeVisible=false
    private lateinit var navBar: LinearLayout
    private lateinit var dashboardState: TextView
    private lateinit var dashboardModel: TextView
    private lateinit var dashboardMessages: TextView
    private lateinit var chatQuick: LinearLayout
    private lateinit var chatVoice: LinearLayout
    private lateinit var homeVision: Button
    private lateinit var toolsVision: Button
    private lateinit var toolsVoice: Button
    private lateinit var question: EditText
    private lateinit var send: Button
    private lateinit var install: Button
    private lateinit var modelGuide: Button
    private lateinit var bundledSetup: Button
    private var bundledAvailable=false
    private lateinit var clear: Button
    private lateinit var deleteModel: Button
    private lateinit var scroll: ScrollView
    private val history = mutableListOf<Pair<String, String>>()
    private var transferPending:Int?=null
    private var transferExport:ByteArray?=null
    private val maxModelBytes = 4L * 1024 * 1024 * 1024
    private val dark = Color.rgb(12,17,28)
    private val light = Color.rgb(238,242,246)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        LocalCaptureImages.cleanStale(this)
        window.statusBarColor = dark
        window.navigationBarColor = dark
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        chatUi=ChatUiPolicy.profile(prefs.getString("chat_theme",null),prefs.getInt("chat_font",16))
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(ChatUiPolicy.color(chatUi.theme.background))
        }
        rootLayout=root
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
        avatarLayout=AvatarMotionPolicy.layout(prefs.getString("avatar_size",null),prefs.getString("avatar_placement",null),
            prefs.getString("avatar_tempo",null),prefs.getBoolean("avatar_touch",true))
        val header=LinearLayout(this).apply { orientation=LinearLayout.HORIZONTAL; gravity=android.view.Gravity.CENTER_VERTICAL }
        avatarHeader=header
        avatar=AssistantAvatarView(this).apply { importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        val identity=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(8),0,dp(8),0) }
        avatarIdentity=identity
        avatarTitle=TextView(this).apply { textSize=21f; setTextColor(light); maxLines=1; ellipsize=android.text.TextUtils.TruncateAt.END }
        avatarStatus=TextView(this).apply { textSize=13f; accessibilityLiveRegion=View.ACCESSIBILITY_LIVE_REGION_POLITE }
        identity.addView(avatarTitle); identity.addView(avatarStatus)
        avatarStyleButton=button("تخصيص / Style") { customizeAvatar() }
        root.addView(header)
        avatar.isClickable=true
        avatar.importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_YES
        avatar.contentDescription="المس الشخصية للتفاعل / Tap character to react"
        applyAvatarLayout()
        refreshAvatar()
        val settingsPanel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        val settingsPage=ScrollView(this).apply { addView(settingsPanel); isFillViewport=true }
        val chatPage=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        val toolsPanel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        val toolsPage=ScrollView(this).apply { addView(toolsPanel); isFillViewport=true }
        status = TextView(this).apply {
            setTextColor(light)
            textSize = 14f
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            setPadding(0,dp(8),0,dp(8))
        }
        status.maxLines=3
        root.addView(status)
        settingsPanel.addView(sectionLabel("مركز الإعدادات / Settings center",true))
        settingsPanel.addView(button("حالة النموذج والتخزين / Model status & storage") { showModelStatus() })
        settingsPanel.addView(button("تقرير الأعطال / Diagnostics") { showDiagnostics() })
        if(BuildConfig.DIRECT_WEB_AVAILABLE)settingsPanel.addView(button("وضع الاتصال / Online or offline") { showNetworkMode() })
        settingsPanel.addView(button("الخصوصية والربط / Privacy & integrations") { showIntegrationSettings() })
        settingsPanel.addView(button("صلاحيات التحكم بالملفات / Device file permissions") { showDeviceFilePermissions() })
        settingsPanel.addView(button("صلاحيات التطبيق / Android permissions") { openOwnAppSettings() })
        settingsPanel.addView(button("صلاحيات أدوات التطبيقات / App action permissions") { showAppActionPermissions() })
        settingsPanel.addView(button("سجل تسليم المهام / App handoff log") { showAppActionAudit() })
        settingsPanel.addView(button("لغة الإملاء المحلي / Voice language") { chooseVoicePreference() })
        settingsPanel.addView(sectionLabel("النموذج والتخصيص / Model & appearance",true))
        settingsPanel.addView(button("تخصيص الشخصية والواجهة / Appearance") { customizeAvatar() })
        install = button("استيراد نموذج / Import model") {
            @Suppress("DEPRECATION")
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }, 901)
        }
        settingsPanel.addView(install)
        modelGuide = button("موديل نصي محلي مقترح") { showRecommendedModel() }
        settingsPanel.addView(modelGuide)
        bundledAvailable=runCatching { assets.open(LocalModelCatalog.BUNDLED_ASSET).use { true } }.getOrDefault(false)
        bundledSetup=button("تجهيز النموذج المرفق / Set up included model") { setupBundledModel() }
        settingsPanel.addView(bundledSetup)
        imageButton = button("رؤية / كاميرا / شاشة") { chooseImageTask() }
        val quickActions=LinearLayout(this).apply { orientation=LinearLayout.HORIZONTAL }
        quickActions.addView(imageButton,LinearLayout.LayoutParams(0,-2,1f))
        chatQuick=quickActions
        chatPage.addView(quickActions)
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
                            if(ok) prefs.edit().remove("model_filename").putBoolean("bundle_auto_disabled",true).apply()
                        } catch (_: Exception) {}
                        finishWork(if(ok) "تم حذف النموذج" else "تعذر حذف النموذج")
                    }
                }.show()
        }
        actions.addView(clear,LinearLayout.LayoutParams(0,dp(48),1f))
        actions.addView(deleteModel,LinearLayout.LayoutParams(0,dp(48),1f))
        settingsPanel.addView(sectionLabel("إدارة البيانات المحلية / Local data",true))
        settingsPanel.addView(button("نقل المحادثة / Chat transfer") { showChatTransfer() })
        settingsPanel.addView(actions)
        transcript = LinearLayout(this).apply {
            orientation=LinearLayout.VERTICAL
            layoutDirection=View.LAYOUT_DIRECTION_LTR
            setPadding(dp(3),dp(8),dp(3),dp(8))
        }
        scroll = ScrollView(this).apply { addView(transcript); isFillViewport=true }
        chatPage.addView(scroll,LinearLayout.LayoutParams(-1,0,1f))
        streamingPreview=TextView(this).apply {
            setTextColor(light); textSize=16f; maxLines=5; setTextIsSelectable(true)
            setPadding(dp(8),dp(4),dp(8),dp(4)); visibility=View.GONE
        }
        chatPage.addView(streamingPreview)
        question = EditText(this).apply {
            hint = "اكتب سؤالًا بالعربي أو الإنجليزي"
            setHintTextColor(Color.LTGRAY); setTextColor(light)
            maxLines = 4
            filters = arrayOf(android.text.InputFilter.LengthFilter(1500))
        }
        val composer=LinearLayout(this).apply { orientation=LinearLayout.HORIZONTAL; gravity=android.view.Gravity.BOTTOM }
        question.setPadding(dp(12),dp(10),dp(12),dp(10))
        question.setMinHeight(dp(48))
        composer.addView(question,LinearLayout.LayoutParams(0,-2,1f))
        send = button("إرسال / Send") { if(textRun!=null) stopTextGeneration() else generate() }
        composer.addView(send,LinearLayout.LayoutParams(-2,-2).apply { marginStart=dp(6) })
        chatPage.addView(composer)
        chatPage.addView(button("اختيار المساعد / Route task") { showTaskRouter() })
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
            val preference=prefs.getString("voice_language","ask")
            if(preference=="ar-EG" || preference=="en-US") startDictation(preference)
            else AlertDialog.Builder(this).setTitle("لغة الصوت المحلي / Offline language")
                .setItems(arrayOf("العربية (مصر)", "English")) { _, index ->
                    startDictation(if(index==0)"ar-EG" else "en-US")
                }.show()
        }
        readReply = button("اقرأ الرد / Read") {
            history.lastOrNull { it.first == "assistant" }?.let { voice.speak(it.second) }
        }
        val stopVoice = button("إيقاف الصوت / Stop") { voice.stop(); status.text = "تم إيقاف الصوت / Voice stopped" }
        voiceRow.addView(mic, LinearLayout.LayoutParams(0, dp(48), 1f))
        voiceRow.addView(readReply, LinearLayout.LayoutParams(0, dp(48), 1f))
        voiceRow.addView(stopVoice,LinearLayout.LayoutParams(0,dp(48),1f))
        chatVoice=voiceRow
        chatPage.addView(voiceRow)
        if(Build.VERSION.SDK_INT>=30) root.setOnApplyWindowInsetsListener { view,insets ->
            val bars=insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val ime=insets.getInsets(WindowInsets.Type.ime())
            imeVisible=insets.isVisible(WindowInsets.Type.ime())
            view.setPadding(dp(12)+bars.left,dp(8)+bars.top,dp(12)+bars.right,dp(6)+maxOf(bars.bottom,ime.bottom))
            updateCompactLayout()
            insets
        }
        val commands = LocalCommandRunner(this) { status.text = it }
        commandButton = button("تنفيذ أمر / Command") {
            voice.stop()
            commands.run(question.text.toString())
        }
        val commandHelp = button("الأوامر / Help") {
            AlertDialog.Builder(this).setTitle("أوامر الجهاز المحلية / Local commands")
                .setMessage(LocalCommandRunner.HELP).setPositiveButton("OK", null).show()
        }
        quickActions.addView(commandButton,LinearLayout.LayoutParams(0,-2,1f))
        toolsPanel.addView(sectionLabel("AI Hub — المساعدون الخارجيون",true))
        toolsPanel.addView(button("إدارة المساعدين / AI Hub") { showAiHub() })
        toolsPanel.addView(button("توجيه مسودة المحادثة / Route chat draft") { showTaskRouter() })
        if(BuildConfig.DIRECT_WEB_AVAILABLE)toolsPanel.addView(button("ربط مساعد خارجي HTTPS / Peer bridge") { showPeerBridge() })
        toolsPanel.addView(sectionLabel("مشاركة التطبيقات والإنترنت / App handoff & web",true))
        toolsPanel.addView(button("مشاركة نص مع ChatGPT أو تطبيق آخر / Share text") { shareSelectedText() })
        toolsPanel.addView(button("فتح ChatGPT / Open ChatGPT") { openChatGpt() })
        toolsPanel.addView(button("فتح تطبيق مثبت / Open installed app") { chooseInstalledApp() })
        toolsPanel.addView(button("فتح موقع HTTPS / Open website") { showWebHandoff() })
        toolsPanel.addView(button("بحث على الإنترنت / Web search") { showWebSearch() })
        if(BuildConfig.DIRECT_WEB_AVAILABLE) toolsPanel.addView(button("بحث مباشر في ويكيبيديا / Direct Wikipedia lookup") { showDirectWeb() })
        toolsPanel.addView(button("نسخ سؤال وفتح ChatGPT / Copy & open ChatGPT") { copyToChatGpt() })
        toolsPanel.addView(button("فتح لوحة الاتصال / Open dialer") { showDialer() })
        toolsPanel.addView(button("مهام داخل التطبيقات / App actions") { showAppActions() })
        toolsPanel.addView(sectionLabel("الربط الحالي يدوي وبموافقتك. المتصفح والتطبيق الآخر يتوليان الاتصال؛ أبشدي لا يقرأ بياناتهما. / Manual, user-approved handoff only."))
        toolsPanel.addView(sectionLabel("الرؤية والصوت / Vision & voice",true))
        toolsVision=button("تحليل صورة أو كاميرا أو شاشة / Vision") { navigate(AssistantPage.CHAT); chooseImageTask() }
        toolsPanel.addView(toolsVision)
        toolsVoice=button("إملاء صوتي / Dictation") { navigate(AssistantPage.CHAT); mic.performClick() }
        toolsPanel.addView(toolsVoice)
        toolsPanel.addView(sectionLabel("أوامر الجهاز / Device commands",true))
        toolsPanel.addView(sectionLabel("اكتب أمرًا في المحادثة ثم اضغط تنفيذ أمر؛ لن يُنفذ شيء بمجرد فتح هذه الصفحة. / Enter an explicit command in chat, then tap Command."))
        toolsPanel.addView(button("فتح المحادثة لكتابة أمر / Open command composer") { navigate(AssistantPage.CHAT); question.requestFocus() })
        toolsPanel.addView(sectionLabel("إدارة الملفات المحددة / Selected file access",true))
        toolsPanel.addView(button("قراءة ملف نصي / Read selected text file") { chooseDeviceFileRead() })
        toolsPanel.addView(button("تصدير المحادثة / Export chat to file") { chooseDeviceFileExport() })
        toolsPanel.addView(button("حذف ملف محدد / Delete selected file") { chooseDeviceFileDelete() })
        toolsPanel.addView(button("سجل عمليات الملفات / File activity log") { showDeviceFileAuditLog() })
        toolsPanel.addView(commandHelp)
        toolsPanel.addView(sectionLabel("العمليات تعمل محليًا ضمن صلاحيات Android. / Local actions use Android permissions."))
        pages[AssistantPage.HOME]=buildDashboard()
        pages[AssistantPage.CHAT]=chatPage
        pages[AssistantPage.TOOLS]=toolsPage
        pages[AssistantPage.SETTINGS]=settingsPage
        for(pane in pages.values) {
            pane.visibility=View.GONE
            root.addView(pane,LinearLayout.LayoutParams(-1,0,1f))
        }
        navBar=LinearLayout(this).apply { orientation=LinearLayout.HORIZONTAL; layoutDirection=View.LAYOUT_DIRECTION_LTR }
        for(tab in AssistantPage.values()) {
            val item=button(tab.label) { navigate(tab) }.apply {
                minWidth=0; minimumWidth=0; textSize=12f; maxLines=2
                setPadding(dp(2),dp(4),dp(2),dp(4))
                contentDescription=tab.label.replace("\n"," / ")
            }
            navButtons[tab]=item
            navBar.addView(item,LinearLayout.LayoutParams(0,dp(54),1f))
        }
        root.addView(navBar)
        root.isFocusableInTouchMode=true
        setContentView(root)
        root.requestFocus()
        if(Build.VERSION.SDK_INT>=33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT) { handlePageBack() }
        }
        voice.initialize()
        root.requestApplyInsets()
        restore()
        applyTheme()
        render()
        setBusy(false, initialModelStatus())
        navigate(AssistantPage.HOME)
        if(savedInstanceState==null) receiveSharedText(intent)
        if(bundledAvailable && !model.isFile && !prefs.getBoolean("bundle_auto_disabled",false)) setupBundledModel()
    }

    private fun sectionLabel(label:String, title:Boolean=false): TextView=TextView(this).apply {
        text=label; textSize=if(title)19f else 14f
        if(title)setTypeface(typeface,android.graphics.Typeface.BOLD)
        setPadding(dp(8),dp(9),dp(8),dp(6))
        dashboardLabels.add(this)
    }
    private fun buildDashboard(): ScrollView {
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL }
        panel.addView(sectionLabel("لوحة التحكم / Dashboard",true))
        val summary=LinearLayout(this).apply {
            orientation=LinearLayout.VERTICAL; setPadding(dp(10),dp(8),dp(10),dp(8))
        }
        dashboardCards.add(summary)
        dashboardState=sectionLabel("")
        dashboardModel=sectionLabel("")
        dashboardMessages=sectionLabel("")
        summary.addView(dashboardState); summary.addView(dashboardModel); summary.addView(dashboardMessages)
        panel.addView(summary,LinearLayout.LayoutParams(-1,-2).apply { bottomMargin=dp(10) })
        panel.addView(sectionLabel("ابدأ / Quick actions",true))
        panel.addView(button("فتح المحادثة / Open chat") { navigate(AssistantPage.CHAT) })
        if(BuildConfig.DIRECT_WEB_AVAILABLE)panel.addView(button("وضع الاتصال / Online or offline") { showNetworkMode() })
        homeVision=button("الرؤية المحلية / Analyze image") { navigate(AssistantPage.CHAT); chooseImageTask() }
        panel.addView(homeVision)
        panel.addView(button("أدوات الجهاز / Device tools") { navigate(AssistantPage.TOOLS) })
        panel.addView(button("AI Hub / المساعدون الخارجيون") { showAiHub() })
        panel.addView(button("فتح ChatGPT / Open ChatGPT") { openChatGpt() })
        panel.addView(button("النموذج والتخصيص / Settings") { navigate(AssistantPage.SETTINGS) })
        panel.addView(sectionLabel(if(BuildConfig.DIRECT_WEB_AVAILABLE) "تطبيق واحد؛ المحادثة محلية دائمًا. تفعيل أدوات الإنترنت اختياري لكل جلسة. / One app; local chat, optional online tools." else "خصوصية: لا يحتاج هذا الإصدار إلى اتصال بسيرفر ولا يملك إذن الإنترنت. / This build has no Internet permission."))
        return ScrollView(this).apply { addView(panel); isFillViewport=true }
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        receiveSharedText(intent)
    }

    private fun receiveSharedText(incoming: Intent?) {
        if(incoming?.action!=Intent.ACTION_SEND)return
        // The caller is untrusted. No URL opening, auto-send, command execution or history write.
        if(!integrationSettings().sharing) {
            setIntent(Intent(Intent.ACTION_MAIN).setClass(this,LocalChatActivity::class.java))
            status.text="المشاركة معطلة من الإعدادات / Sharing disabled"; return
        }
        val shared=runCatching {
            AppHandoffPolicy.incoming(incoming.action,incoming.type,incoming.getCharSequenceExtra(Intent.EXTRA_TEXT))
        }.getOrNull()
        setIntent(Intent(Intent.ACTION_MAIN).setClass(this,LocalChatActivity::class.java))
        if(shared==null) { status.text="شارك نصًا عاديًا حتى 1500 حرف / Share plain text up to 1500 characters"; return }
        AlertDialog.Builder(this).setTitle("مراجعة النص الوارد / Review shared text")
            .setMessage(shared+"\n\nسيستبدل مسودة المحادثة فقط. لن يتم الإرسال أو تنفيذ أمر تلقائيًا. / Replaces draft only; nothing is sent or executed.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("استخدم كمسودة / Use as draft") { _,_ ->
                if(disposed)return@setPositiveButton
                navigate(AssistantPage.CHAT)
                question.setText(shared)
                question.setSelection(question.length())
            }.show()
    }
    private fun shareSelectedText() {
        if(!integrationSettings().sharing) { status.text="المشاركة معطلة من الإعدادات / Sharing disabled"; return }
        if(busy) { status.text="انتظر انتهاء العملية المحلية / Wait for local work"; return }
        val choices=mutableListOf<Pair<String,String>>()
        AppHandoffPolicy.outgoing(question.text.toString())?.let { choices.add("المسودة الحالية / Current draft" to it) }
        history.lastOrNull { it.first=="assistant" }?.second?.let { AppHandoffPolicy.outgoing(it) }?.let {
            choices.add("آخر رد / Last assistant reply" to it)
        }
        if(choices.isEmpty()) { status.text="اكتب مسودة أو احصل على رد أولًا / Nothing to share"; return }
        AlertDialog.Builder(this).setTitle("اختر نصًا واحدًا / Select one text")
            .setItems(choices.map { it.first }.toTypedArray()) { _,index ->
                val value=choices[index].second
                AlertDialog.Builder(this).setTitle("مراجعة المشاركة / Review sharing")
                    .setMessage(value+"\n\nالتطبيق الذي تختاره قد يرسل النص عبر الإنترنت. / The chosen app may send text online.")
                    .setNegativeButton("إلغاء / Cancel",null)
                    .setPositiveButton("مشاركة / Share") { _,_ ->
                        try {
                            val share=Intent(Intent.ACTION_SEND).apply { type="text/plain"; putExtra(Intent.EXTRA_TEXT,value) }
                            startActivity(Intent.createChooser(share,"مشاركة النص / Share text"))
                        } catch(_:Exception) { status.text="تعذر فتح المشاركة / Sharing unavailable" }
                    }.show()
            }.show()
    }
    private fun openChatGpt() {
        if(!integrationSettings().appLaunch) { status.text="فتح التطبيقات معطل من الإعدادات / App launch disabled"; return }
        AlertDialog.Builder(this).setTitle("ChatGPT")
            .setMessage("سيتم فتح تطبيق ChatGPT إن كان مثبتًا، أو يمكنك فتح الموقع. لا يتم إرسال المحادثة أو بيانات الدخول. / Open ChatGPT without sending your chat.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setNeutralButton("الموقع / Website") { _,_ -> openHttps("https://chatgpt.com/") }
            .setPositiveButton("فتح التطبيق / App") { _,_ ->
                when (deviceAppLauncher.launch(
                    "com.openai.chatgpt",
                    appLaunchEnabled = integrationSettings().appLaunch,
                    reviewedNonFinancialPackages = reviewedNonFinancialPackages
                )) {
                    AppLaunchResult.LAUNCHED -> status.text="تم فتح ChatGPT / ChatGPT opened"
                    AppLaunchResult.BLOCKED_FINANCIAL_APP -> status.text="التطبيق المالي محظور / Financial apps are blocked"
                    AppLaunchResult.NOT_REVIEWED -> status.text="التطبيق غير موجود في قائمة التطبيقات المراجعة / App is not reviewed"
                    else -> status.text="تعذر فتح ChatGPT / Cannot open ChatGPT"
                }
            }.show()
    }
    private fun showWebHandoff() {
        val input=EditText(this).apply {
            hint="https://example.com"; setSingleLine(true)
            inputType=android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_URI
            filters=arrayOf(android.text.InputFilter.LengthFilter(2048))
        }
        val dialog=AlertDialog.Builder(this).setTitle("فتح موقع في المتصفح / Open website")
            .setMessage("رابط HTTPS فقط. المتصفح يستخدم الإنترنت، وليس أبشدي. / HTTPS only; external browser handles the network.")
            .setView(input).setNegativeButton("إلغاء / Cancel",null).setPositiveButton("فتح / Open",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val url=AppHandoffPolicy.httpsUrl(input.text.toString())
            if(url==null) input.error="أدخل رابط HTTPS صالحًا / Enter a valid HTTPS URL"
            else { dialog.dismiss(); openHttps(url) }
        }
    }
    private fun openHttps(value:String) {
        if(!integrationSettings().browser) { status.text="فتح المواقع معطل من الإعدادات / Web access disabled"; return }
        val url=AppHandoffPolicy.httpsUrl(value) ?: return
        try {
            startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch(_:Exception) { status.text="لا يوجد متصفح متاح / Browser unavailable" }
    }
    private fun chooseInstalledApp() {
        if(!integrationSettings().appLaunch) { status.text="فتح التطبيقات معطل من الإعدادات / App launch disabled"; return }
        // Query only launchable activities; do not request QUERY_ALL_PACKAGES or store the list.
        val query=Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps=runCatching {
            packageManager.queryIntentActivities(query,0)
                .filter { it.activityInfo.exported && it.activityInfo.enabled && it.activityInfo.packageName!=packageName }
                .distinctBy { it.activityInfo.packageName+" / "+it.activityInfo.name }
                .sortedBy { it.loadLabel(packageManager).toString().lowercase(java.util.Locale.ROOT) }.take(250)
        }.getOrDefault(emptyList())
        if(apps.isEmpty()) { status.text="لا توجد تطبيقات قابلة للفتح / No launchable apps"; return }
        val labels=apps.map { it.loadLabel(packageManager).toString().filterNot { c -> c.isISOControl() }.take(100)+"\n"+it.activityInfo.packageName }
        AlertDialog.Builder(this).setTitle("اختر تطبيقًا لفتحه / Choose an app")
            .setItems(labels.toTypedArray()) { _,index ->
                val app=apps[index].activityInfo
                AlertDialog.Builder(this).setTitle("فتح التطبيق / Open app?")
                    .setMessage(labels[index])
                    .setNeutralButton("إعدادات التطبيق / App info") { _,_ ->
                        try { startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.fromParts("package",app.packageName,null))) }
                        catch(_:Exception) { status.text="تعذر فتح إعدادات التطبيق / App info unavailable" }
                    }
                    .setNegativeButton("إلغاء / Cancel",null)
                    .setPositiveButton("فتح / Open") { _,_ ->
                        when (deviceAppLauncher.launch(
                            app.packageName,
                            appLaunchEnabled = integrationSettings().appLaunch,
                            reviewedNonFinancialPackages = reviewedNonFinancialPackages
                        )) {
                            AppLaunchResult.LAUNCHED -> status.text="تم فتح التطبيق / App opened"
                            AppLaunchResult.BLOCKED_FINANCIAL_APP -> status.text="التطبيق المالي محظور / Financial apps are blocked"
                            AppLaunchResult.NOT_REVIEWED -> status.text="التطبيق غير مراجع؛ تم منع فتحه / Unreviewed app blocked"
                            AppLaunchResult.APP_NOT_FOUND -> status.text="التطبيق غير متاح / App unavailable"
                            else -> status.text="تعذر فتح التطبيق / Cannot open app"
                        }
                    }.show()
            }.show()
    }

    private fun integrationSettings()=IntegrationSettings(
        prefs.getBoolean("integration_sharing",true),
        prefs.getBoolean("integration_browser",true),
        prefs.getBoolean("integration_app_launch",true))
    private fun showNetworkMode() {
        if(!BuildConfig.DIRECT_WEB_AVAILABLE)return
        AlertDialog.Builder(this).setTitle("وضع الاتصال / Connection mode")
            .setMessage((if(networkMode.online)"Online tools enabled" else "Offline — local chat")+
                "\n\nالمحادثة والنموذج يعملان محليًا في الوضعين. أدوات ويكيبيديا وربط المساعدين تحتاج تفعيلًا إضافيًا وتأكيد كل طلب. فتح المتصفح والتطبيقات الأخرى يدويًا منفصل عن هذا المفتاح. / Local chat in both modes; direct tools require separate consent. External app/browser handoff is separate.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setNeutralButton("Offline"){_,_->
                networkMode.select(false)
                prefs.edit().putBoolean("direct_web_enabled",false).putBoolean("peer_bridge_enabled",false).apply()
                directWikiClient?.cancel();disconnectPeer()
                status.text="Offline — تم إلغاء الاتصال المباشر / Direct network disabled";refreshDashboard()
            }
            .setPositiveButton("Online tools"){_,_->
                networkMode.select(true)
                status.text="Online tools enabled — المحادثة لا تزال محلية";refreshDashboard()
                showIntegrationSettings()
            }.show()
    }
    private fun directWebEnabled()=networkMode.allows(prefs.getBoolean("direct_web_enabled",false))
    private fun showIntegrationSettings() {
        val current=integrationSettings()
        val values=if(BuildConfig.DIRECT_WEB_AVAILABLE)booleanArrayOf(current.sharing,current.browser,current.appLaunch,prefs.getBoolean("direct_web_enabled",false),prefs.getBoolean("peer_bridge_enabled",false)) else booleanArrayOf(current.sharing,current.browser,current.appLaunch)
        val labels=mutableListOf("مشاركة نصوص / Text sharing","فتح مواقع في المتصفح / External browser","فتح تطبيقات / App launch")
        if(BuildConfig.DIRECT_WEB_AVAILABLE){labels.add("بحث مباشر في ويكيبيديا (اختياري) / Direct Wikipedia lookup");labels.add("ربط مساعد خارجي / Peer bridge")}
        AlertDialog.Builder(this).setTitle("الخصوصية والربط / Privacy & integrations")
            .setMultiChoiceItems(labels.toTypedArray(),values) { _,index,checked -> values[index]=checked }
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("حفظ / Save") { _,_ ->
                prefs.edit().putBoolean("integration_sharing",values[0]).putBoolean("integration_browser",values[1])
                    .putBoolean("integration_app_launch",values[2]).putBoolean("direct_web_enabled",values.getOrElse(3){false})
                    .putBoolean("peer_bridge_enabled",values.getOrElse(4){false}).apply()
                if(!peerEnabled())disconnectPeer()
                if(!directWebEnabled())directWikiClient?.cancel()
                status.text="تم حفظ الصلاحيات / Preferences saved — "+networkMode.label
            }.show()
    }
    private fun showModelStatus() {
        val free=filesDir.usableSpace/1024/1024
        val bytes=if(model.isFile)model.length()/1024/1024 else 0
        val micGranted=checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED
        val info=DashboardPolicy.readiness(model.isFile,isRecommendedTextOnlyModel()).label
        AlertDialog.Builder(this).setTitle("حالة الجهاز / Device status")
            .setMessage(info+"\nModel: "+bytes+" MiB\nFree storage: "+free+" MiB\nBundled model: "+(if(bundledAvailable)"Available" else "Absent")+
                "\nMicrophone: "+(if(micGranted)"Granted" else "Not granted")+"\nNetwork: "+networkMode.label+"; Wiki: "+(if(directWebEnabled())"enabled" else "off")+"; Peer: "+(if(peerEnabled())"enabled" else "off"))
            .setPositiveButton("إغلاق / Close",null).show()
    }
    private fun deviceFileGrants(): Set<DevicePermission> =
        DevicePermission.values().filter { prefs.getBoolean("device_file_" + it.name, false) }.toSet()

    private fun showDeviceFileAuditLog() {
        val entries = DeviceFileAuditLog(this).readEntries()
        if (entries.isEmpty()) {
            AlertDialog.Builder(this)
                .setTitle("سجل عمليات الملفات / File activity log")
                .setMessage("لا توجد عمليات مسجلة حتى الآن. / No file operations recorded yet.")
                .setPositiveButton("إغلاق / Close", null)
                .show()
            return
        }
        val formatter = java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss", java.util.Locale.getDefault())
        val content = entries.asReversed().joinToString("\\n") { entry ->
            val time = formatter.format(java.util.Date(entry.timestampMillis))
            time + "  |  " + entry.operation + "  |  " + entry.outcome
        }
        val view = TextView(this).apply {
            text = content
            textSize = 13f
            setTextIsSelectable(true)
            setPadding(dp(16), dp(12), dp(16), dp(12))
        }
        val scrollView = ScrollView(this).apply { addView(view) }
        AlertDialog.Builder(this)
            .setTitle("سجل عمليات الملفات — آخر 40 / File activity log — last 40")
            .setView(scrollView)
            .setPositiveButton("إغلاق / Close", null)
            .show()
    }

    private fun showDeviceFilePermissions() {
        val permissions = listOf(DevicePermission.FILE_READ, DevicePermission.FILE_WRITE, DevicePermission.FILE_DELETE)
        val labels = arrayOf(
            "قراءة الملفات التي أختارها / Read files I select",
            "إنشاء أو تعديل الملفات التي أختارها / Create or edit selected files",
            "حذف ملف أختاره بعد تأكيد / Delete a selected file after confirmation"
        )
        val values = BooleanArray(permissions.size) { permissions[it] in deviceFileGrants() }
        AlertDialog.Builder(this).setTitle("صلاحيات الملفات / File capabilities")
            .setMultiChoiceItems(labels, values) { _, index, checked -> values[index] = checked }
            .setNegativeButton("إلغاء / Cancel", null)
            .setNeutralButton("تعطيل الكل / Disable all") { _, _ ->
                prefs.edit().also { edit -> permissions.forEach { edit.putBoolean("device_file_" + it.name, false) } }.apply()
                status.text = "تم تعطيل صلاحيات الملفات / File access disabled"
            }
            .setPositiveButton("حفظ / Save") { _, _ ->
                prefs.edit().also { edit ->
                    permissions.forEachIndexed { index, permission -> edit.putBoolean("device_file_" + permission.name, values[index]) }
                }.apply()
                status.text = "تم حفظ صلاحيات الملفات المحددة / File capabilities saved"
            }.show()
    }

    private fun chooseDeviceFileRead() {
        if (DevicePermission.FILE_READ !in deviceFileGrants()) { showDeviceFilePermissions(); return }
        launchDocumentPicker(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }, 950)
    }

    private fun chooseDeviceFileExport() {
        if (DevicePermission.FILE_WRITE !in deviceFileGrants()) { showDeviceFilePermissions(); return }
        if (history.isEmpty()) { status.text = "لا توجد محادثة لتصديرها / No conversation to export"; return }
        launchDocumentPicker(Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "text/plain"
            putExtra(Intent.EXTRA_TITLE, "Abshdy-chat-export.txt")
            addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }, 951)
    }

    private fun chooseDeviceFileDelete() {
        if (DevicePermission.FILE_DELETE !in deviceFileGrants()) { showDeviceFilePermissions(); return }
        launchDocumentPicker(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }, 952)
    }

    private fun launchDocumentPicker(intent: Intent, requestCode: Int) {
        try { startActivityForResult(intent, requestCode) }
        catch (_: Exception) { status.text = "مدير الملفات غير متاح / File picker unavailable" }
    }

    private fun handleDeviceFileResult(requestCode: Int, resultCode: Int, data: Intent?) {
        if (resultCode != RESULT_OK) { status.text = "تم إلغاء اختيار الملف / File selection cancelled"; return }
        val uri = data?.data
        if (uri == null || uri.scheme != "content") { status.text = "اختيار ملف غير صالح / Invalid file selection"; return }
        when (requestCode) {
            950 -> {
                val mime = contentResolver.getType(uri).orEmpty().lowercase()
                val textLike = mime.startsWith("text/") || mime in setOf("application/json", "application/xml", "application/javascript")
                if (!textLike) { status.text = "القراءة داخل المحادثة تدعم الملفات النصية فقط حاليًا / Text files only"; return }
                when (val result = deviceFiles.read(uri, deviceFileGrants())) {
                    is DeviceFileResult.Data -> {
                        val text = String(result.bytes, Charsets.UTF_8)
                        val preview = TextView(this).apply {
                            this.text = text.take(20000) + if (text.length > 20000) "\n… preview truncated …" else ""
                            textSize = 14f; setTextIsSelectable(true); setPadding(dp(12), dp(8), dp(12), dp(8))
                        }
                        val scrollView = ScrollView(this).apply { addView(preview) }
                        AlertDialog.Builder(this).setTitle("مراجعة الملف / Review selected file")
                            .setView(scrollView)
                            .setMessage("تمت قراءة الملف محليًا. يمكنك إدراج أول 1500 حرف في المحادثة بعد المراجعة.")
                            .setNegativeButton("إغلاق / Close", null)
                            .setPositiveButton("إدراج في المحادثة / Insert into chat") { _, _ ->
                                navigate(AssistantPage.CHAT); question.setText(text.take(1500)); question.setSelection(question.text.length)
                            }.show()
                    }
                    DeviceFileResult.MissingPermission -> status.text = "صلاحية القراءة غير متاحة / Read permission missing"
                    DeviceFileResult.InvalidUri -> status.text = "عنوان الملف غير صالح / Invalid file URI"
                    DeviceFileResult.TooLarge -> status.text = "الملف أكبر من 10 MiB / File exceeds 10 MiB"
                    DeviceFileResult.UnsupportedProvider -> status.text = "مصدر الملف لا يدعم القراءة / Provider cannot read"
                    is DeviceFileResult.Failed -> status.text = "فشلت القراءة / Read failed: " + result.reason
                    else -> status.text = "تعذرت قراءة الملف / Could not read file"
                }
            }
            951 -> {
                val exportText = history.joinToString("\n\n") { (role, message) -> "$role: $message" }
                val bytes = exportText.toByteArray(Charsets.UTF_8)
                if (bytes.size > DeviceFileGateway.MAX_WRITE_BYTES) { status.text = "المحادثة أكبر من حد التصدير 10 MiB / Export exceeds 10 MiB"; return }
                AlertDialog.Builder(this).setTitle("تأكيد تصدير المحادثة / Confirm export")
                    .setMessage("سيتم كتابة ${bytes.size} bytes في الملف الذي اخترته. لن يتم إرسالها إلى الإنترنت.")
                    .setNegativeButton("إلغاء / Cancel", null)
                    .setPositiveButton("تصدير / Export") { _, _ ->
                        setBusy(true, "جارٍ تصدير الملف محليًا / Exporting locally")
                        worker.execute {
                            val result = deviceFiles.write(uri, bytes, deviceFileGrants())
                            runOnUiThread {
                                setBusy(false, when (result) {
                                    DeviceFileResult.Success -> "تم تصدير المحادثة / Chat exported"
                                    DeviceFileResult.TooLarge -> "الملف أكبر من 10 MiB / File exceeds 10 MiB"
                                    DeviceFileResult.MissingPermission -> "صلاحية الكتابة غير متاحة / Write permission missing"
                                    else -> "فشل التصدير / Export failed"
                                })
                            }
                        }
                    }.show()
            }
            952 -> {
                AlertDialog.Builder(this).setTitle("حذف الملف المحدد؟ / Delete selected file?")
                    .setMessage("سيُطلب من مزود الملفات حذف المستند الذي اخترته. لا يمكن التراجع عن الحذف.")
                    .setNegativeButton("إلغاء / Cancel", null)
                    .setPositiveButton("حذف نهائي / Delete permanently") { _, _ ->
                        setBusy(true, "جارٍ حذف المستند المحدد / Deleting selected document")
                        worker.execute {
                            val result = deviceFiles.delete(uri, deviceFileGrants(), explicitlyConfirmed = true)
                            runOnUiThread {
                                setBusy(false, when (result) {
                                    DeviceFileResult.Success -> "تم حذف المستند / Document deleted"
                                    DeviceFileResult.MissingPermission -> "صلاحية الحذف غير متاحة / Delete permission missing"
                                    else -> "تعذر حذف المستند / Could not delete document"
                                })
                            }
                        }
                    }.show()
            }
        }
    }

    private fun openOwnAppSettings() {
        try { startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.fromParts("package",packageName,null))) }
        catch(_:Exception) { status.text="تعذر فتح الصلاحيات / Settings unavailable" }
    }
    private fun chooseVoicePreference() {
        val values=arrayOf("ask","ar-EG","en-US")
        val selected=values.indexOf(prefs.getString("voice_language","ask")).coerceAtLeast(0)
        AlertDialog.Builder(this).setTitle("لغة الإملاء / Dictation language")
            .setSingleChoiceItems(arrayOf("اسأل كل مرة / Ask each time","العربية (مصر)","English"),selected) { dialog,index ->
                prefs.edit().putString("voice_language",values[index]).apply()
                dialog.dismiss()
            }.setNegativeButton("إلغاء / Cancel",null).show()
    }
    private fun startDictation(language:String) {
        if(busy || disposed)return
        if(Build.VERSION.SDK_INT<31) { status.text="يتطلب التعرف المحلي Android 12 أو أحدث."; return }
        if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED) voice.listen(language)
        else { pendingLanguage=language; requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO),904) }
    }
    private fun routeCapabilities(draft:String):RouteCapabilities {
        val session=peerSession
        val paired=peerEnabled() && peerName!=null && session!=null &&
            PeerBridgePolicy.endpoint(session,true,android.os.SystemClock.elapsedRealtime())!=null
        val chatGpt=IntegrationSettingsPolicy.allowsChatGptCopy(integrationSettings(),draft) &&
            runCatching{packageManager.getLaunchIntentForPackage("com.openai.chatgpt")!=null}.getOrDefault(false)
        return RouteCapabilities(model.isFile,directWebEnabled(),paired,chatGpt)
    }
    private fun showTaskRouter() {
        if(busy || disposed)return
        val draft=TaskRoutePolicy.validDraft(question.text.toString())
        if(draft==null){navigate(AssistantPage.CHAT);status.text="اكتب مسودة صالحة أولًا / Enter a valid draft first";return}
        val caps=routeCapabilities(draft)
        val options=TaskRoutePolicy.available(draft,caps)
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL;setPadding(dp(16),dp(8),dp(16),dp(8)) }
        panel.addView(TextView(this).apply {
            text="المحلي هو الافتراضي. لن تُرسل أي بيانات للخارج قبل اختيارك وتأكيدك. الخيارات المتاحة فقط تظهر هنا. / Local is default; no external send without your explicit choice and confirmation.\n\n"+networkMode.label
        })
        val suggested=TaskRoutePolicy.suggestedRoute(draft,caps)
        panel.addView(TextView(this).apply {
            text="اقتراح فقط / Suggestion only: "+(suggested?.label ?: TaskRoute.LOCAL.label)
        })
        val group=android.widget.RadioGroup(this).apply { orientation=android.widget.RadioGroup.VERTICAL }
        options.forEachIndexed { index,route->
            group.addView(android.widget.RadioButton(this).apply {
                id=index+100; text=route.label+if(route==TaskRoute.LOCAL && !caps.localModel)" — Setup required" else ""
            })
        }
        group.check(100);panel.addView(group)
        AlertDialog.Builder(this).setTitle("توجيه المهمة / Choose task route").setView(panel)
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("متابعة / Continue"){_,_->
                val route=options.getOrNull(group.checkedRadioButtonId-100) ?: return@setPositiveButton
                if(busy || disposed || TaskRoutePolicy.validDraft(question.text.toString())!=draft ||
                    !TaskRoutePolicy.canRoute(route,draft,routeCapabilities(draft))){
                    status.text="تغيرت المسودة أو الصلاحيات؛ اختر مجددًا / Draft or permissions changed; choose again"
                    return@setPositiveButton
                }
                when(route){
                    TaskRoute.LOCAL->{navigate(AssistantPage.CHAT);generate()}
                    TaskRoute.WIKI->showDirectWeb(draft)
                    TaskRoute.PEER->peerSession?.let{showPeerTask(it,draft)}
                    TaskRoute.CHATGPT->copyToChatGpt()
                }
            }.show()
    }
    private fun offerLocalFallback(raw:String,source:String) {
        val draft=TaskRoutePolicy.fallbackDraft(raw) ?: return
        if(disposed || busy)return
        AlertDialog.Builder(this).setTitle("المصدر غير متاح / External source unavailable")
            .setMessage(source+"\n\nيمكنك العودة للمساعد المحلي. سيتم استبدال المسودة فقط ولن يتم إرسال شيء تلقائيًا. / Return to local chat; replace draft only, no automatic send.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("مسودة محلية / Local draft"){_,_->
                if(!disposed && !busy){navigate(AssistantPage.CHAT);question.setText(draft);question.setSelection(question.length())}
            }.show()
    }
    private fun showDirectWeb(initial:String="") {
        if(busy || disposed)return
        if(!networkMode.online){showNetworkMode();return}
        if(!directWebEnabled()) {
            AlertDialog.Builder(this).setTitle("الاتصال الاختياري / Optional connection")
                .setMessage("فعّل البحث المباشر من الخصوصية والربط. لن يتصل أبشدي قبل موافقتك على عبارة البحث. / Enable direct lookup in privacy settings first.")
                .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("الإعدادات / Settings"){_,_->showIntegrationSettings()}.show()
            return
        }
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(18),dp(8),dp(18),dp(8)) }
        val input=EditText(this).apply { hint="عبارة البحث / Search query"; setSingleLine(true); filters=arrayOf(android.text.InputFilter.LengthFilter(300));setText(initial) }
        val language=android.widget.Spinner(this)
        language.adapter=android.widget.ArrayAdapter(this,android.R.layout.simple_spinner_dropdown_item,arrayOf("العربية — ar.wikipedia.org","English — en.wikipedia.org"))
        panel.addView(input); panel.addView(language)
        panel.addView(TextView(this).apply { text="بحث مجاني في ويكيبيديا فقط. لا ترسل بيانات خاصة. سيُرسل النص المكتوب هنا فقط؛ لن تُرسل محادثاتك أو ملفاتك. / Only this query is sent to Wikipedia, not chat history or files." })
        val dialog=AlertDialog.Builder(this).setTitle("بحث مباشر / Direct lookup").setView(panel)
            .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("مراجعة / Review",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val lang=if(language.selectedItemPosition==0) WikiLanguage.ARABIC else WikiLanguage.ENGLISH
            val request=DirectWebPolicy.request(BuildConfig.DIRECT_WEB_AVAILABLE,directWebEnabled(),input.text.toString(),lang)
            if(request==null)input.error="عبارة غير صالحة أو الاتصال متوقف / Invalid query or disabled"
            else {
                dialog.dismiss()
                AlertDialog.Builder(this).setTitle("تأكيد إرسال عبارة البحث / Confirm public lookup")
                    .setMessage(request.language.host+"\n\n"+request.query)
                    .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("بحث / Search"){_,_->startDirectWeb(request)}.show()
            }
        }
    }
    private fun startDirectWeb(request:WikiRequest) {
        if(busy || disposed || !directWebEnabled())return
        val approved=DirectWebPolicy.request(BuildConfig.DIRECT_WEB_AVAILABLE,directWebEnabled(),request.query,request.language) ?: return
        val client=DirectWikiClient(approved)
        directWikiClient=client
        setBusy(true,"جارٍ البحث في ويكيبيديا / Looking up Wikipedia")
        worker.execute {
            val result=runCatching { client.search() }
            runOnUiThread {
                if(disposed || directWikiClient!==client)return@runOnUiThread
                directWikiClient=null
                if(client.isCancelled() || !directWebEnabled()) { setBusy(false,"تم إلغاء البحث / Lookup cancelled");return@runOnUiThread }
                val hits=result.getOrNull()
                if(hits==null) { setBusy(false,"تعذر الاتصال؛ المحادثة المحلية ما زالت متاحة. / Lookup failed; local chat remains available.");offerLocalFallback(approved.query,approved.language.host);return@runOnUiThread }
                setBusy(false,"اكتمل البحث / Lookup finished")
                if(hits.isEmpty())AlertDialog.Builder(this).setTitle(approved.language.host).setMessage("لا نتائج / No results").setPositiveButton("OK",null).show()
                else AlertDialog.Builder(this).setTitle("نتائج ويكيبيديا / "+approved.language.host)
                    .setItems(hits.map { it.title }.toTypedArray()){_,index->
                        val url=DirectWebPolicy.articleUrl(approved.language,hits[index].pageId) ?: return@setItems
                        AlertDialog.Builder(this).setTitle("المصدر / Source")
                            .setMessage(hits[index].title+"\n"+url).setNegativeButton("إلغاء / Cancel",null)
                            .setNeutralButton("فتح المتصفح / Browser"){_,_->openHttps(url)}
                            .setPositiveButton("قراءة المقدمة / Read intro"){_,_->confirmWikiArticle(approved,hits[index])}.show()
                    }.setNegativeButton("إغلاق / Close",null).show()
            }
        }
    }
    private fun confirmWikiArticle(request:WikiRequest,hit:WikiHit) {
        if(busy || disposed || !directWebEnabled())return
        AlertDialog.Builder(this).setTitle("قراءة المصدر / Read source")
            .setMessage("سيتم طلب مقدمة المقال المحدد فقط من "+request.language.host+" / Fetch only this selected article's introduction.\n\n"+hit.title)
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("تأكيد / Confirm"){_,_->startWikiArticle(request,hit.pageId)}.show()
    }
    private fun startWikiArticle(request:WikiRequest,pageId:Long) {
        if(busy || disposed || !directWebEnabled())return
        if(DirectWebPolicy.extractEndpoint(BuildConfig.DIRECT_WEB_AVAILABLE,directWebEnabled(),request.language,pageId)==null)return
        val client=DirectWikiClient(request)
        directWikiClient=client
        setBusy(true,"جارٍ قراءة المصدر / Reading source")
        worker.execute {
            val result=runCatching { client.article(pageId) }
            runOnUiThread {
                if(disposed || directWikiClient!==client)return@runOnUiThread
                directWikiClient=null
                if(client.isCancelled() || !directWebEnabled()) { setBusy(false,"تم إلغاء القراءة / Reading cancelled");return@runOnUiThread }
                val article=result.getOrNull()
                if(article==null) { setBusy(false,"تعذر قراءة المصدر؛ المحادثة المحلية متاحة. / Source unavailable; local chat remains available.");return@runOnUiThread }
                setBusy(false,"المصدر جاهز / Source ready")
                val draft=DirectWebPolicy.articleDraft(request.language,article.pageId,article.title,article.extract) ?: return@runOnUiThread
                val url=DirectWebPolicy.articleUrl(request.language,article.pageId) ?: return@runOnUiThread
                AlertDialog.Builder(this).setTitle("Wikipedia — "+article.title)
                    .setMessage(article.extract+"\n\n"+url+"\n\nمقتطف من مصدر خارجي، وليس إجابة موثقة من النموذج. / External excerpt, not a verified model answer.")
                    .setNegativeButton("إغلاق / Close",null)
                    .setNeutralButton("فتح المصدر / Browser"){_,_->openHttps(url)}
                    .setPositiveButton("نسخ للمحادثة / Draft"){_,_->
                        if(!directWebEnabled() || busy || disposed)return@setPositiveButton
                        AlertDialog.Builder(this).setTitle("استبدال مسودة المحادثة؟ / Replace chat draft?")
                            .setMessage("سيضاف المقتطف ورابط المصدر فقط دون إرسال تلقائي. / Insert source text only; never auto-send.")
                            .setNegativeButton("إلغاء / Cancel",null)
                            .setPositiveButton("إدراج / Insert"){_,_->
                                if(!busy && !disposed && directWebEnabled()){
                                    navigate(AssistantPage.CHAT); question.setText(draft); question.setSelection(question.length())
                                }
                            }.show()
                    }.show()
            }
        }
    }
    private fun showWebSearch() {
        if(!integrationSettings().browser) { status.text="فتح المواقع معطل / Web access disabled"; return }
        val input=EditText(this).apply { hint="عبارة البحث / Search query"; setSingleLine(true); filters=arrayOf(android.text.InputFilter.LengthFilter(500)) }
        val dialog=AlertDialog.Builder(this).setTitle("بحث خارجي / External web search")
            .setMessage("سيتم إرسال عبارة البحث إلى Google عبر المتصفح. لن يقرأ أبشدي النتائج تلقائيًا. / Your query goes to Google in the browser.")
            .setView(input).setNegativeButton("إلغاء / Cancel",null).setPositiveButton("بحث / Search",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val url=IntegrationSettingsPolicy.searchUrl(input.text.toString())
            if(url==null)input.error="عبارة غير صالحة / Invalid query"
            else { dialog.dismiss(); openHttps(url) }
        }
    }
    private fun copyToChatGpt() {
        if(busy)return
        val draft=question.text.toString()
        if(!IntegrationSettingsPolicy.allowsChatGptCopy(integrationSettings(),draft)) {
            status.text="اكتب مسودة وفعّل المشاركة وفتح التطبيقات / Enter a draft and enable integrations"; return
        }
        val value=AppHandoffPolicy.outgoing(draft) ?: return
        AlertDialog.Builder(this).setTitle("إرسال يدوي إلى ChatGPT / Manual ChatGPT handoff")
            .setMessage(value+"\n\nسيتم نسخ النص إلى الحافظة وفتح ChatGPT؛ الصق النص وأرسله بنفسك. قد تكون الحافظة متاحة لتطبيقات أخرى. / Copy to clipboard, open ChatGPT, paste and send manually.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("نسخ وفتح / Copy & open") { _,_ ->
                if(!IntegrationSettingsPolicy.allowsChatGptCopy(integrationSettings(),value))return@setPositiveButton
                val launchResult = deviceAppLauncher.launch(
                    "com.openai.chatgpt",
                    appLaunchEnabled = integrationSettings().appLaunch,
                    reviewedNonFinancialPackages = reviewedNonFinancialPackages
                )
                if (launchResult != AppLaunchResult.LAUNCHED) {
                    status.text = when (launchResult) {
                        AppLaunchResult.BLOCKED_FINANCIAL_APP -> "التطبيق المالي محظور / Financial apps are blocked"
                        AppLaunchResult.NOT_REVIEWED -> "التطبيق غير مراجع / App is not reviewed"
                        else -> "تعذر فتح ChatGPT / Cannot open ChatGPT"
                    }
                    return@setPositiveButton
                }
                try {
                    val clipboard=getSystemService(android.content.ClipboardManager::class.java)
                    clipboard?.setPrimaryClip(android.content.ClipData.newPlainText("Abshdy handoff",value))
                } catch(_:Exception) { status.text="تعذر النسخ / Clipboard unavailable" }
            }.show()
    }
    private fun showDialer() {
        if(!integrationSettings().appLaunch) { status.text="فتح التطبيقات معطل / App launch disabled"; return }
        val input=EditText(this).apply { hint="رقم الهاتف / Phone number"; inputType=android.text.InputType.TYPE_CLASS_PHONE; setSingleLine(true); filters=arrayOf(android.text.InputFilter.LengthFilter(30)) }
        val dialog=AlertDialog.Builder(this).setTitle("لوحة الاتصال / Dialer")
            .setMessage("سيتم تجهيز الرقم فقط. اضغط اتصال بنفسك داخل تطبيق الهاتف. / Opens dialer; does not place a call.")
            .setView(input).setNegativeButton("إلغاء / Cancel",null).setPositiveButton("فتح / Open",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val number=IntegrationSettingsPolicy.dialNumber(input.text.toString())
            if(number==null)input.error="رقم عادي صالح فقط / Valid phone number only"
            else {
                dialog.dismiss()
                try { startActivity(Intent(Intent.ACTION_DIAL,Uri.fromParts("tel",number,null))) }
                catch(_:Exception) { status.text="لوحة الاتصال غير متاحة / Dialer unavailable" }
            }
        }
    }

    private fun appActionGrants():Set<AppAction> =
        AppAction.values().filter { prefs.getBoolean("app_action_"+it.name,false) }.toSet()
    private fun canHandoff(action:AppAction):Boolean {
        val settings=integrationSettings()
        return !busy && !disposed && AppActionPolicy.allowed(action,settings.appLaunch,settings.sharing,appActionGrants())
    }
    private fun showAppActionPermissions() {
        val actions=AppAction.values()
        val granted=appActionGrants()
        val values=BooleanArray(actions.size){actions[it] in granted}
        AlertDialog.Builder(this).setTitle("صلاحيات اختيارية / Optional action permissions")
            .setMultiChoiceItems(actions.map { it.label }.toTypedArray(),values){_,i,checked->values[i]=checked}
            .setNegativeButton("إلغاء / Cancel",null)
            .setNeutralButton("تعطيل الكل / Disable all"){_,_->
                val edit=prefs.edit();actions.forEach{edit.putBoolean("app_action_"+it.name,false)};edit.apply()
                status.text="تم تعطيل مهام التطبيقات / App actions disabled"
            }
            .setPositiveButton("حفظ / Save"){_,_->
                val edit=prefs.edit();actions.forEachIndexed{i,action->edit.putBoolean("app_action_"+action.name,values[i])};edit.apply()
                status.text="تم حفظ الصلاحيات؛ كل مهمة تحتاج تأكيدًا. / Saved; each task requires confirmation."
            }.show()
    }
    private fun showAppActions() {
        if(busy || disposed)return
        val actions=AppAction.values()
        val labels=actions.map { it.label+if(canHandoff(it))"" else " — Disabled / معطل" }.toTypedArray()
        AlertDialog.Builder(this).setTitle("مهام التطبيقات / App actions")
            .setItems(labels){_,i->
                if(canHandoff(actions[i]))showAppActionDraft(actions[i])
                else AlertDialog.Builder(this).setTitle("الصلاحية غير مفعلة / Permission disabled")
                    .setMessage("فعّل صلاحية المهمة وفتح التطبيقات، والمشاركة عند الحاجة، من الإعدادات. / Enable action and master integration switches.")
                    .setNegativeButton("إغلاق / Close",null)
                    .setPositiveButton("صلاحيات المهام / Action permissions"){_,_->showAppActionPermissions()}.show()
            }
            .setNegativeButton("إغلاق / Close",null).show()
    }
    private fun showAppActionDraft(action:AppAction) {
        if(!canHandoff(action))return
        val panel=LinearLayout(this).apply{orientation=LinearLayout.VERTICAL;setPadding(dp(16),dp(8),dp(16),dp(8))}
        val target=EditText(this).apply {
            hint=when(action){
                AppAction.SMS->"رقم الهاتف / Phone number"
                AppAction.EMAIL->"البريد الإلكتروني / Email address"
                AppAction.CALENDAR->"عنوان الموعد / Event title"
                AppAction.MAP->"المكان / Place to search"
            }
            setSingleLine(true)
            filters=arrayOf(android.text.InputFilter.LengthFilter(254))
        }
        val body=EditText(this).apply{hint=if(action==AppAction.CALENDAR)"ملاحظات اختيارية / Optional notes" else "نص المسودة / Draft text";maxLines=5;filters=arrayOf(android.text.InputFilter.LengthFilter(1000))}
        panel.addView(target)
        if(action!=AppAction.MAP)panel.addView(body)
        panel.addView(TextView(this).apply{text="لن يتم إرسال رسالة أو حفظ موعد تلقائيًا. راجع العملية في التطبيق المستلم. / Nothing is automatically sent or saved; review in the receiving app."})
        val dialog=AlertDialog.Builder(this).setTitle(action.label).setView(panel).setNegativeButton("إلغاء / Cancel",null).setPositiveButton("مراجعة / Review",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener{
            val draft=AppActionPolicy.draft(action,target.text.toString(),if(action==AppAction.MAP)"" else body.text.toString())
            if(draft==null){target.error="تحقق من الحقول والحدود / Check fields and length";return@setOnClickListener}
            dialog.dismiss()
            AlertDialog.Builder(this).setTitle("تأكيد التسليم / Confirm handoff")
                .setMessage(action.label+"\n\n"+draft.target+"\n"+draft.text+"\n\nسيستلم التطبيق المختار البيانات المعروضة فقط. / The chosen app receives only the displayed data.")
                .setNegativeButton("إلغاء / Cancel",null)
                .setPositiveButton("فتح / Open"){_,_->launchAppAction(draft)}.show()
        }
    }
    private fun launchAppAction(draft:AppActionDraft) {
        if(!canHandoff(draft.action))return
        val checked=AppActionPolicy.draft(draft.action,draft.target,draft.text) ?: return
        val intent=when(checked.action){
            AppAction.SMS->Intent(Intent.ACTION_SENDTO,Uri.fromParts("smsto",checked.target,null)).putExtra("sms_body",checked.text)
            AppAction.EMAIL->Intent(Intent.ACTION_SENDTO,Uri.fromParts("mailto",checked.target,null)).putExtra(Intent.EXTRA_TEXT,checked.text)
            AppAction.CALENDAR->Intent(Intent.ACTION_INSERT,android.provider.CalendarContract.Events.CONTENT_URI)
                .putExtra(android.provider.CalendarContract.Events.TITLE,checked.target)
                .putExtra(android.provider.CalendarContract.Events.DESCRIPTION,checked.text)
            AppAction.MAP->Intent(Intent.ACTION_VIEW,Uri.parse("geo:0,0?q="+Uri.encode(checked.target)))
        }
        val launched=runCatching{startActivity(Intent.createChooser(intent,checked.action.label))}.isSuccess
        val log=AppActionPolicy.auditRows(prefs.getString("app_action_audit","") ?: "",AppActionPolicy.auditLine(checked.action,launched,System.currentTimeMillis()))
        prefs.edit().putString("app_action_audit",log).apply()
        status.text=if(launched)"تم طلب فتح التطبيق؛ الإجراء النهائي بيدك. / Handoff requested; final action is yours." else "تعذر فتح التطبيق / Handoff unavailable"
    }
    private fun showAppActionAudit(){
        val rows=prefs.getString("app_action_audit","").orEmpty().lines().filter{it.isNotBlank()}.takeLast(30)
        val formatted=rows.asReversed().joinToString("\n"){row->
            val parts=row.split('|')
            if(parts.size!=3)"" else (parts[0].toLongOrNull()?.let{java.text.DateFormat.getDateTimeInstance().format(java.util.Date(it))} ?: "—")+" · "+parts[1]+" · "+parts[2]
        }
        AlertDialog.Builder(this).setTitle("سجل التسليم المحلي / Local handoff log")
            .setMessage("آخر 30 محاولة؛ السجل لا يحتوي نصوصًا أو أرقامًا أو عناوين. التسليم ليس إثبات الإرسال أو الحفظ. / Up to 30 attempts; no content or destinations. Handoff is not proof of completion.\n\n"+formatted.ifBlank{"لا يوجد سجل / No entries"})
            .setNegativeButton("إغلاق / Close",null)
            .setPositiveButton("مسح السجل / Clear"){_,_->
                AlertDialog.Builder(this).setMessage("مسح سجل التسليم فقط؟ / Clear handoff log?")
                    .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("مسح / Clear"){_,_->prefs.edit().remove("app_action_audit").apply()}.show()
            }.show()
    }

    private fun peerEnabled()=networkMode.allows(prefs.getBoolean("peer_bridge_enabled",false))
    private fun disconnectPeer() {
        peerClient?.cancel(); peerSession=null; peerName=null
    }
    private fun showPeerBridge() {
        if(!BuildConfig.DIRECT_WEB_AVAILABLE || busy || disposed)return
        if(!networkMode.online){showNetworkMode();return}
        if(!peerEnabled()) {
            AlertDialog.Builder(this).setTitle("ربط اختياري / Optional peer bridge")
                .setMessage("اسمح بالربط النصي المشفر بمساعد تختاره. لا ترسل محادثاتك أو ملفاتك تلقائيًا. / Enable explicit HTTPS text tasks only.")
                .setNegativeButton("إلغاء / Cancel",null)
                .setPositiveButton("تفعيل / Enable"){_,_->prefs.edit().putBoolean("peer_bridge_enabled",true).apply();showPeerBridge()}.show()
            return
        }
        val session=peerSession
        if(session!=null && android.os.SystemClock.elapsedRealtime()>=session.expiresAt)disconnectPeer()
        val current=peerSession
        if(current==null || peerName==null) {
            val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL;setPadding(dp(16),dp(8),dp(16),dp(8)) }
            val endpoint=EditText(this).apply { hint="https://assistant.example:8443";setSingleLine(true);filters=arrayOf(android.text.InputFilter.LengthFilter(300)) }
            val token=EditText(this).apply { hint="رمز مؤقت / Session token";setSingleLine(true);inputType=android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD;filters=arrayOf(android.text.InputFilter.LengthFilter(43)) }
            panel.addView(endpoint);panel.addView(token)
            panel.addView(TextView(this).apply { text="شغّل محولًا متوافقًا على اللاب بشهادة TLS موثوقة. الرمز في الذاكرة فقط لمدة 15 دقيقة كحد أقصى. / Trusted TLS and compatible adapter required." })
            val dialog=AlertDialog.Builder(this).setTitle("ربط مساعد / Pair assistant").setView(panel)
                .setNegativeButton("إغلاق / Close",null).setNeutralButton("تعطيل / Disable"){_,_->prefs.edit().putBoolean("peer_bridge_enabled",false).apply();disconnectPeer()}
                .setPositiveButton("مراجعة / Review",null).create()
            dialog.show()
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val next=PeerBridgePolicy.session(BuildConfig.DIRECT_WEB_AVAILABLE,peerEnabled(),endpoint.text.toString(),token.text.toString(),android.os.SystemClock.elapsedRealtime())
                if(next==null)endpoint.error="HTTPS origin and 43-character token required"
                else {token.text.clear();dialog.dismiss()
                    AlertDialog.Builder(this).setTitle("تأكيد الربط / Confirm pairing")
                        .setMessage(next.origin+"\nسيتم إرسال رمز الجلسة إلى هذا العنوان فقط. / The session token will be sent only to this origin.")
                        .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("اتصال / Connect"){_,_->runPeer(next,null)}.show()
                }
            }
        } else {
            AlertDialog.Builder(this).setTitle(peerName)
                .setMessage(current.origin+"\nجلسة نصية مؤقتة. لا تحكم تلقائي أو تنفيذ أدوات. / Temporary text-only session.")
                .setNegativeButton("إغلاق / Close",null)
                .setNeutralButton("قطع الاتصال / Disconnect"){_,_->disconnectPeer();prefs.edit().putBoolean("peer_bridge_enabled",false).apply()}
                .setPositiveButton("مهمة نصية / Text task"){_,_->showPeerTask(current)}.show()
        }
    }
    private fun showPeerTask(session:PeerSession,initial:String="") {
        val input=EditText(this).apply { hint="مهمة نصية فقط / Text task";maxLines=5;filters=arrayOf(android.text.InputFilter.LengthFilter(PeerBridgePolicy.MAX_TASK));setText(initial) }
        val dialog=AlertDialog.Builder(this).setTitle("مهمة للمساعد الخارجي / External task")
            .setMessage("سيُرسل النص المكتوب هنا فقط إلى "+session.origin).setView(input)
            .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("مراجعة / Review",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val task=PeerBridgePolicy.task(input.text.toString())
            if(task==null)input.error="Invalid text"
            else {dialog.dismiss();AlertDialog.Builder(this).setTitle("تأكيد إرسال المهمة / Confirm task")
                .setMessage(session.origin+"\n\n"+task)
                .setNegativeButton("إلغاء / Cancel",null).setPositiveButton("إرسال / Send"){_,_->runPeer(session,task)}.show()}
        }
    }
    private fun runPeer(session:PeerSession,task:String?) {
        if(busy || disposed || !peerEnabled() || (task!=null && peerSession!==session))return
        if(PeerBridgePolicy.endpoint(session,task!=null,android.os.SystemClock.elapsedRealtime())==null){disconnectPeer();status.text="انتهت الجلسة / Session expired";if(task!=null)offerLocalFallback(task,session.origin);return}
        val client=PeerBridgeClient(session);peerClient=client
        setBusy(true,"ربط مساعد خارجي / External assistant")
        worker.execute {
            val result=runCatching { if(task==null)client.capabilities() else client.ask(task) }
            runOnUiThread {
                if(disposed || peerClient!==client)return@runOnUiThread
                peerClient=null
                if(client.isCancelled() || !peerEnabled()){disconnectPeer();setBusy(false,"تم إلغاء الربط / Cancelled");return@runOnUiThread}
                val value=result.getOrNull()
                if(value==null){disconnectPeer();setBusy(false,"تعذر الربط؛ المحادثة المحلية متاحة / Peer unavailable; local chat available");if(task!=null)offerLocalFallback(task,session.origin);return@runOnUiThread}
                setBusy(false,"اكتمل الاتصال / Peer response received")
                if(task==null){peerSession=session;peerName=value;showPeerBridge()}
                else AlertDialog.Builder(this).setTitle("رد خارجي / External reply")
                    .setMessage((peerName ?: session.origin)+"\n"+session.origin+"\n\n"+value+"\n\nرد غير موثوق تلقائيًا؛ لا يتم تنفيذه. / Untrusted text; never executed.")
                    .setPositiveButton("إغلاق / Close",null).show()
            }
        }
    }

    private fun readAiHub(): MutableList<AssistantRegistration> {
        val entries=mutableListOf<AssistantRegistration>()
        runCatching {
            val array=JSONArray(prefs.getString("ai_hub_roster","[]") ?: "[]")
            for(i in 0 until minOf(array.length(),AiHubPolicy.MAX_ASSISTANTS)) {
                val row=array.optJSONObject(i) ?: continue
                val entry=AiHubPolicy.registration(row.optString("name"),row.optString("connector"),row.optString("note")) ?: continue
                if(AiHubPolicy.canAdd(entries,entry))entries.add(entry)
            }
        }
        return entries
    }
    private fun saveAiHub(entries: List<AssistantRegistration>) {
        val array=JSONArray()
        entries.forEach { array.put(JSONObject().put("name",it.name).put("connector",it.connector.name).put("note",it.note)) }
        prefs.edit().putString("ai_hub_roster",array.toString()).apply()
    }
    private fun showAiHub() {
        val entries=readAiHub()
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(16),dp(8),dp(16),dp(8)) }
        panel.addView(TextView(this).apply {
            text="سجل مساعدًا خارجيًا مثل Jarvis. التسجيل ليس اتصالًا؛ افتح Peer bridge من الأدوات للربط المؤقت بعد تفعيل Online. / Registration is not pairing. Use Peer bridge in Tools after enabling Online mode."
            setPadding(0,0,0,dp(12))
        })
        if(entries.isEmpty()) panel.addView(TextView(this).apply { text="لا يوجد مساعد مسجل / No assistants registered" })
        val dialog=AlertDialog.Builder(this).setTitle("AI Hub").setView(ScrollView(this).apply { addView(panel) })
            .setNegativeButton("إغلاق / Close",null).setPositiveButton("إضافة / Add",null).create()
        for((index,entry) in entries.withIndex()) {
            val label=TextView(this).apply {
                text=entry.name+" • "+entry.connector.label+"\n"+AiHubPolicy.CONNECTION_STATUS+
                    if(entry.note.isBlank())"" else "\n"+entry.note
                setPadding(0,dp(10),0,dp(4))
            }
            panel.addView(label)
            panel.addView(Button(this).apply {
                text="حذف / Remove"; setAllCaps(false)
                setOnClickListener {
                    AlertDialog.Builder(this@LocalChatActivity).setMessage("حذف ${entry.name} من القائمة؟ / Remove registration?")
                        .setNegativeButton("إلغاء / Cancel",null)
                        .setPositiveButton("حذف / Remove") { _,_ ->
                            entries.removeAt(index); saveAiHub(entries); dialog.dismiss(); showAiHub()
                        }.show()
                }
            })
        }
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled=entries.size<AiHubPolicy.MAX_ASSISTANTS
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { dialog.dismiss(); addAiHubAssistant() }
    }
    private fun addAiHubAssistant() {
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(20),dp(8),dp(20),dp(8)) }
        val name=EditText(this).apply {
            hint="اسم المساعد / Assistant name"; setSingleLine(true)
            filters=arrayOf(android.text.InputFilter.LengthFilter(48))
        }
        val connector=android.widget.Spinner(this)
        connector.adapter=android.widget.ArrayAdapter(this,android.R.layout.simple_spinner_dropdown_item,
            AssistantConnector.values().map { it.label })
        val note=EditText(this).apply {
            hint="اسم الجهاز أو وصف اختياري / Device or note"; setSingleLine(true)
            filters=arrayOf(android.text.InputFilter.LengthFilter(120))
        }
        panel.addView(name); panel.addView(connector); panel.addView(note)
        panel.addView(TextView(this).apply { text="لا تكتب مفاتيح أو كلمات مرور هنا. / Do not enter secrets." })
        val dialog=AlertDialog.Builder(this).setTitle("إضافة مساعد / Add assistant").setView(panel)
            .setNegativeButton("إلغاء / Cancel") { _,_ -> showAiHub() }
            .setPositiveButton("حفظ / Save",null).create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val kind=AssistantConnector.values().getOrNull(connector.selectedItemPosition)
            val entry=kind?.let { AiHubPolicy.registration(name.text.toString(),it.name,note.text.toString()) }
            val entries=readAiHub()
            if(entry==null || !AiHubPolicy.canAdd(entries,entry)) {
                name.error="اسم صالح وغير مكرر مطلوب / Valid unique name required"
            } else {
                entries.add(entry); saveAiHub(entries); dialog.dismiss(); showAiHub()
            }
        }
    }

    private fun refreshDashboard() {
        if(!::dashboardState.isInitialized)return
        val current=AvatarPolicy.state(busy,inference,voicePhase)
        dashboardState.text="الحالة / State: "+current.label+"\n"+networkMode.label
        dashboardModel.text=DashboardPolicy.readiness(model.isFile,isRecommendedTextOnlyModel()).label
        dashboardMessages.text="رسائل الجلسة المحلية / Local messages: "+history.size.coerceAtMost(40)
        val allowed=DashboardPolicy.canOfferVision(model.isFile,isRecommendedTextOnlyModel(),busy)
        homeVision.isEnabled=allowed
        toolsVision.isEnabled=allowed
        toolsVoice.isEnabled=!busy
    }
    private fun navigate(next:AssistantPage) {
        if(!pages.containsKey(next))return
        if(next!=page && page==AssistantPage.CHAT) {
            voice.stop()
            question.clearFocus()
            (getSystemService(INPUT_METHOD_SERVICE) as? android.view.inputmethod.InputMethodManager)
                ?.hideSoftInputFromWindow(question.windowToken,0)
        }
        page=next
        for((tab,view) in pages)view.visibility=if(tab==next)View.VISIBLE else View.GONE
        refreshNavigation()
        updateCompactLayout()
        refreshDashboard()
        if(next==AssistantPage.CHAT)scroll.post { scroll.fullScroll(View.FOCUS_DOWN) }
    }
    private fun refreshNavigation() {
        val theme=chatUi.theme
        for((tab,item) in navButtons) {
            val selected=tab==page
            item.isSelected=selected
            item.backgroundTintList=android.content.res.ColorStateList.valueOf(
                ChatUiPolicy.color(if(selected)avatarProfile.accent.rgb else theme.surface))
            item.setTextColor(ChatUiPolicy.color(if(selected)0x14202C else theme.foreground))
        }
    }
    private fun applyAvatarLayout() {
        val width=resources.configuration.screenWidthDp
        val height=resources.configuration.screenHeightDp
        val size=dp(AvatarMotionPolicy.sizeDp(avatarLayout,width,height))
        val placement=AvatarMotionPolicy.placement(avatarLayout,height)
        avatarHeader.removeAllViews()
        avatarHeader.orientation=if(placement==AvatarPlacement.CENTER)LinearLayout.VERTICAL else LinearLayout.HORIZONTAL
        avatarHeader.gravity=android.view.Gravity.CENTER
        avatarHeader.layoutDirection=View.LAYOUT_DIRECTION_LTR
        val square=LinearLayout.LayoutParams(size,size)
        val label=if(placement==AvatarPlacement.CENTER)LinearLayout.LayoutParams(-1,-2) else LinearLayout.LayoutParams(0,-2,1f)
        val center=placement==AvatarPlacement.CENTER
        avatarTitle.gravity=if(center)android.view.Gravity.CENTER else android.view.Gravity.START
        avatarStatus.gravity=if(center)android.view.Gravity.CENTER else android.view.Gravity.START
        if(placement!=AvatarPlacement.RIGHT)avatarHeader.addView(avatar,square)
        avatarHeader.addView(avatarIdentity,label)
        avatarHeader.addView(avatarStyleButton)
        if(placement==AvatarPlacement.RIGHT)avatarHeader.addView(avatar,square)
        avatar.configure(avatarLayout)
        avatar.isClickable=avatarLayout.touch
        avatar.contentDescription=if(avatarLayout.touch)"المس الشخصية للتفاعل / Tap character to react" else "الشخصية / Character"
        if(::navBar.isInitialized)updateCompactLayout()
    }

    private fun updateCompactLayout() {
        if(!::navBar.isInitialized)return
        val compact=DashboardPolicy.compact(page,imeVisible,resources.configuration.screenHeightDp)
        avatar.visibility=if(compact)View.GONE else View.VISIBLE
        if(AvatarMotionPolicy.placement(avatarLayout,resources.configuration.screenHeightDp)==AvatarPlacement.CENTER) {
            avatarStyleButton.visibility=if(compact)View.GONE else View.VISIBLE
        } else avatarStyleButton.visibility=View.VISIBLE
        chatQuick.visibility=if(compact)View.GONE else View.VISIBLE
        chatVoice.visibility=if(compact)View.GONE else View.VISIBLE
        navBar.visibility=if(page==AssistantPage.CHAT && imeVisible)View.GONE else View.VISIBLE
        status.maxLines=if(compact)1 else 3
    }
    private fun handlePageBack() {
        val previous=DashboardPolicy.back(page)
        if(previous==null)finish() else navigate(previous)
    }
    @Suppress("DEPRECATION")
    override fun onBackPressed() { handlePageBack() }

    private fun refreshAvatar() {
        if(!::avatar.isInitialized || !::avatarProfile.isInitialized)return
        val state=AvatarPolicy.state(busy,inference,voicePhase)
        avatarTitle.text=avatarProfile.name
        avatarStatus.text=state.label+" • Local"
        avatarStatus.setTextColor(ChatUiPolicy.accentText(chatUi.theme,avatarProfile.accent))
        avatar.update(avatarProfile,state)
        refreshDashboard()
    }
    private fun rounded(rgb:Int,radius:Int=16): android.graphics.drawable.GradientDrawable =
        android.graphics.drawable.GradientDrawable().apply {
            setColor(ChatUiPolicy.color(rgb)); cornerRadius=dp(radius).toFloat()
        }

    private fun applyTheme() {
        val theme=chatUi.theme
        rootLayout.setBackgroundColor(ChatUiPolicy.color(theme.background))
        window.statusBarColor=ChatUiPolicy.color(theme.background)
        window.navigationBarColor=ChatUiPolicy.color(theme.background)
        if(Build.VERSION.SDK_INT>=30) {
            val mask=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.insetsController?.setSystemBarsAppearance(if(theme==ChatTheme.DAYLIGHT)mask else 0,mask)
        } else {
            window.decorView.systemUiVisibility=if(theme==ChatTheme.DAYLIGHT)
                View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR else 0
        }
        avatarTitle.setTextColor(ChatUiPolicy.color(theme.foreground))
        status.setTextColor(ChatUiPolicy.color(theme.muted))
        question.setTextColor(ChatUiPolicy.color(theme.foreground))
        question.setHintTextColor(ChatUiPolicy.color(theme.muted))
        question.textSize=chatUi.fontSp.toFloat()
        question.background=rounded(theme.surface)
        for(b in themedButtons) {
            val primary=b===send
            val color=if(primary) avatarProfile.accent.rgb else theme.surface
            val ink=if(primary)0x14202C else theme.foreground
            b.backgroundTintList=android.content.res.ColorStateList(arrayOf(intArrayOf(-android.R.attr.state_enabled),intArrayOf()),
                intArrayOf(ChatUiPolicy.color(theme.surface),ChatUiPolicy.color(color)))
            b.setTextColor(android.content.res.ColorStateList(arrayOf(intArrayOf(-android.R.attr.state_enabled),intArrayOf()),
                intArrayOf(ChatUiPolicy.color(theme.muted),ChatUiPolicy.color(ink))))
        }
        for(label in dashboardLabels)label.setTextColor(ChatUiPolicy.color(theme.foreground))
        for(card in dashboardCards)card.background=rounded(theme.surface)
        refreshNavigation()
        refreshAvatar()
    }
    private fun customizeAvatar() {
        val panel=LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; setPadding(dp(20),dp(8),dp(20),dp(8)) }
        val preview=AssistantAvatarView(this).apply { setForegroundVisible(true); importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO }
        panel.addView(preview,LinearLayout.LayoutParams(-1,dp(112)))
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
        val style=selector("شكل الشخصية / Character",arrayOf("روبوت / Robot","كرة / Orb","ثعلب / Fox","قطة / Cat","سلحفاة / Turtle"),avatarProfile.style.ordinal)
        val accent=selector("اللون / Color",arrayOf("فيروزي / Teal","أزرق / Blue","بنفسجي / Violet","ذهبي / Amber"),avatarProfile.accent.ordinal)
        val theme=selector("واجهة / Theme",arrayOf("ليلي / Midnight","رصاصي / Graphite","فاتح / Daylight"),chatUi.theme.ordinal)
        val fonts=listOf(14,16,19)
        val font=selector("حجم الخط / Font",arrayOf("صغير / Small","عادي / Normal","كبير / Large"),fonts.indexOf(chatUi.fontSp).coerceAtLeast(0))
        val demo=selector("معاينة الحالة / Preview state",arrayOf("جاهز / Ready","استماع / Listening","تفكير / Thinking","تحدث / Speaking","عمل / Working"),0)
        val size=selector("حجم الشخصية / Character size",arrayOf("صغير / Small","متوسط / Medium","كبير / Large"),avatarLayout.size.ordinal)
        val placement=selector("الموضع / Position",arrayOf("يسار / Left","يمين / Right","وسط / Center"),avatarLayout.placement.ordinal)
        val tempo=selector("سرعة الحركة / Motion speed",arrayOf("هادئة / Gentle","عادية / Normal","نشيطة / Lively"),avatarLayout.tempo.ordinal)
        val motion=android.widget.CheckBox(this).apply { text="حركة الشخصية / Animate"; isChecked=avatarProfile.motion }
        val touch=android.widget.CheckBox(this).apply { text="التفاعل باللمس / Touch reactions"; isChecked=avatarLayout.touch }
        panel.addView(motion); panel.addView(touch)
        fun selectedLayout()=AvatarMotionPolicy.layout(AvatarSize.values()[size.selectedItemPosition.coerceAtLeast(0)].name,
            AvatarPlacement.values()[placement.selectedItemPosition.coerceAtLeast(0)].name,
            AvatarTempo.values()[tempo.selectedItemPosition.coerceAtLeast(0)].name,touch.isChecked)
        fun selectedProfile()=AvatarPolicy.profile(name.text.toString(),AvatarStyle.values()[style.selectedItemPosition.coerceAtLeast(0)].name,
            AvatarAccent.values()[accent.selectedItemPosition.coerceAtLeast(0)].name,motion.isChecked)
        fun redraw() {
            preview.update(selectedProfile(),AvatarState.values()[demo.selectedItemPosition.coerceAtLeast(0)])
            val config=selectedLayout()
            preview.configure(config)
            preview.layoutParams=LinearLayout.LayoutParams(dp(config.size.dp+20),dp(config.size.dp+20)).apply {
                gravity=when(config.placement) {
                    AvatarPlacement.LEFT -> android.view.Gravity.LEFT
                    AvatarPlacement.RIGHT -> android.view.Gravity.RIGHT
                    AvatarPlacement.CENTER -> android.view.Gravity.CENTER_HORIZONTAL
                }
            }
            preview.setBackgroundColor(ChatUiPolicy.color(ChatTheme.values()[theme.selectedItemPosition.coerceAtLeast(0)].background))
        }
        val listener=object: android.widget.AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: android.widget.AdapterView<*>?,view: View?,position:Int,id:Long) { redraw() }
            override fun onNothingSelected(parent: android.widget.AdapterView<*>?) {}
        }
        for(spinner in listOf(style,accent,theme,font,demo,size,placement,tempo))spinner.onItemSelectedListener=listener
        motion.setOnCheckedChangeListener { _,_ -> redraw() }
        touch.setOnCheckedChangeListener { _,_ -> redraw() }
        panel.addView(Button(this).apply {
            text="استعادة الافتراضي / Reset preview"; setAllCaps(false)
            setOnClickListener { name.setText("Abshdy"); style.setSelection(0); accent.setSelection(0); theme.setSelection(0); font.setSelection(1); demo.setSelection(0); size.setSelection(1); placement.setSelection(0); tempo.setSelection(1); motion.isChecked=true; touch.isChecked=true; redraw() }
        })
        redraw()
        val holder=ScrollView(this).apply { addView(panel) }
        val dialog=AlertDialog.Builder(this).setTitle("تخصيص أبشدي / Customize").setView(holder)
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("حفظ / Save") { _,_ ->
                avatarProfile=selectedProfile()
                avatarLayout=selectedLayout()
                chatUi=ChatUiPolicy.profile(ChatTheme.values()[theme.selectedItemPosition.coerceAtLeast(0)].name,
                    fonts[font.selectedItemPosition.coerceAtLeast(0)])
                prefs.edit().putString("avatar_name",avatarProfile.name).putString("avatar_style",avatarProfile.style.name)
                    .putString("avatar_accent",avatarProfile.accent.name).putBoolean("avatar_motion",avatarProfile.motion)
                    .putString("chat_theme",chatUi.theme.name).putInt("chat_font",chatUi.fontSp)
                    .putString("avatar_size",avatarLayout.size.name).putString("avatar_placement",avatarLayout.placement.name)
                    .putString("avatar_tempo",avatarLayout.tempo.name).putBoolean("avatar_touch",avatarLayout.touch).apply()
                applyAvatarLayout(); applyTheme(); render()
            }.create()
        dialog.setOnDismissListener { preview.setForegroundVisible(false) }
        dialog.show()
    }

    private fun showDiagnostics(){
        val micGranted=checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED
        val stt=Build.VERSION.SDK_INT>=31 && runCatching { android.speech.SpeechRecognizer.isOnDeviceRecognitionAvailable(this) }.getOrDefault(false)
        val report=listOf("Build: "+BuildConfig.VERSION_NAME+" / "+BuildConfig.VERSION_CODE,
            "Android: "+Build.VERSION.SDK_INT,"Device: "+Build.MANUFACTURER+" "+Build.MODEL,
            "ABI: "+Build.SUPPORTED_ABIS.joinToString(), "Model installed: "+model.isFile,
            "Model bytes: "+model.length(),"Bundled asset: "+bundledAvailable,"Free bytes: "+filesDir.usableSpace,
            "Microphone granted: "+micGranted,"On-device STT available: "+stt,
            "Stage: "+diagnosticStage,"Error class: "+diagnosticError,
            "First output ms: "+diagnosticFirstMs,"Total ms: "+diagnosticTotalMs,
            "Busy: "+busy).joinToString("\n")
        AlertDialog.Builder(this).setTitle("تقرير محلي — بدون محتوى المحادثات / Local diagnostics")
            .setMessage(report).setNegativeButton("إغلاق / Close",null)
            .setPositiveButton("نسخ / Copy"){_,_->
                (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).setPrimaryClip(ClipData.newPlainText("Abshdy diagnostics",report))
            }.show()
    }
    private fun initialModelStatus():String = when {
        !model.isFile -> if(bundledAvailable) "اضغط إرسال لتجهيز النموذج المرفق أو استورد نموذجًا من الإعدادات." else "هذه نسخة خفيفة؛ استورد نموذجًا متوافقًا من الإعدادات."
        isRecommendedTextOnlyModel() -> "نموذج نصي محلي موجود؛ الصور وOCR غير متاحة بهذا النموذج."
        else -> "النموذج موجود. المحادثة تعمل محليًا."
    }
    private fun isRecommendedTextOnlyModel() = LocalModelCatalog.isTextOnly(prefs.getString("model_filename",null))
    private fun setupBundledModel() {
        if(busy || disposed)return
        if(model.isFile) { status.text="النموذج موجود بالفعل / Model already installed"; return }
        if(!bundledAvailable) {
            status.text="النموذج غير مرفق بهذه النسخة / No bundled model in this build"
            showRecommendedModel(); return
        }
        if(filesDir.usableSpace<LocalModelCatalog.APPROXIMATE_BYTES+128L*1024*1024) {
            status.text="يلزم نحو 480 MB مساحة إضافية لتجهيز النموذج. / Free more storage."
            return
        }
        setBusy(true,"جارٍ تجهيز النموذج المحلي المرفق… / Preparing included model")
        worker.execute {
            try {
                val ok=BundledModelInstaller.install(assets.open(LocalModelCatalog.BUNDLED_ASSET),model,
                    LocalModelCatalog.APPROXIMATE_BYTES,LocalModelCatalog.BUNDLED_SHA256,{disposed}) { copied ->
                    val percent=(copied*100/LocalModelCatalog.APPROXIMATE_BYTES).toInt()
                    runOnUiThread { if(!disposed)status.text="تجهيز النموذج / Preparing model: $percent%" }
                }
                if(ok)prefs.edit().putString("model_filename",LocalModelCatalog.RECOMMENDED_TEXT_FILENAME)
                    .putBoolean("bundle_auto_disabled",false).apply()
                finishWork("النموذج النصي جاهز للتجربة المحلية؛ اكتب رسالتك واضغط إرسال. / Text model ready to try.")
            } catch(_:Exception) {
                finishWork("تعذر تجهيز النموذج المرفق؛ تحقق من المساحة أو أعد تثبيت الإصدار الصحيح.")
            }
        }
    }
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
        themedButtons.add(this)
    }
    private fun dp(v:Int) = (resources.displayMetrics.density*v).toInt()
    private fun setBusy(value:Boolean, message:String, thinking:Boolean=false) {
        busy=value; inference=value && thinking; status.text=message
        if (value) voice.stop()
        if(::streamingPreview.isInitialized && !value){streamingPreview.text="";streamingPreview.visibility=View.GONE}
        refreshAvatar()
        mic.isEnabled = !value
        commandButton.isEnabled = !value
        readReply.isEnabled = !value && history.any { it.first == "assistant" }
        install.isEnabled=!value
        modelGuide.isEnabled=!value
        clear.isEnabled=!value
        deleteModel.isEnabled=!value && model.isFile
        send.isEnabled=!value || textRun!=null
        send.text=if(textRun!=null) "إيقاف / Stop" else if(model.isFile) "إرسال / Send" else "تجهيز / Setup"
        bundledSetup.isEnabled=!value && bundledAvailable && !model.isFile
        question.isEnabled=!value
        imageButton.isEnabled=DashboardPolicy.canOfferVision(model.isFile,isRecommendedTextOnlyModel(),value)
        refreshDashboard()
    }
    private fun finishWork(message:String, action:(()->Unit)?=null) = runOnUiThread {
        if(!disposed) { action?.invoke(); setBusy(false,message) }
    }
    private fun askTransferPassphrase(action:(CharArray)->Unit) {
        if(disposed || busy)return
        val input=EditText(this).apply {
            hint="12–128 ASCII characters";setSingleLine(true)
            inputType=android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD
            filters=arrayOf(android.text.InputFilter.LengthFilter(128))
        }
        val dialog=AlertDialog.Builder(this).setTitle("كلمة مرور الملف / File passphrase")
            .setMessage("استخدم عبارة قوية من 12–128 حرفًا إنجليزيًا أو رقمًا أو رمزًا. لن تُحفظ أو تُرسل. / Strong printable ASCII passphrase; never stored or sent.")
            .setView(input).setNegativeButton("إلغاء / Cancel"){_,_->input.text.clear()}.setPositiveButton("متابعة / Continue",null).create()
        dialog.setOnCancelListener{input.text.clear()}
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener{
            val pass=CharArray(input.length()){input.text[it]}
            if(!ChatTransferCrypto.validPassphrase(pass)){pass.fill('\u0000');input.error="12–128 printable ASCII characters";return@setOnClickListener}
            input.text.clear();dialog.dismiss();action(pass)
        }
    }
    private fun showChatTransfer() {
        if(busy || disposed || transferPending!=null)return
        AlertDialog.Builder(this).setTitle("نقل المحادثة / Chat transfer")
            .setMessage("تصدير مشفر لآخر 40 رسالة نصية. الاستيراد يقبل الملفات القديمة بعد تحذير؛ الدمج فقط للسجل المطابق أو امتداد مطابق دون فقد. / Encrypted export; legacy import with warning; exact-prefix merge only.")
            .setNegativeButton("إغلاق / Close",null)
            .setNeutralButton("استيراد / Import"){_,_->
                launchChatTransfer(943,Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"))
            }
            .setPositiveButton("تصدير مشفر / Encrypt export"){_,_->
                val messages=history.takeLast(40)
                if(!ChatTransferPolicy.valid(messages)){status.text="لا توجد محادثة صالحة للنقل / No valid chat";return@setPositiveButton}
                askTransferPassphrase{pass->
                    if(busy || disposed){pass.fill('\u0000');return@askTransferPassphrase}
                    setBusy(true,"تشفير الملف / Encrypting")
                    worker.execute{
                        val encrypted=runCatching{
                            val rows=JSONArray()
                            messages.forEach{(role,text)->rows.put(JSONObject().put("role",role).put("text",text))}
                            val plain=JSONObject().put("format",ChatTransferPolicy.FORMAT).put("messages",rows).toString().toByteArray(Charsets.UTF_8)
                            try{ChatTransferCrypto.encrypt(plain,pass)}finally{plain.fill(0)}
                        }.getOrNull()
                        pass.fill('\u0000')
                        finishWork(if(encrypted==null)"تعذر التشفير / Encryption failed" else "اختر مكان الحفظ / Choose file"){
                            if(encrypted!=null){
                                transferExport=encrypted
                                launchChatTransfer(942,Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,"abshdy-chat.abchat"))
                            }
                        }
                    }
                }
            }.show()
    }
    private fun launchChatTransfer(code:Int,intent:Intent){
        transferPending=code
        try{startActivityForResult(intent,code)}catch(_:Exception){transferPending=null;transferExport?.fill(0);transferExport=null;status.text="تعذر فتح الملفات / File picker unavailable"}
    }
    private fun decodeChatTransfer(content:ByteArray):List<Pair<String,String>>{
        require(content.size<=ChatTransferPolicy.MAX_BYTES)
        val root=JSONObject(Charsets.UTF_8.newDecoder().decode(java.nio.ByteBuffer.wrap(content)).toString())
        require(root.length()==2 && root.get("format")==ChatTransferPolicy.FORMAT)
        val rows=root.getJSONArray("messages");require(rows.length() in 1..40)
        val messages=(0 until rows.length()).map{i->
            val row=rows.getJSONObject(i);require(row.length()==2 && row.get("role") is String && row.get("text") is String)
            row.getString("role") to row.getString("text")
        }
        require(ChatTransferPolicy.valid(messages));return messages
    }
    private fun reviewChatTransfer(incoming:List<Pair<String,String>>){
        val before=history.toList()
        val merged=ChatTransferPolicy.merge(before,incoming)
        if(merged==null){
            AlertDialog.Builder(this).setTitle("تعارض المحادثات / Chat conflict")
                .setMessage("لم يتم تعديل أي رسالة. احتفظ بالملف وافتحه على الويب كمحادثة جديدة. / No data changed. Import as a new chat on Web.")
                .setPositiveButton("إغلاق / Close",null).show();return
        }
        AlertDialog.Builder(this).setTitle("مراجعة الاستيراد / Review import")
            .setMessage("رسائل جديدة / New messages: "+(merged.size-before.size)+"\nلا حذف ولا تنفيذ تلقائي. / No deletion or automatic execution.")
            .setNegativeButton("إلغاء / Cancel",null)
            .setPositiveButton("استيراد / Import"){_,_->
                if(!busy && !disposed && history==before){history.clear();history.addAll(merged);persist();render();navigate(AssistantPage.CHAT)}
                else status.text="تغير السجل؛ أعد المراجعة / History changed; review again"
            }.show()
    }
    private fun processTransfer(content:ByteArray,password:CharArray?){
        if(busy || disposed){content.fill(0);password?.fill('\u0000');return}
        setBusy(true,"قراءة الملف / Reading transfer")
        worker.execute{
            val result=runCatching{
                val plain=if(password==null)content else ChatTransferCrypto.decrypt(content,password)
                try{decodeChatTransfer(plain)}finally{plain.fill(0)}
            }.getOrNull()
            content.fill(0);password?.fill('\u0000')
            finishWork(if(result==null)"كلمة مرور خاطئة أو ملف تالف / Wrong passphrase or damaged file" else "راجع الاستيراد / Review import"){
                if(result!=null)reviewChatTransfer(result)
            }
        }
    }
    private fun finishChatTransfer(code:Int,resultCode:Int,data:Intent?){
        if(transferPending!=code)return
        transferPending=null
        val bytes=transferExport;transferExport=null
        val uri=data?.data
        if(resultCode!=RESULT_OK || uri==null || busy || disposed || uri.scheme!="content"){bytes?.fill(0);return}
        setBusy(true,"نقل المحادثة / Chat transfer")
        worker.execute{
            if(code==942){
                val ok=runCatching{require(bytes!=null);contentResolver.openOutputStream(uri,"wt")!!.use{it.write(bytes)}}.isSuccess
                bytes?.fill(0)
                finishWork(if(ok)"تم تصدير الملف المشفر / Encrypted file exported" else "تعذر التصدير / Export failed")
            }else{
                val content=runCatching{contentResolver.openInputStream(uri)!!.use{ChatTransferPolicy.readBounded(it,ChatTransferCrypto.MAX_ENCRYPTED_BYTES)}}.getOrNull()
                runOnUiThread{
                    if(disposed){content?.fill(0);return@runOnUiThread}
                    setBusy(false,if(content==null)"ملف غير صالح / Invalid file" else "راجع الملف / Review file")
                    if(content!=null){
                        if(ChatTransferCrypto.encrypted(content))askTransferPassphrase{pass->processTransfer(content,pass)}
                        else AlertDialog.Builder(this).setTitle("ملف غير مشفر / Unencrypted legacy file")
                            .setMessage("الملف القديم نصي وغير مشفر. استورد فقط ملفًا تثق بمصدره. / Legacy plaintext; verify its origin.")
                            .setNegativeButton("إلغاء / Cancel"){_,_->content.fill(0)}
                            .setPositiveButton("متابعة / Continue"){_,_->processTransfer(content,null)}.show()
                    }
                }
            }
        }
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
        transcript.removeAllViews()
        val theme=chatUi.theme
        if(history.isEmpty()) {
            transcript.addView(TextView(this).apply {
                text="ابدأ محادثتك مع ${avatarProfile.name}\nمحادثة محلية خاصة على جهازك / Private on-device chat"
                textSize=chatUi.fontSp.toFloat(); setTextColor(ChatUiPolicy.color(theme.muted))
                gravity=android.view.Gravity.CENTER; setPadding(dp(16),dp(30),dp(16),dp(30))
            })
        } else for((role,body) in history.takeLast(40)) {
            val user=role=="user"
            val row=LinearLayout(this).apply {
                orientation=LinearLayout.HORIZONTAL
                gravity=if(user)android.view.Gravity.RIGHT else android.view.Gravity.LEFT
            }
            val bubble=LinearLayout(this).apply {
                orientation=LinearLayout.VERTICAL
                background=rounded(if(user)theme.user else theme.surface)
                setPadding(dp(12),dp(9),dp(12),dp(10))
            }
            val title=TextView(this).apply {
                text=if(user)"أنت / You" else avatarProfile.name
                textSize=12f; setTextColor(ChatUiPolicy.accentText(theme,avatarProfile.accent))
                setTypeface(typeface,android.graphics.Typeface.BOLD)
            }
            val message=TextView(this).apply {
                text=body; textSize=chatUi.fontSp.toFloat(); setTextColor(ChatUiPolicy.color(theme.foreground))
                textDirection=View.TEXT_DIRECTION_FIRST_STRONG; setTextIsSelectable(true)
                maxWidth=dp(ChatUiPolicy.bubbleWidthDp(resources.configuration.screenWidthDp)-24)
            }
            bubble.addView(title); bubble.addView(message)
            row.addView(bubble,LinearLayout.LayoutParams(-2,-2))
            transcript.addView(row,LinearLayout.LayoutParams(-1,-2).apply { bottomMargin=dp(10) })
        }
        scroll.post { scroll.fullScroll(View.FOCUS_DOWN) }
        refreshDashboard()
    }

    override fun onConfigurationChanged(newConfig: android.content.res.Configuration) {
        super.onConfigurationChanged(newConfig)
        if(::transcript.isInitialized) render()
        if(::avatarHeader.isInitialized)applyAvatarLayout()
        updateCompactLayout()
    }
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?) {
        super.onActivityResult(requestCode,resultCode,data)
        if(requestCode in 950..952){handleDeviceFileResult(requestCode,resultCode,data);return}
        if(requestCode==942 || requestCode==943){finishChatTransfer(requestCode,resultCode,data);return}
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
        if(busy)return
        diagnosticStarted=android.os.SystemClock.elapsedRealtime()
        diagnosticFirstMs=-1;diagnosticTotalMs=-1;diagnosticError="none";diagnosticStage="input"
        val quick=LocalResponsePolicy.greeting(text)
        if(quick!=null){
            history.add("user" to text);history.add("assistant" to quick)
            while(history.size>40)history.removeAt(0)
            question.text.clear();persist();render()
            diagnosticStage="greeting-complete"
            diagnosticTotalMs=android.os.SystemClock.elapsedRealtime()-diagnosticStarted
            diagnosticFirstMs=diagnosticTotalMs
            status.text="رد محلي سريع / Instant local greeting"
            return
        }
        if(!model.isFile) {
            diagnosticStage="model-missing"
            if(bundledAvailable)setupBundledModel() else { navigate(AssistantPage.SETTINGS); status.text="استورد نموذجًا أولًا / Import a model first" }
            return
        }
        if(text.isBlank()) { status.text="اكتب رسالة أولًا / Enter a message"; return }
        val context = LocalContext.recent(history, maxPairs=2, maxChars=1000)
        history.add("user" to text); persist(); render()
        question.text.clear()
        val run=LocalGenerationRun()
        diagnosticStage="engine-initialize"
        textRun=run
        setBusy(true,"جارٍ تشغيل النموذج على الجهاز…",thinking=true)
        worker.execute {
            try {
                val active=ensureEngine(false)
                diagnosticStage="conversation-create"
                val config = ConversationConfig(
                    systemInstruction = Contents.of("You are Abshdy, a helpful local assistant. Answer in the user's language, including Egyptian Arabic or English. Be concise unless detail is requested. Avoid repeating phrases. Do not invent facts."),
                    samplerConfig = SamplerConfig(topK=40,topP=0.9,temperature=0.5),
                    automaticToolCalling = false,
                    initialMessages = context.map { (role, value) ->
                        if (role == "user") Message.user(value) else Message.model(value)
                    }
                )
                active.createConversation(config).use { c ->
                    textConversation=c
                    try {
                        if(!run.stopped.get()){
                            diagnosticStage="decode"
                            c.sendMessageAsync(text,object:MessageCallback {
                                override fun onMessage(message:Message){
                                    if(run.stopped.get())return
                                    val chunk=message.toString()
                                    if(chunk.isEmpty())return
                                    val partial=run.append(chunk)
                                    if(diagnosticFirstMs<0)diagnosticFirstMs=android.os.SystemClock.elapsedRealtime()-diagnosticStarted
                                    runOnUiThread {
                                        if(!disposed && textRun===run && !run.stopped.get()){
                                            status.text="جارٍ كتابة الرد / Generating reply"
                                            streamingPreview.visibility=View.VISIBLE
                                            streamingPreview.text=partial.takeLast(700)
                                        }
                                    }
                                }
                                override fun onDone(){run.done.countDown()}
                                override fun onError(throwable:Throwable){diagnosticError=throwable.javaClass.simpleName;run.failed.set(true);run.done.countDown()}
                            },repetitionPenaltyConfig=RepetitionPenaltyConfig(repetitionPenalty=1.2f,windowSize=128),
                                maxOutputToken=256,thinkingConfig=ThinkingConfig(enableThinking=false))
                            if(run.stopped.get())runCatching { c.cancelProcess() }
                            run.done.await()
                        }
                    } finally {textConversation=null}
                }
                val answer=if(run.stopped.get() || run.failed.get())null else LocalResponsePolicy.clean(run.snapshot())
                diagnosticTotalMs=android.os.SystemClock.elapsedRealtime()-diagnosticStarted
                diagnosticStage=when {run.stopped.get()->"cancelled";run.failed.get()->"decode-error";answer==null->"rejected-output";else->"complete"}
                finishWork(when {
                    run.stopped.get()->"تم إيقاف الرد / Stopped"
                    answer==null->"رد غير صالح أو متكرر / Invalid or repetitive response"
                    else->"اكتمل الرد محليًا / Local response complete"
                }){
                    textRun=null
                    if(answer!=null){
                        history.add("assistant" to answer);while(history.size>40)history.removeAt(0)
                        persist();render()
                    }
                }
            } catch (e:Exception) {
                diagnosticError=e.javaClass.simpleName;diagnosticStage="engine-error"
                diagnosticTotalMs=android.os.SystemClock.elapsedRealtime()-diagnosticStarted
                runCatching { engine?.close() };engine=null
                finishWork("تعذر تشغيل النموذج / Model failed"){textRun=null}
            } catch (e:OutOfMemoryError) {
                diagnosticError=e.javaClass.simpleName;diagnosticStage="memory-error"
                runCatching { engine?.close() };engine=null
                finishWork("الذاكرة غير كافية / Insufficient memory"){textRun=null}
            } catch (e:LinkageError) {
                diagnosticError=e.javaClass.simpleName;diagnosticStage="runtime-error"
                finishWork("محرك التشغيل غير متوافق / Incompatible runtime"){textRun=null}
            }
        }
    }
    private fun stopTextGeneration(){
        val run=textRun ?: return
        run.stopped.set(true)
        status.text="جارٍ إيقاف الرد / Stopping"
        send.isEnabled=false
        val c=textConversation
        if(c!=null)Thread { runCatching { c.cancelProcess() } }.start()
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
        directWikiClient?.cancel()
        disconnectPeer()
        if(::avatar.isInitialized) avatar.setForegroundVisible(false)
        screenHandler.removeCallbacks(pollScreen)
        if (::voice.isInitialized) voice.stop()
        super.onStop()
    }

    override fun onDestroy() {
        stopTextGeneration()
        disposed=true
        directWikiClient?.cancel()
        disconnectPeer()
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
