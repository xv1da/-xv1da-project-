package com.gamestreamhub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import com.pedro.common.ConnectChecker
import com.pedro.encoder.input.sources.audio.NoAudioSource
import com.pedro.encoder.input.sources.video.NoVideoSource
import com.pedro.encoder.input.sources.video.ScreenSource
import com.pedro.library.base.recording.RecordController
import com.pedro.library.generic.GenericStream
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class ScreenCaptureService : Service(), ConnectChecker {
  private var projection: MediaProjection? = null
  private var stream: GenericStream? = null
  private var recordingPath: String? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        stopRecording()
        stopSelf()
      }
      ACTION_START -> startRecording(intent)
    }
    return START_NOT_STICKY
  }

  private fun startRecording(intent: Intent) {
    if (stream != null) return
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
      startForegroundCompat(buildNotification("Preparing local recording…"))

      val manager = getSystemService(MediaProjectionManager::class.java)
      val activeProjection = manager.getMediaProjection(resultCode, resultData)
        ?: throw IllegalStateException("Android did not create a screen-capture projection.")
      projection = activeProjection
      activeProjection.registerCallback(object : MediaProjection.Callback() {
        override fun onStop() {
          stopRecording(stopProjection = false)
          stopSelf()
        }
      }, Handler(Looper.getMainLooper()))

      // RootEncoder is the sole owner of the screen VirtualDisplay and video encoder.
      val encoder = GenericStream(this, this, NoVideoSource(), NoAudioSource())
      stream = encoder
      check(encoder.prepareVideo(VIDEO_WIDTH, VIDEO_HEIGHT, VIDEO_BITRATE, fps = VIDEO_FPS, rotation = 0)) {
        "RootEncoder could not prepare the 16:9 video encoder."
      }
      check(encoder.prepareAudio(AUDIO_SAMPLE_RATE, true, AUDIO_BITRATE)) {
        "RootEncoder could not prepare the silent audio track."
      }
      encoder.changeVideoSource(ScreenSource(applicationContext, activeProjection))

      val directory = File(getExternalFilesDir(Environment.DIRECTORY_MOVIES), "GameStreamHub")
      if (!directory.exists() && !directory.mkdirs()) {
        throw IllegalStateException("Could not create the app recording folder.")
      }
      val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
      val output = File(directory, "GSH_test_$stamp.mp4")
      recordingPath = output.absolutePath

      encoder.startRecord(output.absolutePath, listener = RecordController.Listener { status ->
        Log.i(TAG, "RootEncoder recording status: $status")
        if (status == RecordController.Status.RECORDING) {
          updateNotification("Local 16:9 recording in progress")
        }
      })
      updateNotification("Local 16:9 recording in progress")
      Log.i(TAG, "Local recording started: ${output.absolutePath}")
    } catch (error: Exception) {
      Log.e(TAG, "Unable to start RootEncoder recording", error)
      stopRecording()
      stopSelf()
    }
  }

  private fun stopRecording(stopProjection: Boolean = true) {
    val activeStream = stream
    stream = null
    if (activeStream != null) {
      runCatching {
        if (activeStream.isRecording) activeStream.stopRecord()
      }.onFailure { Log.e(TAG, "Error stopping MP4 recording", it) }
      runCatching { activeStream.release() }
        .onFailure { Log.e(TAG, "Error releasing RootEncoder", it) }
    }
    val activeProjection = projection
    projection = null
    if (stopProjection) runCatching { activeProjection?.stop() }
    recordingPath?.let { Log.i(TAG, "Recording file saved at: $it") }
    recordingPath = null
    if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
  }

  private fun startForegroundCompat(notification: Notification) {
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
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

  private fun buildNotification(message: String): Notification {
    val builder = if (Build.VERSION.SDK_INT >= 26) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle("GameStream Hub")
      .setContentText(message)
      .setSmallIcon(android.R.drawable.presence_video_online)
      .setOngoing(true)
      .build()
  }

  private fun updateNotification(message: String) {
    getSystemService(NotificationManager::class.java)
      .notify(NOTIFICATION_ID, buildNotification(message))
  }

  override fun onConnectionStarted(url: String) = Unit
  override fun onConnectionSuccess() = Unit
  override fun onNewBitrate(bitrate: Long) = Unit
  override fun onConnectionFailed(reason: String) {
    Log.e(TAG, "Unexpected stream connection failure: $reason")
  }
  override fun onDisconnect() = Unit
  override fun onAuthError() = Unit
  override fun onAuthSuccess() = Unit

  override fun onDestroy() {
    stopRecording()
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
    private const val VIDEO_WIDTH = 1280
    private const val VIDEO_HEIGHT = 720
    private const val VIDEO_FPS = 30
    private const val VIDEO_BITRATE = 2_500_000
    private const val AUDIO_SAMPLE_RATE = 44_100
    private const val AUDIO_BITRATE = 128_000
  }
}
