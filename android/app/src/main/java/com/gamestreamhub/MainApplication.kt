package com.gamestreamhub

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactPackage
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost
    get() {
      val packages: List<ReactPackage> =
        PackageList(this).packages + ScreenCapturePackage()
      return getDefaultReactHost(
        context = applicationContext,
        packageList = packages,
      )
    }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}