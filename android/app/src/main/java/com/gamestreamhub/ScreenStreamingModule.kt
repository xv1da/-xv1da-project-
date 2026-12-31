package com.gamestreamhub

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.media.projection.MediaProjectionManager
import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.modules.core.DeviceEventManagerModule

class ScreenStreamingModule(
  private val context: ReactApplicationContext
) : ReactContextBaseJavaModule(context), ActivityEventListener {

  private var pendingPermissionPromise: Promise? = null
  private var projectionResultCode: Int = Activity.RESULT_CANCELED
  private var projectionData: Intent? = null

  init {
    context.addActivityEventListener(this)
    eventContext = context
  }

  override fun getName(): String = "ScreenStreaming"

  @ReactMethod
  fun requestScreenCapture(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Open the app before requesting screen capture.")
      return
    }
    if (pendingPermissionPromise != null) {
      promise.reject("PERMISSION_PENDING", "A screen capture permission request is already open.")
      return
    }
    val manager = activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    pendingPermissionPromise = promise
    activity.startActivityForResult(manager.createScreenCaptureIntent(), REQUEST_CODE)
  }

  @ReactMethod
  fun canDrawOverlays(promise: Promise) {
    promise.resolve(Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context))
  }

  @ReactMethod
  fun requestOverlayPermission(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context)) {
      promise.resolve(true)
      return
    }
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Open the app before changing overlay permission.")
      return
    }
    try {
      val intent = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${context.packageName}"))
      activity.startActivity(intent)
      promise.resolve(false)
    } catch (error: Exception) {
      promise.reject("OVERLAY_SETTINGS_FAILED", "Android overlay settings could not be opened.", error)
    }
  }

  @ReactMethod
  fun startPrivateChatHud(promise: Promise) {
    if (ScreenStreamingService.streamingActive) {
      promise.reject("STREAM_ACTIVE", "The private HUD is disabled during streaming until capture privacy is verified.")
      return
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(context)) {
      promise.reject("OVERLAY_PERMISSION_REQUIRED", "Allow display over other apps before opening the private HUD.")
      return
    }
    try {
      context.startService(Intent(context, ChatOverlayService::class.java))
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("HUD_START_FAILED", "Android could not open the private HUD.", error)
    }
  }

  @ReactMethod
  fun stopPrivateChatHud(promise: Promise) {
    promise.resolve(context.stopService(Intent(context, ChatOverlayService::class.java)))
  }

  @ReactMethod
  fun saveDestination(name: String, serverUrl: String, streamKey: String, promise: Promise) {
    try {
      val id = DestinationCredentialStore.save(context, name, serverUrl, streamKey)
      promise.resolve(id)
    } catch (error: Exception) {
      promise.reject("DESTINATION_SAVE_FAILED", error.message ?: "Could not securely save this destination.", error)
    }
  }

  @ReactMethod
  fun listDestinations(promise: Promise) {
    try {
      val result = Arguments.createArray()
      DestinationCredentialStore.list(context).forEach { destination ->
        val item = Arguments.createMap().apply {
          putString("id", destination.id)
          putString("name", destination.name)
          putString("serverUrl", destination.serverUrl)
        }
        result.pushMap(item)
      }
      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject("DESTINATION_LIST_FAILED", "Could not read saved destinations.", error)
    }
  }

  @ReactMethod
  fun deleteDestination(id: String, promise: Promise) {
    DestinationCredentialStore.delete(context, id)
    promise.resolve(true)
  }

  @ReactMethod
  fun saveScene(sceneJson: String, promise: Promise) {
    try {
      SceneStore.save(context, sceneJson)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("SCENE_SAVE_FAILED", error.message ?: "Could not save scene.", error)
    }
  }

  @ReactMethod
  fun getActiveScene(promise: Promise) {
    try {
      promise.resolve(SceneStore.active(context))
    } catch (error: Exception) {
      promise.reject("SCENE_ACTIVE_READ_FAILED", "Could not load the active scene.", error)
    }
  }

  @ReactMethod
  fun listScenes(promise: Promise) {
    try {
      promise.resolve(SceneStore.list(context))
    } catch (error: Exception) {
      promise.reject("SCENE_LIST_FAILED", "Could not load saved scenes.", error)
    }
  }

  @ReactMethod
  fun startStream(destinationIds: ReadableArray, width: Int, height: Int, bitrate: Int, fps: Int, promise: Promise) {
    val data = projectionData
    if (data == null || projectionResultCode != Activity.RESULT_OK) {
      promise.reject("SCREEN_PERMISSION_REQUIRED", "Request screen capture permission before starting a stream.")
      return
    }
    if (destinationIds.size() !in 1..3) {
      promise.reject("INVALID_DESTINATIONS", "Choose between one and three saved RTMP destinations.")
      return
    }
    if (width < 360 || height < 360 || bitrate !in 500_000..8_000_000 || fps !in 15..60) {
      promise.reject("INVALID_STREAM_SETTINGS", "The selected video settings are outside the supported range.")
      return
    }
    val ids = ArrayList<String>()
    for (index in 0 until destinationIds.size()) {
      val id = destinationIds.getString(index)?.trim().orEmpty()
      if (id.isBlank() || !DestinationCredentialStore.contains(context, id)) {
        promise.reject("INVALID_DESTINATION", "One of the selected destinations is not saved on this device.")
        return
      }
      ids.add(id)
    }

    val serviceIntent = Intent(context, ScreenStreamingService::class.java).apply {
      action = ScreenStreamingService.ACTION_START
      putExtra(ScreenStreamingService.EXTRA_RESULT_CODE, projectionResultCode)
      putExtra(ScreenStreamingService.EXTRA_PROJECTION_DATA, data)
      putStringArrayListExtra(ScreenStreamingService.EXTRA_DESTINATION_IDS, ids)
      putExtra(ScreenStreamingService.EXTRA_WIDTH, width)
      putExtra(ScreenStreamingService.EXTRA_HEIGHT, height)
      putExtra(ScreenStreamingService.EXTRA_BITRATE, bitrate)
      putExtra(ScreenStreamingService.EXTRA_FPS, fps)
    }

    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(serviceIntent)
      else context.startService(serviceIntent)
      // MediaProjection consent tokens are single-session: never reuse this Intent.
      projectionData = null
      projectionResultCode = Activity.RESULT_CANCELED
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("STREAM_START_FAILED", "Android could not start the streaming service.", error)
    }
  }

  @ReactMethod
  fun stopStream(promise: Promise) {
    try {
      val intent = Intent(context, ScreenStreamingService::class.java).apply {
        action = ScreenStreamingService.ACTION_STOP
      }
      context.startService(intent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("STREAM_STOP_FAILED", "Android could not stop the streaming service.", error)
    }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required by NativeEventEmitter.
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required by NativeEventEmitter.
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_CODE) return
    val promise = pendingPermissionPromise ?: return
    pendingPermissionPromise = null
    if (resultCode == Activity.RESULT_OK && data != null) {
      projectionResultCode = resultCode
      projectionData = data
      emitEvent(ScreenStreamingService.EVENT_STREAM, status = "permission_granted")
      promise.resolve(true)
    } else {
      projectionResultCode = Activity.RESULT_CANCELED
      projectionData = null
      emitEvent(ScreenStreamingService.EVENT_STREAM, status = "permission_denied")
      promise.reject("SCREEN_PERMISSION_DENIED", "Screen capture permission was not granted.")
    }
  }

  override fun onNewIntent(intent: Intent) = Unit

  companion object {
    private const val REQUEST_CODE = 7321
    @Volatile private var eventContext: ReactApplicationContext? = null

    fun emitEvent(name: String, destinationId: String? = null, status: String, message: String? = null) {
      val reactContext = eventContext ?: return
      val payload = Arguments.createMap().apply {
        if (destinationId != null) putString("destinationId", destinationId)
        putString("status", status)
        if (message != null) putString("message", message)
      }
      reactContext.runOnUiQueueThread {
        reactContext.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit(name, payload)
      }
    }
  }
}
