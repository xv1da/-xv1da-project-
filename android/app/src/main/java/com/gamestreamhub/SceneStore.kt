package com.gamestreamhub

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

object SceneStore {
  private const val PREFS = "gamestream_hub_scenes"
  private const val KEY_SCENES = "saved_scenes"
  private const val KEY_ACTIVE_SCENE = "active_scene_id"

  private const val DEFAULT_SCENE = """
    {
      "id":"default-gameplay-portrait",
      "name":"Gameplay overlay",
      "orientation":"portrait",
      "backgroundColor":"#080D18",
      "layers":[
        {"id":"brand-banner","kind":"banner","name":"Top banner","visible":true,"x":0.04,"y":0.025,"width":0.92,"height":0.075,"rotation":0,"opacity":0.92,"text":"YOUR STREAM NAME"},
        {"id":"stream-label","kind":"text","name":"Stream label","visible":true,"x":0.06,"y":0.115,"width":0.68,"height":0.045,"rotation":0,"opacity":1,"text":"LIVE GAMEPLAY"},
        {"id":"camera-frame","kind":"camera","name":"Camera frame","visible":true,"x":0.68,"y":0.73,"width":0.27,"height":0.16,"rotation":0,"opacity":1},
        {"id":"private-chat-hud","kind":"chat","name":"Private player chat","visible":true,"x":0.04,"y":0.72,"width":0.42,"height":0.15,"rotation":0,"opacity":0.94,"text":"PRIVATE CHAT · PREVIEW ONLY"},
        {"id":"footer-banner","kind":"banner","name":"Bottom footer","visible":true,"x":0.04,"y":0.91,"width":0.92,"height":0.065,"rotation":0,"opacity":0.9,"text":"FOLLOW · SUBSCRIBE · THANK YOU FOR WATCHING"}
      ]
    }
  """

  @Synchronized
  fun list(context: Context): String =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      .getString(KEY_SCENES, "[]") ?: "[]"

  @Synchronized
  fun active(context: Context): String {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val scenes = JSONArray(list(context))
    val activeId = prefs.getString(KEY_ACTIVE_SCENE, null)
    for (index in 0 until scenes.length()) {
      val scene = scenes.getJSONObject(index)
      if (scene.optString("id") == activeId) return scene.toString()
    }
    return if (scenes.length() > 0) scenes.getJSONObject(scenes.length() - 1).toString()
    else JSONObject(DEFAULT_SCENE).toString()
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
