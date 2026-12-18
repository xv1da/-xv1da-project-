package com.gamestreamhub

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object SceneStore {
  private const val PREFS = "gamestream_hub_scenes"
  private const val KEY_SCENES = "saved_scenes"

  @Synchronized
  fun list(context: Context): String =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getString(KEY_SCENES, "[]") ?: "[]"

  @Synchronized
  fun save(context: Context, sceneJson: String) {
    val scene = JSONObject(sceneJson)
    val id = scene.optString("id")
    require(id.isNotBlank()) { "Scene ID is required." }
    val current = JSONArray(list(context))
    val updated = JSONArray()
    var replaced = false
    for (index in 0 until current.length()) {
      val existing = current.getJSONObject(index)
      if (existing.optString("id") == id) {
        updated.put(scene)
        replaced = true
      } else {
        updated.put(existing)
      }
    }
    if (!replaced) updated.put(scene)
    check(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .edit().putString(KEY_SCENES, updated.toString()).commit()) {
      "Could not write saved scenes."
    }
  }
}
