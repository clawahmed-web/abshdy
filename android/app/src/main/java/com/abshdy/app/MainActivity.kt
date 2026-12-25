package com.abshdy.app

import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import android.view.Gravity
import android.text.InputType
import android.graphics.drawable.GradientDrawable
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Process
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.webkit.ValueCallback
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.net.Uri

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var endpoint: EditText
    private lateinit var connectionStatus: TextView
    private var activeOrigin: Uri? = null
    private var fileRequest: ValueCallback<Array<Uri>>? = null
    private var fileRequestOrigin: Uri? = null
    private var fileRequestTypes: List<String> = emptyList()
    private val filePickerCode = 701
    private val maxUploadBytes = 8L * 1024 * 1024
    private val preferences by lazy { getSharedPreferences("abshdy", Context.MODE_PRIVATE) }
    private val dark = Color.rgb(12, 17, 28)
    private val emulator: Boolean
        get() = Build.FINGERPRINT.startsWith("generic") ||
                Build.FINGERPRINT.contains("emulator", ignoreCase = true) ||
                Build.MODEL.contains("sdk_gphone", ignoreCase = true) ||
                Build.HARDWARE == "ranchu" || Build.HARDWARE == "goldfish"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = dark
        window.navigationBarColor = dark
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
        }
        val base = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(dark)
        }
        if (Build.VERSION.SDK_INT >= 30) {
            base.setOnApplyWindowInsetsListener { view, insets ->
                val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                val ime = insets.getInsets(WindowInsets.Type.ime())
                view.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
                insets
            }
        }
        val toolbar = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(8))
        }
        val saved = preferences.getString("endpoint", null)
        val initial = if (saved == "http://10.0.2.2:8787/" && !emulator) "" else
            saved ?: if (emulator) "http://10.0.2.2:8787/" else ""
        endpoint = EditText(this).apply {
            setSingleLine(true)
            textSize = 14f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            hint = "https://your-abshdy-server.example"
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO
            setText(initial)
            background = rounded("#152130")
            setPadding(dp(12), 0, dp(12), 0)
            contentDescription = "Server address / عنوان السيرفر"
            setOnEditorActionListener { _, action, _ ->
                if (action == EditorInfo.IME_ACTION_GO) {
                    connect()
                    true
                } else false
            }
        }
        val connect = Button(this).apply {
            text = "Connect / اتصال"
            setTextColor(Color.rgb(10, 25, 31))
            setBackgroundColor(Color.rgb(114, 217, 209))
            setOnClickListener { connect() }
        }
        toolbar.addView(endpoint, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)))
        toolbar.addView(connect, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(52)).apply {
            topMargin = dp(8)
        })
        connectionStatus = TextView(this).apply {
            textSize = 13f
            setTextColor(Color.LTGRAY)
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
            setPadding(0, dp(8), 0, dp(4))
            text = "Enter the HTTPS server address. / أدخل رابط السيرفر الآمن."
        }
        toolbar.addView(connectionStatus)
        base.addView(toolbar)
        webView = WebView(this).apply {
            setBackgroundColor(dark)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            webChromeClient = object : WebChromeClient() {
                @Suppress("DEPRECATION")
                override fun onShowFileChooser(view: WebView?, callback: ValueCallback<Array<Uri>>?, params: FileChooserParams?): Boolean {
                    if (callback == null) return false
                    val origin = activeOrigin
                    val page = view?.url?.let(Uri::parse)
                    if (origin == null || page == null || !sameOrigin(page, origin) ||
                        params?.mode != FileChooserParams.MODE_OPEN || fileRequest != null) {
                        callback.onReceiveValue(null)
                        return true
                    }
                    val types = params.acceptTypes.flatMap { it.split(",") }.map { it.trim().lowercase() }
                        .filter { it.matches(Regex("[a-z0-9.+-]+/[a-z0-9.+*-]+")) }.distinct()
                    val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (types.size == 1) types.first() else "*/*"
                        if (types.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, types.toTypedArray())
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    fileRequest = callback
                    fileRequestOrigin = origin
                    fileRequestTypes = types
                    try {
                        startActivityForResult(picker, filePickerCode)
                    } catch (_: Exception) {
                        finishFileRequest(null)
                        Toast.makeText(this@MainActivity, "No file picker available / لا يوجد منتقي ملفات", Toast.LENGTH_LONG).show()
                    }
                    return true
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val target = request?.url ?: return true
                    val origin = activeOrigin ?: return true
                    return !sameOrigin(target, origin)
                }
                override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                    if (url != null && activeOrigin?.let { sameOrigin(Uri.parse(url), it) } == true) {
                        connectionStatus.text = "Connecting… / جارٍ الاتصال"
                        view?.visibility = View.VISIBLE
                    }
                }
                override fun onPageCommitVisible(view: WebView?, url: String?) {
                    if (url != null && activeOrigin?.let { sameOrigin(Uri.parse(url), it) } == true && view?.visibility == View.VISIBLE) {
                        connectionStatus.text = "Page loaded / تم تحميل الصفحة"
                    }
                }
                override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: WebResourceError?) {
                    if (request?.isForMainFrame == true) {
                        connectionStatus.text = "Server unreachable. Check its HTTPS address and internet connection. / تعذر الوصول للسيرفر."
                        view?.visibility = View.INVISIBLE
                    }
                }
                override fun onReceivedHttpError(view: WebView?, request: WebResourceRequest?, errorResponse: android.webkit.WebResourceResponse?) {
                    if (request?.isForMainFrame == true) {
                        connectionStatus.text = "Server HTTP error " + (errorResponse?.statusCode ?: "") + " / خطأ في السيرفر"
                        view?.visibility = View.INVISIBLE
                    }
                }
                override fun onReceivedSslError(view: WebView?, handler: android.webkit.SslErrorHandler?, error: android.net.http.SslError?) {
                    handler?.cancel()
                    connectionStatus.text = "Untrusted HTTPS certificate. / شهادة اتصال غير موثوقة."
                    view?.visibility = View.INVISIBLE
                }
            }
            visibility = View.INVISIBLE
        }
        base.addView(webView, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(base)
        base.requestApplyInsets()
        CookieManager.getInstance().setAcceptCookie(true)
        if (initial.isNotBlank()) connect()
    }

    private fun finishFileRequest(uris: Array<Uri>?) {
        val callback = fileRequest
        fileRequest = null
        fileRequestOrigin = null
        fileRequestTypes = emptyList()
        callback?.onReceiveValue(uris)
    }

    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != filePickerCode || fileRequest == null) return
        val uri = data?.data
        val origin = fileRequestOrigin
        val page = webView.url?.let(Uri::parse)
        if (resultCode != RESULT_OK || uri == null || origin == null || page == null ||
            activeOrigin?.let { sameOrigin(it, origin) } != true || !sameOrigin(page, origin)) {
            finishFileRequest(null)
            return
        }
        val accepted = runCatching {
            if (uri.scheme != "content" || !DocumentsContract.isDocumentUri(this, uri) ||
                checkUriPermission(uri, Process.myPid(), Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION) != PackageManager.PERMISSION_GRANTED) {
                return@runCatching false
            }
            val mime = contentResolver.getType(uri)?.lowercase()
            if (fileRequestTypes.isNotEmpty() && (mime == null || fileRequestTypes.none {
                it == mime || (it.endsWith("/*") && mime.startsWith(it.substringBefore("/") + "/"))
            })) return@runCatching false
            contentResolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { cursor ->
                val col = cursor.getColumnIndex(OpenableColumns.SIZE)
                if (cursor.moveToFirst() && col >= 0 && !cursor.isNull(col)) {
                    val size = cursor.getLong(col)
                    if (size <= 0L || size > maxUploadBytes) return@runCatching false
                }
            }
            true
        }.getOrDefault(false)
        if (!accepted) {
            Toast.makeText(this, "Select a supported file up to 8 MiB / اختر ملفًا مدعومًا حتى ٨ ميجابايت", Toast.LENGTH_LONG).show()
        }
        finishFileRequest(if (accepted) arrayOf(uri) else null)
    }

    override fun onDestroy() {
        finishFileRequest(null)
        if (::webView.isInitialized) webView.destroy()
        super.onDestroy()
    }

    private fun effectivePort(uri: Uri): Int = if (uri.port >= 0) uri.port else if (uri.scheme == "https") 443 else 80

    private fun sameOrigin(a: Uri, b: Uri): Boolean =
        a.scheme.equals(b.scheme, ignoreCase = true) &&
        a.host.equals(b.host, ignoreCase = true) &&
        effectivePort(a) == effectivePort(b) && a.userInfo == null

    private fun connect() {
        val raw = endpoint.text.toString().trim()
        val uri = runCatching { Uri.parse(raw) }.getOrNull()
        val secure = uri?.scheme == "https"
        val emulatorLocal = emulator && uri?.scheme == "http" && uri.host == "10.0.2.2"
        if (uri == null || uri.host.isNullOrBlank() || uri.userInfo != null || (!secure && !emulatorLocal)) {
            connectionStatus.text = "Use a valid HTTPS server address. / أدخل رابط HTTPS صالح."
            return
        }
        val url = uri.toString()
        finishFileRequest(null)
        activeOrigin = uri
        preferences.edit().putString("endpoint", url).apply()
        val keyboard = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
        keyboard.hideSoftInputFromWindow(endpoint.windowToken, 0)
        endpoint.clearFocus()
        connectionStatus.text = "Connecting… / جارٍ الاتصال"
        webView.stopLoading()
        webView.visibility = View.VISIBLE
        webView.loadUrl(url)
    }

    private fun rounded(color: String): GradientDrawable = GradientDrawable().apply {
        setColor(Color.parseColor(color))
        cornerRadius = dp(10).toFloat()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) webView.goBack()
        else super.onBackPressed()
    }
}
