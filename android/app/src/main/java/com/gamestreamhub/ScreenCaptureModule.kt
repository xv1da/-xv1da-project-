package com.gamestreamhub

import android.app.Activity
import android.content.Intent
import android.media.projection.MediaProjectionManager
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = ScreenCaptureModule.NAME)
class ScreenCaptureModule(private val context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context), ActivityEventListener {

  private var permissionPromise: Promise? = null

  init {
    context.addActivityEventListener(this)
  }

  override fun getName(): String = NAME

  @ReactMethod
  fun requestPermission(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "The app activity is not available.")
      return
    }
    if (permissionPromise != null) {
      promise.reject("REQUEST_IN_PROGRESS", "A screen-capture permission request is already active.")
      return
    }

    val manager = context.getSystemService(MediaProjectionManager::class.java)
    permissionPromise = promise
    try {
      context.startActivityForResult(manager.createScreenCaptureIntent(), REQUEST_CODE, null)
    } catch (error: Exception) {
      permissionPromise = null
      promise.reject("PERMISSION_REQUEST_FAILED", error.message, error)
    }
  }

  @ReactMethod
  fun stopCapture(promise: Promise) {
    context.startService(Intent(context, ScreenCaptureService::class.java).apply {
      action = ScreenCaptureService.ACTION_STOP
    })
    promise.resolve(true)
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != REQUEST_CODE) return
    val promise = permissionPromise ?: return
    permissionPromise = null

    if (resultCode != Activity.RESULT_OK || data == null) {
      promise.resolve(false)
      return
    }

    try {
      val serviceIntent = Intent(context, ScreenCaptureService::class.java).apply {
        action = ScreenCaptureService.ACTION_START
        putExtra(ScreenCaptureService.EXTRA_RESULT_CODE, resultCode)
        putExtra(ScreenCaptureService.EXTRA_RESULT_DATA, data)
      }
      context.startForegroundService(serviceIntent)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("CAPTURE_START_FAILED", error.message, error)
    }
  }

  override fun onNewIntent(intent: Intent) = Unit

  companion object {
    const val NAME = "GameStreamScreenCapture"
    private const val REQUEST_CODE = 4817
  }
}