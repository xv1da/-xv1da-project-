package com.gamestreamhub

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Private HUD shell for on-device layout testing only.
 * It intentionally displays no fabricated viewer messages and refuses to run while streaming.
 */
class ChatOverlayService : Service() {
  private var windowManager: WindowManager? = null
  private var panel: View? = null
  private var params: WindowManager.LayoutParams? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (ScreenStreamingService.streamingActive || Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !android.provider.Settings.canDrawOverlays(this)) {
      stopSelf()
      return START_NOT_STICKY
    }
    if (panel == null) showPanel()
    return START_NOT_STICKY
  }

  private fun showPanel() {
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(14, 10, 14, 12)
      setBackgroundColor(Color.argb(224, 12, 22, 38))
    }
    val header = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val title = TextView(this).apply {
      text = "PLAYER CHAT · PRIVATE"
      setTextColor(Color.WHITE)
      textSize = 12f
      typeface = Typeface.DEFAULT_BOLD
      setPadding(0, 0, 18, 0)
    }
    val close = TextView(this).apply {
      text = "×"
      textSize = 24f
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(10, 0, 4, 0)
      setOnClickListener { stopSelf() }
    }
    header.addView(title, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    header.addView(close)
    val message = TextView(this).apply {
      text = "Chat connection not configured. Connect a supported platform to receive real viewer messages."
      setTextColor(Color.LTGRAY)
      textSize = 11f
      setPadding(0, 8, 0, 2)
    }
    root.addView(header)
    root.addView(message)
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else WindowManager.LayoutParams.TYPE_PHONE
    val layout = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      type,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.START
      x = 18
      y = 160
    }
    var downX = 0
    var downY = 0
    var startX = 0
    var startY = 0
    header.setOnTouchListener { _, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX.toInt(); downY = event.rawY.toInt()
          startX = layout.x; startY = layout.y
          true
        }
        MotionEvent.ACTION_MOVE -> {
          layout.x = startX + event.rawX.toInt() - downX
          layout.y = startY + event.rawY.toInt() - downY
          runCatching { windowManager?.updateViewLayout(root, layout) }
          true
        }
        else -> false
      }
    }
    params = layout
    panel = root
    windowManager?.addView(root, layout)
  }

  override fun onDestroy() {
    panel?.let { view -> runCatching { windowManager?.removeView(view) } }
    panel = null
    params = null
    windowManager = null
    super.onDestroy()
  }
}
