package com.gamestreamhub

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.IBinder
import com.pedro.common.ConnectChecker
import com.pedro.encoder.input.sources.audio.MicrophoneSource
import com.pedro.encoder.input.sources.audio.MixAudioSource
import com.pedro.encoder.input.sources.video.NoVideoSource
import com.pedro.encoder.input.sources.video.ScreenSource
import com.pedro.encoder.input.gl.render.filters.ViewFilterRender
import com.pedro.library.multiple.MultiStream
import com.pedro.library.multiple.MultiType

class ScreenStreamingService : Service() {

  private var stream: MultiStream? = null
  private var projection: MediaProjection? = null
  private var destinationIds: List<String> = emptyList()
  private var stopping = false
  private var sceneOverlay: ViewFilterRender? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> stopStreaming()
      ACTION_START -> startStreaming(intent)
    }
    return START_NOT_STICKY
  }

  private fun startStreaming(intent: Intent) {
    if (stream != null) {
      ScreenStreamingModule.emitEvent(EVENT_STREAM, status = "already_running")
      return
    }
    // A separate FLAG_SECURE application-overlay window may remain visible to the player
    // while Android excludes its contents from screenshots/non-secure projection displays.
    // The real-device recording test remains a release gate for this privacy requirement.
    streamingActive = true
    try {
      val selectedIds = intent.getStringArrayListExtra(EXTRA_DESTINATION_IDS).orEmpty()
      if (selectedIds.isEmpty()) throw IllegalArgumentException("No streaming destinations were selected.")
      val endpoints = selectedIds.map { DestinationCredentialStore.endpoint(this, it) }
      if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
        throw SecurityException("Microphone permission is required for this initial audio capture mode.")
      }

      startStreamingForeground()
      val resultCode = intent.getIntExtra(EXTRA_RESULT_CODE, 0)
      val projectionData = getProjectionIntent(intent)
        ?: throw IllegalArgumentException("Screen capture permission data is missing.")
      val manager = getSystemService(MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      val activeProjection = manager.getMediaProjection(resultCode, projectionData)
        ?: throw IllegalStateException("Android did not create a screen capture session.")
      projection = activeProjection

      destinationIds = selectedIds
      val checkers: Array<ConnectChecker> = Array(endpoints.size) { index -> DestinationChecker(destinationIds[index]) }
      // Android 10+ supports capturing eligible game/media playback together with the microphone.
      // Older Android versions retain microphone-only audio.
      val audioSource = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        MixAudioSource(activeProjection)
      } else {
        MicrophoneSource()
      }
      val multiStream = MultiStream(
        this,
        checkers,
        null,
        null,
        null,
        NoVideoSource(),
        audioSource
      )
      stream = multiStream

      val width = intent.getIntExtra(EXTRA_WIDTH, 720)
      val height = intent.getIntExtra(EXTRA_HEIGHT, 1280)
      val bitrate = intent.getIntExtra(EXTRA_BITRATE, 2_500_000)
      val fps = intent.getIntExtra(EXTRA_FPS, 30)
      val videoReady = multiStream.prepareVideo(width, height, bitrate, fps, 2, 0)
      val audioReady = multiStream.prepareAudio(44_100, true, 128_000, true, true)
      if (!videoReady || !audioReady) {
        throw IllegalStateException("This device could not prepare the selected audio/video encoder settings.")
      }

      val projectionCallback = object : MediaProjection.Callback() {
        override fun onStop() {
          ScreenStreamingModule.emitEvent(EVENT_STREAM, status = "screen_capture_stopped")
          stopStreaming()
        }
      }
      multiStream.changeVideoSource(ScreenSource(applicationContext, activeProjection, projectionCallback))
      multiStream.getGlInterface().setCameraOrientation(0)
      attachSavedSceneOverlay(multiStream, width, height)

      endpoints.indices.forEach { index ->
        // Stream URLs include private keys; disable verbose protocol logging.
        multiStream.getStreamClient(MultiType.RTMP, index).setLogs(false)
      }
      endpoints.forEachIndexed { index, endpoint ->
        multiStream.startStream(MultiType.RTMP, index, endpoint)
        ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationIds[index], "connecting")
      }
      ScreenStreamingModule.emitEvent(EVENT_STREAM, status = "starting")
      refreshGameplayHud()
    } catch (error: Exception) {
      ScreenStreamingModule.emitEvent(
        EVENT_STREAM,
        status = "error",
        message = "Android could not prepare the screen stream. Check permissions and video settings."
      )
      stopStreaming()
    }
  }

  private fun attachSavedSceneOverlay(multiStream: MultiStream, width: Int, height: Int) {
    val sceneJson = SceneStore.active(this) ?: return
    val overlayView = SceneOverlayView(this, sceneJson)
    val widthSpec = android.view.View.MeasureSpec.makeMeasureSpec(width, android.view.View.MeasureSpec.EXACTLY)
    val heightSpec = android.view.View.MeasureSpec.makeMeasureSpec(height, android.view.View.MeasureSpec.EXACTLY)
    overlayView.measure(widthSpec, heightSpec)
    overlayView.layout(0, 0, width, height)
    val filter = ViewFilterRender().apply {
      setPreviewSize(width, height)
      setScale(100f, 100f)
      setPosition(0f, 0f)
      targetFps = 15
      view = overlayView
    }
    multiStream.getGlInterface().addFilter(filter)
    sceneOverlay = filter
  }

  private fun getProjectionIntent(intent: Intent): Intent? {
    return if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(EXTRA_PROJECTION_DATA, Intent::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra(EXTRA_PROJECTION_DATA)
    }
  }

  private fun startStreamingForeground() {
    val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, "Live streaming", NotificationManager.IMPORTANCE_LOW)
      )
    }
    val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentTitle("GameStream Hub stream session")
      .setContentText("Screen capture is active. Connecting to your selected destinations.")
      .setCategory(Notification.CATEGORY_SERVICE)
      .setOngoing(true)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val types = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION or
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
      startForeground(NOTIFICATION_ID, notification, types)
    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun refreshGameplayHud() {
    runCatching {
      startService(Intent(this, ChatOverlayService::class.java).apply {
        action = ChatOverlayService.ACTION_REFRESH_STREAM_STATE
      })
    }
  }

  private fun stopStreaming() {
    streamingActive = false
    refreshGameplayHud()
    if (stopping) return
    stopping = true
    try {
      val current = stream
      if (current != null) {
        destinationIds.indices.forEach { index ->
          runCatching { current.stopStream(MultiType.RTMP, index) }
        }
        runCatching { current.stopStream() }
        runCatching { current.release() }
      }
      // MultiStream.release() releases its GL filters and their view-render jobs.
      sceneOverlay = null
      stream = null
      projection?.stop()
      projection = null
      ScreenStreamingModule.emitEvent(EVENT_STREAM, status = "stopped")
    } finally {
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
      stopping = false
    }
  }

  override fun onDestroy() {
    if (!stopping && (stream != null || projection != null)) stopStreaming()
    super.onDestroy()
  }

  private inner class DestinationChecker(private val destinationId: String) : ConnectChecker {
    override fun onConnectionStarted(url: String) {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "connecting")
    }
    override fun onConnectionSuccess() {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "connected")
    }
    override fun onConnectionFailed(reason: String) {
      // Do not forward raw library errors: they can contain credential-bearing URLs.
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "failed", "Connection failed. Check the destination and network.")
    }
    override fun onDisconnect() {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "disconnected")
    }
    override fun onAuthError() {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "authentication_error", "The destination rejected the stream credentials.")
    }
    override fun onAuthSuccess() {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "authenticated")
    }
    override fun onNewBitrate(bitrate: Long) {
      ScreenStreamingModule.emitEvent(EVENT_DESTINATION, destinationId, "bitrate_updated")
    }
  }

  companion object {
    @Volatile var streamingActive: Boolean = false
      private set
    const val ACTION_START = "com.gamestreamhub.action.START_STREAM"
    const val ACTION_STOP = "com.gamestreamhub.action.STOP_STREAM"
    const val EXTRA_RESULT_CODE = "projection_result_code"
    const val EXTRA_PROJECTION_DATA = "projection_data"
    const val EXTRA_DESTINATION_IDS = "destination_ids"
    const val EXTRA_WIDTH = "stream_width"
    const val EXTRA_HEIGHT = "stream_height"
    const val EXTRA_BITRATE = "stream_bitrate"
    const val EXTRA_FPS = "stream_fps"
    const val EVENT_STREAM = "streamState"
    const val EVENT_DESTINATION = "destinationState"
    private const val CHANNEL_ID = "gamestreamhub_streaming"
    private const val NOTIFICATION_ID = 7322
  }
}
