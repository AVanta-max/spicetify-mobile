package expo.modules.mediasession

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

private const val SPOTIFY = "com.spotify.music"
private const val MAX_ART_PX = 320

/**
 * Reads "now playing" and sends transport commands for ONE media app (Spotify by default) through the
 * official Android MediaSession API. Requires the user to grant Notification access to this app.
 * Pull-based on purpose (JS polls): no listeners/threads to leak.
 */
class MediaSessionModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var artKey: String? = null
  private var artData: String? = null

  override fun definition() = ModuleDefinition {
    Name("MediaSession")

    Function("isAccessGranted") { hasAccess() }

    Function("openAccessSettings") {
      try {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        true
      } catch (e: Exception) {
        false
      }
    }

    AsyncFunction("getNowPlaying") { packageName: String? -> readNowPlaying(packageName ?: SPOTIFY) }

    AsyncFunction("sendCommand") { command: String, packageName: String? ->
      val controller = findController(packageName ?: SPOTIFY)
      if (controller == null) {
        false
      } else {
        val tc = controller.transportControls
        when (command) {
          "play" -> { tc.play(); true }
          "pause" -> { tc.pause(); true }
          "next" -> { tc.skipToNext(); true }
          "previous" -> { tc.skipToPrevious(); true }
          else -> false
        }
      }
    }
  }

  private fun hasAccess(): Boolean {
    val flat = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners") ?: return false
    return flat.split(":").any { ComponentName.unflattenFromString(it)?.packageName == context.packageName }
  }

  private fun findController(pkg: String): MediaController? {
    if (!hasAccess()) return null
    return try {
      val msm = context.getSystemService(Context.MEDIA_SESSION_SERVICE) as MediaSessionManager
      msm.getActiveSessions(ComponentName(context, MediaListenerService::class.java)).firstOrNull { it.packageName == pkg }
    } catch (e: SecurityException) {
      null
    }
  }

  private fun readNowPlaying(pkg: String): Map<String, Any?> {
    if (!hasAccess()) return mapOf("status" to "no-access")
    val controller = findController(pkg) ?: return mapOf("status" to "not-running")
    val md = controller.metadata ?: return mapOf("status" to "idle")
    val title = md.getString(MediaMetadata.METADATA_KEY_TITLE)
    if (title.isNullOrBlank()) return mapOf("status" to "idle")

    val artist = md.getString(MediaMetadata.METADATA_KEY_ARTIST)
      ?: md.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST) ?: ""
    val album = md.getString(MediaMetadata.METADATA_KEY_ALBUM) ?: ""
    val duration = md.getLong(MediaMetadata.METADATA_KEY_DURATION).coerceAtLeast(0L)

    val pb = controller.playbackState
    val playing = pb?.state == PlaybackState.STATE_PLAYING
    var position = pb?.position ?: 0L
    if (playing && pb != null && pb.lastPositionUpdateTime > 0) {
      position += ((SystemClock.elapsedRealtime() - pb.lastPositionUpdateTime) * pb.playbackSpeed).toLong()
    }
    position = position.coerceIn(0L, if (duration > 0) duration else Long.MAX_VALUE)

    return mapOf(
      "status" to "ok",
      "title" to title,
      "artist" to artist,
      "album" to album,
      "durationMs" to duration.toDouble(),
      "positionMs" to position.toDouble(),
      "isPlaying" to playing,
      "artwork" to artwork(md, "$title|$artist|$album"),
    )
  }

  /** https/content URI when the app provides one, otherwise a small JPEG data URI (cached per track). */
  private fun artwork(md: MediaMetadata, key: String): String? {
    for (k in listOf(MediaMetadata.METADATA_KEY_ART_URI, MediaMetadata.METADATA_KEY_ALBUM_ART_URI)) {
      val u = md.getString(k)
      if (u != null && (u.startsWith("https://") || u.startsWith("content://"))) return u
    }
    if (key == artKey) return artData
    val bmp = md.getBitmap(MediaMetadata.METADATA_KEY_ART) ?: md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART)
    val data = if (bmp == null) null else try {
      val scale = MAX_ART_PX.toFloat() / maxOf(bmp.width, bmp.height)
      val small = if (scale < 1f) Bitmap.createScaledBitmap(bmp, (bmp.width * scale).toInt().coerceAtLeast(1), (bmp.height * scale).toInt().coerceAtLeast(1), true) else bmp
      val out = ByteArrayOutputStream()
      small.compress(Bitmap.CompressFormat.JPEG, 82, out)
      "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    } catch (e: Exception) {
      null
    }
    artKey = key
    artData = data
    return data
  }
}
