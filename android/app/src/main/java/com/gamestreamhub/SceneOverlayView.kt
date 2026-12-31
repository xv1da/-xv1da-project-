package com.gamestreamhub

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.View
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max
import kotlin.math.min

/**
 * Draws supported text and banner layers into the encoded video frame.
 * Image, camera, chat and event layers are deliberately omitted until their
 * native sources/integrations are implemented.
 */
class SceneOverlayView(context: Context, sceneJson: String) : View(context) {
  private val layers = JSONArray(JSONObject(sceneJson).optJSONArray("layers")?.toString() ?: "[]")
  private val backgroundPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
  private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.WHITE
    textAlign = Paint.Align.CENTER
    typeface = android.graphics.Typeface.create("sans-serif", android.graphics.Typeface.BOLD)
  }
  private val bounds = RectF()

  companion object {
    /** Only these layer types are allowed into the public encoded broadcast. */
    internal fun isViewerLayerKind(kind: String): Boolean = kind == "banner" || kind == "text"
  }

  init {
    setBackgroundColor(Color.TRANSPARENT)
    setLayerType(View.LAYER_TYPE_HARDWARE, null)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val canvasWidth = width.toFloat()
    val canvasHeight = height.toFloat()
    if (canvasWidth <= 0f || canvasHeight <= 0f) return

    for (index in 0 until layers.length()) {
      val layer = layers.optJSONObject(index) ?: continue
      if (!layer.optBoolean("visible", true)) continue
      val kind = layer.optString("kind")
      if (!isViewerLayerKind(kind)) continue

      val x = layer.optDouble("x", 0.05).toFloat().coerceIn(0f, 1f)
      val y = layer.optDouble("y", 0.05).toFloat().coerceIn(0f, 1f)
      val w = layer.optDouble("width", 0.7).toFloat().coerceIn(0.02f, 1f)
      val h = layer.optDouble("height", 0.08).toFloat().coerceIn(0.02f, 1f)
      val left = x * canvasWidth
      val top = y * canvasHeight
      val right = min(canvasWidth, left + w * canvasWidth)
      val bottom = min(canvasHeight, top + h * canvasHeight)
      if (right <= left || bottom <= top) continue
      bounds.set(left, top, right, bottom)

      val opacity = (layer.optDouble("opacity", 1.0) * 255.0).toInt().coerceIn(0, 255)
      canvas.save()
      val rotation = layer.optDouble("rotation", 0.0).toFloat().coerceIn(-180f, 180f)
      canvas.rotate(rotation, bounds.centerX(), bounds.centerY())
      val defaultColor = if (kind == "banner") Color.rgb(23, 59, 104) else Color.rgb(15, 23, 42)
      val layerColor = runCatching { Color.parseColor(layer.optString("backgroundColor")) }.getOrDefault(defaultColor)
      val layerAlpha = if (kind == "banner") opacity else (opacity * 0.72f).toInt()
      backgroundPaint.color = Color.argb(layerAlpha, Color.red(layerColor), Color.green(layerColor), Color.blue(layerColor))
      canvas.drawRoundRect(bounds, 10f, 10f, backgroundPaint)

      val text = layer.optString("text", layer.optString("name")).take(240)
      if (text.isNotBlank()) {
        textPaint.alpha = opacity
        val fontScale = layer.optDouble("fontScale", 1.0).toFloat().coerceIn(0.45f, 1.8f)
        textPaint.textSize = max(14f, min(56f, bounds.height() * 0.42f * fontScale))
        val measured = max(1f, textPaint.measureText(text))
        val available = max(1f, bounds.width() - 16f)
        val horizontalScale = min(1f, available / measured)
        val metrics = textPaint.fontMetrics
        val baseline = bounds.centerY() - (metrics.ascent + metrics.descent) / 2f
        canvas.save()
        canvas.clipRect(bounds)
        canvas.translate(bounds.centerX(), baseline)
        canvas.scale(horizontalScale, 1f)
        canvas.drawText(text, 0f, 0f, textPaint)
        canvas.restore()
      }
      canvas.restore()
    }
  }
}
