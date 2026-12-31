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
import kotlin.math.max

/**
 * Private player HUD prototype. It contains no fabricated viewer messages.
 * The window is marked FLAG_SECURE so Android excludes this private surface from
 * screenshots and non-secure MediaProjection displays. This still requires device
 * and platform-recording verification before privacy can be treated as proven.
 */
class ChatOverlayService : Service() {
  private var windowManager: WindowManager? = null
  private var panel: View? = null
  private var params: WindowManager.LayoutParams? = null
  private var minimized = false
  private var opacity = 0.78f
  private var panelWidth = 280
  private var panelHeight = 220
  private var streamControlButton: TextView? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !android.provider.Settings.canDrawOverlays(this)) {
      stopSelf()
      return START_NOT_STICKY
    }
    if (intent?.action == ACTION_REFRESH_STREAM_STATE) refreshStreamControl()
    if (panel == null) showPanel()
    return START_NOT_STICKY
  }

  private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

  private fun applyPanelSize() {
    val root = panel ?: return
    val layout = params ?: return
    layout.width = dp(panelWidth)
    layout.height = dp(panelHeight)
    runCatching { windowManager?.updateViewLayout(root, layout) }
  }

  private fun showPanel() {
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(10), dp(7), dp(10), dp(8))
      background = android.graphics.drawable.GradientDrawable().apply {
        setColor(Color.argb((opacity * 255).toInt(), 12, 22, 38))
        cornerRadius = dp(14).toFloat()
        setStroke(dp(1), Color.argb(150, 120, 170, 220))
      }
    }
    val header = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val title = TextView(this).apply {
      text = "PRIVATE CHAT"
      setTextColor(Color.WHITE)
      textSize = 11f
      typeface = Typeface.DEFAULT_BOLD
      setPadding(dp(2), dp(4), dp(4), dp(4))
    }
    val opacityButton = TextView(this).apply {
      text = "◐"
      textSize = 18f
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(dp(8), 0, dp(8), 0)
      contentDescription = "Change chat transparency"
      setOnClickListener {
        opacity = when {
          opacity > 0.7f -> 0.55f
          opacity > 0.4f -> 0.35f
          else -> 0.8f
        }
        root.background = android.graphics.drawable.GradientDrawable().apply {
          setColor(Color.argb((opacity * 255).toInt(), 12, 22, 38))
          cornerRadius = dp(14).toFloat()
          setStroke(dp(1), Color.argb(150, 120, 170, 220))
        }
      }
    }
    val minimize = TextView(this).apply {
      text = "—"
      textSize = 21f
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(dp(8), 0, dp(8), 0)
      contentDescription = "Minimise private chat"
      setOnClickListener { minimizePanel() }
    }
    val close = TextView(this).apply {
      text = "×"
      textSize = 22f
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(dp(8), 0, dp(2), 0)
      contentDescription = "Close private chat"
      setOnClickListener { stopSelf() }
    }
    header.addView(title, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    header.addView(opacityButton)
    header.addView(minimize)
    header.addView(close)
    val message = TextView(this).apply {
      text = "Chat connection not configured yet. Connect a supported platform to receive real viewer messages here."
      setTextColor(Color.LTGRAY)
      textSize = 11f
      setPadding(dp(2), dp(8), dp(2), dp(2))
    }
    val streamControl = TextView(this).apply {
      text = if (ScreenStreamingService.streamingActive) "END STREAM" else "GO LIVE"
      textSize = 13f
      typeface = Typeface.DEFAULT_BOLD
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      setPadding(dp(8), dp(11), dp(8), dp(11))
      background = android.graphics.drawable.GradientDrawable().apply {
        setColor(if (ScreenStreamingService.streamingActive) Color.rgb(153, 27, 27) else Color.rgb(37, 99, 235))
        cornerRadius = dp(10).toFloat()
      }
      contentDescription = if (ScreenStreamingService.streamingActive) "End stream" else "Open Go Live controls"
      setOnClickListener {
        if (ScreenStreamingService.streamingActive) {
          // Ending an active stream does not require a new screen-capture consent.
          val stopIntent = Intent(this@ChatOverlayService, ScreenStreamingService::class.java).apply {
            action = ScreenStreamingService.ACTION_STOP
          }
          runCatching {
            startService(stopIntent)
          }
          text = "STOPPING…"
          isEnabled = false
        } else {
          // Android requires a foreground Activity for fresh MediaProjection consent.
          // Bring the app forward; the user then confirms Go Live in the app.
          val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
          launchIntent?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
          launchIntent?.putExtra("open_go_live", true)
          if (launchIntent != null) runCatching { startActivity(launchIntent) }
        }
      }
    }
    val resize = TextView(this).apply {
      text = "↘  Drag to resize"
      setTextColor(Color.WHITE)
      textSize = 10f
      gravity = Gravity.END or Gravity.CENTER_VERTICAL
      setPadding(0, dp(8), dp(2), 0)
    }
    streamControlButton = streamControl
    root.addView(header)
    root.addView(message, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f))
    root.addView(streamControl, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    root.addView(resize)
    val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else WindowManager.LayoutParams.TYPE_PHONE
    val layout = WindowManager.LayoutParams(
      dp(panelWidth),
      dp(panelHeight),
      type,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_SECURE,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.START
      x = dp(18)
      y = dp(160)
    }
    installDrag(header, layout, root)
    installResize(resize, layout, root)
    params = layout
    panel = root
    windowManager?.addView(root, layout)
  }

  private fun refreshStreamControl() {
    val button = streamControlButton ?: return
    val active = ScreenStreamingService.streamingActive
    button.text = if (active) "END STREAM" else "GO LIVE"
    button.contentDescription = if (active) "End stream" else "Open Go Live controls"
    button.isEnabled = true
    (button.background as? android.graphics.drawable.GradientDrawable)?.setColor(
      if (active) Color.rgb(153, 27, 27) else Color.rgb(37, 99, 235)
    )
  }

  private fun installDrag(handle: View, layout: WindowManager.LayoutParams, root: View) {
    var downX = 0
    var downY = 0
    var startX = 0
    var startY = 0
    handle.setOnTouchListener { _, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX.toInt(); downY = event.rawY.toInt()
          startX = layout.x; startY = layout.y
          true
        }
        MotionEvent.ACTION_MOVE -> {
          layout.x = max(0, startX + event.rawX.toInt() - downX)
          layout.y = max(0, startY + event.rawY.toInt() - downY)
          runCatching { windowManager?.updateViewLayout(root, layout) }
          true
        }
        else -> false
      }
    }
  }

  private fun installResize(handle: View, layout: WindowManager.LayoutParams, root: View) {
    var downX = 0
    var downY = 0
    var startWidth = 0
    var startHeight = 0
    handle.setOnTouchListener { _, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX.toInt(); downY = event.rawY.toInt()
          startWidth = panelWidth; startHeight = panelHeight
          true
        }
        MotionEvent.ACTION_MOVE -> {
          val density = resources.displayMetrics.density
          panelWidth = (startWidth + ((event.rawX.toInt() - downX) / density).toInt()).coerceIn(180, 360)
          panelHeight = (startHeight + ((event.rawY.toInt() - downY) / density).toInt()).coerceIn(110, 420)
          layout.width = dp(panelWidth)
          layout.height = dp(panelHeight)
          runCatching { windowManager?.updateViewLayout(root, layout) }
          true
        }
        else -> false
      }
    }
  }

  private fun minimizePanel() {
    val root = panel ?: return
    val layout = params ?: return
    if (minimized) return
    val bubble = TextView(this).apply {
      text = "▤"
      textSize = 22f
      setTextColor(Color.WHITE)
      gravity = Gravity.CENTER
      background = android.graphics.drawable.GradientDrawable().apply {
        shape = android.graphics.drawable.GradientDrawable.OVAL
        setColor(Color.argb(220, 20, 48, 78))
        setStroke(dp(1), Color.rgb(96, 165, 250))
      }
      contentDescription = "Open private chat"
    }
    var downX = 0
    var downY = 0
    var startX = 0
    var startY = 0
    var moved = false
    bubble.setOnTouchListener { _, event ->
      when (event.action) {
        MotionEvent.ACTION_DOWN -> {
          downX = event.rawX.toInt(); downY = event.rawY.toInt()
          startX = layout.x; startY = layout.y
          moved = false
          true
        }
        MotionEvent.ACTION_MOVE -> {
          val dx = event.rawX.toInt() - downX
          val dy = event.rawY.toInt() - downY
          if (kotlin.math.abs(dx) > dp(5) || kotlin.math.abs(dy) > dp(5)) moved = true
          if (moved) {
            layout.x = max(0, startX + dx)
            layout.y = max(0, startY + dy)
            runCatching { windowManager?.updateViewLayout(bubble, layout) }
          }
          true
        }
        MotionEvent.ACTION_UP -> {
          if (!moved) restorePanel()
          true
        }
        else -> true
      }
    }
    runCatching { windowManager?.removeView(root) }
    panel = bubble
    minimized = true
    layout.width = dp(52)
    layout.height = dp(52)
    windowManager?.addView(bubble, layout)
  }

  private fun restorePanel() {
    val bubble = panel ?: return
    val layout = params ?: return
    runCatching { windowManager?.removeView(bubble) }
    minimized = false
    showPanelAt(layout.x, layout.y)
  }

  private fun showPanelAt(x: Int, y: Int) {
    val old = params
    showPanel()
    params?.apply { this.x = x; this.y = y }
    panel?.let { view -> params?.let { runCatching { windowManager?.updateViewLayout(view, it) } } }
    if (old == null) return
  }

  companion object {
    const val ACTION_REFRESH_STREAM_STATE = "com.gamestreamhub.action.REFRESH_STREAM_HUD"
  }

  override fun onDestroy() {
    panel?.let { view -> runCatching { windowManager?.removeView(view) } }
    panel = null
    params = null
    windowManager = null
    super.onDestroy()
  }
}
