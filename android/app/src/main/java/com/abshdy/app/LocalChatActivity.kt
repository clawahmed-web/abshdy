package com.abshdy.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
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
    private var busy = false
    @Volatile private var disposed = false
    private lateinit var status: TextView
    private lateinit var transcript: TextView
    private lateinit var question: EditText
    private lateinit var send: Button
    private lateinit var install: Button
    private lateinit var clear: Button
    private lateinit var deleteModel: Button
    private lateinit var scroll: ScrollView
    private val history = mutableListOf<Pair<String, String>>()
    private val maxModelBytes = 3L * 1024 * 1024 * 1024
    private val dark = Color.rgb(12,17,28)
    private val light = Color.rgb(238,242,246)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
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
        root.addView(TextView(this).apply {
            text = "Abshdy • محلي"
            setTextColor(light)
            textSize = 24f
        })
        status = TextView(this).apply {
            setTextColor(light)
            textSize = 14f
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            setPadding(0,dp(8),0,dp(8))
        }
        root.addView(status)
        install = button("استيراد نموذج / Import model") {
            @Suppress("DEPRECATION")
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = "*/*"
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }, 901)
        }
        root.addView(install)
        val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        clear = button("محادثة جديدة") {
            AlertDialog.Builder(this).setMessage("حذف سجل المحادثة المحلية؟")
                .setNegativeButton("إلغاء",null).setPositiveButton("حذف") { _,_ ->
                    history.clear(); persist(); render()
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
                        } catch (_: Exception) {}
                        finishWork(if(ok) "تم حذف النموذج" else "تعذر حذف النموذج")
                    }
                }.show()
        }
        actions.addView(clear,LinearLayout.LayoutParams(0,dp(48),1f))
        actions.addView(deleteModel,LinearLayout.LayoutParams(0,dp(48),1f))
        root.addView(actions)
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
        setContentView(root)
        root.requestApplyInsets()
        restore()
        render()
        setBusy(false, if(model.isFile) "النموذج موجود. المحادثة نصية محلية." else "استورد نموذج .litertlm متوافقًا أولًا. لا يحتاج إلى سيرفر.")
    }

    private fun button(label:String, action:()->Unit) = Button(this).apply {
        text=label; minHeight=dp(48); setAllCaps(false); setOnClickListener { action() }
    }
    private fun dp(v:Int) = (resources.displayMetrics.density*v).toInt()
    private fun setBusy(value:Boolean, message:String) {
        busy=value; status.text=message
        install.isEnabled=!value
        clear.isEnabled=!value
        deleteModel.isEnabled=!value && model.isFile
        send.isEnabled=!value && model.isFile
        question.isEnabled=!value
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
            history.joinToString("\n\n") { (r,t) -> (if(r=="user") "أنت" else "أبشدي") + ":\n" + t }
        scroll.post { scroll.fullScroll(View.FOCUS_DOWN) }
    }
    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode:Int,resultCode:Int,data:Intent?) {
        super.onActivityResult(requestCode,resultCode,data)
        if(requestCode!=901 || resultCode!=RESULT_OK || busy) return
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
            finishWork("تم استيراد النموذج. سيتم التحقق من توافقه عند أول إرسال.")
        } catch (_:Exception) {
            finishWork("تعذر الاستيراد. استخدم ملف .litertlm متوافقًا ومساحة كافية.")
        } finally { temp.delete() }
    }
    private fun generate() {
        val text=question.text.toString().trim()
        if(busy || text.isBlank() || !model.isFile)return
        val context = LocalContext.recent(history)
        history.add("user" to text); persist(); render()
        question.text.clear()
        setBusy(true,"جارٍ تشغيل النموذج على الجهاز…")
        worker.execute {
            try {
                val active=engine ?: Engine(EngineConfig(modelPath=model.absolutePath,cacheDir=cacheDir.absolutePath)).also {
                    try { it.initialize() } catch(e:Exception){ it.close(); throw e }
                    engine=it
                }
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
    override fun onDestroy() {
        disposed=true
        worker.execute { runCatching { engine?.close() }; engine=null }
        worker.shutdown()
        super.onDestroy()
    }
}
