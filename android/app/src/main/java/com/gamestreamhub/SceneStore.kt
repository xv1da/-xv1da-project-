package com.gamestreamhub

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object SceneStore {
  private const val PREFS = "gamestream_hub_scenes"
  private const val KEY_SCENES = "saved_scenes"
  private const val KEY_ACTIVE_SCENE = "active_scene_id"

  @Synchronized
  fun list(context: Context): String =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getString(KEY_SCENES, "[]") ?: "[]"

  @Synchronized
  fun active(context: Context): String? {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val scenes = JSONArray(list(context))
    val activeId = prefs.getString(KEY_ACTIVE_SCENE, null)
    for (index in 0 until scenes.length()) {
      val scene = scenes.getJSONObject(index)
      if (scene.optString("id") == activeId) return scene.toString()
    }
    return if (scenes.length() > 0) scenes.getJSONObject(scenes.length() - 1).toString() else null
  }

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
      .edit().putString(KEY_SCENES, updated.toString()).putString(KEY_ACTIVE_SCENE, id).commit()) {
      "Could not write saved scenes."
    }
  }
}
