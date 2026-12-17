package com.gamestreamhub

import android.content.Context
import android.net.Uri
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

data class DestinationSummary(
  val id: String,
  val name: String,
  val serverUrl: String
)

object DestinationCredentialStore {
  private const val PREFS_NAME = "gamestreamhub_destinations"
  private const val KEY_ALIAS = "gamestreamhub_destination_aes_v1"

  private fun preferences(context: Context) =
    context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

  private fun encryptionKey(): SecretKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val existing = keyStore.getKey(KEY_ALIAS, null) as? SecretKey
    if (existing != null) return existing

    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(
      KeyGenParameterSpec.Builder(
        KEY_ALIAS,
        KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
      )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setRandomizedEncryptionRequired(true)
        .build()
    )
    return generator.generateKey()
  }

  fun save(context: Context, name: String, serverUrl: String, streamKey: String): String {
    require(name.isNotBlank()) { "Enter a destination name." }
    require(streamKey.isNotBlank()) { "Enter the stream key." }
    val parsed = Uri.parse(serverUrl.trim())
    require(parsed.scheme == "rtmp" || parsed.scheme == "rtmps") { "Use an RTMP or RTMPS server URL." }
    require(parsed.host != null && parsed.query == null && parsed.fragment == null && parsed.userInfo == null) {
      "Enter the RTMP server URL only. Put the stream key in its separate field."
    }
    val normalizedUrl = serverUrl.trim().trimEnd('/') + "/"

    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE, encryptionKey())
    val encrypted = cipher.doFinal(streamKey.trim().toByteArray(StandardCharsets.UTF_8))
    val id = UUID.randomUUID().toString()
    val record = JSONObject()
      .put("name", name.trim())
      .put("serverUrl", normalizedUrl)
      .put("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
      .put("encryptedKey", Base64.encodeToString(encrypted, Base64.NO_WRAP))

    preferences(context).edit().putString(id, record.toString()).apply()
    return id
  }

  fun list(context: Context): List<DestinationSummary> {
    return preferences(context).all.mapNotNull { (id, raw) ->
      try {
        val record = JSONObject(raw as String)
        DestinationSummary(
          id = id,
          name = record.getString("name"),
          serverUrl = record.getString("serverUrl")
        )
      } catch (_: Exception) {
        null
      }
    }.sortedBy { it.name.lowercase() }
  }

  fun contains(context: Context, id: String): Boolean =
    preferences(context).contains(id)

  fun endpoint(context: Context, id: String): String {
    val raw = preferences(context).getString(id, null)
      ?: throw IllegalArgumentException("A selected destination no longer exists.")
    val record = JSONObject(raw)
    val iv = Base64.decode(record.getString("iv"), Base64.NO_WRAP)
    val encrypted = Base64.decode(record.getString("encryptedKey"), Base64.NO_WRAP)
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.DECRYPT_MODE, encryptionKey(), GCMParameterSpec(128, iv))
    val streamKey = String(cipher.doFinal(encrypted), StandardCharsets.UTF_8)
    return record.getString("serverUrl") + streamKey
  }

  fun delete(context: Context, id: String) {
    preferences(context).edit().remove(id).apply()
  }
}
