package com.gamestreamhub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.DisplayMetrics
import android.util.Log

class ScreenCaptureService : Service() {
  private var projection: MediaProjection? = null
  private var virtualDisplay: VirtualDisplay? = null
  private var imageReader: ImageReader? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopCapture()
        stopSelf()
      }
      ACTION_START -> startCapture(intent)
    }
    return START_NOT_STICKY
  }

  private fun startCapture(intent: Intent) {
    if (projection != null) return

    val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, 0)
    val resultData = if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(EXTRA_RESULT_DATA, Intent::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(EXTRA_RESULT_DATA)
    }
    if (resultCode == 0 || resultData == null) {
      stopSelf()
      return
    }

    try {
      createNotificationChannel()
      val notification = buildNotification()
      if (Build.VERSION.SDK_INT >= 29) {
        startForeground(
          NOTIFICATION_ID,
          notification,
          ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
        )
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }

      val manager = getSystemService(MediaProjectionManager::class.java)
      val mediaProjection = manager.getMediaProjection(resultCode, resultData)
        ?: throw IllegalStateException("Android did not create a screen-capture projection.")
      projection = mediaProjection
      mediaProjection.registerCallback(object : MediaProjection.Callback() {
        override fun onStop() {
          // Android has already stopped this projection; release resources without calling stop() again.
          stopCapture(stopProjection = false)
          stopSelf()
        }
      }, Handler(Looper.getMainLooper()))

      val metrics = DisplayMetrics()
      @Suppress("DEPRECATION")
      (getSystemService(WINDOW_SERVICE) as android.view.WindowManager).defaultDisplay.getRealMetrics(metrics)
      val width = metrics.widthPixels.coerceAtLeast(1)
      val height = metrics.heightPixels.coerceAtLeast(1)
      val density = metrics.densityDpi

      val reader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
      imageReader = reader
      reader.setOnImageAvailableListener({ source ->
        // Capture smoke-test only: drain frames to prove the projection is active.
        // Video encoding/compositing/RTMP transport are separate implementation stages.
        val frame = source.acquireLatestImage()
        frame?.close()
      }, Handler(Looper.getMainLooper()))

      virtualDisplay = mediaProjection.createVirtualDisplay(
        "GameStreamHubCapture",
        width,
        height,
        density,
        DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
        reader.surface,
        null,
        Handler(Looper.getMainLooper())
      )
    } catch (error: Exception) {
      Log.e(TAG, "Unable to start screen capture", error)
      stopCapture()
      stopSelf()
    }
  }

  private fun stopCapture(stopProjection: Boolean = true) {
    virtualDisplay?.release()
    virtualDisplay = null
    imageReader?.setOnImageAvailableListener(null, null)
    imageReader?.close()
    imageReader = null
    val activeProjection = projection
    projection = null
    if (stopProjection) activeProjection?.stop()
    if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= 26) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "Game capture",
        NotificationManager.IMPORTANCE_LOW
      )
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
  }

  private fun buildNotification(): Notification {
    val builder = if (Build.VERSION.SDK_INT >= 26) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle("GameStream Hub")
      .setContentText("Screen capture is active")
      .setSmallIcon(android.R.drawable.presence_video_online)
      .setOngoing(true)
      .build()
  }

  override fun onDestroy() {
    stopCapture()
    super.onDestroy()
  }

  companion object {
    const val ACTION_START = "com.gamestreamhub.action.START_CAPTURE"
    const val ACTION_STOP = "com.gamestreamhub.action.STOP_CAPTURE"
    const val EXTRA_RESULT_CODE = "capture_result_code"
    const val EXTRA_RESULT_DATA = "capture_result_data"
    private const val CHANNEL_ID = "gamestream_capture"
    private const val NOTIFICATION_ID = 4818
    private const val TAG = "GameStreamCapture"
  }
}
