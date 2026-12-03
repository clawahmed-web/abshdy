package com.abshdy.app

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import android.view.Gravity
import android.text.InputType
import android.graphics.drawable.GradientDrawable
import android.content.Context
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.net.Uri

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var endpoint: EditText
    private val preferences by lazy { getSharedPreferences("abshdy", Context.MODE_PRIVATE) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(12, 17, 28)
        window.navigationBarColor = Color.rgb(12, 17, 28)
        val base = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(12, 17, 28))
        }
        val toolbar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(12), dp(10), dp(12), dp(10))
        }
        endpoint = EditText(this).apply {
            setSingleLine(true)
            textSize = 13f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            setHint("https://your-abshdy-server.example")
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO
            setText(preferences.getString("endpoint", "http://10.0.2.2:8787/"))
            background = rounded("#152130")
            setPadding(dp(11), 0, dp(11), 0)
        }
        val connect = Button(this).apply {
            text = "Connect"
            setTextColor(Color.rgb(10, 25, 31))
            setBackgroundColor(Color.rgb(114, 217, 209))
            setOnClickListener { connect() }
        }
        toolbar.addView(endpoint, LinearLayout.LayoutParams(0, dp(46), 1f))
        toolbar.addView(connect, LinearLayout.LayoutParams(dp(104), dp(46)).apply {
            marginStart = dp(8)
        })
        base.addView(toolbar)
        webView = WebView(this).apply {
            setBackgroundColor(Color.rgb(12, 17, 28))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val allowedHost = runCatching { Uri.parse(endpoint.text.toString()).host }.getOrNull()
                    return request?.url?.host != allowedHost
                }
            }
        }
        base.addView(webView, LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f
        ))
        setContentView(base)
        CookieManager.getInstance().setAcceptCookie(true)
        connect()
    }

    private fun connect() {
        val raw = endpoint.text.toString().trim()
        val uri = runCatching { Uri.parse(raw) }.getOrNull()
        val secure = uri?.scheme == "https"
        val emulatorLocal = uri?.scheme == "http" && uri.host == "10.0.2.2"
        if (uri == null || uri.host.isNullOrBlank() || (!secure && !emulatorLocal)) {
            Toast.makeText(this, "Use HTTPS, or the 10.0.2.2 emulator address for local testing.", Toast.LENGTH_LONG).show()
            return
        }
        val url = if (raw.endsWith("/")) raw else "$raw/"
        preferences.edit().putString("endpoint", url).apply()
        val keyboard = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
        keyboard.hideSoftInputFromWindow(endpoint.windowToken, 0)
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
